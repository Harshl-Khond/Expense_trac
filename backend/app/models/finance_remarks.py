import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class FinanceRemark(Base):
    __tablename__ = "finance_remarks"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, nullable=False)
    request_type = Column(String, nullable=False) # EXPENSE, ADVANCE, SETTLEMENT, PRE_APPROVAL
    finance_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    action = Column(String, nullable=False) # APPROVED, REJECTED, CLARIFICATION, DISBURSED
    remarks = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    finance_user = relationship("User")
