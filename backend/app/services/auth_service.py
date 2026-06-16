from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.user import User
from app.schemas.auth import RegisterRequest
from app.core.security import get_password_hash, verify_password
from app.services import otp_service, audit_service

def get_user_by_email(db: Session, email: str) -> User:
    return db.query(User).filter(User.email == email).first()

def register_user(db: Session, req: RegisterRequest) -> User:
    existing_user = get_user_by_email(db, req.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    hashed_pwd = get_password_hash(req.password)
    user = User(
        full_name=req.full_name,
        email=req.email,
        password_hash=hashed_pwd,
        role="EMPLOYEE", # Public registration always yields EMPLOYEE
        status="PENDING", # Public registration is pending admin approval
        is_active=True,
        is_verified=False
    )
    
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Generate Activation OTP
    otp_service.generate_otp(db, user.email, "REGISTRATION")
    audit_service.log_action(db, user.id, "USER_REGISTERED", "AUTH")
    return user

def verify_registration(db: Session, email: str, otp: str) -> User:
    is_valid = otp_service.verify_otp(db, email, otp, "REGISTRATION")
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired registration OTP"
        )
    
    user = get_user_by_email(db, email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    user.is_verified = True
    db.commit()
    db.refresh(user)
    
    audit_service.log_action(db, user.id, "USER_REGISTRATION_VERIFIED", "AUTH")
    return user

def authenticate_user(db: Session, email: str, password: str) -> User:
    import datetime
    user = get_user_by_email(db, email)
    if not user:
        return None
    
    if user.is_locked or (hasattr(user, "status") and user.status == "LOCKED"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is locked due to multiple failed login attempts. Please contact Admin."
        )

    if hasattr(user, "status"):
        if user.status == "PENDING":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Login blocked. Your registration request is pending Admin approval."
            )
        if user.status == "REJECTED":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Login blocked. Your registration request has been rejected."
            )

    if not verify_password(password, user.password_hash):
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= 5:
            user.is_locked = True
            user.status = "LOCKED"
            db.commit()
            audit_service.log_action(db, user.id, "USER_LOCKED_OUT", "AUTH")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account has been locked due to 5 failed login attempts. Please contact Admin."
            )
        db.commit()
        return None
        
    if not user.is_verified:
        # User registered but never verified OTP
        # Resend OTP and raise error
        otp_service.generate_otp(db, user.email, "REGISTRATION")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account email not verified. A new OTP has been sent to your email."
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account has been deactivated"
        )
        
    # Successful login: reset failed login attempts and update last login
    user.failed_login_attempts = 0
    user.last_login = datetime.datetime.utcnow()
    db.commit()
        
    return user

def send_login_otp(db: Session, email: str):
    user = get_user_by_email(db, email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found with this email"
        )
    if user.is_locked or (hasattr(user, "status") and user.status == "LOCKED"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is locked. Please contact Admin."
        )
    if hasattr(user, "status"):
        if user.status == "PENDING":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Login blocked. Your registration request is pending Admin approval."
            )
        if user.status == "REJECTED":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Login blocked. Your registration request has been rejected."
            )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive"
        )
    
    otp_service.generate_otp(db, email, "LOGIN")
    audit_service.log_action(db, user.id, "OTP_LOGIN_REQUESTED", "AUTH")
    return True

def verify_login_otp(db: Session, email: str, otp: str) -> User:
    import datetime
    is_valid = otp_service.verify_otp(db, email, otp, "LOGIN")
    if not is_valid:
        return None
    
    user = get_user_by_email(db, email)
    if user and user.is_active:
        if user.is_locked or (hasattr(user, "status") and user.status == "LOCKED"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is locked. Please contact Admin."
            )
        if hasattr(user, "status"):
            if user.status == "PENDING":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Login blocked. Your registration request is pending Admin approval."
                )
            if user.status == "REJECTED":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Login blocked. Your registration request has been rejected."
                )
        # Ensure user is verified if they login via OTP
        if not user.is_verified:
            user.is_verified = True
        user.last_login = datetime.datetime.utcnow()
        db.commit()
        audit_service.log_action(db, user.id, "OTP_LOGIN_SUCCESS", "AUTH")
        return user
    return None

def request_password_reset(db: Session, email: str):
    user = get_user_by_email(db, email)
    if user:
        otp_service.generate_otp(db, email, "FORGOT_PASSWORD")
        audit_service.log_action(db, user.id, "PASSWORD_RESET_REQUESTED", "AUTH")
    return True

def reset_password(db: Session, email: str, otp: str, new_password: str) -> bool:
    is_valid = otp_service.verify_otp(db, email, otp, "FORGOT_PASSWORD")
    if not is_valid:
        is_valid = otp_service.verify_otp(db, email, otp, "ACCOUNT_ACTIVATION")
    if not is_valid:
        return False
    
    user = get_user_by_email(db, email)
    if not user:
        return False
    
    user.password_hash = get_password_hash(new_password)
    user.is_verified = True
    user.status = "ACTIVE"
    user.is_active = True
    db.commit()
    audit_service.log_action(db, user.id, "PASSWORD_RESET_SUCCESS", "AUTH")
    return True
