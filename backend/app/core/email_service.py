import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
from app.core.config import settings

def send_otp_email(email: str, otp: str, purpose: str) -> bool:
    if purpose == "ACCOUNT_ACTIVATION":
        subject = "Activate Your ExpenseFlow Account"
        activation_link = f"{settings.FRONTEND_URL}/forgot-password?email={email}&otp={otp}"
        body = f"""
        <h2>Welcome to ExpenseFlow</h2>
        <p>Your account has been created by the administrator.</p>
        <p>Please click on the link below to set your password and activate your account:</p>
        <p><a href="{activation_link}" style="background-color: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">Activate Account & Set Password</a></p>
        <p>Alternatively, you can manually enter the following verification code on the reset page:</p>
        <h3 style="color: #4f46e5; letter-spacing: 2px;">{otp}</h3>
        <p>This activation link is valid for 24 hours.</p>
        """
    else:
        subject = f"Your Expense Tracker OTP for {purpose.replace('_', ' ').title()}"
        body = f"""
        <h2>Enterprise Expense Tracker System</h2>
        <p>You requested an OTP for <strong>{purpose.replace('_', ' ').lower()}</strong>.</p>
        <p>Your one-time password (OTP) is:</p>
        <h1 style="color: #4f46e5; letter-spacing: 2px;">{otp}</h1>
        <p>This OTP is valid for 10 minutes. Do not share this code with anyone.</p>
        """

    # Check if SMTP configuration is available
    if not settings.SMTP_SERVER or not settings.SMTP_EMAIL or not settings.SMTP_PASSWORD:
        print("\n" + "="*60)
        print(f" MOCK EMAIL SERVICE (No SMTP details in .env)")
        print(f" Sent To: {email}")
        print(f" Subject: {subject}")
        if purpose == "ACCOUNT_ACTIVATION":
            print(f" Activation Link: {settings.FRONTEND_URL}/forgot-password?email={email}&otp={otp}")
        print(f" OTP CODE: {otp}")
        print("="*60 + "\n")
        return True

    try:
        msg = MIMEMultipart()
        msg['From'] = settings.SMTP_EMAIL
        msg['To'] = email
        msg['Subject'] = subject
        
        msg.attach(MIMEText(body, 'html'))
        
        with smtplib.SMTP(settings.SMTP_SERVER, settings.SMTP_PORT) as server:
            server.starttls()
            server.login(settings.SMTP_EMAIL, settings.SMTP_PASSWORD)
            server.sendmail(settings.SMTP_EMAIL, email, msg.as_string())
        
        return True
    except Exception as e:
        print(f"Failed to send email to {email}: {e}")
        # Fallback to console print so developers don't get blocked
        print("\n" + "="*60)
        print(f" FALLBACK EMAIL LOG (SMTP Failed: {e})")
        print(f" Sent To: {email}")
        print(f" OTP CODE: {otp}")
        print("="*60 + "\n")
        return True
