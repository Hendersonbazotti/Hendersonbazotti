"""
Router de Payouts - Saques e pagamentos para representantes/contabilidades
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import jwt

router = APIRouter(prefix="/payouts", tags=["Payouts/Saques"])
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

class PayoutRequestCreate(BaseModel):
    amount: float
    pix_key: str
    pix_key_type: str = "cpf"  # cpf, cnpj, email, phone, random
    notes: Optional[str] = None


class PayoutRequest(BaseModel):
    id: str
    user_id: str
    requester_email: str
    requester_name: str
    requester_type: str
    amount_requested: float
    pix_key: str
    pix_key_type: str
    notes: Optional[str] = None
    status: str  # requested, approved, rejected, paid
    created_at: str
    processed_at: Optional[str] = None
    processed_by: Optional[str] = None
    rejection_reason: Optional[str] = None
    payment_proof: Optional[str] = None


# ============ ENDPOINTS ============

@router.post("/request", response_model=PayoutRequest)
async def create_payout_request(data: PayoutRequestCreate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Solicita saque de comissões"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["representante", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Apenas representantes e contabilidades podem solicitar saques")
    
    if data.amount < 100:
        raise HTTPException(status_code=400, detail="Valor mínimo para saque é R$ 100,00")
    
    # Verificar saldo disponível
    user_id = current_user["id"]
    comissoes = await db.comissoes.find({"user_id": user_id, "status": "disponivel"}, {"_id": 0}).to_list(1000)
    saldo_disponivel = sum(c.get("amount", 0) for c in comissoes)
    
    if data.amount > saldo_disponivel:
        raise HTTPException(status_code=400, detail=f"Saldo insuficiente. Disponível: R$ {saldo_disponivel:.2f}")
    
    payout = PayoutRequest(
        id=str(uuid.uuid4()),
        user_id=user_id,
        requester_email=current_user.get("email", ""),
        requester_name=current_user.get("name", ""),
        requester_type=current_user["role"],
        amount_requested=data.amount,
        pix_key=data.pix_key,
        pix_key_type=data.pix_key_type,
        notes=data.notes,
        status="requested",
        created_at=datetime.now(timezone.utc).isoformat()
    )
    
    await db.payouts.insert_one(payout.model_dump())
    
    return payout


@router.get("/my-requests")
async def get_my_payout_requests(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista minhas solicitações de saque"""
    current_user = await get_current_user(credentials)
    
    payouts = await db.payouts.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return payouts


@router.get("/admin/all")
async def get_all_payout_requests(status: Optional[str] = None, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista todas as solicitações de saque (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if status:
        query["status"] = status
    
    payouts = await db.payouts.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return payouts


@router.put("/{payout_id}/approve")
async def approve_payout(payout_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Aprova solicitação de saque (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    result = await db.payouts.update_one(
        {"id": payout_id, "status": "requested"},
        {"$set": {
            "status": "approved",
            "processed_at": datetime.now(timezone.utc).isoformat(),
            "processed_by": current_user["id"]
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada ou já processada")
    
    return {"success": True, "message": "Saque aprovado"}


@router.put("/{payout_id}/reject")
async def reject_payout(payout_id: str, notes: str = "Não especificado", credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Rejeita solicitação de saque (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    result = await db.payouts.update_one(
        {"id": payout_id, "status": "requested"},
        {"$set": {
            "status": "rejected",
            "notes": notes,
            "rejection_reason": notes,
            "processed_at": datetime.now(timezone.utc).isoformat(),
            "processed_by": current_user["id"]
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada ou já processada")
    
    return {"success": True, "message": "Saque rejeitado"}


@router.put("/{payout_id}/mark-paid")
async def mark_payout_paid(payout_id: str, payment_proof: Optional[str] = None, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Marca saque como pago (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    payout = await db.payouts.find_one({"id": payout_id}, {"_id": 0})
    if not payout:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if payout.get("status") != "approved":
        raise HTTPException(status_code=400, detail="Saque deve estar aprovado para ser marcado como pago")
    
    result = await db.payouts.update_one(
        {"id": payout_id},
        {"$set": {
            "status": "paid",
            "payment_proof": payment_proof,
            "paid_at": datetime.now(timezone.utc).isoformat(),
            "paid_by": current_user["id"]
        }}
    )
    
    # Marcar comissões como pagas
    await db.comissoes.update_many(
        {"user_id": payout["user_id"], "status": "disponivel"},
        {"$set": {"status": "pago", "payout_id": payout_id}}
    )
    
    return {"success": True, "message": "Saque marcado como pago"}
