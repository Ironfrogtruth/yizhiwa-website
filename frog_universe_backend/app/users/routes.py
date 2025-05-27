from flask import Blueprint, request, jsonify, current_app
from ..models import db, Parent
from ..utils import token_required

users_bp = Blueprint('users_bp', __name__)

@users_bp.route('/me', methods=['GET'])
@token_required
def get_user_me(current_parent_id):
    """
    Get current parent's information.
    Requires JWT authentication. The user_id from token is passed as current_parent_id.
    """
    try:
        parent = Parent.query.get(current_parent_id)
        if not parent:
            return jsonify({"error": "User not found"}), 404
        
        user_info = parent.to_dict()
        user_info.pop('open_id', None) # Remove open_id before sending to client

        return jsonify(user_info), 200
    except Exception as e:
        current_app.logger.error(f"Error fetching user /me: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500


@users_bp.route('/me', methods=['PUT'])
@token_required
def update_user_me(current_parent_id):
    """
    Update current parent's information.
    Requires JWT authentication. The user_id from token is passed as current_parent_id.
    Allowed fields for update: nickname, avatar_url.
    """
    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid JSON input"}), 400

    try:
        parent = Parent.query.get(current_parent_id)
        if not parent:
            return jsonify({"error": "User not found"}), 404

        # Update allowed fields
        if 'nickname' in data: # Allow setting nickname to empty string or null
            parent.nickname = data.get('nickname')
        if 'avatar_url' in data: # Allow setting avatar_url to empty string or null
            parent.avatar_url = data.get('avatar_url')
        
        db.session.commit()
        
        user_info = parent.to_dict()
        user_info.pop('open_id', None) # Remove open_id

        return jsonify(user_info), 200
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error updating user /me: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500
