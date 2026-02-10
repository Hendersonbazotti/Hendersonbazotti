"""
Router Financeiro - Assinaturas, pagamentos, comissões
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone, timedelta
import uuid

router = APIRouter(prefix="/financeiro", tags=["Financeiro"])

# Database injetado
db = None

def set_database(database):
    global db
    db = database


# ============ MODELS ============

class SubscriptionCreate(BaseModel):
    company_id: str
    plan_name: str = "Portal NR-1 + Treinamentos"
    amount: float = 299.00
    due_day: int = 10

class PaymentMarkPaid(BaseModel):
    payment_method: str
    notes: Optional[str] = None

class CommissionCreate(BaseModel):
    beneficiary_id: str
    beneficiary_type: str
    company_id: str
    amount: float
    percentage: float
    reference_month: str
    description: Optional[str] = None


# ============ HELPERS ============

def calculate_next_due_date(due_day: int) -> datetime:
    now = datetime.now(timezone.utc)
    if now.day > due_day:
        next_month = now.replace(day=1) + timedelta(days=32)
        next_month = next_month.replace(day=1)
    else:
        next_month = now.replace(day=1)
    
    try:
        due_date = next_month.replace(day=due_day)
    except ValueError:
        due_date = next_month.replace(day=28)
    
    return due_date


# ============ ASSINATURAS ============

@router.get("/subscriptions/empresa/{company_id}")
async def get_subscription(company_id: str):
    """Obter assinatura da empresa"""
    if db is None:
        return None
    
    subscription = await db.subscriptions.find_one(
        {"company_id": company_id, "status": {"$ne": "cancelled"}},
        {"_id": 0}
    )
    return subscription


@router.post("/subscriptions")
async def create_subscription(sub: SubscriptionCreate):
    """Criar assinatura para empresa"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    existing = await db.subscriptions.find_one({"company_id": sub.company_id, "status": {"$ne": "cancelled"}})
    if existing:
        raise HTTPException(status_code=400, detail="Empresa já possui assinatura ativa")
    
    subscription = {
        "id": str(uuid.uuid4()),
        "company_id": sub.company_id,
        "plan_name": sub.plan_name,
        "amount": sub.amount,
        "due_day": sub.due_day,
        "status": "active",
        "start_date": datetime.now(timezone.utc).isoformat(),
        "next_due_date": calculate_next_due_date(sub.due_day).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.subscriptions.insert_one(subscription)
    return {"success": True, "subscription": {k: v for k, v in subscription.items() if k != "_id"}}


# ============ PAGAMENTOS ============

@router.get("/payments/empresa/{company_id}")
async def list_payments(company_id: str):
    """Listar pagamentos da empresa"""
    if db is None:
        return []
    
    payments = await db.payments.find(
        {"company_id": company_id},
        {"_id": 0}
    ).sort("due_date", -1).to_list(100)
    return payments


@router.put("/payments/{payment_id}/mark-paid")
async def mark_payment_paid(payment_id: str, data: PaymentMarkPaid):
    """Marcar pagamento como pago"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    payment = await db.payments.find_one({"id": payment_id})
    if not payment:
        raise HTTPException(status_code=404, detail="Pagamento não encontrado")
    
    await db.payments.update_one(
        {"id": payment_id},
        {"$set": {
            "status": "paid",
            "paid_at": datetime.now(timezone.utc).isoformat(),
            "payment_method": data.payment_method,
            "notes": data.notes
        }}
    )
    
    # Desbloquear empresa se estava bloqueada
    await db.subscriptions.update_one(
        {"company_id": payment["company_id"], "status": "blocked"},
        {"$set": {"status": "active"}}
    )
    
    return {"success": True, "message": "Pagamento confirmado"}


# ============ COMISSÕES ============

@router.get("/comissoes/{beneficiary_id}")
async def get_commissions(beneficiary_id: str, status: Optional[str] = None):
    """Listar comissões do beneficiário"""
    if db is None:
        return []
    
    query = {"beneficiary_id": beneficiary_id}
    if status:
        query["status"] = status
    
    commissions = await db.commissions.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return commissions


@router.post("/comissoes")
async def create_commission(commission: CommissionCreate):
    """Criar registro de comissão"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    commission_record = {
        "id": str(uuid.uuid4()),
        "beneficiary_id": commission.beneficiary_id,
        "beneficiary_type": commission.beneficiary_type,
        "company_id": commission.company_id,
        "amount": commission.amount,
        "percentage": commission.percentage,
        "reference_month": commission.reference_month,
        "description": commission.description,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.commissions.insert_one(commission_record)
    return {"success": True, "commission": {k: v for k, v in commission_record.items() if k != "_id"}}


@router.put("/comissoes/{commission_id}/approve")
async def approve_commission(commission_id: str):
    """Aprovar comissão para pagamento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.commissions.update_one(
        {"id": commission_id, "status": "pending"},
        {"$set": {"status": "approved", "approved_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=400, detail="Comissão não encontrada ou já processada")
    
    return {"success": True, "message": "Comissão aprovada"}


@router.put("/comissoes/{commission_id}/mark-paid")
async def mark_commission_paid(commission_id: str):
    """Marcar comissão como paga"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.commissions.update_one(
        {"id": commission_id, "status": "approved"},
        {"$set": {"status": "paid", "paid_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=400, detail="Comissão não encontrada ou não aprovada")
    
    return {"success": True, "message": "Comissão marcada como paga"}


# ============ ESTATÍSTICAS ============

@router.get("/stats/empresa/{company_id}")
async def get_financial_stats(company_id: str):
    """Estatísticas financeiras da empresa"""
    if db is None:
        return {}
    
    # Total pago
    paid_pipeline = [
        {"$match": {"company_id": company_id, "status": "paid"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}, "count": {"$sum": 1}}}
    ]
    paid_result = await db.payments.aggregate(paid_pipeline).to_list(1)
    
    # Pendente
    pending_pipeline = [
        {"$match": {"company_id": company_id, "status": "pending"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}, "count": {"$sum": 1}}}
    ]
    pending_result = await db.payments.aggregate(pending_pipeline).to_list(1)
    
    subscription = await db.subscriptions.find_one(
        {"company_id": company_id, "status": {"$ne": "cancelled"}},
        {"_id": 0, "plan_name": 1, "amount": 1, "status": 1, "next_due_date": 1}
    )
    
    return {
        "total_paid": paid_result[0]["total"] if paid_result else 0,
        "payments_count": paid_result[0]["count"] if paid_result else 0,
        "pending_amount": pending_result[0]["total"] if pending_result else 0,
        "pending_count": pending_result[0]["count"] if pending_result else 0,
        "subscription": subscription
    }


@router.get("/stats/comissoes/{beneficiary_id}")
async def get_commission_stats(beneficiary_id: str):
    """Estatísticas de comissões do beneficiário"""
    if db is None:
        return {}
    
    pipeline = [
        {"$match": {"beneficiary_id": beneficiary_id}},
        {"$group": {
            "_id": "$status",
            "total": {"$sum": "$amount"},
            "count": {"$sum": 1}
        }}
    ]
    
    results = await db.commissions.aggregate(pipeline).to_list(10)
    
    stats = {"pending": {"total": 0, "count": 0}, "approved": {"total": 0, "count": 0}, "paid": {"total": 0, "count": 0}}
    for r in results:
        if r["_id"] in stats:
            stats[r["_id"]] = {"total": r["total"], "count": r["count"]}
    
    return stats
