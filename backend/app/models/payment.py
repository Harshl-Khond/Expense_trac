import datetime
from sqlalchemy import Column, Integer, Numeric, String, DateTime, ForeignKey
from app.core.database import Base

class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    expense_id = Column(Integer, ForeignKey("expense_claims.id", ondelete="SET NULL"), nullable=True)
    advance_id = Column(Integer, ForeignKey("advance_requests.id", ondelete="SET NULL"), nullable=True)
    amount = Column(Numeric(10, 2), nullable=False)
    status = Column(String, nullable=False) # PAID, FAILED
    transaction_id = Column(String, unique=True, nullable=False)
    utr_number = Column(String, nullable=True)
    payment_status = Column(String, default="PENDING", nullable=False) # PENDING, PROCESSING, PAID, FAILED
    batch_id = Column(Integer, ForeignKey("payment_batches.id", ondelete="SET NULL"), nullable=True)
    processed_at = Column(DateTime, default=datetime.datetime.utcnow)
