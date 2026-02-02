"""
Billing & Subscription Module for Dr. Line Platform
====================================================
Implements:
- Subscription plans and pricing
- Usage tracking (employees, campaigns, PDFs, exports)
- Franchise limits and overages
- Invoice generation
- Payment status management
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from enum import Enum
import uuid

# =============================================================================
# ENUMS
# =============================================================================

class SubscriptionStatus(str, Enum):
    """Subscription lifecycle status"""
    ACTIVE = "active"               # Ativa e em dia
    TRIAL = "trial"                 # Período de teste
    PAST_DUE = "past_due"           # Inadimplente (ainda com acesso)
    SUSPENDED = "suspended"         # Suspensa (acesso limitado)
    CANCELLED = "cancelled"         # Cancelada

class PaymentStatus(str, Enum):
    """Payment status"""
    PENDING = "pending"
    PAID = "paid"
    OVERDUE = "overdue"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"

class BillingCycle(str, Enum):
    """Billing cycle options"""
    MONTHLY = "monthly"
    QUARTERLY = "quarterly"
    YEARLY = "yearly"

class ExtraPackageType(str, Enum):
    """Types of extra packages"""
    CAMPAIGNS = "campaigns"
    EXPORTS = "exports"
    STORAGE = "storage"
    SMS_CREDITS = "sms_credits"

# =============================================================================
# PRICING CONFIGURATION
# =============================================================================

PRICING_CONFIG = {
    # Base pricing
    "price_per_employee": 29.90,
    "minimum_monthly": 149.50,
    "minimum_employees": 5,
    
    # Family plan
    "family_member_price": 29.90,
    
    # Franchise limits (included in base plan)
    "franchise": {
        "campaigns_per_month": 2,          # Campanhas inclusas/mês
        "pdf_exports_per_month": 10,        # PDFs inclusos/mês
        "dossier_exports_per_month": 2,     # Dossiês inclusos/mês
        "storage_gb": 5,                    # Storage incluso (GB)
        "sms_credits_per_month": 0,         # SMS inclusos/mês (0 = não incluso)
        "email_credits_per_month": 100,     # Emails inclusos/mês
    },
    
    # Overage pricing
    "overage": {
        "campaign_extra": 49.90,            # Por campanha extra
        "pdf_export_extra": 4.90,           # Por PDF extra
        "dossier_export_extra": 19.90,      # Por dossiê extra
        "storage_gb_extra": 9.90,           # Por GB extra/mês
        "sms_credit_extra": 0.25,           # Por SMS extra
        "email_credit_extra": 0.10,         # Por email extra
    },
    
    # Extra packages
    "packages": {
        "campaign_pack_5": {"qty": 5, "price": 199.90, "unit_price": 39.98},
        "campaign_pack_10": {"qty": 10, "price": 349.90, "unit_price": 34.99},
        "export_pack_20": {"qty": 20, "price": 79.90, "unit_price": 3.99},
        "storage_pack_10gb": {"qty": 10, "price": 79.90, "unit_price": 7.99},
        "sms_pack_100": {"qty": 100, "price": 19.90, "unit_price": 0.199},
    },
    
    # Discounts for longer cycles
    "cycle_discounts": {
        BillingCycle.MONTHLY.value: 0,
        BillingCycle.QUARTERLY.value: 5,    # 5% discount
        BillingCycle.YEARLY.value: 15,      # 15% discount
    }
}

# =============================================================================
# PYDANTIC MODELS - Subscription
# =============================================================================

class Subscription(BaseModel):
    """Company subscription"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str  # company_id
    
    # Plan details
    status: SubscriptionStatus = SubscriptionStatus.TRIAL
    billing_cycle: BillingCycle = BillingCycle.MONTHLY
    
    # Employee count (for billing)
    active_employees: int = 0
    family_members: int = 0
    
    # Dates
    trial_ends_at: Optional[datetime] = None
    current_period_start: Optional[datetime] = None
    current_period_end: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None
    
    # Payment info
    payment_method: Optional[str] = None  # pix, boleto, credit_card
    asaas_customer_id: Optional[str] = None
    
    # Metadata
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SubscriptionUsage(BaseModel):
    """Monthly usage tracking"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    
    # Period
    month: int  # 1-12
    year: int
    
    # Usage counts
    campaigns_created: int = 0
    campaigns_limit: int = PRICING_CONFIG["franchise"]["campaigns_per_month"]
    
    pdf_exports: int = 0
    pdf_exports_limit: int = PRICING_CONFIG["franchise"]["pdf_exports_per_month"]
    
    dossier_exports: int = 0
    dossier_exports_limit: int = PRICING_CONFIG["franchise"]["dossier_exports_per_month"]
    
    storage_used_mb: float = 0
    storage_limit_mb: float = PRICING_CONFIG["franchise"]["storage_gb"] * 1024
    
    sms_sent: int = 0
    sms_limit: int = PRICING_CONFIG["franchise"]["sms_credits_per_month"]
    
    emails_sent: int = 0
    emails_limit: int = PRICING_CONFIG["franchise"]["email_credits_per_month"]
    
    # Extra packages purchased
    extra_campaigns: int = 0
    extra_pdf_exports: int = 0
    extra_storage_gb: float = 0
    extra_sms_credits: int = 0
    
    # Calculated
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Invoice(BaseModel):
    """Monthly invoice"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    subscription_id: str
    
    # Period
    month: int
    year: int
    competency: str  # "01/2026"
    
    # Status
    status: PaymentStatus = PaymentStatus.PENDING
    
    # Amounts
    base_amount: float = 0          # Employees × price
    family_amount: float = 0        # Family members × price
    overage_amount: float = 0       # Excedentes
    discount_amount: float = 0      # Descontos (ciclo, cupom)
    total_amount: float = 0
    
    # Details
    employee_count: int = 0
    family_count: int = 0
    
    items: List[Dict[str, Any]] = []  # Line items detail
    
    # Payment
    due_date: Optional[str] = None
    paid_at: Optional[datetime] = None
    payment_method: Optional[str] = None
    payment_id: Optional[str] = None  # Asaas payment ID
    
    # Metadata
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# =============================================================================
# PYDANTIC MODELS - Request/Response
# =============================================================================

class SubscriptionCreate(BaseModel):
    """Create subscription request"""
    billing_cycle: BillingCycle = BillingCycle.MONTHLY
    payment_method: Optional[str] = None

class SubscriptionUpdate(BaseModel):
    """Update subscription request"""
    billing_cycle: Optional[BillingCycle] = None
    payment_method: Optional[str] = None

class UsageIncrement(BaseModel):
    """Increment usage counter"""
    usage_type: str  # campaigns, pdf_exports, dossier_exports, sms, emails
    count: int = 1

class ExtraPackagePurchase(BaseModel):
    """Purchase extra package"""
    package_type: ExtraPackageType
    package_id: str  # e.g., "campaign_pack_5"

class BillingSummary(BaseModel):
    """Billing summary for dashboard"""
    tenant_id: str
    
    # Subscription info
    status: str
    billing_cycle: str
    
    # Current period
    period_start: str
    period_end: str
    days_remaining: int
    
    # Employee counts
    active_employees: int
    family_members: int
    
    # Monthly cost estimate
    base_cost: float
    family_cost: float
    estimated_overage: float
    estimated_total: float
    
    # Usage this period
    usage: Dict[str, Dict[str, Any]]  # {type: {used, limit, remaining, percent}}
    
    # Alerts
    alerts: List[str]

# =============================================================================
# HELPER FUNCTIONS
# =============================================================================

def calculate_monthly_base(employee_count: int) -> float:
    """Calculate base monthly cost for employees"""
    price_per = PRICING_CONFIG["price_per_employee"]
    minimum = PRICING_CONFIG["minimum_monthly"]
    
    calculated = employee_count * price_per
    return max(minimum, calculated)

def calculate_family_cost(family_count: int) -> float:
    """Calculate family members cost"""
    return family_count * PRICING_CONFIG["family_member_price"]

def calculate_overage(usage: dict) -> Dict[str, float]:
    """Calculate overage costs from usage"""
    overage = PRICING_CONFIG["overage"]
    costs = {}
    
    # Campaigns
    campaigns_over = max(0, usage.get("campaigns_created", 0) - usage.get("campaigns_limit", 0) - usage.get("extra_campaigns", 0))
    if campaigns_over > 0:
        costs["campaigns"] = campaigns_over * overage["campaign_extra"]
    
    # PDF exports
    pdf_over = max(0, usage.get("pdf_exports", 0) - usage.get("pdf_exports_limit", 0) - usage.get("extra_pdf_exports", 0))
    if pdf_over > 0:
        costs["pdf_exports"] = pdf_over * overage["pdf_export_extra"]
    
    # Dossier exports
    dossier_over = max(0, usage.get("dossier_exports", 0) - usage.get("dossier_exports_limit", 0))
    if dossier_over > 0:
        costs["dossier_exports"] = dossier_over * overage["dossier_export_extra"]
    
    # Storage
    storage_limit_mb = usage.get("storage_limit_mb", 0) + (usage.get("extra_storage_gb", 0) * 1024)
    storage_over_mb = max(0, usage.get("storage_used_mb", 0) - storage_limit_mb)
    if storage_over_mb > 0:
        costs["storage"] = (storage_over_mb / 1024) * overage["storage_gb_extra"]
    
    # SMS
    sms_over = max(0, usage.get("sms_sent", 0) - usage.get("sms_limit", 0) - usage.get("extra_sms_credits", 0))
    if sms_over > 0:
        costs["sms"] = sms_over * overage["sms_credit_extra"]
    
    # Emails
    emails_over = max(0, usage.get("emails_sent", 0) - usage.get("emails_limit", 0))
    if emails_over > 0:
        costs["emails"] = emails_over * overage["email_credit_extra"]
    
    return costs

def apply_cycle_discount(amount: float, billing_cycle: str) -> float:
    """Apply discount based on billing cycle"""
    discount_percent = PRICING_CONFIG["cycle_discounts"].get(billing_cycle, 0)
    return amount * (1 - discount_percent / 100)

def generate_invoice_items(
    employee_count: int,
    family_count: int,
    usage: dict,
    billing_cycle: str
) -> List[Dict[str, Any]]:
    """Generate detailed invoice line items"""
    items = []
    
    # Base subscription
    base_amount = calculate_monthly_base(employee_count)
    items.append({
        "description": f"Assinatura Dr. Line - {employee_count} colaboradores",
        "quantity": employee_count,
        "unit_price": PRICING_CONFIG["price_per_employee"],
        "amount": base_amount,
        "type": "base"
    })
    
    # Family members
    if family_count > 0:
        family_amount = calculate_family_cost(family_count)
        items.append({
            "description": f"Familiares - {family_count} pessoa(s)",
            "quantity": family_count,
            "unit_price": PRICING_CONFIG["family_member_price"],
            "amount": family_amount,
            "type": "family"
        })
    
    # Overages
    overage_costs = calculate_overage(usage)
    for overage_type, cost in overage_costs.items():
        if cost > 0:
            items.append({
                "description": f"Excedente: {overage_type}",
                "quantity": 1,
                "unit_price": cost,
                "amount": cost,
                "type": "overage"
            })
    
    # Cycle discount
    discount_percent = PRICING_CONFIG["cycle_discounts"].get(billing_cycle, 0)
    if discount_percent > 0:
        subtotal = sum(item["amount"] for item in items)
        discount = subtotal * (discount_percent / 100)
        cycle_label = {
            BillingCycle.QUARTERLY.value: "trimestral",
            BillingCycle.YEARLY.value: "anual"
        }.get(billing_cycle, "")
        items.append({
            "description": f"Desconto {cycle_label} ({discount_percent}%)",
            "quantity": 1,
            "unit_price": -discount,
            "amount": -discount,
            "type": "discount"
        })
    
    return items

def create_trial_subscription(tenant_id: str, trial_days: int = 14) -> dict:
    """Create a new trial subscription"""
    now = datetime.now(timezone.utc)
    trial_end = now + timedelta(days=trial_days)
    
    return Subscription(
        tenant_id=tenant_id,
        status=SubscriptionStatus.TRIAL,
        billing_cycle=BillingCycle.MONTHLY,
        trial_ends_at=trial_end,
        current_period_start=now,
        current_period_end=trial_end
    ).model_dump()

def create_monthly_usage(tenant_id: str, month: int, year: int) -> dict:
    """Create usage tracking for a month"""
    return SubscriptionUsage(
        tenant_id=tenant_id,
        month=month,
        year=year
    ).model_dump()

def get_usage_summary(usage: dict) -> Dict[str, Dict[str, Any]]:
    """Get usage summary with percentages"""
    summary = {}
    
    # Campaigns
    campaigns_total = usage.get("campaigns_limit", 0) + usage.get("extra_campaigns", 0)
    campaigns_used = usage.get("campaigns_created", 0)
    summary["campaigns"] = {
        "used": campaigns_used,
        "limit": campaigns_total,
        "remaining": max(0, campaigns_total - campaigns_used),
        "percent": round((campaigns_used / campaigns_total * 100) if campaigns_total > 0 else 0, 1),
        "label": "Campanhas"
    }
    
    # PDF exports
    pdf_total = usage.get("pdf_exports_limit", 0) + usage.get("extra_pdf_exports", 0)
    pdf_used = usage.get("pdf_exports", 0)
    summary["pdf_exports"] = {
        "used": pdf_used,
        "limit": pdf_total,
        "remaining": max(0, pdf_total - pdf_used),
        "percent": round((pdf_used / pdf_total * 100) if pdf_total > 0 else 0, 1),
        "label": "Exportações PDF"
    }
    
    # Storage
    storage_total = usage.get("storage_limit_mb", 0) + (usage.get("extra_storage_gb", 0) * 1024)
    storage_used = usage.get("storage_used_mb", 0)
    summary["storage"] = {
        "used": round(storage_used / 1024, 2),  # Convert to GB
        "limit": round(storage_total / 1024, 2),
        "remaining": round(max(0, storage_total - storage_used) / 1024, 2),
        "percent": round((storage_used / storage_total * 100) if storage_total > 0 else 0, 1),
        "label": "Armazenamento (GB)",
        "unit": "GB"
    }
    
    # Emails
    emails_total = usage.get("emails_limit", 0)
    emails_used = usage.get("emails_sent", 0)
    summary["emails"] = {
        "used": emails_used,
        "limit": emails_total,
        "remaining": max(0, emails_total - emails_used),
        "percent": round((emails_used / emails_total * 100) if emails_total > 0 else 0, 1),
        "label": "Emails"
    }
    
    return summary

def generate_usage_alerts(usage: dict) -> List[str]:
    """Generate alerts based on usage"""
    alerts = []
    summary = get_usage_summary(usage)
    
    for key, data in summary.items():
        if data["percent"] >= 100:
            alerts.append(f"⚠️ Limite de {data['label']} atingido! Excedentes serão cobrados.")
        elif data["percent"] >= 80:
            alerts.append(f"⚡ {data['label']}: {data['percent']}% utilizado")
    
    return alerts

# =============================================================================
# STATUS LABELS
# =============================================================================

STATUS_LABELS = {
    SubscriptionStatus.ACTIVE.value: "Ativa",
    SubscriptionStatus.TRIAL.value: "Período de Teste",
    SubscriptionStatus.PAST_DUE.value: "Pagamento Pendente",
    SubscriptionStatus.SUSPENDED.value: "Suspensa",
    SubscriptionStatus.CANCELLED.value: "Cancelada"
}

PAYMENT_STATUS_LABELS = {
    PaymentStatus.PENDING.value: "Pendente",
    PaymentStatus.PAID.value: "Pago",
    PaymentStatus.OVERDUE.value: "Vencido",
    PaymentStatus.CANCELLED.value: "Cancelado",
    PaymentStatus.REFUNDED.value: "Estornado"
}

def get_status_label(status: str) -> str:
    return STATUS_LABELS.get(status, status)

def get_payment_status_label(status: str) -> str:
    return PAYMENT_STATUS_LABELS.get(status, status)
