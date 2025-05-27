from flask import Blueprint, request, jsonify, current_app
from ..models import db, Child, Parent
from ..utils import token_required

children_bp = Blueprint('children_bp', __name__)

@children_bp.route('', methods=['POST'])
@token_required
def add_child(current_parent_id):
    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid JSON input"}), 400

    nickname = data.get('nickname')
    age_str = data.get('age') # Keep as string for initial validation

    if not nickname or not isinstance(nickname, str) or len(nickname.strip()) == 0:
        return jsonify({"error": "Nickname is required and must be a non-empty string"}), 400
    
    if age_str is None: # Explicitly check for None, as 0 is a valid age
         return jsonify({"error": "Age is required"}), 400

    try:
        age = int(age_str)
        if not (0 <= age <= 18): # Assuming a reasonable age range for a child
             return jsonify({"error": "Age must be an integer between 0 and 18"}), 400
    except ValueError:
        return jsonify({"error": "Age must be a valid integer"}), 400

    try:
        # Verify parent exists (though token_required should handle this if parent is deleted after token issued)
        parent = Parent.query.get(current_parent_id)
        if not parent:
             return jsonify({"error": "Parent not found"}), 404 # Should not happen if token is valid

        new_child = Child(parent_id=current_parent_id, nickname=nickname.strip(), age=age)
        db.session.add(new_child)
        db.session.commit()
        return jsonify(new_child.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error adding child: {e}")
        return jsonify({"error": "An internal server error occurred while adding child"}), 500

@children_bp.route('', methods=['GET'])
@token_required
def get_children(current_parent_id):
    try:
        parent = Parent.query.get(current_parent_id)
        if not parent:
            return jsonify({"error": "Parent not found"}), 404 # Should not happen

        children = Child.query.filter_by(parent_id=current_parent_id).all()
        return jsonify([child.to_dict() for child in children]), 200
    except Exception as e:
        current_app.logger.error(f"Error fetching children: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500

@children_bp.route('/<int:child_id>', methods=['PUT'])
@token_required
def update_child(current_parent_id, child_id):
    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid JSON input"}), 400

    try:
        child = Child.query.get(child_id)
        if not child:
            return jsonify({"error": "Child not found"}), 404
        
        if child.parent_id != current_parent_id:
            # This check is crucial for authorization
            return jsonify({"error": "Unauthorized to update this child's information"}), 403

        if 'nickname' in data:
            nickname = data.get('nickname')
            if not nickname or not isinstance(nickname, str) or len(nickname.strip()) == 0:
                return jsonify({"error": "Nickname must be a non-empty string"}), 400
            child.nickname = nickname.strip()
        
        if 'age' in data:
            age_str = data.get('age')
            if age_str is None:
                 return jsonify({"error": "Age cannot be null if provided"}), 400
            try:
                age = int(age_str)
                if not (0 <= age <= 18):
                    return jsonify({"error": "Age must be an integer between 0 and 18"}), 400
                child.age = age
            except ValueError:
                return jsonify({"error": "Age must be a valid integer"}), 400

        db.session.commit()
        return jsonify(child.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error updating child {child_id}: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500

@children_bp.route('/<int:child_id>', methods=['DELETE'])
@token_required
def delete_child(current_parent_id, child_id):
    try:
        child = Child.query.get(child_id)
        if not child:
            return jsonify({"error": "Child not found"}), 404
        
        if child.parent_id != current_parent_id:
            # Crucial authorization check
            return jsonify({"error": "Unauthorized to delete this child"}), 403

        db.session.delete(child)
        db.session.commit()
        return jsonify({"message": "Child deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error deleting child {child_id}: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500
