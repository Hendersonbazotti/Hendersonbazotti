"""
Billing Routes for Dr. Line Platform
=====================================
Endpoints for subscription and billing management:
- Subscription status and management
- Usage tracking
- Invoice generation and history
- Extra packages purchase
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import uuid
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from billing_module import (
    Subscription, SubscriptionCreate, SubscriptionUpdate,
    SubscriptionUsage, UsageIncrement,
    Invoice, PaymentStatus,
    SubscriptionStatus, BillingCycle, ExtraPackageType,
    BillingSummary, ExtraPackagePurchase,
    PRICING_CONFIG,
    calculate_monthly_base, calculate_family_cost, calculate_overage,
    apply_cycle_discount, generate_invoice_items,
    create_trial_subscription, create_monthly_usage,
    get_usage_summary, generate_usage_alerts,
    get_status_label, get_payment_status_label
)
from rbac_module import (
    TenantContext, get_tenant_context, Permission,
    AuditActionType, log_audit_action
)

router = APIRouter(prefix="/billing", tags=["Billing"])

# Will be set by main app
db = None

def set_db(database):
    global db
    db = database

# Dependency will be injected directly from the main app's security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt

security = HTTPBearer()

# Settings will be injected
_jwt_secret = None
_jwt_algorithm = "HS256"

def set_jwt_config(secret, algorithm="HS256"):
    global _jwt_secret, _jwt_algorithm
    _jwt_secret = secret
    _jwt_algorithm = algorithm

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Authenticate user from JWT token"""
    if _jwt_secret is None:
        raise HTTPException(status_code=500, detail="JWT not configured")
    try:
        token = credentials.credentials
        payload = jwt.decode(token, _jwt_secret, algorithms=[_jwt_algorithm])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

# =============================================================================
# SUBSCRIPTION ENDPOINTS
# =============================================================================

@router.get("/subscription")
async def get_subscription(
    current_user: dict = Depends(get_current_user)
):
    """Get current subscription for the tenant"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    subscription = await db.subscriptions.find_one({"tenant_id": ctx.tenant_id})
    
    if not subscription:
        # Create trial subscription if none exists
        subscription = create_trial_subscription(ctx.tenant_id)
        await db.subscriptions.insert_one(subscription)
    
    if "_id" in subscription:
        del subscription["_id"]
    
    # Add computed fields
    subscription["status_label"] = get_status_label(subscription.get("status", ""))
    
    # Calculate days remaining
    if subscription.get("current_period_end"):
        end_date = subscription["current_period_end"]
        if isinstance(end_date, str):
            end_date = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
        days_remaining = (end_date - datetime.now(timezone.utc)).days
        subscription["days_remaining"] = max(0, days_remaining)
    
    return subscription

@router.put("/subscription")
async def update_subscription(
    data: SubscriptionUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update subscription settings"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    # Check permission (company_admin only)
    if not ctx.has_permission(Permission.MANAGE_BILLING):
        raise HTTPException(status_code=403, detail="Sem permissão para gerenciar cobrança")
    
    updates = data.model_dump(exclude_unset=True)
    updates["updated_at"] = datetime.now(timezone.utc)
    
    await db.subscriptions.update_one(
        {"tenant_id": ctx.tenant_id},
        {"$set": updates}
    )
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.BILLING_UPDATED,
        "subscription", ctx.tenant_id,
        {"updated_fields": list(updates.keys())}
    )
    
    return {"message": "Assinatura atualizada com sucesso"}

@router.post("/subscription/activate")
async def activate_subscription(
    payment_method: str = "pix",
    current_user: dict = Depends(get_current_user)
):
    """Activate subscription (end trial)"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    subscription = await db.subscriptions.find_one({"tenant_id": ctx.tenant_id})
    
    if not subscription:
        raise HTTPException(status_code=404, detail="Assinatura não encontrada")
    
    now = datetime.now(timezone.utc)
    
    # Calculate period end based on billing cycle
    cycle = subscription.get("billing_cycle", BillingCycle.MONTHLY.value)
    if cycle == BillingCycle.MONTHLY.value:
        period_end = now + timedelta(days=30)
    elif cycle == BillingCycle.QUARTERLY.value:
        period_end = now + timedelta(days=90)
    else:  # yearly
        period_end = now + timedelta(days=365)
    
    await db.subscriptions.update_one(
        {"tenant_id": ctx.tenant_id},
        {"$set": {
            "status": SubscriptionStatus.ACTIVE.value,
            "payment_method": payment_method,
            "current_period_start": now,
            "current_period_end": period_end,
            "updated_at": now
        }}
    )
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.BILLING_UPDATED,
        "subscription", ctx.tenant_id,
        {"action": "activated", "payment_method": payment_method}
    )
    
    return {"message": "Assinatura ativada com sucesso", "period_end": period_end.isoformat()}

# =============================================================================
# USAGE TRACKING
# =============================================================================

@router.get("/usage")
async def get_current_usage(
    current_user: dict = Depends(get_current_user)
):
    """Get current month's usage"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    now = datetime.now(timezone.utc)
    month = now.month
    year = now.year
    
    usage = await db.subscription_usage.find_one({
        "tenant_id": ctx.tenant_id,
        "month": month,
        "year": year
    })
    
    if not usage:
        # Create usage record for current month
        usage = create_monthly_usage(ctx.tenant_id, month, year)
        await db.subscription_usage.insert_one(usage)
    
    if "_id" in usage:
        del usage["_id"]
    
    # Add summary
    usage["summary"] = get_usage_summary(usage)
    usage["alerts"] = generate_usage_alerts(usage)
    
    return usage

@router.post("/usage/increment")
async def increment_usage(
    data: UsageIncrement,
    current_user: dict = Depends(get_current_user)
):
    """Increment a usage counter (internal use)"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    now = datetime.now(timezone.utc)
    month = now.month
    year = now.year
    
    # Map usage type to field
    field_map = {
        "campaigns": "campaigns_created",
        "pdf_exports": "pdf_exports",
        "dossier_exports": "dossier_exports",
        "sms": "sms_sent",
        "emails": "emails_sent"
    }
    
    field = field_map.get(data.usage_type)
    if not field:
        raise HTTPException(status_code=400, detail=f"Tipo de uso inválido: {data.usage_type}")
    
    # Upsert usage record
    await db.subscription_usage.update_one(
        {"tenant_id": ctx.tenant_id, "month": month, "year": year},
        {
            "$inc": {field: data.count},
            "$set": {"updated_at": now},
            "$setOnInsert": create_monthly_usage(ctx.tenant_id, month, year)
        },
        upsert=True
    )
    
    return {"message": f"Uso de {data.usage_type} incrementado em {data.count}"}

# =============================================================================
# BILLING SUMMARY
# =============================================================================

@router.get("/summary")
async def get_billing_summary(
    current_user: dict = Depends(get_current_user)
):
    """Get complete billing summary for dashboard"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    # Get subscription
    subscription = await db.subscriptions.find_one({"tenant_id": ctx.tenant_id})
    if not subscription:
        subscription = create_trial_subscription(ctx.tenant_id)
        await db.subscriptions.insert_one(subscription)
    
    # Get current usage
    now = datetime.now(timezone.utc)
    usage = await db.subscription_usage.find_one({
        "tenant_id": ctx.tenant_id,
        "month": now.month,
        "year": now.year
    })
    if not usage:
        usage = create_monthly_usage(ctx.tenant_id, now.month, now.year)
    
    # Get employee count
    employee_count = subscription.get("active_employees", 0)
    if db.employees is not None:
        employee_count = await db.employees.count_documents({
            "tenant_id": ctx.tenant_id,
            "status": "active"
        })
    
    # Get family count
    family_count = subscription.get("family_members", 0)
    if db.family_members is not None:
        family_count = await db.family_members.count_documents({
            "tenant_id": ctx.tenant_id,
            "status": "active"
        })
    
    # Calculate costs
    base_cost = calculate_monthly_base(employee_count)
    family_cost = calculate_family_cost(family_count)
    
    overage_costs = calculate_overage(usage)
    overage_total = sum(overage_costs.values())
    
    estimated_total = apply_cycle_discount(
        base_cost + family_cost + overage_total,
        subscription.get("billing_cycle", BillingCycle.MONTHLY.value)
    )
    
    # Period dates
    period_start = subscription.get("current_period_start")
    period_end = subscription.get("current_period_end")
    
    if isinstance(period_start, datetime):
        period_start = period_start.strftime("%d/%m/%Y")
    if isinstance(period_end, datetime):
        days_remaining = (period_end - now).days
        period_end = period_end.strftime("%d/%m/%Y")
    else:
        days_remaining = 0
    
    return BillingSummary(
        tenant_id=ctx.tenant_id,
        status=get_status_label(subscription.get("status", "")),
        billing_cycle=subscription.get("billing_cycle", "monthly"),
        period_start=period_start or "",
        period_end=period_end or "",
        days_remaining=max(0, days_remaining),
        active_employees=employee_count,
        family_members=family_count,
        base_cost=round(base_cost, 2),
        family_cost=round(family_cost, 2),
        estimated_overage=round(overage_total, 2),
        estimated_total=round(estimated_total, 2),
        usage=get_usage_summary(usage),
        alerts=generate_usage_alerts(usage)
    ).model_dump()

# =============================================================================
# INVOICES
# =============================================================================

@router.get("/invoices")
async def list_invoices(
    status: Optional[str] = None,
    limit: int = 12,
    current_user: dict = Depends(get_current_user)
):
    """List invoice history"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    query = {"tenant_id": ctx.tenant_id}
    if status:
        query["status"] = status
    
    invoices = await db.invoices.find(query).sort([("year", -1), ("month", -1)]).limit(limit).to_list(limit)
    
    for inv in invoices:
        if "_id" in inv:
            del inv["_id"]
        inv["status_label"] = get_payment_status_label(inv.get("status", ""))
    
    return invoices

@router.get("/invoices/{invoice_id}")
async def get_invoice(
    invoice_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get invoice details"""
    ctx = get_tenant_context(current_user)
    
    invoice = await db.invoices.find_one({"id": invoice_id})
    
    if not invoice:
        raise HTTPException(status_code=404, detail="Fatura não encontrada")
    
    if invoice.get("tenant_id") != ctx.tenant_id and not ctx.is_admin:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    if "_id" in invoice:
        del invoice["_id"]
    
    invoice["status_label"] = get_payment_status_label(invoice.get("status", ""))
    
    return invoice

@router.post("/invoices/generate")
async def generate_invoice(
    month: Optional[int] = None,
    year: Optional[int] = None,
    current_user: dict = Depends(get_current_user)
):
    """Generate invoice for a period (admin or scheduled)"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    now = datetime.now(timezone.utc)
    if not month:
        month = now.month
    if not year:
        year = now.year
    
    # Check if invoice already exists
    existing = await db.invoices.find_one({
        "tenant_id": ctx.tenant_id,
        "month": month,
        "year": year
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="Fatura já existe para este período")
    
    # Get subscription
    subscription = await db.subscriptions.find_one({"tenant_id": ctx.tenant_id})
    if not subscription:
        raise HTTPException(status_code=404, detail="Assinatura não encontrada")
    
    # Get usage
    usage = await db.subscription_usage.find_one({
        "tenant_id": ctx.tenant_id,
        "month": month,
        "year": year
    })
    if not usage:
        usage = {}
    
    # Get counts
    employee_count = subscription.get("active_employees", 0)
    family_count = subscription.get("family_members", 0)
    billing_cycle = subscription.get("billing_cycle", BillingCycle.MONTHLY.value)
    
    # Generate items
    items = generate_invoice_items(employee_count, family_count, usage, billing_cycle)
    
    # Calculate totals
    base_amount = calculate_monthly_base(employee_count)
    family_amount = calculate_family_cost(family_count)
    overage_costs = calculate_overage(usage)
    overage_amount = sum(overage_costs.values())
    
    discount_percent = PRICING_CONFIG["cycle_discounts"].get(billing_cycle, 0)
    subtotal = base_amount + family_amount + overage_amount
    discount_amount = subtotal * (discount_percent / 100)
    total_amount = subtotal - discount_amount
    
    # Due date (10 days from now)
    due_date = (now + timedelta(days=10)).strftime("%Y-%m-%d")
    
    invoice = Invoice(
        tenant_id=ctx.tenant_id,
        subscription_id=subscription.get("id", ""),
        month=month,
        year=year,
        competency=f"{month:02d}/{year}",
        status=PaymentStatus.PENDING,
        base_amount=round(base_amount, 2),
        family_amount=round(family_amount, 2),
        overage_amount=round(overage_amount, 2),
        discount_amount=round(discount_amount, 2),
        total_amount=round(total_amount, 2),
        employee_count=employee_count,
        family_count=family_count,
        items=items,
        due_date=due_date
    )
    
    invoice_dict = invoice.model_dump()
    await db.invoices.insert_one(invoice_dict)
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.INVOICE_GENERATED,
        "invoice", invoice.id,
        {"competency": invoice.competency, "total": invoice.total_amount}
    )
    
    if "_id" in invoice_dict:
        del invoice_dict["_id"]
    
    return invoice_dict

# =============================================================================
# EXTRA PACKAGES
# =============================================================================

@router.get("/packages")
async def list_packages():
    """List available extra packages"""
    packages = []
    
    for pkg_id, pkg_data in PRICING_CONFIG["packages"].items():
        pkg_type = pkg_id.split("_")[0]  # campaign, export, storage, sms
        packages.append({
            "id": pkg_id,
            "type": pkg_type,
            "quantity": pkg_data["qty"],
            "price": pkg_data["price"],
            "unit_price": pkg_data["unit_price"],
            "description": _get_package_description(pkg_id)
        })
    
    return packages

def _get_package_description(pkg_id: str) -> str:
    """Get package description"""
    descriptions = {
        "campaign_pack_5": "Pacote de 5 campanhas extras",
        "campaign_pack_10": "Pacote de 10 campanhas extras",
        "export_pack_20": "Pacote de 20 exportações PDF extras",
        "storage_pack_10gb": "Pacote de 10GB de armazenamento extra",
        "sms_pack_100": "Pacote de 100 créditos SMS"
    }
    return descriptions.get(pkg_id, pkg_id)

@router.post("/packages/purchase")
async def purchase_package(
    data: ExtraPackagePurchase,
    current_user: dict = Depends(get_current_user)
):
    """Purchase an extra package"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    if not ctx.has_permission(Permission.MANAGE_BILLING):
        raise HTTPException(status_code=403, detail="Sem permissão para comprar pacotes")
    
    # Validate package
    pkg_data = PRICING_CONFIG["packages"].get(data.package_id)
    if not pkg_data:
        raise HTTPException(status_code=404, detail="Pacote não encontrado")
    
    now = datetime.now(timezone.utc)
    
    # Map package type to usage field
    field_map = {
        "campaign": "extra_campaigns",
        "export": "extra_pdf_exports",
        "storage": "extra_storage_gb",
        "sms": "extra_sms_credits"
    }
    
    pkg_type = data.package_id.split("_")[0]
    field = field_map.get(pkg_type)
    
    if field:
        await db.subscription_usage.update_one(
            {"tenant_id": ctx.tenant_id, "month": now.month, "year": now.year},
            {
                "$inc": {field: pkg_data["qty"]},
                "$set": {"updated_at": now}
            },
            upsert=True
        )
    
    # Record purchase
    purchase_record = {
        "id": str(uuid.uuid4()),
        "tenant_id": ctx.tenant_id,
        "package_id": data.package_id,
        "quantity": pkg_data["qty"],
        "price": pkg_data["price"],
        "purchased_by": ctx.user_id,
        "purchased_at": now
    }
    await db.package_purchases.insert_one(purchase_record)
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.BILLING_UPDATED,
        "package_purchase", purchase_record["id"],
        {"package_id": data.package_id, "price": pkg_data["price"]}
    )
    
    return {
        "message": f"Pacote '{data.package_id}' adquirido com sucesso",
        "quantity_added": pkg_data["qty"],
        "price": pkg_data["price"]
    }

# =============================================================================
# PRICING INFO
# =============================================================================

@router.get("/pricing")
async def get_pricing():
    """Get current pricing configuration"""
    return {
        "price_per_employee": PRICING_CONFIG["price_per_employee"],
        "minimum_monthly": PRICING_CONFIG["minimum_monthly"],
        "minimum_employees": PRICING_CONFIG["minimum_employees"],
        "family_member_price": PRICING_CONFIG["family_member_price"],
        "franchise": PRICING_CONFIG["franchise"],
        "overage": PRICING_CONFIG["overage"],
        "cycle_discounts": PRICING_CONFIG["cycle_discounts"]
    }

@router.get("/estimate")
async def estimate_cost(
    employees: int,
    family_members: int = 0,
    billing_cycle: str = "monthly"
):
    """Estimate monthly cost"""
    base = calculate_monthly_base(employees)
    family = calculate_family_cost(family_members)
    subtotal = base + family
    total = apply_cycle_discount(subtotal, billing_cycle)
    
    discount_percent = PRICING_CONFIG["cycle_discounts"].get(billing_cycle, 0)
    
    return {
        "employees": employees,
        "family_members": family_members,
        "billing_cycle": billing_cycle,
        "base_cost": round(base, 2),
        "family_cost": round(family, 2),
        "subtotal": round(subtotal, 2),
        "discount_percent": discount_percent,
        "discount_amount": round(subtotal - total, 2),
        "total": round(total, 2),
        "per_employee": PRICING_CONFIG["price_per_employee"]
    }
