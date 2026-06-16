from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict, Any

class AuditFindingCreate(BaseModel):
    finding_type: str
    severity: str
    description: str
    request_id: Optional[int] = None
    request_type: Optional[str] = None # EXPENSE, ADVANCE

class AuditFindingResponse(BaseModel):
    id: int
    finding_type: str
    severity: str
    description: str
    request_id: Optional[int] = None
    request_type: Optional[str] = None
    auditor_id: Optional[int] = None
    auditor_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ComplianceReportResponse(BaseModel):
    id: int
    report_name: str
    generated_by: Optional[int] = None
    generated_by_name: Optional[str] = None
    generated_at: datetime

    class Config:
        from_attributes = True

class AuditorDashboardStats(BaseModel):
    total_expense_claims: int
    total_reimbursements: int
    total_advances_released: float
    outstanding_advances: float
    overdue_settlements: int
    policy_violations: int
    open_audit_findings: int
    high_value_transactions: int
