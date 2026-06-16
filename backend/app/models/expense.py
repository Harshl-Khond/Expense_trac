import datetime
from sqlalchemy import Column, Integer, Numeric, String, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base

class ExpenseClaim(Base):
    __tablename__ = "expense_claims"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    total_amount = Column(Numeric(10, 2), default=0.00, nullable=False)
    status = Column(String, default="PENDING", nullable=False)
    # PENDING, APPROVED_BY_MANAGER, REJECTED_BY_MANAGER, VERIFIED_BY_FINANCE, REJECTED_BY_FINANCE, PAID
    pre_approval_id = Column(Integer, ForeignKey("pre_approvals.id", ondelete="SET NULL"), nullable=True)
    is_draft = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    employee = relationship("User", back_populates="claims")
    items = relationship("ExpenseItem", back_populates="claim", cascade="all, delete-orphan")
    receipts = relationship("Receipt", back_populates="claim", cascade="all, delete-orphan")
