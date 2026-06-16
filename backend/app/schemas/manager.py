from pydantic import BaseModel, EmailStr
from typing import Optional

class ManagerApprovalAction(BaseModel):
    status: str  # APPROVED or REJECTED
    remarks: Optional[str] = None
    approved_amount: Optional[float] = None

class TeamMemberResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str
    is_active: bool

    class Config:
        from_attributes = True
