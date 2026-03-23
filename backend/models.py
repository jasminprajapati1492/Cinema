"""
Pydantic models for request/response validation
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from uuid import UUID

# ================================================
# AUTHENTICATION MODELS
# ================================================

class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str
    role: str = Field(default="staff", pattern="^(admin|staff)$")

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class AuthResponse(BaseModel):
    access_token: str
    user_id: str
    email: str
    role: str
    name: str

class UserProfile(BaseModel):
    id: UUID
    name: str
    role: str
    active: bool
    created_at: datetime

# ================================================
# ITEM MODELS
# ================================================

class ItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    prefix: str = Field(min_length=2, max_length=10)

class ItemResponse(BaseModel):
    id: UUID
    name: str
    prefix: str
    active: bool
    created_at: datetime

# ================================================
# BATCH/UNIT MODELS
# ================================================

class BatchCreate(BaseModel):
    item_id: UUID
    quantity: int = Field(ge=1, le=10000)

class BatchResponse(BaseModel):
    batch_id: UUID
    item_id: UUID
    quantity: int
    codes: List[str]
    message: str

class UnitResponse(BaseModel):
    id: UUID
    item_id: UUID
    code: str
    status: str
    sold_at: Optional[datetime]
    sold_by: Optional[UUID]
    batch_id: Optional[UUID]
    created_at: datetime

# ================================================
# SCAN MODELS
# ================================================

class ScanResponse(BaseModel):
    success: bool
    message: str
    unit: Optional[UnitResponse] = None
    item_name: Optional[str] = None

# ================================================
# DASHBOARD/ANALYTICS MODELS
# ================================================

class DashboardStats(BaseModel):
    total_units: int
    available: int
    sold: int
    damaged: int
    sold_today: int

class RecentActivity(BaseModel):
    id: UUID
    staff_name: str
    item_name: str
    unit_code: str
    action: str
    created_at: datetime

class DashboardResponse(BaseModel):
    stats: DashboardStats
    recent_activity: List[RecentActivity]

class StaffStats(BaseModel):
    sold_today: int
    total_sold: int
    remaining_units: int

# ================================================
# ADMIN ACTION MODELS
# ================================================

class UnitActionResponse(BaseModel):
    success: bool
    message: str
    unit: Optional[UnitResponse] = None

class ErrorResponse(BaseModel):
    error: str
    detail: Optional[str] = None
