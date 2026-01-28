"""
Empresa, Contabilidade, and Representante models for NR-1 Platform
"""
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
from datetime import datetime, timezone
import uuid


class Representante(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: Optional[str] = None
    region: Optional[str] = None
    commission_rate: float = 0.20  # 20% comissão recorrente mensal (PADRÃO OFICIAL)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Contabilidade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: Optional[str] = None
    cnpj: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    rep_id: Optional[str] = None
    status: str = "pre_lead"
    commission_rate: float = 0.20  # 20% comissão recorrente mensal (PADRÃO OFICIAL)
    first_activation_bonus_paid: bool = False  # Flag para bônus R$400 do representante
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Empresa(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    cnpj: str
    city: str
    state: str
    employees_count: str
    sectors: List[str] = []
    shifts: List[str] = []
    cont_id: Optional[str] = None
    rep_id: Optional[str] = None
    # Ownership fields
    rep_owner_id: Optional[str] = None
    accounting_owner_id: Optional[str] = None
    ownership_expires_at: Optional[str] = None
    ownership_status: str = "pending"
    # Status fields
    is_active: bool = True
    has_portal: bool = False
    has_telemedicina: bool = False
    finance_email: Optional[str] = None
    asaas_customer_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Avaliacao(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    title: str
    description: Optional[str] = None
    status: str = "pendente"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
