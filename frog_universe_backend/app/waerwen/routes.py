from flask import Blueprint, request, jsonify, current_app
from sqlalchemy.sql.expression import func # For random selection
from datetime import datetime, date as py_date, timedelta

from ..models import db, Parent, WaerwenQuestion, WaerwenGameSession, WaerwenDailyUsage, UserSubscriptionWaerwen, WaerwenAgeTier
from ..utils import token_required
import json

waerwen_bp = Blueprint('waerwen_bp', __name__)

MAX_FREE_PLAYS_PER_DAY = 3

@waerwen_bp.route('/questions', methods=['GET'])
@token_required
def get_waerwen_questions(current_parent_id):
    age_tier_str = request.args.get('age_tier')
    num_questions_str = request.args.get('num_questions', '5')

    if not age_tier_str:
        return jsonify({"error": "Missing 'age_tier' parameter"}), 400
    try:
        age_tier = WaerwenAgeTier(age_tier_str)
    except ValueError:
        return jsonify({"error": f"Invalid 'age_tier'. Must be one of: {[e.value for e in WaerwenAgeTier]}"}), 400
    
    try:
        num_questions = int(num_questions_str)
        if not (1 <= num_questions <= 20): # Max 20 questions per game
            raise ValueError("Number of questions must be between 1 and 20")
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    try:
        questions = WaerwenQuestion.query.filter_by(age_tier=age_tier)\
                                       .order_by(func.random())\
                                       .limit(num_questions)\
                                       .all()
        
        if len(questions) < num_questions:
            current_app.logger.warning(f"Not enough questions for age_tier {age_tier.value}, found {len(questions)}, requested {num_questions}")
            # Optionally, could return error or just fewer questions
            if not questions:
                 return jsonify({"error": f"No questions available for age tier {age_tier.value}"}), 404


        return jsonify([q.to_dict(include_answer=False) for q in questions]), 200 # Answers not sent here
    except Exception as e:
        current_app.logger.error(f"Error fetching Waerwen questions: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500

@waerwen_bp.route('/session/start', methods=['POST'])
@token_required
def start_waerwen_session(current_parent_id):
    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid JSON input"}), 400

    age_tier_str = data.get('age_tier')
    question_ids = data.get('question_ids') # List of question IDs for this session

    if not age_tier_str:
        return jsonify({"error": "Missing 'age_tier'"}), 400
    try:
        age_tier = WaerwenAgeTier(age_tier_str)
    except ValueError:
        return jsonify({"error": "Invalid 'age_tier'"}), 400
    
    if not question_ids or not isinstance(question_ids, list) or not all(isinstance(qid, int) for qid in question_ids):
        return jsonify({"error": "'question_ids' must be a list of integers"}), 400
    
    # Check usage limits
    subscription = UserSubscriptionWaerwen.query.filter_by(parent_id=current_parent_id).first()
    is_subscribed = subscription and subscription.is_active and (subscription.expires_at is None or subscription.expires_at > datetime.utcnow())

    usage_updated = False
    if not is_subscribed:
        today = py_date.today()
        daily_usage = WaerwenDailyUsage.query.filter_by(parent_id=current_parent_id, date=today).first()
        if not daily_usage:
            daily_usage = WaerwenDailyUsage(parent_id=current_parent_id, date=today, usage_count=0)
            db.session.add(daily_usage)
            # Need to flush to get daily_usage.id if it's new, or commit if we are sure
            # For simplicity, let's assume we can increment directly
        
        if daily_usage.usage_count >= MAX_FREE_PLAYS_PER_DAY:
            return jsonify({"error": "Daily free play limit reached."}), 403
        
        daily_usage.usage_count += 1
        usage_updated = True

    try:
        # Fetch actual question objects to pass to session (or just store IDs if preferred)
        # Storing full question content (without answers) in session might be useful for review later
        questions_for_session = WaerwenQuestion.query.filter(WaerwenQuestion.id.in_(question_ids)).all()
        if len(questions_for_session) != len(question_ids):
            return jsonify({"error": "Some question IDs are invalid."}), 400
            
        # Create a new game session
        new_session = WaerwenGameSession(
            parent_id=current_parent_id,
            age_tier_played=age_tier,
            score=0,
            questions_details=[] # Will be populated during submit
        )
        db.session.add(new_session)
        
        if usage_updated: # Commit usage update along with session start
            db.session.commit()
        else: # If subscribed, only commit session
            db.session.commit()

        # Return session_id and the questions (this time with answers for the frontend to use immediately, or for validation)
        # For this implementation, we said backend validates. So, no need to send answers.
        # Frontend will call submit with user's answers.
        return jsonify({
            "session_id": new_session.id,
            "message": "Session started successfully."
            # "questions": [q.to_dict(include_answer=True) for q in questions_for_session] # Or False if frontend doesn't need answers yet
        }), 201

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error starting Waerwen session: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500


def evaluate_answer(question_content, question_type, user_answer_str):
    """
    Evaluates the user's answer against the correct answer.
    Returns True if correct, False otherwise.
    """
    correct_answer = question_content.get('answer')
    
    if question_type == WaerwenQuestionType.MEMORY_PHRASE:
        # Simple exact match for memory phrase (can be enhanced for similarity)
        return user_answer_str.strip() == correct_answer.strip()
    
    elif question_type == WaerwenQuestionType.FILL_BLANK:
        correct_keywords = question_content.get('correct_keywords', [])
        # For fill_blank, check if user_answer contains any of the keywords
        # This is a simplified check; more complex NLP might be needed for robust validation
        return any(keyword.lower() in user_answer_str.lower() for keyword in correct_keywords)

    elif question_type in [WaerwenQuestionType.HISTORY_FACT, WaerwenQuestionType.POEM_RIDDLE, WaerwenQuestionType.IDIOM_EXPLANATION]:
        # For MCQ or direct answer questions
        if 'options' in question_content: # Multiple Choice
            return user_answer_str == correct_answer # Assumes user_answer is the chosen option string
        else: # Open answer (riddles, some explanations)
             # Simple exact match, can be enhanced for similarity for open answers
            return user_answer_str.strip().lower() == correct_answer.strip().lower()
    
    return False


@waerwen_bp.route('/session/<int:session_id>/submit', methods=['POST'])
@token_required
def submit_waerwen_session(current_parent_id, session_id):
    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid JSON input"}), 400

    user_answers = data.get('answers') # Expected: [{"question_id": X, "answer": "Y", "time_taken": Z}, ...]
    total_time_taken_session = data.get('total_time_taken_seconds', 0)

    if not user_answers or not isinstance(user_answers, list):
        return jsonify({"error": "Invalid 'answers' format. Expected a list of answer objects."}), 400

    session = WaerwenGameSession.query.filter_by(id=session_id, parent_id=current_parent_id).first()
    if not session:
        return jsonify({"error": "Game session not found or unauthorized."}), 404
    if session.completed_at:
        return jsonify({"error": "This session has already been completed."}), 400

    current_score = 0
    processed_question_details = []

    for ua in user_answers:
        question_id = ua.get('question_id')
        user_answer_text = ua.get('answer')
        time_for_q = ua.get('time_taken', 0)

        if question_id is None or user_answer_text is None:
            return jsonify({"error": "Each answer must include 'question_id' and 'answer'."}), 400
        
        question = WaerwenQuestion.query.get(question_id)
        if not question:
            # Log this, as it implies a problem with frontend sending bad IDs or DB state
            current_app.logger.warning(f"Question ID {question_id} not found during session submit for session {session_id}.")
            is_correct = False # Or skip this answer
        else:
            is_correct = evaluate_answer(question.content, question.question_type, user_answer_text)
        
        if is_correct:
            current_score += 1 # Simple: 1 point per correct answer

        processed_question_details.append({
            "question_id": question_id,
            "user_answer": user_answer_text,
            "is_correct": is_correct,
            "time": time_for_q,
            # "correct_answer": question.content.get('answer') # Optionally store correct answer for review
        })

    session.score = current_score
    session.questions_details = processed_question_details
    session.time_taken_seconds = total_time_taken_session
    session.completed_at = datetime.utcnow()

    # Simple feedback based on score
    feedback = "再接再厉哦！"
    num_questions_answered = len(processed_question_details)
    if num_questions_answered > 0:
        percentage_correct = (current_score / num_questions_answered) * 100
        if percentage_correct == 100:
            feedback = "太棒了，全部正确！真是个小天才！"
        elif percentage_correct >= 80:
            feedback = "非常出色！知识小达人！"
        elif percentage_correct >= 60:
            feedback = "表现不错！继续努力会更棒！"
        # Add more feedback based on age_tier, time_taken etc. if desired

    try:
        db.session.commit()
        return jsonify({
            "message": "Session submitted successfully.",
            "session_id": session.id,
            "score": session.score,
            "total_questions": num_questions_answered,
            "feedback": feedback
        }), 200
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error submitting Waerwen session {session_id}: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500

@waerwen_bp.route('/usage_status', methods=['GET'])
@token_required
def get_waerwen_usage_status(current_parent_id):
    subscription = UserSubscriptionWaerwen.query.filter_by(parent_id=current_parent_id).first()
    is_subscribed = subscription and subscription.is_active and \
                    (subscription.expires_at is None or subscription.expires_at > datetime.utcnow())
    
    plays_today = 0
    if not is_subscribed:
        today = py_date.today()
        daily_usage = WaerwenDailyUsage.query.filter_by(parent_id=current_parent_id, date=today).first()
        if daily_usage:
            plays_today = daily_usage.usage_count
            
    remaining_free_plays = MAX_FREE_PLAYS_PER_DAY - plays_today if not is_subscribed else MAX_FREE_PLAYS_PER_DAY
    
    return jsonify({
        "is_subscribed": is_subscribed,
        "subscription_expires_at": subscription.expires_at.isoformat() if is_subscribed and subscription.expires_at else None,
        "free_plays_remaining_today": max(0, remaining_free_plays), # Ensure not negative
        "max_free_plays_per_day": MAX_FREE_PLAYS_PER_DAY
    }), 200

@waerwen_bp.route('/subscribe', methods=['POST'])
@token_required
def subscribe_to_waerwen(current_parent_id):
    # This is a mock subscription endpoint
    subscription = UserSubscriptionWaerwen.query.filter_by(parent_id=current_parent_id).first()
    if not subscription:
        subscription = UserSubscriptionWaerwen(parent_id=current_parent_id)
        db.session.add(subscription)
    
    subscription.is_active = True
    subscription.subscribed_at = datetime.utcnow()
    subscription.expires_at = datetime.utcnow() + timedelta(days=30) # Mock: 30-day subscription

    try:
        db.session.commit()
        return jsonify({
            "message": "Successfully subscribed to Waerwen Q&A Game for 30 days!",
            "subscription_status": subscription.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error subscribing parent {current_parent_id} to Waerwen: {e}")
        return jsonify({"error": "An internal server error occurred during subscription"}), 500
