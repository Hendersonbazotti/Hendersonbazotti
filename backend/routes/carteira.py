"""
Router de Carteira - Carteira de Clientes de Contabilidades e Representantes
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from datetime import datetime, timezone
import jwt

router = APIRouter(prefix="/carteira", tags=["Carteira"])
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


# ============ ENDPOINTS ============

@router.get("/contabilidade")
async def get_carteira_contabilidade(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Retorna a carteira de clientes (empresas) da contabilidade logada
    TAREFA 5: Filtra por accounting_owner_id e inclui status de ownership
    """
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "contabilidade":
        raise HTTPException(status_code=403, detail="Apenas contabilidades podem acessar")
    
    cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    if not cont:
        raise HTTPException(status_code=404, detail="Contabilidade não encontrada")
    
    cont_id = cont["id"]
    
    empresas = await db.empresas.find(
        {"$or": [
            {"accounting_owner_id": cont_id},
            {"cont_id": cont_id, "accounting_owner_id": {"$exists": False}}
        ]},
        {"_id": 0}
    ).to_list(1000)
    
    now = datetime.now(timezone.utc)
    
    for emp in empresas:
        sub = await db.subscriptions.find_one({"company_id": emp["id"]}, {"_id": 0})
        emp["subscription"] = sub
        
        ownership_status = emp.get("ownership_status", "pending")
        expires_at = emp.get("ownership_expires_at")
        
        if ownership_status == "active" and expires_at:
            expires_dt = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
            if now > expires_dt:
                emp["ownership_display_status"] = "expired"
                emp["days_remaining"] = 0
            else:
                emp["ownership_display_status"] = "active"
                emp["days_remaining"] = max(0, (expires_dt - now).days)
        elif ownership_status == "converted":
            emp["ownership_display_status"] = "converted"
            emp["days_remaining"] = None
        else:
            emp["ownership_display_status"] = ownership_status
            emp["days_remaining"] = None
        
        last_payment = await db.payment_records.find_one(
            {"company_id": emp["id"]},
            {"_id": 0},
            sort=[("created_at", -1)]
        )
        emp["last_payment"] = last_payment
    
    stats = {
        "total": len(empresas),
        "ativas": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "active"]),
        "pendentes": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "pending"]),
        "inadimplentes": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "overdue"]),
        "bloqueadas": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "blocked"]),
        "ownership_active": len([e for e in empresas if e.get("ownership_display_status") == "active"]),
        "ownership_expired": len([e for e in empresas if e.get("ownership_display_status") == "expired"]),
        "ownership_converted": len([e for e in empresas if e.get("ownership_display_status") == "converted"]),
        "ownership_pending": len([e for e in empresas if e.get("ownership_display_status") == "pending"]),
        "expiring_soon": len([e for e in empresas if e.get("days_remaining") is not None and e.get("days_remaining", 999) <= 7])
    }
    
    return {
        "contabilidade": {"id": cont_id, "name": cont["name"]},
        "empresas": empresas,
        "stats": stats
    }


@router.get("/representante")
async def get_carteira_representante(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Retorna a carteira de contabilidades e empresas do representante logado
    TAREFA 5: Filtra por rep_owner_id e inclui status de ownership
    """
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "representante":
        raise HTTPException(status_code=403, detail="Apenas representantes podem acessar")
    
    rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    if not rep:
        raise HTTPException(status_code=404, detail="Representante não encontrado")
    
    rep_id = rep["id"]
    
    contabilidades = await db.contabilidades.find({"rep_id": rep_id}, {"_id": 0}).to_list(1000)
    
    cont_ids = [c["id"] for c in contabilidades]
    empresas = await db.empresas.find(
        {"$or": [
            {"rep_owner_id": rep_id},
            {"rep_id": rep_id, "rep_owner_id": {"$exists": False}},
            {"accounting_owner_id": {"$in": cont_ids}},
            {"cont_id": {"$in": cont_ids}, "accounting_owner_id": {"$exists": False}}
        ]},
        {"_id": 0}
    ).to_list(1000)
    
    now = datetime.now(timezone.utc)
    
    for emp in empresas:
        sub = await db.subscriptions.find_one({"company_id": emp["id"]}, {"_id": 0})
        emp["subscription"] = sub
        
        ownership_status = emp.get("ownership_status", "pending")
        expires_at = emp.get("ownership_expires_at")
        
        if ownership_status == "active" and expires_at:
            expires_dt = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
            if now > expires_dt:
                emp["ownership_display_status"] = "expired"
                emp["days_remaining"] = 0
            else:
                emp["ownership_display_status"] = "active"
                emp["days_remaining"] = max(0, (expires_dt - now).days)
        elif ownership_status == "converted":
            emp["ownership_display_status"] = "converted"
            emp["days_remaining"] = None
        else:
            emp["ownership_display_status"] = ownership_status
            emp["days_remaining"] = None
    
    stats = {
        "total_contabilidades": len(contabilidades),
        "total_empresas": len(empresas),
        "empresas_ativas": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "active"]),
        "empresas_pendentes": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "pending"]),
        "ownership_active": len([e for e in empresas if e.get("ownership_display_status") == "active"]),
        "ownership_expired": len([e for e in empresas if e.get("ownership_display_status") == "expired"]),
        "ownership_converted": len([e for e in empresas if e.get("ownership_display_status") == "converted"]),
        "expiring_soon": len([e for e in empresas if e.get("days_remaining") is not None and e.get("days_remaining", 999) <= 7])
    }
    
    return {
        "representante": {"id": rep_id, "name": rep["name"]},
        "contabilidades": contabilidades,
        "empresas": empresas,
        "stats": stats
    }
