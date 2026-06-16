import datetime
from sqlalchemy import Column, Integer, Numeric, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class PreApproval(Base):
    __tablename__ = "pre_approvals"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    estimated_amount = Column(Numeric(10, 2), nullable=False)
    purpose = Column(String, nullable=False)
    status = Column(String, default="DRAFT", nullable=False) # DRAFT, SUBMITTED, APPROVED, REJECTED
    quotation_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    employee = relationship("User")
