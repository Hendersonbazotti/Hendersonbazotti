"""
Router de Dashboards - Dashboards Admin, Representante e Contabilidade
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from datetime import datetime, timezone, timedelta
import jwt

router = APIRouter(prefix="/dashboard", tags=["Dashboards"])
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

@router.get("/admin")
async def get_admin_dashboard(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Dashboard administrativo"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    total_reps = await db.representantes.count_documents({})
    total_conts = await db.contabilidades.count_documents({})
    total_empresas = await db.empresas.count_documents({})
    active_empresas = await db.empresas.count_documents({"is_active": True})
    
    top_reps = await db.empresas.aggregate([
        {"$match": {"rep_id": {"$ne": None}}},
        {"$group": {"_id": "$rep_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]).to_list(5)
    
    top_conts = await db.empresas.aggregate([
        {"$match": {"cont_id": {"$ne": None}}},
        {"$group": {"_id": "$cont_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]).to_list(5)
    
    return {
        "total_representantes": total_reps,
        "total_contabilidades": total_conts,
        "total_empresas": total_empresas,
        "active_empresas": active_empresas,
        "top_representantes": top_reps,
        "top_contabilidades": top_conts
    }


@router.get("/representante")
async def get_rep_dashboard(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Dashboard do representante"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "representante":
        raise HTTPException(status_code=403, detail="Representante only")
    
    rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    if not rep:
        raise HTTPException(status_code=404, detail="Representante not found")
    
    contabilidades = await db.contabilidades.find({"rep_id": rep["id"]}, {"_id": 0}).to_list(100)
    total_empresas = await db.empresas.count_documents({"rep_id": rep["id"]})
    active_empresas = await db.empresas.count_documents({"rep_id": rep["id"], "is_active": True})
    
    commission = active_empresas * 100 * rep.get("commission_rate", 0.10)
    
    funil = [
        {"status": "pre_lead", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "pre_lead"})},
        {"status": "confirmado", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "confirmado"})},
        {"status": "reuniao", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "reuniao"})},
        {"status": "proposta", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "proposta"})},
        {"status": "ativa", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "ativa"})},
        {"status": "perdida", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "perdida"})}
    ]
    
    return {
        "contabilidades": contabilidades,
        "total_empresas": total_empresas,
        "active_empresas": active_empresas,
        "commission_prevista": commission,
        "funil": funil
    }


@router.get("/contabilidade")
async def get_cont_dashboard(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Dashboard da contabilidade"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "contabilidade":
        raise HTTPException(status_code=403, detail="Contabilidade only")
    
    cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    if not cont:
        raise HTTPException(status_code=404, detail="Contabilidade not found")
    
    empresas = await db.empresas.find({"cont_id": cont["id"]}, {"_id": 0}).to_list(1000)
    active_empresas = sum(1 for e in empresas if e.get("is_active"))
    
    commission = active_empresas * 150 * cont.get("commission_rate", 0.15)
    
    return {
        "empresas": empresas,
        "active_empresas": active_empresas,
        "commission_prevista": commission
    }
