from app import create_app, db
from app.models import (
    Parent, Child, Habit, HabitEntry, UserPoints, UserBadge, 
    DrawingSubmission, DrawingAnalysisReport, RecommendedProduct, ReportProductRecommendation,
    WaerwenQuestion, WaerwenGameSession, WaerwenDailyUsage, UserSubscriptionWaerwen, 
    WaerwenAgeTier, WaerwenQuestionType, # Waerwen Enums
    WabusiTranslationRequest, WabusiDailyUsage, UserSubscriptionWabusi, WabusiChildAgeGroup # Wabusi models & Enum
)
from flask_migrate import Migrate
import click 
import json
from datetime import timedelta # For subscription expiry

app = create_app()
migrate = Migrate(app, db)

@app.shell_context_processor
def make_shell_context():
    return {
        'db': db, 
        'Parent': Parent, 
        'Child': Child,
        'Habit': Habit,
        'HabitEntry': HabitEntry,
        'UserPoints': UserPoints,
        'UserBadge': UserBadge,
        'DrawingSubmission': DrawingSubmission,
        'DrawingAnalysisReport': DrawingAnalysisReport,
        'RecommendedProduct': RecommendedProduct,
        'ReportProductRecommendation': ReportProductRecommendation,
        'WaerwenQuestion': WaerwenQuestion,
        'WaerwenGameSession': WaerwenGameSession,
        'WaerwenDailyUsage': WaerwenDailyUsage,
        'UserSubscriptionWaerwen': UserSubscriptionWaerwen,
        'WabusiTranslationRequest': WabusiTranslationRequest,
        'WabusiDailyUsage': WabusiDailyUsage,
        'UserSubscriptionWabusi': UserSubscriptionWabusi
    }

@app.cli.command("seed-products")
def seed_products_command():
    """Seeds the database with initial recommended products."""
    products_data = [
        {"name": "定制T恤-儿童涂鸦款", "description": "让孩子的画作成为独一无二的T恤！采用优质纯棉面料，舒适透气。", "base_price": 88.00, "design_area_preview_image": "https://via.placeholder.com/300x300.png?text=T-Shirt+Preview", "category": "T-shirt"},
        {"name": "个性马克杯-印制宝贝大作", "description": "每天用宝贝的画作喝水，心情也会变得美美的！高温烤瓷，安全耐用。", "base_price": 48.00, "design_area_preview_image": "https://via.placeholder.com/300x300.png?text=Mug+Preview", "category": "Mug"},
        {"name": "创意手机壳-宝贝画作随身带", "description": "将孩子的创意装点您的手机，多款型号可选，轻薄防摔。", "base_price": 58.00, "design_area_preview_image": "https://via.placeholder.com/300x300.png?text=PhoneCase+Preview", "category": "PhoneCase"},
        {"name": "儿童画作帆布袋", "description": "环保帆布袋，印上孩子的作品，时尚又实用。", "base_price": 68.00, "design_area_preview_image": "https://via.placeholder.com/300x300.png?text=CanvasBag+Preview", "category": "Bag"}
    ]
    if RecommendedProduct.query.count() > 0:
        click.echo('RecommendedProduct table already seeded. Skipping.')
        return
    for prod_data in products_data:
        db.session.add(RecommendedProduct(**prod_data))
    try:
        db.session.commit()
        click.echo(f'Successfully seeded {len(products_data)} recommended products.')
    except Exception as e:
        db.session.rollback()
        click.echo(f'Error seeding products: {e}')

@app.cli.command("seed-waerwen-questions")
def seed_waerwen_questions_command():
    """Seeds WaerwenQuestion table with sample questions."""
    questions = [
        {"age_tier": WaerwenAgeTier.LOW, "question_type": WaerwenQuestionType.MEMORY_PHRASE, "content": json.dumps({"phrase": "小猫喜欢追毛线球。"}), "difficulty": 1},
        {"age_tier": WaerwenAgeTier.LOW, "question_type": WaerwenQuestionType.FILL_BLANK, "content": json.dumps({"sentence_template": "小鸭子在水里快乐地{}", "correct_keywords": ["游泳", "游动", "玩耍"]}), "difficulty": 2},
        {"age_tier": WaerwenAgeTier.MID, "question_type": WaerwenQuestionType.HISTORY_FACT, "content": json.dumps({"question": "中国古代四大发明中，哪一个用来指引方向？", "options": ["造纸术", "印刷术", "火药", "指南针"], "answer": "指南针"}), "difficulty": 2},
        {"age_tier": WaerwenAgeTier.HIGH, "question_type": WaerwenQuestionType.POEM_RIDDLE, "content": json.dumps({"question": "“人生自古谁无死，留取丹心照汗青”是谁的诗句？", "options": ["文天祥", "岳飞", "辛弃疾"], "answer": "文天祥"}), "difficulty": 3},
    ] # Shortened for brevity in this example
    if WaerwenQuestion.query.count() > 0:
        click.echo('WaerwenQuestion table already seeded. Skipping.')
        return
    for q_data in questions:
        db.session.add(WaerwenQuestion(**q_data))
    try:
        db.session.commit()
        click.echo(f'Successfully seeded {len(questions)} Waerwen questions.')
    except Exception as e:
        db.session.rollback()
        click.echo(f'Error seeding Waerwen questions: {e}')

if __name__ == '__main__':
    app.run(debug=True) # Set debug=False for production
