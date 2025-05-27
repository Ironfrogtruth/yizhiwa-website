import time
import random
from flask import Blueprint, request, jsonify, current_app
from ..models import db, Parent, Child, DrawingSubmission, DrawingAnalysisReport, RecommendedProduct, ReportProductRecommendation, DrawingAIAnalysisStatus
from ..utils import token_required

drawings_bp = Blueprint('drawings_bp', __name__)

@drawings_bp.route('/upload', methods=['POST'])
@token_required
def upload_drawing(current_parent_id):
    """Upload a drawing for analysis."""
    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid JSON input"}), 400

    image_url = data.get('image_url')
    child_id = data.get('child_id') # Optional

    if not image_url or not isinstance(image_url, str) or len(image_url.strip()) == 0:
        return jsonify({"error": "'image_url' is required and must be a non-empty string"}), 400

    # Verify parent exists (redundant if token_required is robust)
    parent = Parent.query.get(current_parent_id)
    if not parent:
        return jsonify({"error": "Parent not found"}), 404 # Should be handled by token_required

    if child_id:
        child = Child.query.filter_by(id=child_id, parent_id=current_parent_id).first()
        if not child:
            return jsonify({"error": f"Child with id {child_id} not found for this parent"}), 404
    
    try:
        submission = DrawingSubmission(
            parent_id=current_parent_id,
            child_id=child_id,
            image_url=image_url.strip(),
            ai_analysis_status=DrawingAIAnalysisStatus.PENDING
        )
        db.session.add(submission)
        db.session.commit()
        
        return jsonify({
            "message": "Drawing submitted successfully.",
            "submission": {
                "id": submission.id,
                "ai_analysis_status": submission.ai_analysis_status.value,
                "created_at": submission.created_at.isoformat()
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error submitting drawing: {e}")
        return jsonify({"error": "An internal server error occurred while submitting drawing"}), 500

@drawings_bp.route('/<int:submission_id>/analyze', methods=['POST'])
@token_required
def analyze_drawing(current_parent_id, submission_id):
    """Trigger AI analysis for a drawing submission (simulated)."""
    submission = DrawingSubmission.query.filter_by(id=submission_id, parent_id=current_parent_id).first()
    if not submission:
        return jsonify({"error": "Drawing submission not found or unauthorized"}), 404

    if submission.ai_analysis_status not in [DrawingAIAnalysisStatus.PENDING, DrawingAIAnalysisStatus.FAILED]:
         return jsonify({"error": f"Analysis already {submission.ai_analysis_status.value} or in progress."}), 400

    try:
        submission.ai_analysis_status = DrawingAIAnalysisStatus.PROCESSING
        db.session.commit()

        # Simulate AI processing time
        time.sleep(random.uniform(2, 5)) # Simulate 2-5 seconds of processing

        # Simulate success/failure
        # analysis_succeeded = random.choice([True, True, False]) # 2/3 chance of success
        analysis_succeeded = True # For now, let's make it always succeed for easier testing

        if not analysis_succeeded:
            submission.ai_analysis_status = DrawingAIAnalysisStatus.FAILED
            submission.raw_ai_response = {"error": "Simulated AI analysis failure."}
            db.session.commit()
            return jsonify({"message": "AI analysis failed (simulated)."}), 500
        
        # Create simulated analysis report
        emotional_summary = f"作品《画作-{submission_id}》展现了丰富的色彩运用，线条流畅且富有动感，可能反映了孩子创作时愉悦、好奇的心情。"
        personality_traits = "从大胆的构图和独特的视角来看，孩子展现出较强的自信心和探索精神，乐于表达自我。"
        creative_aspects = "作品在图形组合和叙事性方面有不错的表现，显示了孩子丰富的想象力和创造潜力。"
        improvement_suggestions = "可以鼓励孩子继续尝试使用不同的绘画材料，探索更多主题，进一步激发创作灵感。"
        
        # Check if a report already exists (e.g. from a previous failed attempt that's being retried)
        report = DrawingAnalysisReport.query.filter_by(submission_id=submission.id).first()
        if not report:
            report = DrawingAnalysisReport(
                submission_id=submission.id,
                emotional_summary=emotional_summary,
                personality_traits=personality_traits,
                creative_aspects=creative_aspects,
                improvement_suggestions=improvement_suggestions
            )
            db.session.add(report)
        else: # Update existing report if retrying a failed analysis
            report.emotional_summary = emotional_summary
            report.personality_traits = personality_traits
            report.creative_aspects = creative_aspects
            report.improvement_suggestions = improvement_suggestions
            report.generated_at = db.func.now()


        # Simulate product recommendations
        # First, clear any existing recommendations for this report if we are re-analyzing
        ReportProductRecommendation.query.filter_by(report_id=report.id).delete()

        all_products = RecommendedProduct.query.all()
        if all_products:
            num_recommendations = random.randint(1, min(2, len(all_products)))
            selected_products = random.sample(all_products, num_recommendations)
            
            for product in selected_products:
                # Simulate a customized image URL. In a real app, this would involve image processing.
                custom_image_url = f"{submission.image_url}?product_overlay={product.id}&text=MyKidzArt" 
                
                recommendation = ReportProductRecommendation(
                    report_id=report.id, # This needs to be report.id after report is committed or flushed
                    product_id=product.id,
                    customized_image_url=custom_image_url 
                )
                db.session.add(recommendation)
        
        submission.ai_analysis_status = DrawingAIAnalysisStatus.COMPLETED
        submission.raw_ai_response = { # Store a simplified version of what was generated
            "emotional_summary_preview": emotional_summary[:50] + "...",
            "recommended_product_ids": [p.id for p in selected_products] if all_products else []
        }
        db.session.commit()

        return jsonify({
            "message": "Drawing analysis completed (simulated).",
            "report_id": report.id,
            "submission_status": submission.ai_analysis_status.value
        }), 200

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error during drawing analysis for submission {submission_id}: {e}")
        submission.ai_analysis_status = DrawingAIAnalysisStatus.FAILED
        submission.raw_ai_response = {"error": str(e)}
        db.session.commit()
        return jsonify({"error": "An internal server error occurred during analysis"}), 500

@drawings_bp.route('/<int:submission_id>/report', methods=['GET'])
@token_required
def get_drawing_report(current_parent_id, submission_id):
    """Get the analysis report and recommendations for a drawing submission."""
    submission = DrawingSubmission.query.filter_by(id=submission_id, parent_id=current_parent_id).first()
    if not submission:
        return jsonify({"error": "Drawing submission not found or unauthorized"}), 404

    if submission.ai_analysis_status == DrawingAIAnalysisStatus.PENDING:
        return jsonify({"message": "Analysis is pending. Please trigger analysis first."}), 202
    if submission.ai_analysis_status == DrawingAIAnalysisStatus.PROCESSING:
        return jsonify({"message": "Analysis is currently in progress."}), 202
    if submission.ai_analysis_status == DrawingAIAnalysisStatus.FAILED:
        return jsonify({"error": "Analysis failed for this submission.", "raw_response_snippet": str(submission.raw_ai_response)[:200] if submission.raw_ai_response else None}), 404 # Or 200 with error in body

    report = DrawingAnalysisReport.query.filter_by(submission_id=submission.id).first()
    if not report:
        return jsonify({"error": "Analysis report not found for this submission, despite 'completed' status."}), 404
        
    try:
        report_data = report.to_dict(include_recommendations=True) # This will fetch product details
        return jsonify(report_data), 200
    except Exception as e:
        current_app.logger.error(f"Error fetching report for submission {submission_id}: {e}")
        return jsonify({"error": "An internal server error occurred while fetching the report"}), 500

@drawings_bp.route('', methods=['GET'])
@token_required
def get_user_submissions(current_parent_id):
    """Get current user's drawing submissions with pagination."""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)

    try:
        submissions_pagination = DrawingSubmission.query.filter_by(parent_id=current_parent_id)\
            .order_by(DrawingSubmission.created_at.desc())\
            .paginate(page=page, per_page=per_page, error_out=False)
        
        submissions = submissions_pagination.items
        
        # Simplified submission data for list view
        def get_thumbnail(image_url):
            # This is a placeholder. Real thumbnail generation would be more complex.
            # E.g., append query params if supported by image server, or use a different URL.
            return f"{image_url}?thumbnail=true&size=100x100"

        return jsonify({
            "submissions": [{
                "id": sub.id,
                "image_url_thumbnail": get_thumbnail(sub.image_url), # Consider a thumbnail version
                "ai_analysis_status": sub.ai_analysis_status.value,
                "created_at": sub.created_at.isoformat(),
                "child_id": sub.child_id
            } for sub in submissions],
            "total": submissions_pagination.total,
            "pages": submissions_pagination.pages,
            "current_page": submissions_pagination.page
        }), 200
    except Exception as e:
        current_app.logger.error(f"Error fetching user submissions for parent {current_parent_id}: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500
