import requests
from flask import Blueprint, request, jsonify, current_app
from ..models import db, Parent
from ..utils import generate_jwt

auth_bp = Blueprint('auth_bp', __name__)

WECHAT_APP_ID = None
WECHAT_APP_SECRET = None

@auth_bp.before_app_first_request
def load_wechat_credentials():
    global WECHAT_APP_ID, WECHAT_APP_SECRET
    WECHAT_APP_ID = current_app.config.get('WECHAT_APPID')
    WECHAT_APP_SECRET = current_app.config.get('WECHAT_APPSECRET')
    if not WECHAT_APP_ID or not WECHAT_APP_SECRET or \
       WECHAT_APP_ID == 'YOUR_WECHAT_APPID' or WECHAT_APP_SECRET == 'YOUR_WECHAT_APPSECRET':
        current_app.logger.warning(
            "WeChat APPID or APPSECRET is not configured or using default placeholder values. "
            "The /api/auth/login endpoint will not function correctly."
        )


@auth_bp.route('/login', methods=['POST'])
def login():
    global WECHAT_APP_ID, WECHAT_APP_SECRET
    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid JSON input"}), 400

    code = data.get('code')
    nickname = data.get('nickname') # Optional
    avatar_url = data.get('avatarUrl') # Optional, note camelCase from frontend

    if not code:
        return jsonify({"error": "Missing 'code' in request body"}), 400
    
    if not WECHAT_APP_ID or not WECHAT_APP_SECRET or \
       WECHAT_APP_ID == 'YOUR_WECHAT_APPID' or WECHAT_APP_SECRET == 'YOUR_WECHAT_APPSECRET':
        current_app.logger.error("WeChat API credentials are not configured.")
        return jsonify({"error": "Server configuration error for WeChat login"}), 500

    # Step 1: Exchange code for openid and session_key
    wechat_api_url = "https://api.weixin.qq.com/sns/jscode2session"
    params = {
        "appid": WECHAT_APP_ID,
        "secret": WECHAT_APP_SECRET,
        "js_code": code,
        "grant_type": "authorization_code"
    }
    try:
        response = requests.get(wechat_api_url, params=params, timeout=5)
        response.raise_for_status()  # Raise an exception for HTTP errors (4xx or 5xx)
        res_data = response.json()
    except requests.exceptions.Timeout:
        current_app.logger.error("WeChat API request timed out.")
        return jsonify({"error": "WeChat API request timed out"}), 504
    except requests.exceptions.RequestException as e:
        current_app.logger.error(f"WeChat API request failed: {e}")
        return jsonify({"error": "Failed to communicate with WeChat API"}), 502
        
    if 'errcode' in res_data and res_data['errcode'] != 0:
        current_app.logger.error(f"WeChat API error: {res_data.get('errmsg', 'Unknown error')}")
        return jsonify({
            "error": "WeChat API error", 
            "details": res_data.get('errmsg', 'Unknown error'),
            "errcode": res_data.get('errcode')
        }), 400

    openid = res_data.get('openid')
    # session_key = res_data.get('session_key') # IMPORTANT: Do not return session_key to client

    if not openid:
        current_app.logger.error("OpenID not found in WeChat API response.")
        return jsonify({"error": "Failed to retrieve OpenID from WeChat"}), 500

    # Step 2: Database operations
    try:
        parent = Parent.query.filter_by(open_id=openid).first()

        if parent:
            # User exists, update if nickname/avatar_url provided
            if nickname is not None: # Allow empty string for nickname
                parent.nickname = nickname
            if avatar_url:
                parent.avatar_url = avatar_url
            db.session.commit()
            current_app.logger.info(f"Parent {parent.id} updated for openid {openid}")
        else:
            # User does not exist, create new parent
            parent = Parent(open_id=openid, nickname=nickname, avatar_url=avatar_url)
            db.session.add(parent)
            db.session.commit()
            current_app.logger.info(f"New Parent created with id {parent.id} for openid {openid}")
        
        # Step 3: Generate JWT
        token_payload = {
            'user_id': parent.id,
            'openid': openid # Including openid for potential server-side use, not strictly necessary for client
        }
        token = generate_jwt(token_payload)

        user_info = parent.to_dict()
        # Ensure open_id is not sent to client in user_info for security, if not needed
        user_info.pop('open_id', None) 

        return jsonify({
            "token": token,
            "user_info": user_info
        }), 200

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Database error during login/register: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500
