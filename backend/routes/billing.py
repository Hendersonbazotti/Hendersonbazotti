"""
Router de Billing - Assinaturas, pagamentos e eventos de cobrança
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import jwt

router = APIRouter(prefix="/billing", tags=["Billing/Financeiro"])
security = HTTPBearer()

db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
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


# ============ MODELS ============

class CompanySubscription(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    plan_name: str = "Portal NR-1 + Treinamentos"
    billing_cycle: str = "mensal"
    amount: float = 299.00
    due_day: int = 10
    status: str = "active"  # active, overdue, blocked
    start_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    next_due_date: Optional[datetime] = None
    grace_days: int = 5
    block_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class PaymentRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    reference_month: str  # YYYY-MM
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


# ============ HELPERS ============

def calculate_next_due_date(start_date: datetime, due_day: int) -> datetime:
    """Calcula próxima data de vencimento"""
    now = datetime.now(timezone.utc)
    next_month = now.replace(day=1) + timedelta(days=32)
    next_month = next_month.replace(day=1)
    
    try:
        due_date = next_month.replace(day=due_day)
    except ValueError:
        due_date = next_month.replace(day=28)
    
    return due_date


async def create_billing_event(company_id: str, event_type: str, message: str, user_id: Optional[str] = None):
    """Cria log de evento de cobrança"""
    event = BillingEventLog(
        company_id=company_id,
        type=event_type,
        message=message,
        created_by_user_id=user_id
    )
    event_dict = event.model_dump()
    event_dict["created_at"] = event_dict["created_at"].isoformat()
    await db.billing_events.insert_one(event_dict)


# ============ ENDPOINTS ============

@router.post("/subscriptions", response_model=CompanySubscription)
async def create_subscription(sub: SubscriptionCreate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Criar assinatura para empresa"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    existing = await db.subscriptions.find_one({"company_id": sub.company_id}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Subscription already exists")
    
    subscription = CompanySubscription(**sub.model_dump())
    subscription.next_due_date = calculate_next_due_date(subscription.start_date, subscription.due_day)
    
    sub_dict = subscription.model_dump()
    sub_dict["start_date"] = sub_dict["start_date"].isoformat()
    sub_dict["created_at"] = sub_dict["created_at"].isoformat()
    if sub_dict.get("next_due_date"):
        sub_dict["next_due_date"] = sub_dict["next_due_date"].isoformat()
    
    await db.subscriptions.insert_one(sub_dict)
    await create_billing_event(sub.company_id, "subscription_created", f"Assinatura criada: {sub.plan_name}", current_user["id"])
    
    return subscription


@router.get("/subscriptions/empresa/{company_id}")
async def get_subscription(company_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Buscar assinatura da empresa"""
    await get_current_user(credentials)
    subscription = await db.subscriptions.find_one({"company_id": company_id}, {"_id": 0})
    return subscription


@router.get("/payments/empresa/{company_id}")
async def get_payments(company_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Listar pagamentos da empresa"""
    await get_current_user(credentials)
    payments = await db.payments.find({"company_id": company_id}, {"_id": 0}).sort("due_date", -1).to_list(100)
    return payments


@router.put("/payments/{payment_id}/mark-paid")
async def mark_payment_paid(payment_id: str, payment_data: PaymentCreate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Marcar pagamento como pago (Admin)"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    payment = await db.payments.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    now = datetime.now(timezone.utc)
    await db.payments.update_one(
        {"id": payment_id},
        {"$set": {
            "status": "paid",
            "paid_at": now.isoformat(),
            "payment_method": payment_data.payment_method,
            "notes": payment_data.notes
        }}
    )
    
    await db.subscriptions.update_one(
        {"company_id": payment["company_id"]},
        {"$set": {"status": "active"}}
    )
    
    await create_billing_event(
        payment["company_id"],
        "payment_confirmed",
        f"Pagamento de {payment['reference_month']} confirmado ({payment_data.payment_method})",
        current_user["id"]
    )
    
    return {"message": "Payment marked as paid"}


@router.post("/check-status")
async def check_billing_status(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Verificar e atualizar status de todas as assinaturas"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    subscriptions = await db.subscriptions.find({"status": {"$ne": "blocked"}}, {"_id": 0}).to_list(1000)
    
    updated = 0
    blocked = 0
    
    for sub in subscriptions:
        next_due = sub.get("next_due_date")
        if not next_due:
            continue
        
        if isinstance(next_due, str):
            next_due = datetime.fromisoformat(next_due.replace("Z", "+00:00"))
        
        grace_days = sub.get("grace_days", 5)
        grace_deadline = next_due + timedelta(days=grace_days)
        
        if now > grace_deadline:
            last_payment = await db.payments.find_one(
                {"company_id": sub["company_id"], "status": "paid"},
                {"_id": 0},
                sort=[("due_date", -1)]
            )
            
            if not last_payment or datetime.fromisoformat(str(last_payment.get("paid_at", "2000-01-01"))) < next_due:
                await db.subscriptions.update_one(
                    {"id": sub["id"]},
                    {"$set": {"status": "blocked", "block_date": now.isoformat()}}
                )
                await create_billing_event(
                    sub["company_id"],
                    "blocked",
                    "Acesso bloqueado por inadimplência"
                )
                blocked += 1
        elif now > next_due:
            if sub.get("status") != "overdue":
                await db.subscriptions.update_one(
                    {"id": sub["id"]},
                    {"$set": {"status": "overdue"}}
                )
                await create_billing_event(
                    sub["company_id"],
                    "overdue_warning",
                    f"Pagamento em atraso. Grace period até {grace_deadline.strftime('%d/%m')}"
                )
                updated += 1
    
    return {
        "checked": len(subscriptions),
        "updated_to_overdue": updated,
        "blocked": blocked
    }


@router.get("/overdue")
async def get_overdue_companies(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Listar empresas inadimplentes"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    overdue_subs = await db.subscriptions.find(
        {"status": {"$in": ["overdue", "blocked"]}},
        {"_id": 0}
    ).to_list(500)
    
    result = []
    for sub in overdue_subs:
        empresa = await db.empresas.find_one({"id": sub["company_id"]}, {"_id": 0, "name": 1, "cnpj": 1})
        result.append({
            **sub,
            "empresa_name": empresa.get("name") if empresa else "N/A",
            "empresa_cnpj": empresa.get("cnpj") if empresa else "N/A"
        })
    
    return result


@router.get("/events/{company_id}")
async def get_billing_events(company_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Histórico de eventos de cobrança"""
    await get_current_user(credentials)
    
    events = await db.billing_events.find(
        {"company_id": company_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return events
