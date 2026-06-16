from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.template import RequestTemplateCreate, RequestTemplateResponse
from app.services import template_service
from app.models.user import User
from app.middleware.role_guard import RoleGuard
from typing import List

router = APIRouter(prefix="/templates", tags=["Request Templates"])

@router.post("/", response_model=RequestTemplateResponse, status_code=status.HTTP_201_CREATED)
def create_new_template(
    req: RequestTemplateCreate,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    return template_service.create_template(db, current_user.id, req)

@router.get("/my", response_model=List[RequestTemplateResponse])
def get_my_templates(
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    return template_service.get_employee_templates(db, current_user.id)

@router.delete("/{template_id}", status_code=status.HTTP_200_OK)
def delete_template_by_id(
    template_id: int,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    success = template_service.delete_template(db, template_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Template not found or not owned by you")
    return {"message": "Template deleted successfully"}
