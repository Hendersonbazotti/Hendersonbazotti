"""Misc Models - Various utility models"""

from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import uuid

class FamilyMemberRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    nome_completo: str
    cpf: str
    data_nascimento: str
    parentesco: str
    telefone: Optional[str] = None
    email: Optional[str] = None

class AsaasConfig(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    api_key: str
    environment: str = "sandbox"
    webhook_token: str = Field(default_factory=lambda: str(uuid.uuid4()))
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AsaasConfigCreate(BaseModel):
    api_key: str
    environment: str = "sandbox"

class AsaasConfigResponse(BaseModel):
    id: str
    environment: str
    is_active: bool
    webhook_url: str
    created_at: str

class OwnershipReassignRequest(BaseModel):
    """Modelo para reatribuição de ownership"""
    new_rep_owner_id: Optional[str] = None
    new_accounting_owner_id: Optional[str] = None
    reason: str

class CreateAddendumRequest(BaseModel):
    version: str
    title: str
    description: str
    applies_to: List[str]
    content_html: str
    content_text: str
    commission_rules: Dict[str, Any] = {}
    requires_signature: bool = True

class CheckoutRequest(BaseModel):
    """Dados para contratação imediata"""
    empresa_nome: str
    cnpj: str
    cidade: str
    estado: str
    num_colaboradores: int
    email_rh: EmailStr
    nome_rh: str
    telefone: Optional[str] = None
    cont_id: Optional[str] = None
    rep_id: Optional[str] = None
