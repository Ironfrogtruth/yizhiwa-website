from flask import Blueprint, request, jsonify, current_app
from datetime import datetime, date as py_date, timedelta

from ..models import db, Parent, WabusiTranslationRequest, WabusiDailyUsage, UserSubscriptionWabusi, WabusiChildAgeGroup
from ..utils import token_required

wabusi_bp = Blueprint('wabusi_bp', __name__)

MAX_FREE_REQUESTS_UNDER_70_CHARS_PER_DAY = 3
CHAR_LIMIT_FOR_FREE_TIER = 70

@wabusi_bp.route('/translate', methods=['POST'])
@token_required
def translate_text(current_parent_id):
    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid JSON input"}), 400

    original_text = data.get('original_text')
    child_age_group_str = data.get('child_age_group')

    if not original_text or not isinstance(original_text, str) or len(original_text.strip()) == 0:
        return jsonify({"error": "'original_text' is required and must be a non-empty string"}), 400
    if not child_age_group_str:
        return jsonify({"error": "Missing 'child_age_group'"}), 400
    
    try:
        child_age_group = WabusiChildAgeGroup(child_age_group_str)
    except ValueError:
        return jsonify({"error": f"Invalid 'child_age_group'. Must be one of: {[e.value for e in WabusiChildAgeGroup]}"}), 400

    char_count = len(original_text)
    is_free_tier_used_for_this_request = False

    # Check subscription status first
    subscription = UserSubscriptionWabusi.query.filter_by(parent_id=current_parent_id).first()
    is_subscribed = subscription and subscription.is_active and \
                    (subscription.expires_at is None or subscription.expires_at > datetime.utcnow())

    usage_updated = False
    if char_count <= CHAR_LIMIT_FOR_FREE_TIER:
        if not is_subscribed:
            today = py_date.today()
            daily_usage = WabusiDailyUsage.query.filter_by(parent_id=current_parent_id, date=today).first()
            if not daily_usage:
                daily_usage = WabusiDailyUsage(parent_id=current_parent_id, date=today, free_requests_under_70_chars_today=0)
                db.session.add(daily_usage)
            
            if daily_usage.free_requests_under_70_chars_today >= MAX_FREE_REQUESTS_UNDER_70_CHARS_PER_DAY:
                return jsonify({"error": f"今日{CHAR_LIMIT_FOR_FREE_TIER}字内免费翻译次数已用完。如需继续使用，请订阅。"}), 403 # Forbidden
            
            daily_usage.free_requests_under_70_chars_today += 1
            is_free_tier_used_for_this_request = True
            usage_updated = True
    else: # char_count > CHAR_LIMIT_FOR_FREE_TIER
        if not is_subscribed:
            return jsonify({"error": f"超过{CHAR_LIMIT_FOR_FREE_TIER}字的翻译需订阅后使用。"}), 403 # Forbidden
        is_free_tier_used_for_this_request = False # Not using free tier if over limit, even if subscribed

    # Simulate AI Translation
    translation_prefix_map = {
        WabusiChildAgeGroup.TODDLER: "宝贝乖乖，听妈妈说",
        WabusiChildAgeGroup.EARLY_CHILDHOOD: "小朋友，你知道吗",
        WabusiChildAgeGroup.PREADOLESCENT: "孩子，我们来聊聊"
    }
    prefix = translation_prefix_map.get(child_age_group, "温馨提示")
    translated_text = f"[{prefix}风格模拟]: {original_text} (娃布斯转换)"

    try:
        new_request = WabusiTranslationRequest(
            parent_id=current_parent_id,
            child_age_group=child_age_group,
            original_text=original_text,
            translated_text=translated_text,
            char_count=char_count,
            is_free_tier_used=is_free_tier_used_for_this_request
        )
        db.session.add(new_request)
        
        # Commit daily_usage if it was modified, along with the new request
        db.session.commit() 

        return jsonify({
            "translated_text": translated_text,
            "char_count": char_count,
            "is_free_tier_used": is_free_tier_used_for_this_request
        }), 200
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error processing Wabusi translation: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500

@wabusi_bp.route('/usage_status', methods=['GET'])
@token_required
def get_wabusi_usage_status(current_parent_id):
    subscription = UserSubscriptionWabusi.query.filter_by(parent_id=current_parent_id).first()
    is_subscribed = subscription and subscription.is_active and \
                    (subscription.expires_at is None or subscription.expires_at > datetime.utcnow())
    
    requests_today_under_limit = 0
    if not is_subscribed: # Only count free requests if not subscribed
        today = py_date.today()
        daily_usage = WabusiDailyUsage.query.filter_by(parent_id=current_parent_id, date=today).first()
        if daily_usage:
            requests_today_under_limit = daily_usage.free_requests_under_70_chars_today
            
    remaining_free_requests = MAX_FREE_REQUESTS_UNDER_70_CHARS_PER_DAY - requests_today_under_limit
    
    return jsonify({
        "is_subscribed": is_subscribed,
        "subscription_expires_at": subscription.expires_at.isoformat() if is_subscribed and subscription.expires_at else None,
        "free_requests_today_under_70_chars": max(0, remaining_free_requests), # Ensure not negative
        "max_free_requests_under_70_chars_per_day": MAX_FREE_REQUESTS_UNDER_70_CHARS_PER_DAY,
        "char_limit_for_free_tier": CHAR_LIMIT_FOR_FREE_TIER
    }), 200

@wabusi_bp.route('/subscribe', methods=['POST'])
@token_required
def subscribe_to_wabusi(current_parent_id):
    # This is a mock subscription endpoint
    subscription = UserSubscriptionWabusi.query.filter_by(parent_id=current_parent_id).first()
    if not subscription:
        subscription = UserSubscriptionWabusi(parent_id=current_parent_id)
        db.session.add(subscription)
    
    subscription.is_active = True
    subscription.subscribed_at = datetime.utcnow()
    subscription.expires_at = datetime.utcnow() + timedelta(days=30) # Mock: 30-day subscription

    try:
        db.session.commit()
        return jsonify({
            "message": "成功订阅娃布斯智能翻译服务30天!",
            "subscription_status": subscription.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error subscribing parent {current_parent_id} to Wabusi: {e}")
        return jsonify({"error": "An internal server error occurred during subscription"}), 500

@wabusi_bp.route('/history', methods=['GET'])
@token_required
def get_wabusi_history(current_parent_id):
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)

    try:
        history_pagination = WabusiTranslationRequest.query.filter_by(parent_id=current_parent_id)\
            .order_by(WabusiTranslationRequest.created_at.desc())\
            .paginate(page=page, per_page=per_page, error_out=False)
        
        history_items = history_pagination.items
        
        return jsonify({
            "history": [item.to_dict() for item in history_items],
            "total": history_pagination.total,
            "pages": history_pagination.pages,
            "current_page": history_pagination.page
        }), 200
    except Exception as e:
        current_app.logger.error(f"Error fetching Wabusi translation history for parent {current_parent_id}: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500
