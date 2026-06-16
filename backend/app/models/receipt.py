from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class Receipt(Base):
    __tablename__ = "receipts"

    id = Column(Integer, primary_key=True, index=True)
    expense_id = Column(Integer, ForeignKey("expense_claims.id", ondelete="CASCADE"), nullable=False)
    file_url = Column(String, nullable=False)

    # Relationships
    claim = relationship("ExpenseClaim", back_populates="receipts")
