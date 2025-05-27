from flask import Flask
from .models import db
from .config import Config # Corrected import path

# Import blueprints
from .auth.routes import auth_bp
from .users.routes import users_bp
from .children.routes import children_bp
from .subscriptions.routes import subscriptions_bp
from .rewards.routes import rewards_bp
from .habits.routes import habits_bp 
from .drawings.routes import drawings_bp
from .waerwen.routes import waerwen_bp
from .wabusi.routes import wabusi_bp # Import the new Wabusi blueprint

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Initialize extensions
    db.init_app(app)
    # Note: Flask-Migrate is initialized in run.py to avoid circular dependencies
    # if it needs the app instance upon initialization with db.

    # Register blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(users_bp, url_prefix='/api/users')
    app.register_blueprint(children_bp, url_prefix='/api/children')
    app.register_blueprint(subscriptions_bp, url_prefix='/api/subscriptions')
    app.register_blueprint(rewards_bp, url_prefix='/api/rewards')
    app.register_blueprint(habits_bp, url_prefix='/api/habits') 
    app.register_blueprint(drawings_bp, url_prefix='/api/drawings')
    app.register_blueprint(waerwen_bp, url_prefix='/api/waerwen')
    app.register_blueprint(wabusi_bp, url_prefix='/api/wabusi') # Register the Wabusi blueprint

    return app
