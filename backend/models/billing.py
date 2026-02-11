"""Billing Models - Subscription, Payment, Events"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid

class CompanySubscription(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    plan_name: str = "Portal NR-1 + Treinamentos"
    billing_cycle: str = "mensal"
    amount: float = 299.00
    due_day: int = 10
    status: str = "active"
    start_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    next_due_date: Optional[datetime] = None
    grace_days: int = 5
    block_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PaymentRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    reference_month: str
    due_date: datetime
    amount: float
    paid_at: Optional[datetime] = None
    payment_method: Optional[str] = None
    status: str = "pending"
    notes: Optional[str] = None
    external_provider: Optional[str] = None
    external_charge_id: Optional[str] = None
    invoice_url: Optional[str] = None
    pix_qr_code: Optional[str] = None
    boleto_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BillingEventLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    type: str
    message: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_by_user_id: Optional[str] = None

class SubscriptionCreate(BaseModel):
    company_id: str
    plan_name: str = "Portal NR-1 + Treinamentos"
    amount: float = 299.00
    due_day: int = 10

class PaymentCreate(BaseModel):
    company_id: str
    reference_month: str
    payment_method: str
    notes: Optional[str] = None
