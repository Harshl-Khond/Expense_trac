from sqlalchemy.orm import Session
from app.models.template import RequestTemplate
from app.schemas.template import RequestTemplateCreate
from typing import List, Optional

def create_template(db: Session, employee_id: int, req: RequestTemplateCreate) -> RequestTemplate:
    template = RequestTemplate(
        employee_id=employee_id,
        template_name=req.template_name,
        request_type=req.request_type.upper(),
        data=req.data
    )
    db.add(template)
    db.commit()
    db.refresh(template)
    return template

def get_employee_templates(db: Session, employee_id: int) -> List[RequestTemplate]:
    return db.query(RequestTemplate).filter(RequestTemplate.employee_id == employee_id).all()

def delete_template(db: Session, template_id: int, employee_id: int) -> bool:
    tpl = db.query(RequestTemplate).filter(
        RequestTemplate.id == template_id,
        RequestTemplate.employee_id == employee_id
    ).first()
    if tpl:
        db.delete(tpl)
        db.commit()
        return True
    return False
