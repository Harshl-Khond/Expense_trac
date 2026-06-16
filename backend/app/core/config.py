import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "Enterprise Expense Tracker"
    
    # Database Settings
    DATABASE_URL: str = "sqlite:///./expense_tracker.db"
    
    # Security Settings
    SECRET_KEY: str = "supersecret_password_key_for_hashing_dont_use_in_prod"
    JWT_SECRET: str = "supersecret_jwt_key_for_signing_tokens_dont_use_in_prod"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # SMTP / OTP Settings
    SMTP_SERVER: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_EMAIL: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    
    # Razorpay Settings
    RAZORPAY_KEY_ID: Optional[str] = None
    RAZORPAY_KEY_SECRET: Optional[str] = None
    RAZORPAY_ACCOUNT_NUMBER: Optional[str] = None
    
    # Frontend URL for CORS
    FRONTEND_URL: str = "http://localhost:5173"
    
    # Upload Settings
    UPLOAD_DIR: str = "uploads"

    # Default Admin Credentials
    ADMIN_EMAIL: str = "admin@company.com"
    ADMIN_PASSWORD: str = "AdminPassword123!"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()

# Ensure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
