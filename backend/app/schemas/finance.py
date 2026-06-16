from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Optional, Dict, Any

class FinanceRemarkCreate(BaseModel):
    request_id: int
    request_type: str
    action: str
    remarks: str = Field(..., min_length=1)

class FinanceRemarkResponse(BaseModel):
    id: int
    request_id: int
    request_type: str
    finance_user_id: int
    action: str
    remarks: str
    created_at: datetime
    finance_user_name: Optional[str] = None

    class Config:
        from_attributes = True

class PaymentBatchCreate(BaseModel):
    batch_name: str = Field(..., min_length=1)
    expense_ids: List[int]

class PaymentBatchResponse(BaseModel):
    id: int
    batch_name: str
    total_amount: float
    payment_count: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class RecoveryTrackingResponse(BaseModel):
    id: int
    employee_id: int
    employee_name: str
    advance_id: int
    outstanding_amount: float
    recovery_status: str
    due_date: datetime
    created_at: datetime

    class Config:
        from_attributes = True

class DuplicateClaimAlert(BaseModel):
    id: int
    employee_name: str
    amount: float
    category: str
    created_at: datetime
    reason: str
    receipt_url: Optional[str] = None
    matching_claim_id: int

class FinanceDashboardStats(BaseModel):
    pending_reimbursements: int
    pending_advance_requests: int
    pending_settlements: int
    total_paid_reimbursements: float
    total_released_advances: float
    outstanding_advances: float
    overdue_settlements: int
    duplicate_claim_alerts: int
    monthly_expenses: List[Dict[str, Any]]
    monthly_reimbursements: List[Dict[str, Any]]
    monthly_advance_releases: List[Dict[str, Any]]
    settlement_completion_rate: float
    category_spending: List[Dict[str, Any]]
    high_value_requests: List[Dict[str, Any]]
    policy_exception_requests: List[Dict[str, Any]]
    pending_clarifications: List[Dict[str, Any]]
    recent_payments: List[Dict[str, Any]]
    outstanding_advances_list: List[Dict[str, Any]]
