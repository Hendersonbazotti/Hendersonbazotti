"""
Miscellaneous models for NR-1 Platform
Treinamentos, Materials, Contracts, Notifications
"""
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import uuid


class Treinamento(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = None
    video_url: str
    tipo: str
    order: int = 1
    duration_minutes: Optional[int] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class TreinamentoCreate(BaseModel):
    title: str
    description: Optional[str] = None
    video_url: str
    tipo: str
    order: int = 1
    duration_minutes: Optional[int] = None


class TreinamentoUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    video_url: Optional[str] = None
    tipo: Optional[str] = None
    order: Optional[int] = None
    duration_minutes: Optional[int] = None
    is_active: Optional[bool] = None


class TreinamentoProgress(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    user_id: Optional[str] = None
    treinamento_id: str
    completed: bool = False
    completed_at: Optional[datetime] = None


class Material(BaseModel):
    """Material library (PDF, DOC, etc.)"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = None
    file_name: str
    file_type: str
    file_size: int
    category: str
    tags: List[str] = []
    is_active: bool = True
    download_count: int = 0
    uploaded_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ContractSignature(BaseModel):
    """Digital contract signature record"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_email: str
    user_role: str
    entity_id: Optional[str] = None
    contract_type: str
    contract_version: str = "1.0"
    signer_name: str
    signer_document: str
    accepted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    ip_address: str
    user_agent: str
    terms_accepted: bool = True
    privacy_accepted: bool = True


class CommissionAddendum(BaseModel):
    """Digital commission addendum - versioned document"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    version: str
    title: str
    description: str
    applies_to: List[str]
    content_html: str
    content_text: str
    commission_rules: Dict[str, Any] = {}
    status: str = "draft"
    effective_date: Optional[datetime] = None
    superseded_by: Optional[str] = None
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    published_at: Optional[datetime] = None
    requires_signature: bool = True


class AddendumSignature(BaseModel):
    """Digital addendum signature record"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    addendum_id: str
    addendum_version: str
    user_id: str
    user_email: str
    user_role: str
    entity_id: Optional[str] = None
    signer_name: str
    signer_document: str
    accepted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    ip_address: str
    user_agent: str


class ContactForm(BaseModel):
    name: str
    email: EmailStr
    company: Optional[str] = None
    message: str


class NotificationCreate(BaseModel):
    """Model for creating notification"""
    title: str
    message: str
    type: str
    related_entity_id: Optional[str] = None
    related_entity_type: Optional[str] = None


class BankDataUpdate(BaseModel):
    bank_name: str
    agency: str
    account: str
    account_type: str
    pix_key: Optional[str] = None
    pix_type: Optional[str] = None


class SendEmailRequest(BaseModel):
    to_email: EmailStr
    to_name: str
    subject: str
    template_type: str
    custom_message: Optional[str] = None


class AcceptanceRequest(BaseModel):
    signer_name: str
    signer_document: str
