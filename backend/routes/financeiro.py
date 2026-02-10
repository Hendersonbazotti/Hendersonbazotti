"""
Router Financeiro - Assinaturas, pagamentos, comissões
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid

router = APIRouter(prefix="/financeiro", tags=["Financeiro"])

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============ MODELS ============

class SubscriptionCreate(BaseModel):
    company_id: str
    plan_name: str = "Portal NR-1 + Treinamentos"
    amount: float = 299.00
    due_day: int = 10
    billing_cycle: str = "mensal"

class SubscriptionUpdate(BaseModel):
    plan_name: Optional[str] = None
    amount: Optional[float] = None
    due_day: Optional[int] = None
    status: Optional[str] = None

class PaymentCreate(BaseModel):
    company_id: str
    reference_month: str  # YYYY-MM
    amount: float
    due_date: Optional[str] = None

class PaymentMarkPaid(BaseModel):
    payment_method: str  # pix, boleto, transfer, asaas
    notes: Optional[str] = None
    paid_at: Optional[str] = None

class CommissionCreate(BaseModel):
    beneficiary_id: str
    beneficiary_type: str  # representante, contabilidade
    company_id: str
    amount: float
    percentage: float
    reference_month: str
    description: Optional[str] = None

class BankDataUpdate(BaseModel):
    bank_name: Optional[str] = None
    bank_code: Optional[str] = None
    agency: Optional[str] = None
    account: Optional[str] = None
    account_type: Optional[str] = None  # corrente, poupanca
    pix_key: Optional[str] = None
    pix_key_type: Optional[str] = None  # cpf, cnpj, email, phone, random


# ============ HELPERS ============

def calculate_next_due_date(due_day: int) -> datetime:
    """Calcula próxima data de vencimento"""
    now = datetime.now(timezone.utc)
    
    # Se já passou o dia de vencimento este mês, vai para próximo mês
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


async def create_billing_event(company_id: str, event_type: str, message: str, user_id: Optional[str] = None):
    """Cria log de evento de cobrança"""
    event = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "type": event_type,
        "message": message,
        "created_by_user_id": user_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.billing_events.insert_one(event)


# ============ ASSINATURAS ============

@router.post("/subscriptions")
async def create_subscription(
    sub: SubscriptionCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Criar assinatura para empresa"""
    if current_user["role"] not in ["admin", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    # Verificar se já existe assinatura
    existing = await db.subscriptions.find_one({"company_id": sub.company_id, "status": {"$ne": "cancelled"}})
    if existing:
        raise HTTPException(status_code=400, detail="Empresa já possui assinatura ativa")
    
    subscription = {
        "id": str(uuid.uuid4()),
        "company_id": sub.company_id,
        "plan_name": sub.plan_name,
        "amount": sub.amount,
        "due_day": sub.due_day,
        "billing_cycle": sub.billing_cycle,
        "status": "active",
        "start_date": datetime.now(timezone.utc).isoformat(),
        "next_due_date": calculate_next_due_date(sub.due_day).isoformat(),
        "grace_days": 5,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    
    await db.subscriptions.insert_one(subscription)
    await create_billing_event(sub.company_id, "subscription_created", f"Assinatura criada: {sub.plan_name}", current_user["id"])
    
    return {"success": True, "subscription": {k: v for k, v in subscription.items() if k != "_id"}}


@router.get("/subscriptions/empresa/{company_id}")
async def get_subscription(company_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Obter assinatura da empresa"""
    subscription = await db.subscriptions.find_one(
        {"company_id": company_id, "status": {"$ne": "cancelled"}},
        {"_id": 0}
    )
    return subscription


@router.put("/subscriptions/{subscription_id}")
async def update_subscription(
    subscription_id: str,
    update: SubscriptionUpdate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualizar assinatura"""
    if current_user["role"] not in ["admin"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    update_data["updated_by"] = current_user["id"]
    
    await db.subscriptions.update_one(
        {"id": subscription_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Assinatura atualizada"}


# ============ PAGAMENTOS ============

@router.get("/payments/empresa/{company_id}")
async def list_payments(company_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Listar pagamentos da empresa"""
    payments = await db.payments.find(
        {"company_id": company_id},
        {"_id": 0}
    ).sort("due_date", -1).to_list(100)
    return payments


@router.post("/payments")
async def create_payment(
    payment: PaymentCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Criar registro de pagamento/cobrança"""
    if current_user["role"] not in ["admin", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    # Verificar se já existe para o mês
    existing = await db.payments.find_one({
        "company_id": payment.company_id,
        "reference_month": payment.reference_month
    })
    if existing:
        raise HTTPException(status_code=400, detail="Já existe pagamento para este mês")
    
    due_date = payment.due_date or datetime.now(timezone.utc).isoformat()
    
    payment_record = {
        "id": str(uuid.uuid4()),
        "company_id": payment.company_id,
        "reference_month": payment.reference_month,
        "amount": payment.amount,
        "due_date": due_date,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    
    await db.payments.insert_one(payment_record)
    await create_billing_event(payment.company_id, "invoice_created", f"Cobrança criada: {payment.reference_month}", current_user["id"])
    
    return {"success": True, "payment": {k: v for k, v in payment_record.items() if k != "_id"}}


@router.put("/payments/{payment_id}/mark-paid")
async def mark_payment_paid(
    payment_id: str,
    data: PaymentMarkPaid,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Marcar pagamento como pago"""
    if current_user["role"] not in ["admin", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    payment = await db.payments.find_one({"id": payment_id})
    if not payment:
        raise HTTPException(status_code=404, detail="Pagamento não encontrado")
    
    paid_at = data.paid_at or datetime.now(timezone.utc).isoformat()
    
    await db.payments.update_one(
        {"id": payment_id},
        {"$set": {
            "status": "paid",
            "paid_at": paid_at,
            "payment_method": data.payment_method,
            "notes": data.notes,
            "marked_paid_by": current_user["id"],
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    await create_billing_event(
        payment["company_id"],
        "payment_confirmed",
        f"Pagamento confirmado via {data.payment_method}",
        current_user["id"]
    )
    
    # Desbloquear empresa se estava bloqueada
    await db.subscriptions.update_one(
        {"company_id": payment["company_id"], "status": "blocked"},
        {"$set": {"status": "active", "unblocked_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"success": True, "message": "Pagamento confirmado"}


# ============ COMISSÕES ============

@router.get("/comissoes/{beneficiary_id}")
async def get_commissions(
    beneficiary_id: str,
    status: Optional[str] = None,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Listar comissões do beneficiário"""
    query = {"beneficiary_id": beneficiary_id}
    if status:
        query["status"] = status
    
    commissions = await db.commissions.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return commissions


@router.post("/comissoes")
async def create_commission(
    commission: CommissionCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Criar registro de comissão"""
    if current_user["role"] not in ["admin"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    commission_record = {
        "id": str(uuid.uuid4()),
        "beneficiary_id": commission.beneficiary_id,
        "beneficiary_type": commission.beneficiary_type,
        "company_id": commission.company_id,
        "amount": commission.amount,
        "percentage": commission.percentage,
        "reference_month": commission.reference_month,
        "description": commission.description,
        "status": "pending",  # pending, approved, paid
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    
    await db.commissions.insert_one(commission_record)
    
    return {"success": True, "commission": {k: v for k, v in commission_record.items() if k != "_id"}}


@router.put("/comissoes/{commission_id}/approve")
async def approve_commission(commission_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Aprovar comissão para pagamento"""
    if current_user["role"] not in ["admin"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    result = await db.commissions.update_one(
        {"id": commission_id, "status": "pending"},
        {"$set": {
            "status": "approved",
            "approved_at": datetime.now(timezone.utc).isoformat(),
            "approved_by": current_user["id"]
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=400, detail="Comissão não encontrada ou já processada")
    
    return {"success": True, "message": "Comissão aprovada"}


@router.put("/comissoes/{commission_id}/mark-paid")
async def mark_commission_paid(commission_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Marcar comissão como paga"""
    if current_user["role"] not in ["admin"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    result = await db.commissions.update_one(
        {"id": commission_id, "status": "approved"},
        {"$set": {
            "status": "paid",
            "paid_at": datetime.now(timezone.utc).isoformat(),
            "paid_by": current_user["id"]
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=400, detail="Comissão não encontrada ou não aprovada")
    
    return {"success": True, "message": "Comissão marcada como paga"}


# ============ DADOS BANCÁRIOS ============

@router.get("/dados-bancarios/{user_id}")
async def get_bank_data(user_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Obter dados bancários do usuário"""
    # Verificar permissão
    if current_user["id"] != user_id and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    bank_data = await db.bank_data.find_one({"user_id": user_id}, {"_id": 0})
    return bank_data


@router.put("/dados-bancarios/{user_id}")
async def update_bank_data(
    user_id: str,
    data: BankDataUpdate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualizar dados bancários"""
    # Verificar permissão
    if current_user["id"] != user_id and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data["user_id"] = user_id
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.bank_data.update_one(
        {"user_id": user_id},
        {"$set": update_data},
        upsert=True
    )
    
    return {"success": True, "message": "Dados bancários atualizados"}


# ============ ESTATÍSTICAS ============

@router.get("/stats/empresa/{company_id}")
async def get_financial_stats(company_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Estatísticas financeiras da empresa"""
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
    
    # Assinatura atual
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
async def get_commission_stats(beneficiary_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Estatísticas de comissões do beneficiário"""
    pipeline = [
        {"$match": {"beneficiary_id": beneficiary_id}},
        {"$group": {
            "_id": "$status",
            "total": {"$sum": "$amount"},
            "count": {"$sum": 1}
        }}
    ]
    
    results = await db.commissions.aggregate(pipeline).to_list(10)
    
    stats = {"pending": 0, "approved": 0, "paid": 0}
    for r in results:
        stats[r["_id"]] = {"total": r["total"], "count": r["count"]}
    
    return stats
