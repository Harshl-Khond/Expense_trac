import random
import datetime
from sqlalchemy.orm import Session
from app.models.otp import EmailOTP
from app.core.email_service import send_otp_email

def generate_otp(db: Session, email: str, purpose: str) -> str:
    # 6-digit numeric OTP
    otp = f"{random.randint(100000, 999999)}"
    minutes = 1440 if purpose == "ACCOUNT_ACTIVATION" else 10
    expires_at = datetime.datetime.utcnow() + datetime.timedelta(minutes=minutes)
    
    # Invalidate older active OTPs for the same purpose
    db.query(EmailOTP).filter(
        EmailOTP.email == email,
        EmailOTP.purpose == purpose,
        EmailOTP.verified == False
    ).update({"verified": True}) # mark them as verified to invalidate
    db.commit()

    db_otp = EmailOTP(
        email=email,
        otp=otp,
        purpose=purpose,
        expires_at=expires_at,
        verified=False
    )
    db.add(db_otp)
    db.commit()
    db.refresh(db_otp)
    
    # Send email
    send_otp_email(email, otp, purpose)
    
    return otp

def verify_otp(db: Session, email: str, otp: str, purpose: str) -> bool:
    now = datetime.datetime.utcnow()
    db_otp = db.query(EmailOTP).filter(
        EmailOTP.email == email,
        EmailOTP.otp == otp,
        EmailOTP.purpose == purpose,
        EmailOTP.expires_at > now,
        EmailOTP.verified == False
    ).first()
    
    if db_otp:
        db_otp.verified = True
        db.commit()
        return True
    
    return False
