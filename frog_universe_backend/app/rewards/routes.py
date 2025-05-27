from flask import Blueprint, jsonify

rewards_bp = Blueprint('rewards_bp', __name__)

@rewards_bp.route('/points', methods=['GET'])
def get_points():
    # TODO: Implement token validation
    # Placeholder for user points
    return jsonify({"user_id": 1, "points": 1000})

@rewards_bp.route('/badges', methods=['GET'])
def get_badges():
    # TODO: Implement token validation
    # Placeholder for user badges
    mock_badges = [
        {"id": 1, "name": "Early Bird", "description": "Completed 1st task"},
        {"id": 2, "name": "Super Learner", "description": "Completed 10 tasks"}
    ]
    return jsonify(mock_badges)

@rewards_bp.route('/leaderboard', methods=['GET'])
def get_leaderboard():
    # Placeholder for leaderboard
    mock_leaderboard = [
        {"user_id": 1, "nickname": "Mock User 1", "points": 1500},
        {"user_id": 2, "nickname": "Mock User 2", "points": 1200},
        {"user_id": 3, "nickname": "Mock User 3", "points": 1100},
    ]
    return jsonify(mock_leaderboard)
