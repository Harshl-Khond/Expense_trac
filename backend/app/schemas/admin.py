from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional, List, Dict, Any

# Permission Schemas
class PermissionResponse(BaseModel):
    id: int
    code: str
    description: Optional[str] = None

    class Config:
        from_attributes = True

# Role Schemas
class RoleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    permissions: List[PermissionResponse] = []

    class Config:
        from_attributes = True

class RolePermissionUpdate(BaseModel):
    permission_ids: List[int]

# Expense Category Schemas
class ExpenseCategoryBase(BaseModel):
    name: str
    display_name: str
    is_enabled: bool = True

class ExpenseCategoryCreate(ExpenseCategoryBase):
    pass

class ExpenseCategoryUpdate(BaseModel):
    name: Optional[str] = None
    display_name: Optional[str] = None
    is_enabled: Optional[bool] = None

class ExpenseCategoryResponse(ExpenseCategoryBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Approval Workflow Schemas
class ApprovalWorkflowBase(BaseModel):
    name: str
    sequence: List[str] # List of roles, e.g. ["MANAGER", "FINANCE"]
    escalation_days: int = 3
    is_active: bool = True

class ApprovalWorkflowCreate(ApprovalWorkflowBase):
    pass

class ApprovalWorkflowUpdate(BaseModel):
    name: Optional[str] = None
    sequence: Optional[List[str]] = None
    escalation_days: Optional[int] = None
    is_active: Optional[bool] = None

class ApprovalWorkflowResponse(ApprovalWorkflowBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Notification Template Schemas
class NotificationTemplateBase(BaseModel):
    name: str
    subject: str
    body_template: str
    is_enabled: bool = True

class NotificationTemplateCreate(NotificationTemplateBase):
    pass

class NotificationTemplateUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    body_template: Optional[str] = None
    is_enabled: Optional[bool] = None

class NotificationTemplateResponse(NotificationTemplateBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Master Data Schemas
class MasterDataBase(BaseModel):
    category: str
    value: str
    is_active: bool = True

class MasterDataCreate(MasterDataBase):
    pass

class MasterDataUpdate(BaseModel):
    category: Optional[str] = None
    value: Optional[str] = None
    is_active: Optional[bool] = None

class MasterDataResponse(MasterDataBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# System Setting Schemas
class SystemSettingBase(BaseModel):
    config_key: str
    config_value: str

class SystemSettingCreate(SystemSettingBase):
    pass

class SystemSettingUpdate(SystemSettingBase):
    config_value: str

class SystemSettingResponse(SystemSettingBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# User Management Schemas for Admin
class UserResponseAdmin(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str
    is_active: bool
    is_verified: bool
    is_locked: bool
    failed_login_attempts: int
    created_at: datetime
    manager_id: Optional[int] = None
    status: str
    approved_by: Optional[int] = None
    approved_at: Optional[datetime] = None
    created_by: Optional[int] = None
    last_login: Optional[datetime] = None
    locked_until: Optional[datetime] = None

    class Config:
        from_attributes = True

class UserCreateAdmin(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: str
    is_active: bool = True
    is_verified: bool = True
    manager_id: Optional[int] = None

class UserUpdateAdmin(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    is_verified: Optional[bool] = None
    is_locked: Optional[bool] = None
    password: Optional[str] = None
    manager_id: Optional[int] = None
