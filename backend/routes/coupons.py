"""
Router de Coupons - Cupons de Desconto
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from datetime import datetime, timezone
import jwt

router = APIRouter(prefix="/coupons", tags=["Coupons"])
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

@router.get("")
async def list_coupons(
    used: Optional[bool] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista cupons de desconto"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if used is not None:
        query["used"] = used
    
    coupons = await db.discount_coupons.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    
    # Enriquecer com dados do lead
    for coupon in coupons:
        lead_type = coupon.get("lead_type")
        lead_id = coupon.get("lead_id")
        if lead_type == "empresa":
            lead = await db.leads_empresa.find_one({"id": lead_id}, {"_id": 0, "responsavel": 1, "empresa": 1})
        elif lead_type == "contabilidade":
            lead = await db.leads_contabilidade.find_one({"id": lead_id}, {"_id": 0, "responsavel": 1, "nome": 1})
        elif lead_type == "representante":
            lead = await db.leads_representante.find_one({"id": lead_id}, {"_id": 0, "nome": 1})
        else:
            lead = None
        coupon["lead_info"] = lead
    
    return coupons


@router.post("/validate")
async def validate_coupon(code: str):
    """Valida um cupom de desconto"""
    coupon = await db.discount_coupons.find_one({"code": code.upper()}, {"_id": 0})
    
    if not coupon:
        return {"valid": False, "reason": "Cupom não encontrado"}
    
    if coupon.get("used"):
        return {"valid": False, "reason": "Cupom já utilizado"}
    
    expiry = datetime.fromisoformat(coupon["valid_until"].replace("Z", "+00:00"))
    if datetime.now(timezone.utc) > expiry:
        return {"valid": False, "reason": "Cupom expirado"}
    
    return {
        "valid": True,
        "discount_percent": coupon["discount_percent"],
        "valid_until": coupon["valid_until"]
    }


@router.post("/{code}/use")
async def use_coupon(code: str, company_id: Optional[str] = None):
    """Marca um cupom como utilizado"""
    result = await db.discount_coupons.update_one(
        {"code": code.upper(), "used": False},
        {"$set": {
            "used": True,
            "used_at": datetime.now(timezone.utc).isoformat(),
            "used_by_company_id": company_id
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=400, detail="Cupom inválido ou já utilizado")
    
    return {"message": "Cupom utilizado com sucesso"}
