import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class AuditFinding(Base):
    __tablename__ = "audit_findings"

    id = Column(Integer, primary_key=True, index=True)
    finding_type = Column(String, nullable=False) # POLICY_VIOLATION, MISSING_DOCUMENT, UNUSUAL_EXPENSE, PAYMENT_ISSUE, OTHER
    severity = Column(String, nullable=False) # LOW, MEDIUM, HIGH, CRITICAL
    description = Column(Text, nullable=False)
    request_id = Column(Integer, nullable=True) # ID of claim or advance
    request_type = Column(String, nullable=True) # EXPENSE, ADVANCE
    auditor_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    auditor = relationship("User")

class ComplianceReport(Base):
    __tablename__ = "compliance_reports"

    id = Column(Integer, primary_key=True, index=True)
    report_name = Column(String, nullable=False)
    generated_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    generated_at = Column(DateTime, default=datetime.datetime.utcnow)

    generator = relationship("User")
