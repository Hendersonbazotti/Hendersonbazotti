"""Commission Models - Rules, Ledger, Payout"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid

class CommissionRule(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str
    basis: str = "subscription_payment"
    percentage: float = 0.20
    fixed_amount: Optional[float] = None
    bonus_primeira_ativacao: float = 400.00
    active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CommissionLedger(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    payment_record_id: str
    rep_id: Optional[str] = None
    cont_id: Optional[str] = None
    role: str
    amount: float
    status: str = "pending"
    available_at: datetime
    paid_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PayoutRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    requester_type: str
    requester_id: str
    requester_name: str
    requester_email: str
    amount_requested: float
    status: str = "requested"
    accepted_terms: bool = False
    terms_pdf_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    processed_at: Optional[datetime] = None
    processed_by_user_id: Optional[str] = None
    notes: Optional[str] = None

class PayoutRequestCreate(BaseModel):
    amount_requested: float
    accepted_terms: bool
