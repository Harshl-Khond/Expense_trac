import os
import uuid
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.schemas.expense import ExpenseClaimCreate, ExpenseClaimResponse, ExpenseClaimListResponse
from app.models.user import User
from app.middleware.role_guard import get_current_user, RoleGuard
from app.services import expense_service
from typing import List, Optional
import json

router = APIRouter(prefix="/expenses", tags=["Expenses"])

@router.post("/upload")
def upload_receipt(
    file: UploadFile = File(...),
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    # Validate file extensions
    allowed_exts = [".jpg", ".jpeg", ".png", ".pdf"]
    _, ext = os.path.splitext(file.filename)
    if ext.lower() not in allowed_exts:
        raise HTTPException(
            status_code=400, 
            detail="Invalid file format. Only JPG, PNG, and PDF are allowed."
        )
        
    # Generate unique file name
    unique_filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(settings.UPLOAD_DIR, unique_filename)
    
    # Save file
    try:
        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File save failed: {e}")
        
    # Return path relative to settings or full URL
    file_url = f"/uploads/{unique_filename}"
    return {"file_url": file_url}

@router.post("/", response_model=ExpenseClaimResponse, status_code=status.HTTP_201_CREATED)
def create_expense_claim(
    claim_data_str: str = Form(..., description="JSON string of ExpenseClaimCreate schema"),
    receipt_urls: Optional[str] = Form(None, description="Comma-separated list of receipt URLs"),
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    try:
        claim_data_dict = json.loads(claim_data_str)
        claim_data = ExpenseClaimCreate(**claim_data_dict)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid claim data JSON: {e}")

    urls = []
    if receipt_urls:
        urls = [url.strip() for url in receipt_urls.split(",") if url.strip()]

    return expense_service.create_claim(db, current_user.id, claim_data, urls)

@router.get("/my", response_model=List[ExpenseClaimResponse])
def get_my_expenses(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    return expense_service.get_employee_claims(db, current_user.id, skip, limit)

@router.get("/", response_model=List[ExpenseClaimListResponse])
def get_all_expenses(
    status_filter: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(RoleGuard(["MANAGER", "FINANCE", "ADMIN", "AUDITOR"])),
    db: Session = Depends(get_db)
):
    return expense_service.get_all_claims(db, status_filter, skip, limit)

@router.get("/{claim_id}", response_model=ExpenseClaimResponse)
def get_expense_details(
    claim_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    claim = expense_service.get_claim(db, claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Expense claim not found")
        
    # Check authorization: Employee can only view own claims
    if current_user.role == "EMPLOYEE" and claim.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this claim")
        
    return claim

@router.delete("/{claim_id}")
def delete_expense_claim(
    claim_id: int,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    expense_service.delete_claim(db, claim_id, current_user.id)
    return {"message": "Expense claim deleted successfully"}
