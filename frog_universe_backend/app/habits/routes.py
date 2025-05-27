from flask import Blueprint, request, jsonify, current_app
from datetime import datetime
from ..models import db, Habit, HabitEntry, UserPoints, UserBadge, Parent, HabitEntryStatus
from ..utils import token_required

habits_bp = Blueprint('habits_bp', __name__)

@habits_bp.route('', methods=['GET'])
def get_habits():
    """Get all available habits."""
    try:
        habits = Habit.query.all()
        return jsonify([habit.to_dict() for habit in habits]), 200
    except Exception as e:
        current_app.logger.error(f"Error fetching habits: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500

@habits_bp.route('/checkin', methods=['POST'])
@token_required
def submit_checkin(current_parent_id):
    """Submit a habit check-in entry."""
    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid JSON input"}), 400

    habit_id = data.get('habit_id')
    photo_url = data.get('photo_url')

    if not habit_id:
        return jsonify({"error": "Missing 'habit_id'"}), 400
    if not photo_url or not isinstance(photo_url, str) or len(photo_url.strip()) == 0:
        return jsonify({"error": "'photo_url' is required and must be a non-empty string"}), 400

    try:
        # Check if habit exists
        habit = Habit.query.get(habit_id)
        if not habit:
            return jsonify({"error": "Habit not found"}), 404
        
        # Check if parent exists (though token_required should ensure this)
        parent = Parent.query.get(current_parent_id)
        if not parent:
             return jsonify({"error": "Parent not found"}), 404 # Should be rare

        new_entry = HabitEntry(
            parent_id=current_parent_id,
            habit_id=habit_id,
            photo_url=photo_url.strip(),
            status=HabitEntryStatus.PENDING_VERIFICATION # Default status
        )
        db.session.add(new_entry)
        db.session.commit()
        return jsonify(new_entry.to_dict(include_habit_name=True)), 201
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error submitting habit check-in: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500

@habits_bp.route('/checkins', methods=['GET'])
@token_required
def get_checkins(current_parent_id):
    """Get current user's habit check-in entries with pagination."""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)

    try:
        # Ensure parent exists
        parent = Parent.query.get(current_parent_id)
        if not parent:
            return jsonify({"error": "Parent not found"}), 404

        checkin_entries_pagination = HabitEntry.query.filter_by(parent_id=current_parent_id)\
            .order_by(HabitEntry.created_at.desc())\
            .paginate(page=page, per_page=per_page, error_out=False)
        
        checkin_entries = checkin_entries_pagination.items
        
        return jsonify({
            "entries": [entry.to_dict(include_habit_name=True) for entry in checkin_entries],
            "total": checkin_entries_pagination.total,
            "pages": checkin_entries_pagination.pages,
            "current_page": checkin_entries_pagination.page
        }), 200
    except Exception as e:
        current_app.logger.error(f"Error fetching check-ins: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500

@habits_bp.route('/checkin/<int:entry_id>/verify', methods=['POST'])
# @token_required # Or some admin/internal auth for real use
def verify_checkin(entry_id):
    """
    Verify a habit check-in. (Simulated AI/Admin endpoint)
    If status is 'verified', award points and potentially badges.
    """
    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid JSON input"}), 400

    status_str = data.get('status')
    if status_str not in [status.value for status in HabitEntryStatus]:
        return jsonify({"error": f"Invalid status. Must be one of: {[status.value for status in HabitEntryStatus]}"}), 400
    
    new_status = HabitEntryStatus(status_str)

    try:
        habit_entry = HabitEntry.query.get(entry_id)
        if not habit_entry:
            return jsonify({"error": "Habit entry not found"}), 404

        habit_entry.status = new_status
        habit_entry.verified_at = datetime.utcnow()
        
        if new_status == HabitEntryStatus.VERIFIED:
            # Award points
            habit = Habit.query.get(habit_entry.habit_id)
            if habit and habit.points_reward > 0:
                user_points = UserPoints.query.filter_by(parent_id=habit_entry.parent_id).first()
                if not user_points:
                    user_points = UserPoints(parent_id=habit_entry.parent_id, total_points=0)
                    db.session.add(user_points)
                
                user_points.total_points += habit.points_reward
                current_app.logger.info(
                    f"Awarded {habit.points_reward} points to parent {habit_entry.parent_id} "
                    f"for habit entry {entry_id}. New total: {user_points.total_points}"
                )

            # Badge awarding logic (placeholder)
            if habit and habit.badge_id:
                # Check if user already has this badge for this specific habit completion (if needed)
                # or just award if badge_id is present.
                # For now, we'll assume a user can get multiple instances of badges or a simple check.
                existing_badge = UserBadge.query.filter_by(
                    parent_id=habit_entry.parent_id, 
                    badge_id=habit.badge_id
                ).first() # This is a simplified check; might need refinement based on rules.

                if not existing_badge: # Example: Award badge if not already possessed.
                    new_user_badge = UserBadge(
                        parent_id=habit_entry.parent_id,
                        badge_id=habit.badge_id
                        # awarded_at is default now()
                    )
                    db.session.add(new_user_badge)
                    current_app.logger.info(
                        f"Awarded badge_id {habit.badge_id} to parent {habit_entry.parent_id} "
                        f"for habit entry {entry_id}."
                    )
                else:
                    current_app.logger.info(
                        f"Parent {habit_entry.parent_id} already has badge_id {habit.badge_id} "
                        f"or badge awarding rules met. No new badge awarded via this entry."
                    )


        db.session.commit()
        return jsonify(habit_entry.to_dict(include_habit_name=True)), 200
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error verifying habit entry {entry_id}: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500
