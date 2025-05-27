from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.dialects.mysql import TEXT as MySQL_TEXT 
from sqlalchemy import Text, Date # Generic TEXT type and Date type
from datetime import datetime, date as py_date # Python's date for default values
import enum
import json # For JSON content in questions

db = SQLAlchemy()

class Parent(db.Model):
    __tablename__ = 'parents'
    id = db.Column(db.Integer, primary_key=True)
    open_id = db.Column(db.String(128), unique=True, nullable=False)
    nickname = db.Column(db.String(100), nullable=True)
    avatar_url = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    children = db.relationship('Child', backref='parent', lazy=True, cascade="all, delete-orphan")
    habit_entries = db.relationship('HabitEntry', backref='parent', lazy=True)
    user_points = db.relationship('UserPoints', backref='parent', uselist=False, lazy=True, cascade="all, delete-orphan")
    user_badges = db.relationship('UserBadge', backref='parent', lazy=True, cascade="all, delete-orphan")
    drawing_submissions = db.relationship('DrawingSubmission', backref='parent', lazy=True)
    waerwen_game_sessions = db.relationship('WaerwenGameSession', backref='parent', lazy=True)
    waerwen_daily_usages = db.relationship('WaerwenDailyUsage', backref='parent', lazy=True)
    waerwen_subscription = db.relationship('UserSubscriptionWaerwen', backref='parent', uselist=False, lazy=True, cascade="all, delete-orphan")
    # Wabusi relationships
    wabusi_translation_requests = db.relationship('WabusiTranslationRequest', backref='parent', lazy=True)
    wabusi_daily_usages = db.relationship('WabusiDailyUsage', backref='parent', lazy=True) # Changed from backref='parent' to avoid conflict if Parent has many daily usages
    wabusi_subscription = db.relationship('UserSubscriptionWabusi', backref='parent', uselist=False, lazy=True, cascade="all, delete-orphan")


    def __repr__(self): return f'<Parent {self.id} {self.nickname}>'
    def to_dict(self):
        return {'id': self.id, 'open_id': self.open_id, 'nickname': self.nickname, 
                'avatar_url': self.avatar_url, 'created_at': self.created_at.isoformat(), 
                'updated_at': self.updated_at.isoformat()}

class Child(db.Model):
    __tablename__ = 'children'
    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), nullable=False)
    nickname = db.Column(db.String(100), nullable=False)
    age = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    drawing_submissions = db.relationship('DrawingSubmission', backref='child', lazy=True)
    def __repr__(self): return f'<Child {self.id} {self.nickname}>'
    def to_dict(self):
        return {'id': self.id, 'parent_id': self.parent_id, 'nickname': self.nickname, 
                'age': self.age, 'created_at': self.created_at.isoformat(), 
                'updated_at': self.updated_at.isoformat()}

class Habit(db.Model):
    __tablename__ = 'habits'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), unique=True, nullable=False)
    description = db.Column(db.String(500), nullable=True)
    points_reward = db.Column(db.Integer, nullable=False, default=0)
    badge_id = db.Column(db.Integer, nullable=True)
    habit_entries = db.relationship('HabitEntry', backref='habit', lazy=True)
    def __repr__(self): return f'<Habit {self.id} {self.name}>'
    def to_dict(self):
        return {'id': self.id, 'name': self.name, 'description': self.description, 
                'points_reward': self.points_reward, 'badge_id': self.badge_id}

class HabitEntryStatus(enum.Enum):
    PENDING_VERIFICATION = 'pending_verification'
    VERIFIED = 'verified'
    REJECTED = 'rejected'

class HabitEntry(db.Model):
    __tablename__ = 'habit_entries'
    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), nullable=False)
    habit_id = db.Column(db.Integer, db.ForeignKey('habits.id'), nullable=False)
    photo_url = db.Column(db.String(255), nullable=False)
    status = db.Column(db.Enum(HabitEntryStatus), default=HabitEntryStatus.PENDING_VERIFICATION, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    verified_at = db.Column(db.DateTime, nullable=True)
    def __repr__(self): return f'<HabitEntry {self.id} P{self.parent_id} H{self.habit_id}>'
    def to_dict(self, include_habit_name=False):
        data = {'id': self.id, 'parent_id': self.parent_id, 'habit_id': self.habit_id, 
                'photo_url': self.photo_url, 'status': self.status.value if self.status else None, 
                'created_at': self.created_at.isoformat(), 'verified_at': self.verified_at.isoformat() if self.verified_at else None}
        if include_habit_name and self.habit: data['habit_name'] = self.habit.name
        return data

class UserPoints(db.Model):
    __tablename__ = 'user_points'
    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), unique=True, nullable=False)
    total_points = db.Column(db.Integer, default=0, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    def __repr__(self): return f'<UserPoints P{self.parent_id} Pts{self.total_points}>'
    def to_dict(self):
        return {'id': self.id, 'parent_id': self.parent_id, 'total_points': self.total_points, 'updated_at': self.updated_at.isoformat()}

class UserBadge(db.Model):
    __tablename__ = 'user_badges'
    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), nullable=False)
    badge_id = db.Column(db.Integer, nullable=False) 
    awarded_at = db.Column(db.DateTime, default=datetime.utcnow)
    def __repr__(self): return f'<UserBadge P{self.parent_id} B{self.badge_id}>'
    def to_dict(self):
        return {'id': self.id, 'parent_id': self.parent_id, 'badge_id': self.badge_id, 'awarded_at': self.awarded_at.isoformat()}

class DrawingAIAnalysisStatus(enum.Enum):
    PENDING = 'pending'
    PROCESSING = 'processing'
    COMPLETED = 'completed'
    FAILED = 'failed'

class DrawingSubmission(db.Model):
    __tablename__ = 'drawing_submissions'
    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), nullable=False)
    child_id = db.Column(db.Integer, db.ForeignKey('children.id'), nullable=True)
    image_url = db.Column(db.String(255), nullable=False)
    ai_analysis_status = db.Column(db.Enum(DrawingAIAnalysisStatus), default=DrawingAIAnalysisStatus.PENDING, nullable=False)
    raw_ai_response = db.Column(db.JSON, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    analysis_report = db.relationship('DrawingAnalysisReport', backref='submission', uselist=False, lazy=True, cascade="all, delete-orphan")
    def __repr__(self): return f'<DrawingSubmission {self.id} P{self.parent_id} S{self.ai_analysis_status.value}>'
    def to_dict(self, include_report=False):
        data = {'id': self.id, 'parent_id': self.parent_id, 'child_id': self.child_id, 
                'image_url': self.image_url, 'ai_analysis_status': self.ai_analysis_status.value, 
                'created_at': self.created_at.isoformat(), 'updated_at': self.updated_at.isoformat()}
        if include_report and self.analysis_report: data['analysis_report'] = self.analysis_report.to_dict()
        return data

class DrawingAnalysisReport(db.Model):
    __tablename__ = 'drawing_analysis_reports'
    id = db.Column(db.Integer, primary_key=True)
    submission_id = db.Column(db.Integer, db.ForeignKey('drawing_submissions.id'), unique=True, nullable=False)
    emotional_summary = db.Column(Text, nullable=True)
    personality_traits = db.Column(Text, nullable=True)
    creative_aspects = db.Column(Text, nullable=True)
    improvement_suggestions = db.Column(Text, nullable=True)
    generated_at = db.Column(db.DateTime, default=datetime.utcnow)
    recommended_products_association = db.relationship('ReportProductRecommendation', backref='report', lazy=True, cascade="all, delete-orphan")
    def __repr__(self): return f'<DrawingAnalysisReport {self.id} Sub{self.submission_id}>'
    def to_dict(self, include_recommendations=False):
        data = {'id': self.id, 'submission_id': self.submission_id, 'emotional_summary': self.emotional_summary,
                'personality_traits': self.personality_traits, 'creative_aspects': self.creative_aspects,
                'improvement_suggestions': self.improvement_suggestions, 'generated_at': self.generated_at.isoformat()}
        if include_recommendations:
            data['recommendations'] = [rec.to_dict(include_product_details=True) for rec in self.recommended_products_association]
        return data

class RecommendedProduct(db.Model):
    __tablename__ = 'recommended_products'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    description = db.Column(Text, nullable=True)
    base_price = db.Column(db.Numeric(10, 2), nullable=False)
    design_area_preview_image = db.Column(db.String(255), nullable=True)
    category = db.Column(db.String(50), nullable=True)
    recommendations = db.relationship('ReportProductRecommendation', backref='product', lazy=True)
    def __repr__(self): return f'<RecommendedProduct {self.id} {self.name}>'
    def to_dict(self):
        return {'id': self.id, 'name': self.name, 'description': self.description, 
                'base_price': str(self.base_price), 'design_area_preview_image': self.design_area_preview_image, 
                'category': self.category}

class ReportProductRecommendation(db.Model):
    __tablename__ = 'report_product_recommendations'
    id = db.Column(db.Integer, primary_key=True)
    report_id = db.Column(db.Integer, db.ForeignKey('drawing_analysis_reports.id'), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('recommended_products.id'), nullable=False)
    customized_image_url = db.Column(db.String(255), nullable=True)
    __table_args__ = (db.UniqueConstraint('report_id', 'product_id', name='_report_product_uc'),)
    def __repr__(self): return f'<ReportProductRecommendation R{self.report_id} P{self.product_id}>'
    def to_dict(self, include_product_details=False):
        data = {'id': self.id, 'report_id': self.report_id, 'product_id': self.product_id, 
                'customized_image_url': self.customized_image_url}
        if include_product_details and self.product: data['product_details'] = self.product.to_dict()
        return data

class WaerwenAgeTier(enum.Enum):
    LOW = 'low'     # 3-6岁
    MID = 'mid'     # 7-9岁
    HIGH = 'high'   # 10-12岁

class WaerwenQuestionType(enum.Enum):
    MEMORY_PHRASE = 'memory_phrase'
    FILL_BLANK = 'fill_blank'
    HISTORY_FACT = 'history_fact'
    POEM_RIDDLE = 'poem_riddle'
    IDIOM_EXPLANATION = 'idiom_explanation'

class WaerwenQuestion(db.Model):
    __tablename__ = 'waerwen_questions'
    id = db.Column(db.Integer, primary_key=True)
    age_tier = db.Column(db.Enum(WaerwenAgeTier), nullable=False)
    question_type = db.Column(db.Enum(WaerwenQuestionType), nullable=False)
    content = db.Column(db.JSON, nullable=False)
    difficulty = db.Column(db.Integer, nullable=True)
    def __repr__(self): return f'<WaerwenQuestion {self.id} T:{self.age_tier.value} Tp:{self.question_type.value}>'
    def to_dict(self, include_answer=False):
        data = {'id': self.id, 'age_tier': self.age_tier.value, 'question_type': self.question_type.value, 'difficulty': self.difficulty}
        content_for_client = {}
        if self.question_type == WaerwenQuestionType.MEMORY_PHRASE: content_for_client['phrase_to_remember'] = self.content.get('phrase')
        elif self.question_type == WaerwenQuestionType.FILL_BLANK: content_for_client['sentence_template'] = self.content.get('sentence_template')
        elif self.question_type in [WaerwenQuestionType.HISTORY_FACT, WaerwenQuestionType.POEM_RIDDLE, WaerwenQuestionType.IDIOM_EXPLANATION]:
            content_for_client['question'] = self.content.get('question')
            if 'options' in self.content: content_for_client['options'] = self.content.get('options')
            if self.question_type == WaerwenQuestionType.POEM_RIDDLE and 'riddle' in self.content: content_for_client['riddle'] = self.content.get('riddle')
            if self.question_type == WaerwenQuestionType.IDIOM_EXPLANATION and 'idiom' in self.content: content_for_client['idiom'] = self.content.get('idiom')
        data['content'] = content_for_client
        if include_answer: 
            data['answer'] = self.content.get('answer')
            if self.question_type == WaerwenQuestionType.FILL_BLANK: data['correct_keywords'] = self.content.get('correct_keywords')
        return data

class WaerwenGameSession(db.Model):
    __tablename__ = 'waerwen_game_sessions'
    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), nullable=False)
    age_tier_played = db.Column(db.Enum(WaerwenAgeTier), nullable=False)
    score = db.Column(db.Integer, default=0)
    time_taken_seconds = db.Column(db.Integer, default=0)
    questions_details = db.Column(db.JSON, nullable=True) 
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime, nullable=True)
    def __repr__(self): return f'<WaerwenGameSession {self.id} P{self.parent_id} Score {self.score}>'
    def to_dict(self):
        return {'id': self.id, 'parent_id': self.parent_id, 'age_tier_played': self.age_tier_played.value, 
                'score': self.score, 'time_taken_seconds': self.time_taken_seconds, 
                'questions_details': self.questions_details, 'started_at': self.started_at.isoformat(), 
                'completed_at': self.completed_at.isoformat() if self.completed_at else None}

class WaerwenDailyUsage(db.Model):
    __tablename__ = 'waerwen_daily_usages'
    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), nullable=False)
    date = db.Column(Date, default=lambda: py_date.today(), nullable=False)
    usage_count = db.Column(db.Integer, default=0, nullable=False)
    __table_args__ = (db.UniqueConstraint('parent_id', 'date', name='_waerwen_parent_date_uc'),) # Renamed constraint
    def __repr__(self): return f'<WaerwenDailyUsage P{self.parent_id} D{self.date} C{self.usage_count}>'

class UserSubscriptionWaerwen(db.Model):
    __tablename__ = 'user_subscriptions_waerwen'
    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), unique=True, nullable=False)
    is_active = db.Column(db.Boolean, default=False, nullable=False)
    expires_at = db.Column(db.DateTime, nullable=True)
    subscribed_at = db.Column(db.DateTime, nullable=True)
    def __repr__(self): return f'<UserSubscriptionWaerwen P{self.parent_id} A:{self.is_active}>'
    def to_dict(self):
        return {'parent_id': self.parent_id, 'is_active': self.is_active, 
                'expires_at': self.expires_at.isoformat() if self.expires_at else None, 
                'subscribed_at': self.subscribed_at.isoformat() if self.subscribed_at else None}

# New Models for Wabusi - Smart Translation ("娃布斯 - 智能翻译")

class WabusiChildAgeGroup(enum.Enum):
    TODDLER = 'toddler'             # 3-5岁
    EARLY_CHILDHOOD = 'early_childhood' # 6-8岁
    PREADOLESCENT = 'preadolescent'     # 9-12岁

class WabusiTranslationRequest(db.Model):
    __tablename__ = 'wabusi_translation_requests'

    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), nullable=False)
    child_age_group = db.Column(db.Enum(WabusiChildAgeGroup), nullable=False)
    original_text = db.Column(Text, nullable=False)
    translated_text = db.Column(Text, nullable=True) # Nullable if AI fails or not yet processed
    char_count = db.Column(db.Integer, nullable=False)
    is_free_tier_used = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f'<WabusiTranslationRequest {self.id} Parent {self.parent_id} Chars {self.char_count}>'

    def to_dict(self):
        return {
            'id': self.id,
            'parent_id': self.parent_id,
            'child_age_group': self.child_age_group.value,
            'original_text': self.original_text,
            'translated_text': self.translated_text,
            'char_count': self.char_count,
            'is_free_tier_used': self.is_free_tier_used,
            'created_at': self.created_at.isoformat()
        }

class WabusiDailyUsage(db.Model):
    __tablename__ = 'wabusi_daily_usages'

    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), nullable=False)
    date = db.Column(Date, default=lambda: py_date.today(), nullable=False)
    # Using free_requests_under_70_chars_today as decided
    free_requests_under_70_chars_today = db.Column(db.Integer, default=0, nullable=False)

    __table_args__ = (db.UniqueConstraint('parent_id', 'date', name='_wabusi_parent_date_uc'),)

    def __repr__(self):
        return f'<WabusiDailyUsage Parent {self.parent_id} Date {self.date} FreeReq {self.free_requests_under_70_chars_today}>'

class UserSubscriptionWabusi(db.Model):
    __tablename__ = 'user_subscriptions_wabusi'

    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parents.id'), unique=True, nullable=False)
    is_active = db.Column(db.Boolean, default=False, nullable=False)
    expires_at = db.Column(db.DateTime, nullable=True)
    subscribed_at = db.Column(db.DateTime, nullable=True)

    def __repr__(self):
        return f'<UserSubscriptionWabusi Parent {self.parent_id} Active: {self.is_active}>'

    def to_dict(self):
        return {
            'parent_id': self.parent_id,
            'is_active': self.is_active,
            'expires_at': self.expires_at.isoformat() if self.expires_at else None,
            'subscribed_at': self.subscribed_at.isoformat() if self.subscribed_at else None
        }
