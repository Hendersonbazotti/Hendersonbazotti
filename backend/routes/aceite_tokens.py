"""
Router de Aceite/Tokens - Gerenciamento de tokens de aceite e convites
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from datetime import datetime, timezone
import uuid
import jwt

router = APIRouter(tags=["Aceite/Tokens"])
security = HTTPBearer()

# Database e dependências - injetadas via set_dependencies
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    """Injeta dependências do banco de dados e JWT"""
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current authenticated user from JWT token"""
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


# ============ ACCEPTANCE ENDPOINTS (Públicos) ============

@router.get("/aceite/validar/{token}")
async def validate_acceptance_token(token: str):
    """Valida um token de aceite (público)"""
    token_doc = await db.acceptance_tokens.find_one({"token": token}, {"_id": 0})
    
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token invalido ou nao encontrado")
    
    if token_doc.get("used"):
        raise HTTPException(status_code=400, detail="Este token ja foi utilizado")
    
    expires_at = datetime.fromisoformat(token_doc["expires_at"].replace("Z", "+00:00")) if isinstance(token_doc["expires_at"], str) else token_doc["expires_at"]
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Token expirado")
    
    return {
        "valid": True,
        "token_type": token_doc["token_type"],
        "entity_type": token_doc["entity_type"],
        "email": token_doc["email"]
    }


@router.post("/aceite/confirmar/{token}")
async def confirm_acceptance(token: str, request: Request):
    """Confirma aceite usando token (público)"""
    token_doc = await db.acceptance_tokens.find_one({"token": token}, {"_id": 0})
    
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token invalido ou nao encontrado")
    
    if token_doc.get("used"):
        raise HTTPException(status_code=400, detail="Este token ja foi utilizado")
    
    expires_at = datetime.fromisoformat(token_doc["expires_at"].replace("Z", "+00:00")) if isinstance(token_doc["expires_at"], str) else token_doc["expires_at"]
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Token expirado")
    
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    await db.acceptance_tokens.update_one(
        {"token": token},
        {"$set": {
            "used": True,
            "used_at": datetime.now(timezone.utc).isoformat(),
            "used_ip": client_ip,
            "used_user_agent": user_agent
        }}
    )
    
    acceptance_log = {
        "id": str(uuid.uuid4()),
        "token_id": token_doc["id"],
        "token_type": token_doc["token_type"],
        "entity_type": token_doc["entity_type"],
        "entity_id": token_doc["entity_id"],
        "email": token_doc["email"],
        "ip_address": client_ip,
        "user_agent": user_agent,
        "accepted_at": datetime.now(timezone.utc).isoformat()
    }
    await db.acceptance_logs.insert_one(acceptance_log)
    
    if token_doc["token_type"] == "lgpd_consent":
        if token_doc["entity_type"] == "lead":
            await db.leads_empresa.update_one(
                {"id": token_doc["entity_id"]},
                {"$set": {"lgpd_consent": True, "lgpd_consent_at": datetime.now(timezone.utc).isoformat()}}
            )
    
    elif token_doc["token_type"] == "contract_contabilidade":
        await db.contabilidades.update_one(
            {"id": token_doc["entity_id"]},
            {"$set": {
                "status": "ativa",
                "contract_accepted": True,
                "contract_accepted_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    elif token_doc["token_type"] == "contract_representante":
        await db.representantes.update_one(
            {"id": token_doc["entity_id"]},
            {"$set": {
                "contract_accepted": True,
                "contract_accepted_at": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            }}
        )
    
    return {
        "success": True,
        "message": "Aceite confirmado com sucesso",
        "token_type": token_doc["token_type"],
        "accepted_at": acceptance_log["accepted_at"]
    }


@router.get("/aceite/logs")
async def get_acceptance_logs(
    limit: int = 50,
    token_type: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista logs de aceites (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if token_type:
        query["token_type"] = token_type
    
    logs = await db.acceptance_logs.find(query, {"_id": 0}).sort("accepted_at", -1).limit(limit).to_list(limit)
    return logs


# ============ INVITE TOKENS (Convite Empresa) ============

@router.get("/invite/validar/{token}")
async def validate_invite_token(token: str):
    """Valida um token de convite de empresa (público)"""
    invite = await db.invite_tokens.find_one({"token": token}, {"_id": 0})
    
    if not invite:
        raise HTTPException(status_code=404, detail="Convite invalido ou nao encontrado")
    
    if invite.get("used"):
        raise HTTPException(status_code=400, detail="Este convite ja foi utilizado")
    
    expires_at = datetime.fromisoformat(invite["expires_at"].replace("Z", "+00:00")) if isinstance(invite["expires_at"], str) else invite["expires_at"]
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Convite expirado")
    
    empresa = await db.empresas.find_one({"id": invite["empresa_id"]}, {"_id": 0, "name": 1})
    
    return {
        "valid": True,
        "email": invite["email"],
        "empresa_id": invite["empresa_id"],
        "empresa_nome": empresa.get("name") if empresa else "Empresa",
        "temp_password": invite["temp_password"]
    }


@router.post("/invite/usar/{token}")
async def use_invite_token(token: str, request: Request):
    """Marca convite como usado após primeiro login"""
    invite = await db.invite_tokens.find_one({"token": token})
    
    if not invite:
        raise HTTPException(status_code=404, detail="Convite nao encontrado")
    
    await db.invite_tokens.update_one(
        {"token": token},
        {"$set": {
            "used": True,
            "used_at": datetime.now(timezone.utc).isoformat(),
            "used_ip": request.client.host if request.client else "unknown"
        }}
    )
    
    return {"success": True}
