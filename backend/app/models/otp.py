import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from app.core.database import Base

class EmailOTP(Base):
    __tablename__ = "email_otps"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, index=True, nullable=False)
    otp = Column(String, nullable=False)
    purpose = Column(String, nullable=False) # REGISTRATION, LOGIN, FORGOT_PASSWORD
    expires_at = Column(DateTime, nullable=False)
    verified = Column(Boolean, default=False)
