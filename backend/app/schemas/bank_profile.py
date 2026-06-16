from pydantic import BaseModel, Field, field_validator
from typing import Optional

class BankProfileUpdate(BaseModel):
    mobile_number: Optional[str] = Field(None, max_length=15)
    bank_name: Optional[str] = Field(None, max_length=100)
    account_number: Optional[str] = Field(None, max_length=30)
    ifsc_code: Optional[str] = Field(None, max_length=20)
    upi_id: Optional[str] = Field(None, max_length=50)
    avatar_url: Optional[str] = None

    @field_validator('account_number')
    @classmethod
    def validate_no_passbook(cls, v):
        # Prevent passbooks or sensitive text tags
        if v and ("passbook" in v.lower() or "aadhaar" in v.lower() or "pan" in v.lower()):
            raise ValueError("Direct passbook references are restricted. Use bank details text inputs only.")
        return v

class BankProfileResponse(BaseModel):
    user_id: int
    mobile_number: Optional[str] = None
    bank_name: Optional[str] = None
    account_number: Optional[str] = None
    ifsc_code: Optional[str] = None
    upi_id: Optional[str] = None
    avatar_url: Optional[str] = None

    class Config:
        from_attributes = True
