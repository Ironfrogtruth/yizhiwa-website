import os
from dotenv import load_dotenv

load_dotenv() # Load environment variables from .env file

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'your-secret-key' # CHANGE THIS!
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or \
        'sqlite:///./frog_universe.db' # Example for SQLite
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # WeChat API credentials (replace with your actual credentials)
    WECHAT_APPID = os.environ.get('WECHAT_APPID') or 'YOUR_WECHAT_APPID'
    WECHAT_APPSECRET = os.environ.get('WECHAT_APPSECRET') or 'YOUR_WECHAT_APPSECRET'

    # JWT Settings
    JWT_EXPIRATION_DAYS = 7

    # Add other configurations as needed
    # For example, for different environments:
    # class DevelopmentConfig(Config):
    #     DEBUG = True
    #     SQLALCHEMY_DATABASE_URI = 'sqlite:///./dev.db'
    #
    # class ProductionConfig(Config):
    #     DEBUG = False
    #     # Use a more robust database for production
    #     SQLALCHEMY_DATABASE_URI = os.environ.get('PRODUCTION_DATABASE_URL')
    #
    # config_by_name = dict(
    #     dev=DevelopmentConfig,
    #     prod=ProductionConfig
    # )
