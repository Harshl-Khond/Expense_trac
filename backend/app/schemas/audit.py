from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    user_name: Optional[str] = None
    action: str
    module: str
    ip_address: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True
