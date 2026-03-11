"""Auth Models - User, Login, Token"""

from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional
from datetime import datetime, timezone
import uuid

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str
    empresa_id: Optional[str] = None
    tenant_id: Optional[str] = None
    phone: Optional[str] = None
    is_trial: Optional[bool] = False
    is_demo: Optional[bool] = False
    trial_expires_at: Optional[datetime] = None
    trial_days_left: Optional[int] = None
    allowed_panel: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str
    rep_id: Optional[str] = None
    cont_id: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    panel: Optional[str] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: User
