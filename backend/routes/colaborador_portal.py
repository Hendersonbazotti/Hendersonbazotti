"""
Router do Portal do Colaborador Expandido - Dados pessoais e dependentes
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import jwt

router = APIRouter(prefix="/colaborador", tags=["Portal Colaborador"])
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

class FamilyMemberRequest(BaseModel):
    name: str
    relationship: str  # conjuge, filho, dependente
    cpf: Optional[str] = None
    birth_date: Optional[str] = None
    notes: Optional[str] = None


# ============ ENDPOINTS ============

@router.get("/me")
async def get_colaborador_profile(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Retorna perfil do colaborador logado"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "colaborador":
        raise HTTPException(status_code=403, detail="Apenas colaboradores")
    
    colaborador = await db.colaboradores.find_one(
        {"email": current_user.get("email")},
        {"_id": 0}
    )
    
    if not colaborador:
        colaborador = {
            "id": current_user["id"],
            "name": current_user.get("name", ""),
            "email": current_user.get("email", ""),
            "empresa_id": current_user.get("empresa_id"),
            "tenant_id": current_user.get("tenant_id")
        }
    
    return colaborador


@router.get("/family-members")
async def get_family_members(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista dependentes/familiares do colaborador"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "colaborador":
        raise HTTPException(status_code=403, detail="Apenas colaboradores")
    
    members = await db.family_members.find(
        {"colaborador_id": current_user["id"], "status": "approved"},
        {"_id": 0}
    ).to_list(50)
    
    return members


@router.get("/family-requests")
async def get_family_requests(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista solicitações de cadastro de dependentes"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "colaborador":
        raise HTTPException(status_code=403, detail="Apenas colaboradores")
    
    requests = await db.family_member_requests.find(
        {"colaborador_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    return requests


@router.post("/family-request")
async def create_family_request(data: FamilyMemberRequest, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Solicita cadastro de dependente"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "colaborador":
        raise HTTPException(status_code=403, detail="Apenas colaboradores")
    
    request_doc = {
        "id": str(uuid.uuid4()),
        "colaborador_id": current_user["id"],
        "colaborador_email": current_user.get("email", ""),
        "colaborador_name": current_user.get("name", ""),
        "empresa_id": current_user.get("empresa_id") or current_user.get("tenant_id"),
        "name": data.name,
        "relationship": data.relationship,
        "cpf": data.cpf,
        "birth_date": data.birth_date,
        "notes": data.notes,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.family_member_requests.insert_one(request_doc)
    
    del request_doc["_id"] if "_id" in request_doc else None
    return request_doc


@router.delete("/family-request/{request_id}")
async def cancel_family_request(request_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Cancela solicitação de cadastro de dependente"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "colaborador":
        raise HTTPException(status_code=403, detail="Apenas colaboradores")
    
    request_doc = await db.family_member_requests.find_one({"id": request_id})
    if not request_doc:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if request_doc.get("colaborador_id") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Não autorizado")
    
    if request_doc.get("status") != "pending":
        raise HTTPException(status_code=400, detail="Apenas solicitações pendentes podem ser canceladas")
    
    await db.family_member_requests.update_one(
        {"id": request_id},
        {"$set": {
            "status": "cancelled",
            "cancelled_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"success": True, "message": "Solicitação cancelada"}
