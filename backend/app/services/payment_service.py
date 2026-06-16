from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.payment import Payment
from app.models.expense import ExpenseClaim
from app.models.advance import AdvanceRequest
from app.schemas.payment import PaymentCreate
from app.services import audit_service
from app.services import razorpay_service
from app.models.bank_profile import UserBankProfile
from app.models.user import User
from typing import List, Optional

def process_expense_payment(db: Session, payer_id: int, req: PaymentCreate) -> Payment:
    if not req.expense_id:
        raise HTTPException(status_code=400, detail="expense_id is required")
        
    claim = db.query(ExpenseClaim).filter(ExpenseClaim.id == req.expense_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Expense claim not found")
        
    if claim.status != "VERIFIED_BY_FINANCE":
        raise HTTPException(
            status_code=400,
            detail=f"Cannot pay claim in state '{claim.status}'. Must be VERIFIED_BY_FINANCE."
        )
        
    tx_id = req.transaction_id
    utr_num = None
    payout_stat = "PAID"
    mapped_status = "PAID"

    if req.payment_mode == "RAZORPAY":
        emp_bank = db.query(UserBankProfile).filter(UserBankProfile.user_id == claim.employee_id).first()
        if not emp_bank or not (emp_bank.upi_id or (emp_bank.account_number and emp_bank.ifsc_code)):
            raise HTTPException(
                status_code=400, 
                detail="Employee has no verified bank or UPI details linked to their profile."
            )
            
        emp_user = db.query(User).filter(User.id == claim.employee_id).first()
        if not emp_user:
            raise HTTPException(status_code=404, detail="Employee user record not found")

        bank_details = {
            "bank_name": emp_bank.bank_name,
            "account_number": emp_bank.account_number,
            "ifsc_code": emp_bank.ifsc_code,
            "upi_id": emp_bank.upi_id
        }
        
        # Call Razorpay payout logic
        rz_payout = razorpay_service.process_payout_flow(
            user_name=emp_user.full_name,
            user_email=emp_user.email,
            user_phone=emp_bank.mobile_number,
            employee_id=claim.employee_id,
            amount=req.amount,
            bank_details=bank_details,
            is_advance=False,
            reference_id=f"claim_{claim.id}"
        )
        
        tx_id = rz_payout["payout_id"]
        utr_num = rz_payout.get("utr")
        payout_stat = rz_payout["status"].upper()
        
        if payout_stat in ["FAILED", "REVERSED", "REJECTED"]:
            mapped_status = "FAILED"
        elif payout_stat in ["PROCESSING", "QUEUED", "PENDING"]:
            mapped_status = "PROCESSING"
        else:
            mapped_status = "PAID"
    else:
        if not tx_id:
            raise HTTPException(status_code=400, detail="Transaction ID is required for manual payment mode")

    # Check if transaction ID is already used
    existing = db.query(Payment).filter(Payment.transaction_id == tx_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Transaction ID already exists")

    payment = Payment(
        expense_id=req.expense_id,
        amount=req.amount,
        status=mapped_status,
        payment_status=payout_stat,
        transaction_id=tx_id,
        utr_number=utr_num
    )
    db.add(payment)
    
    if mapped_status != "FAILED":
        claim.status = "PAID"
        
    db.commit()
    db.refresh(payment)
    
    audit_service.log_action(
        db, payer_id, f"PAYMENT_PROCESSED: Expense Claim {req.expense_id}, Amount: {req.amount}, Mode: {req.payment_mode}, TxID: {tx_id}", "PAYMENT"
    )
    return payment

def process_advance_payout(db: Session, payer_id: int, req: PaymentCreate) -> Payment:
    if not req.advance_id:
        raise HTTPException(status_code=400, detail="advance_id is required")
        
    advance = db.query(AdvanceRequest).filter(AdvanceRequest.id == req.advance_id).first()
    if not advance:
        raise HTTPException(status_code=404, detail="Advance request not found")
        
    if advance.status != "VERIFIED_BY_FINANCE":
        raise HTTPException(
            status_code=400,
            detail=f"Cannot pay advance in state '{advance.status}'. Must be VERIFIED_BY_FINANCE."
        )
        
    tx_id = req.transaction_id
    utr_num = None
    payout_stat = "PAID"
    mapped_status = "PAID"

    if req.payment_mode == "RAZORPAY":
        emp_bank = db.query(UserBankProfile).filter(UserBankProfile.user_id == advance.employee_id).first()
        if not emp_bank or not (emp_bank.upi_id or (emp_bank.account_number and emp_bank.ifsc_code)):
            raise HTTPException(
                status_code=400, 
                detail="Employee has no verified bank or UPI details linked to their profile."
            )
            
        emp_user = db.query(User).filter(User.id == advance.employee_id).first()
        if not emp_user:
            raise HTTPException(status_code=404, detail="Employee user record not found")

        bank_details = {
            "bank_name": emp_bank.bank_name,
            "account_number": emp_bank.account_number,
            "ifsc_code": emp_bank.ifsc_code,
            "upi_id": emp_bank.upi_id
        }
        
        # Call Razorpay payout logic
        rz_payout = razorpay_service.process_payout_flow(
            user_name=emp_user.full_name,
            user_email=emp_user.email,
            user_phone=emp_bank.mobile_number,
            employee_id=advance.employee_id,
            amount=req.amount,
            bank_details=bank_details,
            is_advance=True,
            reference_id=f"adv_{advance.id}"
        )
        
        tx_id = rz_payout["payout_id"]
        utr_num = rz_payout.get("utr")
        payout_stat = rz_payout["status"].upper()
        
        if payout_stat in ["FAILED", "REVERSED", "REJECTED"]:
            mapped_status = "FAILED"
        elif payout_stat in ["PROCESSING", "QUEUED", "PENDING"]:
            mapped_status = "PROCESSING"
        else:
            mapped_status = "PAID"
    else:
        if not tx_id:
            raise HTTPException(status_code=400, detail="Transaction ID is required for manual payment mode")

    # Check if transaction ID is already used
    existing = db.query(Payment).filter(Payment.transaction_id == tx_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Transaction ID already exists")

    payment = Payment(
        advance_id=req.advance_id,
        amount=req.amount,
        status=mapped_status,
        payment_status=payout_stat,
        transaction_id=tx_id,
        utr_number=utr_num
    )
    db.add(payment)
    
    if mapped_status != "FAILED":
        advance.status = "PAID"
        
    db.commit()
    db.refresh(payment)
    
    audit_service.log_action(
        db, payer_id, f"PAYMENT_PROCESSED: Advance Request {req.advance_id}, Amount: {req.amount}, Mode: {req.payment_mode}, TxID: {tx_id}", "PAYMENT"
    )
    return payment

def get_payments(db: Session, skip: int = 0, limit: int = 100) -> List[Payment]:
    return db.query(Payment).order_by(Payment.processed_at.desc()).offset(skip).limit(limit).all()
