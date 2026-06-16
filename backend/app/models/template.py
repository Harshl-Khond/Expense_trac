import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class RequestTemplate(Base):
    __tablename__ = "request_templates"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    template_name = Column(String, nullable=False)
    request_type = Column(String, nullable=False) # ADVANCE, REIMBURSEMENT
    data = Column(Text, nullable=False) # Stores JSON formatted template payload
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    employee = relationship("User")
