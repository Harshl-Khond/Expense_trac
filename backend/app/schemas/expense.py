from pydantic import BaseModel, Field
from datetime import date, datetime
from typing import List, Optional

class ExpenseItemBase(BaseModel):
    vendor: str
    amount: float = Field(..., gt=0)
    date: date
    category: str
    description: Optional[str] = None

class ExpenseItemCreate(ExpenseItemBase):
    pass

class ExpenseItemResponse(ExpenseItemBase):
    id: int
    claim_id: int

    class Config:
        from_attributes = True

class ReceiptResponse(BaseModel):
    id: int
    expense_id: int
    file_url: str

    class Config:
        from_attributes = True

class ExpenseClaimCreate(BaseModel):
    items: List[ExpenseItemCreate]

class ExpenseClaimResponse(BaseModel):
    id: int
    employee_id: int
    employee_name: Optional[str] = None
    total_amount: float
    status: str
    created_at: datetime
    items: List[ExpenseItemResponse]
    receipts: List[ReceiptResponse]

    class Config:
        from_attributes = True
        
class ExpenseClaimListResponse(BaseModel):
    id: int
    employee_id: int
    employee_name: Optional[str] = None
    total_amount: float
    status: str
    created_at: datetime
    
    class Config:
        from_attributes = True
