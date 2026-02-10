"""
Router de Addendums Públicos - Termos, políticas e assinaturas
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import jwt

router = APIRouter(prefix="/addendums", tags=["Addendums/Termos"])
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

@router.get("/list")
async def list_addendums(type: Optional[str] = None, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista addendums publicados"""
    current_user = await get_current_user(credentials)
    
    query = {"status": "published"}
    if type:
        query["type"] = type
    
    addendums = await db.addendums.find(query, {"_id": 0, "content": 0}).sort("effective_date", -1).to_list(100)
    return addendums


@router.get("/pending")
async def get_pending_addendums(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista addendums pendentes de assinatura do usuário"""
    current_user = await get_current_user(credentials)
    
    # Buscar assinaturas do usuário
    user_signatures = await db.addendum_signatures.find(
        {"user_id": current_user["id"]},
        {"_id": 0, "addendum_id": 1}
    ).to_list(100)
    signed_ids = [s["addendum_id"] for s in user_signatures]
    
    # Buscar addendums publicados não assinados
    query = {
        "status": "published",
        "id": {"$nin": signed_ids}
    }
    
    # Filtrar por role se aplicável
    user_role = current_user.get("role", "")
    if user_role:
        query["$or"] = [
            {"applies_to": {"$exists": False}},
            {"applies_to": []},
            {"applies_to": user_role},
            {"applies_to": {"$in": [user_role]}}
        ]
    
    pending = await db.addendums.find(query, {"_id": 0}).to_list(50)
    return pending


@router.get("/{addendum_id}")
async def get_addendum(addendum_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Obtém detalhes de um addendum"""
    current_user = await get_current_user(credentials)
    
    addendum = await db.addendums.find_one({"id": addendum_id}, {"_id": 0})
    if not addendum:
        raise HTTPException(status_code=404, detail="Addendum não encontrado")
    
    # Verificar se usuário já assinou
    signature = await db.addendum_signatures.find_one({
        "addendum_id": addendum_id,
        "user_id": current_user["id"]
    }, {"_id": 0})
    
    addendum["user_signed"] = signature is not None
    addendum["user_signature"] = signature
    
    return addendum


@router.post("/{addendum_id}/sign")
async def sign_addendum(addendum_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Assina um addendum"""
    current_user = await get_current_user(credentials)
    
    addendum = await db.addendums.find_one({"id": addendum_id, "status": "published"})
    if not addendum:
        raise HTTPException(status_code=404, detail="Addendum não encontrado ou não publicado")
    
    # Verificar se já assinou
    existing = await db.addendum_signatures.find_one({
        "addendum_id": addendum_id,
        "user_id": current_user["id"]
    })
    if existing:
        raise HTTPException(status_code=400, detail="Você já assinou este termo")
    
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    signature = {
        "id": str(uuid.uuid4()),
        "addendum_id": addendum_id,
        "addendum_title": addendum.get("title", ""),
        "addendum_version": addendum.get("version", "1.0"),
        "user_id": current_user["id"],
        "user_email": current_user.get("email", ""),
        "user_name": current_user.get("name", ""),
        "user_role": current_user.get("role", ""),
        "empresa_id": current_user.get("empresa_id") or current_user.get("tenant_id"),
        "ip_address": client_ip,
        "user_agent": user_agent,
        "signed_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.addendum_signatures.insert_one(signature)
    
    del signature["_id"] if "_id" in signature else None
    return {"success": True, "signature": signature}


@router.get("/signatures/me")
async def get_my_signatures(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista assinaturas do usuário logado"""
    current_user = await get_current_user(credentials)
    
    signatures = await db.addendum_signatures.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("signed_at", -1).to_list(100)
    
    return signatures
