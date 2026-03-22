"""
Router de Commissions - Comissões de representantes e contabilidades
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import jwt

router = APIRouter(prefix="/commissions", tags=["Commissions/Comissões"])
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


class BankDataUpdate(BaseModel):
    bank_name: str
    agency: str
    account: str
    account_type: str
    pix_key: Optional[str] = None
    pix_type: Optional[str] = None


# ============ ENDPOINTS ============

@router.post("/rules", response_model=CommissionRule)
async def create_commission_rule(rule: CommissionRule, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Criar regra de comissão (Admin only)"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    rule_dict = rule.model_dump()
    rule_dict["created_at"] = rule_dict["created_at"].isoformat()
    await db.commission_rules.insert_one(rule_dict)
    
    return rule


@router.get("/rules")
async def list_commission_rules(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Listar regras de comissão"""
    await get_current_user(credentials)
    rules = await db.commission_rules.find({}, {"_id": 0}).to_list(100)
    return rules


@router.get("/representante/{rep_id}")
async def get_rep_commissions(rep_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Buscar comissões do representante"""
    await get_current_user(credentials)
    commissions = await db.commission_ledger.find({"rep_id": rep_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    total_available = sum(c["amount"] for c in commissions if c["status"] == "available")
    total_paid = sum(c["amount"] for c in commissions if c["status"] == "paid")
    total_pending = sum(c["amount"] for c in commissions if c["status"] == "pending")
    
    return {
        "commissions": commissions,
        "summary": {
            "total_available": total_available,
            "total_paid": total_paid,
            "total_pending": total_pending
        }
    }


@router.get("/contabilidade/{cont_id}")
async def get_cont_commissions(cont_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Buscar comissões da contabilidade"""
    await get_current_user(credentials)
    commissions = await db.commission_ledger.find({"cont_id": cont_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    total_available = sum(c["amount"] for c in commissions if c["status"] == "available")
    total_paid = sum(c["amount"] for c in commissions if c["status"] == "paid")
    total_pending = sum(c["amount"] for c in commissions if c["status"] == "pending")
    
    return {
        "commissions": commissions,
        "summary": {
            "total_available": total_available,
            "total_paid": total_paid,
            "total_pending": total_pending
        }
    }


@router.put("/bank-data")
async def update_bank_data(data: BankDataUpdate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Atualizar dados bancários do usuário"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["representante", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    bank_data = {
        "bank_name": data.bank_name,
        "agency": data.agency,
        "account": data.account,
        "account_type": data.account_type,
        "pix_key": data.pix_key,
        "pix_type": data.pix_type,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if current_user["role"] == "representante":
        await db.representantes.update_one(
            {"email": current_user["email"]},
            {"$set": {"bank_data": bank_data}}
        )
    else:
        await db.contabilidades.update_one(
            {"email": current_user["email"]},
            {"$set": {"bank_data": bank_data}}
        )
    
    return {"message": "Bank data updated", "bank_data": bank_data}


@router.get("/bank-data")
async def get_bank_data(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Buscar dados bancários do usuário"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] == "representante":
        entity = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    elif current_user["role"] == "contabilidade":
        entity = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    else:
        return {"bank_data": None}
    
    return {"bank_data": entity.get("bank_data") if entity else None}


@router.get("/panel/representante")
async def get_rep_commission_panel(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Painel completo de comissões do representante"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "representante":
        raise HTTPException(status_code=403, detail="Representante only")
    
    rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    if not rep:
        raise HTTPException(status_code=404, detail="Representante não encontrado")
    
    rep_id = rep["id"]
    
    empresas = await db.empresas.find({"rep_id": rep_id}, {"_id": 0}).to_list(1000)
    empresa_ids = [e["id"] for e in empresas]
    
    subscriptions = await db.subscriptions.find(
        {"company_id": {"$in": empresa_ids}},
        {"_id": 0}
    ).to_list(1000)
    sub_map = {s["company_id"]: s for s in subscriptions}
    
    for emp in empresas:
        sub = sub_map.get(emp["id"])
        emp["subscription_status"] = sub["status"] if sub else "no_subscription"
        emp["plan_amount"] = sub["amount"] if sub else 0
        emp["has_telemedicina"] = emp.get("has_telemedicina", False)
    
    status_counts = {
        "active": len([e for e in empresas if e["subscription_status"] == "active"]),
        "overdue": len([e for e in empresas if e["subscription_status"] == "overdue"]),
        "blocked": len([e for e in empresas if e["subscription_status"] == "blocked"]),
        "pending": len([e for e in empresas if e["subscription_status"] == "pending"]),
        "no_subscription": len([e for e in empresas if e["subscription_status"] == "no_subscription"])
    }
    
    now = datetime.now(timezone.utc)
    
    payments = await db.payment_records.find({
        "company_id": {"$in": empresa_ids}
    }, {"_id": 0}).to_list(10000)
    
    payments_month = [p for p in payments if p.get("created_at", "")[:7] == now.strftime("%Y-%m")]
    total_paid_month = sum(p["amount"] for p in payments_month if p["status"] == "paid")
    total_pending_month = sum(p["amount"] for p in payments_month if p["status"] in ["pending", "overdue"])
    
    commissions = await db.commission_ledger.find({"rep_id": rep_id}, {"_id": 0}).to_list(10000)
    
    total_available = sum(c["amount"] for c in commissions if c["status"] == "available")
    total_paid = sum(c["amount"] for c in commissions if c["status"] == "paid")
    total_requested = sum(c["amount"] for c in commissions if c["status"] == "requested")
    total_pending = sum(c["amount"] for c in commissions if c["status"] == "pending")
    
    commissions_month = [c for c in commissions if c.get("created_at", "")[:7] == now.strftime("%Y-%m")]
    total_commission_month = sum(c["amount"] for c in commissions_month)
    
    telemedicina_empresas = [e for e in empresas if e.get("has_telemedicina") and e["subscription_status"] == "active"]
    telemedicina_commission = len(telemedicina_empresas) * 100 * 5 * 0.05
    
    monthly_history = []
    for i in range(6):
        month_date = now - timedelta(days=30*i)
        month_str = month_date.strftime("%Y-%m")
        month_label = month_date.strftime("%b/%Y")
        
        month_comms = [c for c in commissions if c.get("created_at", "")[:7] == month_str]
        month_pays = [p for p in payments if p.get("created_at", "")[:7] == month_str and p["status"] == "paid"]
        
        monthly_history.append({
            "month": month_str,
            "label": month_label,
            "empresas_ativas": status_counts["active"],
            "receita": sum(p["amount"] for p in month_pays),
            "comissao": sum(c["amount"] for c in month_comms)
        })
    
    return {
        "representante": {"id": rep_id, "name": rep["name"], "email": rep["email"], "ref_code": rep.get("ref_code") or rep_id[:8]},
        "empresas": empresas,
        "status_counts": status_counts,
        "payments": {
            "total_paid_month": total_paid_month,
            "total_pending_month": total_pending_month
        },
        "commissions": {
            "total_available": total_available,
            "total_paid": total_paid,
            "total_requested": total_requested,
            "total_pending": total_pending,
            "month_total": total_commission_month,
            "telemedicina_bonus": telemedicina_commission
        },
        "monthly_history": monthly_history,
        "indicator_link": f"/r/{rep.get('ref_code') or rep_id[:8]}",
        "bank_data": rep.get("bank_data")
    }


@router.get("/panel/contabilidade")
async def get_cont_commission_panel(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Painel completo de comissões da contabilidade"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "contabilidade":
        raise HTTPException(status_code=403, detail="Contabilidade only")
    
    cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    if not cont:
        raise HTTPException(status_code=404, detail="Contabilidade não encontrada")
    
    cont_id = cont["id"]
    
    empresas = await db.empresas.find({"cont_id": cont_id}, {"_id": 0}).to_list(1000)
    empresa_ids = [e["id"] for e in empresas]
    
    subscriptions = await db.subscriptions.find(
        {"company_id": {"$in": empresa_ids}},
        {"_id": 0}
    ).to_list(1000)
    sub_map = {s["company_id"]: s for s in subscriptions}
    
    for emp in empresas:
        sub = sub_map.get(emp["id"])
        emp["subscription_status"] = sub["status"] if sub else "no_subscription"
        emp["plan_amount"] = sub["amount"] if sub else 0
        emp["has_telemedicina"] = emp.get("has_telemedicina", False)
    
    status_counts = {
        "active": len([e for e in empresas if e["subscription_status"] == "active"]),
        "overdue": len([e for e in empresas if e["subscription_status"] == "overdue"]),
        "blocked": len([e for e in empresas if e["subscription_status"] == "blocked"]),
        "pending": len([e for e in empresas if e["subscription_status"] == "pending"]),
        "no_subscription": len([e for e in empresas if e["subscription_status"] == "no_subscription"])
    }
    
    now = datetime.now(timezone.utc)
    
    payments = await db.payment_records.find({
        "company_id": {"$in": empresa_ids}
    }, {"_id": 0}).to_list(10000)
    
    payments_month = [p for p in payments if p.get("created_at", "")[:7] == now.strftime("%Y-%m")]
    total_paid_month = sum(p["amount"] for p in payments_month if p["status"] == "paid")
    total_pending_month = sum(p["amount"] for p in payments_month if p["status"] in ["pending", "overdue"])
    
    commissions = await db.commission_ledger.find({"cont_id": cont_id}, {"_id": 0}).to_list(10000)
    
    total_available = sum(c["amount"] for c in commissions if c["status"] == "available")
    total_paid = sum(c["amount"] for c in commissions if c["status"] == "paid")
    total_requested = sum(c["amount"] for c in commissions if c["status"] == "requested")
    total_pending = sum(c["amount"] for c in commissions if c["status"] == "pending")
    
    commissions_month = [c for c in commissions if c.get("created_at", "")[:7] == now.strftime("%Y-%m")]
    total_commission_month = sum(c["amount"] for c in commissions_month)
    
    telemedicina_empresas = [e for e in empresas if e.get("has_telemedicina") and e["subscription_status"] == "active"]
    telemedicina_commission = len(telemedicina_empresas) * 100 * 5 * 0.10
    
    monthly_history = []
    for i in range(6):
        month_date = now - timedelta(days=30*i)
        month_str = month_date.strftime("%Y-%m")
        month_label = month_date.strftime("%b/%Y")
        
        month_comms = [c for c in commissions if c.get("created_at", "")[:7] == month_str]
        month_pays = [p for p in payments if p.get("created_at", "")[:7] == month_str and p["status"] == "paid"]
        
        monthly_history.append({
            "month": month_str,
            "label": month_label,
            "empresas_ativas": status_counts["active"],
            "receita": sum(p["amount"] for p in month_pays),
            "comissao": sum(c["amount"] for c in month_comms)
        })
    
    ref_code = cont.get("ref_code") or cont_id[:8]
    indicator_link = f"/c/{ref_code}"
    
    return {
        "contabilidade": {"id": cont_id, "name": cont["name"], "email": cont["email"], "ref_code": ref_code},
        "empresas": empresas,
        "status_counts": status_counts,
        "payments": {
            "total_paid_month": total_paid_month,
            "total_pending_month": total_pending_month
        },
        "commissions": {
            "total_available": total_available,
            "total_paid": total_paid,
            "total_requested": total_requested,
            "total_pending": total_pending,
            "month_total": total_commission_month,
            "telemedicina_bonus": telemedicina_commission
        },
        "monthly_history": monthly_history,
        "indicator_link": indicator_link,
        "bank_data": cont.get("bank_data")
    }
