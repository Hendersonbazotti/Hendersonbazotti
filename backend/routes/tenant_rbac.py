"""
Router de Tenant/RBAC - Gerenciamento de usuários e permissões do tenant
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import jwt
import bcrypt

router = APIRouter(prefix="/tenant", tags=["Tenant/RBAC"])
rbac_router = APIRouter(prefix="/rbac", tags=["RBAC"])
security = HTTPBearer()

db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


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

class TenantUserCreate(BaseModel):
    email: EmailStr
    name: str
    role: str
    phone: Optional[str] = None
    password: Optional[str] = None


class TenantUserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None


class TenantUserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    phone: Optional[str] = None
    is_active: bool = True
    created_at: str
    last_login: Optional[str] = None


class AuditLogResponse(BaseModel):
    id: str
    user_id: str
    user_email: str
    action: str
    resource: str
    resource_id: Optional[str] = None
    details: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: str


# ============ ENDPOINTS ============

@router.get("/users", response_model=List[TenantUserResponse])
async def get_tenant_users(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista usuários do tenant"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    if not tenant_id and current_user["role"] != "admin":
        raise HTTPException(status_code=400, detail="Tenant não identificado")
    
    query = {"tenant_id": tenant_id} if tenant_id and current_user["role"] != "admin" else {}
    
    users = await db.users.find(query, {"_id": 0, "password_hash": 0, "password": 0}).to_list(500)
    
    return [TenantUserResponse(
        id=u.get("id", ""),
        email=u.get("email", ""),
        name=u.get("name", ""),
        role=u.get("role", ""),
        phone=u.get("phone"),
        is_active=u.get("is_active", True),
        created_at=u.get("created_at", ""),
        last_login=u.get("last_login")
    ) for u in users]


@router.post("/users", response_model=TenantUserResponse)
async def create_tenant_user(data: TenantUserCreate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Cria novo usuário no tenant"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Sem permissão para criar usuários")
    
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    user_id = str(uuid.uuid4())
    password = data.password or str(uuid.uuid4())[:8]
    
    user = {
        "id": user_id,
        "email": data.email.lower(),
        "name": data.name,
        "role": data.role,
        "phone": data.phone,
        "password_hash": hash_password(password),
        "tenant_id": tenant_id,
        "empresa_id": tenant_id,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["id"]
    }
    
    await db.users.insert_one(user)
    
    # Log de auditoria
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_email": current_user.get("email", ""),
        "action": "create_user",
        "resource": "users",
        "resource_id": user_id,
        "details": f"Criou usuário {data.email}",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    print(f"[MOCK EMAIL] Novo usuário criado: {data.email} - Senha: {password}")
    
    return TenantUserResponse(
        id=user_id,
        email=data.email,
        name=data.name,
        role=data.role,
        phone=data.phone,
        is_active=True,
        created_at=user["created_at"]
    )


@router.put("/users/{user_id}")
async def update_tenant_user(user_id: str, data: TenantUserUpdate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Atualiza usuário do tenant"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    if tenant_id and user.get("tenant_id") != tenant_id and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Usuário não pertence ao seu tenant")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.users.update_one({"id": user_id}, {"$set": update_data})
    
    # Log de auditoria
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_email": current_user.get("email", ""),
        "action": "update_user",
        "resource": "users",
        "resource_id": user_id,
        "details": f"Atualizou usuário: {update_data}",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {"success": True, "message": "Usuário atualizado"}


@router.delete("/users/{user_id}")
async def delete_tenant_user(user_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Remove/desativa usuário do tenant"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Não pode remover a si mesmo")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    if tenant_id and user.get("tenant_id") != tenant_id and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Usuário não pertence ao seu tenant")
    
    # Soft delete - apenas desativa
    await db.users.update_one(
        {"id": user_id},
        {"$set": {
            "is_active": False,
            "deactivated_at": datetime.now(timezone.utc).isoformat(),
            "deactivated_by": current_user["id"]
        }}
    )
    
    # Log de auditoria
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_email": current_user.get("email", ""),
        "action": "delete_user",
        "resource": "users",
        "resource_id": user_id,
        "details": f"Desativou usuário {user.get('email')}",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {"success": True, "message": "Usuário desativado"}


@router.get("/audit-logs", response_model=List[AuditLogResponse])
async def get_audit_logs(limit: int = 100, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista logs de auditoria do tenant"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    query = {}
    if tenant_id and current_user["role"] != "admin":
        # Buscar logs apenas de usuários do tenant
        tenant_users = await db.users.find({"tenant_id": tenant_id}, {"_id": 0, "id": 1}).to_list(500)
        user_ids = [u["id"] for u in tenant_users]
        query["user_id"] = {"$in": user_ids}
    
    logs = await db.audit_logs.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    
    return [AuditLogResponse(**log) for log in logs]
