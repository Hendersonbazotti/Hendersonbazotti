"""Contract Models - ContractSignature, CommissionAddendum, AddendumSignature"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import uuid

class ContractSignature(BaseModel):
    """Registro de assinatura de contrato digital"""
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
    """Aditivo digital de comissão - documento versionado"""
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
    """Registro de assinatura de aditivo digital"""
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
