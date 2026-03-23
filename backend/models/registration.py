"""Registration Models - Self-Service Registration, Tokens"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid

class AvaliacaoToken(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    token: str = Field(default_factory=lambda: str(uuid.uuid4())[:8])
    empresa_id: str
    setor: Optional[str] = None
    turno: Optional[str] = None
    expires_at: datetime
    is_active: bool = True
    response_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_by_user_id: Optional[str] = None

class SelfRegistrationCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    cnpj: str
    razao_social: str
    nome_fantasia: Optional[str] = None
    email: str
    telefone: Optional[str] = None
    whatsapp: str
    cep: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    endereco: Optional[str] = None
    responsavel_nome: str
    responsavel_cargo: Optional[str] = None
    num_colaboradores: int
    apenas_nr1: bool = False
    monthly_value: float
    setup_fee: float

class SelfRegistrationWithContract(BaseModel):
    """New registration model with contract acceptance and password"""
    model_config = ConfigDict(extra="ignore")
    cnpj: str
    razao_social: str
    nome_fantasia: Optional[str] = None
    email: str
    whatsapp: str
    cidade: str
    uf: str
    responsavel_nome: str
    responsavel_cargo: Optional[str] = None
    responsavel_cpf: str
    num_colaboradores: int
    senha: str
    monthly_value: float
    setup_fee: float
    contract_accepted: bool
    contract_accepted_at: str

class SelfRegistration(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    cnpj: str
    razao_social: str
    nome_fantasia: Optional[str] = None
    email: str
    telefone: Optional[str] = None
    whatsapp: str
    cep: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    endereco: Optional[str] = None
    responsavel_nome: str
    responsavel_cargo: Optional[str] = None
    responsavel_cpf: Optional[str] = None
    num_colaboradores: int
    apenas_nr1: bool = False
    monthly_value: float
    setup_fee: float
    password_hash: Optional[str] = None
    contract_accepted: bool = False
    contract_accepted_at: Optional[datetime] = None
    contract_html: Optional[str] = None
    status: str = "pending_payment"
    trial_expires_at: Optional[datetime] = None
    payment_id: Optional[str] = None
    payment_status: Optional[str] = None
    payment_due_date: Optional[datetime] = None
    payment_received_at: Optional[datetime] = None
    monthly_payment_id: Optional[str] = None
    monthly_payment_due_date: Optional[datetime] = None
    training_contact_date: Optional[datetime] = None
    employees_deadline: Optional[datetime] = None
    employees_finalized_at: Optional[datetime] = None
    txt_generated_at: Optional[datetime] = None
    activation_date: Optional[datetime] = None
    first_billing_date: Optional[datetime] = None
    tenant_id: Optional[str] = None
    user_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
