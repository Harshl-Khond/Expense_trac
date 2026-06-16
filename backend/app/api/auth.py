from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.auth import (
    RegisterRequest, LoginRequest, OTPRequest, OTPVerifyRequest, 
    TokenResponse, RefreshTokenRequest, ForgotPasswordRequest, ResetPasswordRequest
)
from app.services import auth_service
from app.core import jwt_handler

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    auth_service.register_user(db, req)
    return {"message": "Registration successful. An OTP has been sent to your email to verify your account."}

@router.post("/verify-registration")
def verify_registration(req: OTPVerifyRequest, db: Session = Depends(get_db)):
    user = auth_service.verify_registration(db, req.email, req.otp)
    
    if hasattr(user, "status") and user.status == "PENDING":
        return {
            "message": "Email verified successfully. Your account is pending admin approval.",
            "access_token": "",
            "refresh_token": "",
            "role": user.role,
            "full_name": user.full_name,
            "email": user.email,
            "pending_approval": True
        }
        
    # Generate token directly to automatically log them in
    access = jwt_handler.create_access_token({"sub": user.email, "role": user.role})
    refresh = jwt_handler.create_refresh_token({"sub": user.email, "role": user.role})
    return {
        "message": "Account activated successfully.",
        "access_token": access,
        "refresh_token": refresh,
        "role": user.role,
        "full_name": user.full_name,
        "email": user.email
    }

@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = auth_service.authenticate_user(db, req.email, req.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    access = jwt_handler.create_access_token({"sub": user.email, "role": user.role})
    refresh = jwt_handler.create_refresh_token({"sub": user.email, "role": user.role})
    return {
        "access_token": access,
        "refresh_token": refresh,
        "role": user.role,
        "full_name": user.full_name,
        "email": user.email
    }

@router.post("/login-otp-request")
def login_otp_request(req: OTPRequest, db: Session = Depends(get_db)):
    auth_service.send_login_otp(db, req.email)
    return {"message": "OTP has been sent to your email. Please verify to login."}

@router.post("/login-otp-verify", response_model=TokenResponse)
def login_otp_verify(req: OTPVerifyRequest, db: Session = Depends(get_db)):
    user = auth_service.verify_login_otp(db, req.email, req.otp)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired login OTP"
        )
    
    access = jwt_handler.create_access_token({"sub": user.email, "role": user.role})
    refresh = jwt_handler.create_refresh_token({"sub": user.email, "role": user.role})
    return {
        "access_token": access,
        "refresh_token": refresh,
        "role": user.role,
        "full_name": user.full_name,
        "email": user.email
    }

@router.post("/refresh", response_model=TokenResponse)
def refresh(req: RefreshTokenRequest, db: Session = Depends(get_db)):
    payload = jwt_handler.verify_token(req.refresh_token, "refresh")
    email = payload.get("sub")
    
    user = auth_service.get_user_by_email(db, email)
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        
    access = jwt_handler.create_access_token({"sub": user.email, "role": user.role})
    refresh = jwt_handler.create_refresh_token({"sub": user.email, "role": user.role})
    return {
        "access_token": access,
        "refresh_token": refresh,
        "role": user.role,
        "full_name": user.full_name,
        "email": user.email
    }

@router.post("/forgot-password")
def forgot_password(req: ForgotPasswordRequest, db: Session = Depends(get_db)):
    auth_service.request_password_reset(db, req.email)
    return {"message": "If this email exists in our system, a password reset OTP has been sent."}

@router.post("/reset-password")
def reset_password(req: ResetPasswordRequest, db: Session = Depends(get_db)):
    success = auth_service.reset_password(db, req.email, req.otp, req.new_password)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP or password reset failed"
        )
    return {"message": "Password has been successfully updated."}
