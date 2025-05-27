# Utility functions, e.g., for JWT token generation/validation
import jwt
from datetime import datetime, timedelta
from functools import wraps
from flask import request, jsonify, current_app

def generate_jwt(payload): # Renamed to generate_jwt and accept full payload
    """Generates JWT token."""
    payload['exp'] = datetime.utcnow() + timedelta(days=current_app.config.get('JWT_EXPIRATION_DAYS', 7))
    payload['iat'] = datetime.utcnow()
    
    return jwt.encode(
        payload,
        current_app.config.get('SECRET_KEY'),
        algorithm='HS256'
    )

def verify_jwt(token): # Renamed to verify_jwt
    """Verifies JWT token."""
    try:
        payload = jwt.decode(token, current_app.config.get('SECRET_KEY'), algorithms=['HS256'])
        return payload
    except jwt.ExpiredSignatureError:
        current_app.logger.warning("Expired JWT token.")
        return None # Signature has expired
    except jwt.InvalidTokenError:
        current_app.logger.warning("Invalid JWT token.")
        return None # Invalid token
    except Exception as e:
        current_app.logger.error(f"JWT verification error: {e}")
        return None # Other errors

# Decorator for JWT required
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(" ")[1]

        if not token:
            return jsonify({'message': 'Token is missing!'}), 401

        payload = verify_jwt(token)
        if payload is None or 'user_id' not in payload:
            return jsonify({'message': 'Token is invalid or expired!'}), 401
        
        # Make payload available to the decorated function if needed
        # For example, by adding it to flask.g
        # from flask import g
        # g.current_user_payload = payload
        
        # Or pass user_id directly
        return f(payload['user_id'], *args, **kwargs)
    return decorated
