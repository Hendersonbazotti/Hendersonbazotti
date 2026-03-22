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


# ============ RBAC PERMISSION ENDPOINTS ============

# Role mapping for permissions
from enum import Enum

class UserRole(str, Enum):
    SUPER_ADMIN = "super_admin"
    COMPANY_ADMIN = "company_admin"
    RH_ADMIN = "rh_admin"
    MANAGER = "manager"
    AUDITOR_READONLY = "auditor_readonly"

class Permission(str, Enum):
    VIEW_DASHBOARD = "view_dashboard"
    MANAGE_CAMPAIGNS = "manage_campaigns"
    VIEW_REPORTS = "view_reports"
    MANAGE_USERS = "manage_users"
    MANAGE_BILLING = "manage_billing"
    VIEW_AUDIT_LOG = "view_audit_log"
    MANAGE_SETTINGS = "manage_settings"

ROLE_PERMISSIONS = {
    UserRole.SUPER_ADMIN: [p.value for p in Permission],
    UserRole.COMPANY_ADMIN: [Permission.VIEW_DASHBOARD.value, Permission.MANAGE_CAMPAIGNS.value, Permission.VIEW_REPORTS.value, Permission.MANAGE_USERS.value, Permission.MANAGE_BILLING.value, Permission.VIEW_AUDIT_LOG.value, Permission.MANAGE_SETTINGS.value],
    UserRole.RH_ADMIN: [Permission.VIEW_DASHBOARD.value, Permission.MANAGE_CAMPAIGNS.value, Permission.VIEW_REPORTS.value, Permission.MANAGE_USERS.value, Permission.VIEW_AUDIT_LOG.value],
    UserRole.MANAGER: [Permission.VIEW_DASHBOARD.value, Permission.VIEW_REPORTS.value],
    UserRole.AUDITOR_READONLY: [Permission.VIEW_DASHBOARD.value, Permission.VIEW_REPORTS.value, Permission.VIEW_AUDIT_LOG.value],
}

def get_user_permissions(role: UserRole) -> list:
    return ROLE_PERMISSIONS.get(role, [])

def has_permission(role: UserRole, permission: Permission) -> bool:
    return permission.value in get_user_permissions(role)

@rbac_router.get("/permissions")
async def get_my_permissions(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current user's permissions based on role"""
    user = await get_current_user(credentials)
    user_role = user.get("role", "empresa")
    
    role_mapping = {
        "admin": UserRole.SUPER_ADMIN,
        "empresa": UserRole.RH_ADMIN,
        "contabilidade": UserRole.COMPANY_ADMIN,
        "representante": UserRole.MANAGER,
        "super_admin": UserRole.SUPER_ADMIN,
        "company_admin": UserRole.COMPANY_ADMIN,
        "rh_admin": UserRole.RH_ADMIN,
        "manager": UserRole.MANAGER,
        "auditor_readonly": UserRole.AUDITOR_READONLY,
    }
    
    mapped_role = role_mapping.get(user_role, UserRole.AUDITOR_READONLY)
    permissions = get_user_permissions(mapped_role)
    
    return {
        "user_id": user.get("id"),
        "role": mapped_role.value,
        "original_role": user_role,
        "permissions": permissions,
        "tenant_id": user.get("empresa_id") or user.get("contabilidade_id")
    }

@rbac_router.get("/roles")
async def list_roles():
    """List all available roles and their descriptions"""
    return {
        "roles": [
            {"value": "super_admin", "label": "Super Admin", "description": "Acesso total à plataforma"},
            {"value": "company_admin", "label": "Administrador da Empresa", "description": "Acesso total à empresa, incluindo cobrança"},
            {"value": "rh_admin", "label": "RH/SST Admin", "description": "Gerencia campanhas, relatórios, planos e evidências"},
            {"value": "manager", "label": "Gestor de Setor", "description": "Acesso apenas aos setores atribuídos"},
            {"value": "auditor_readonly", "label": "Auditor (Somente Leitura)", "description": "Visualiza tudo, sem permissão de edição"},
        ]
    }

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
    
    def to_str(val):
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)
    
    return [TenantUserResponse(
        id=u.get("id", ""),
        email=u.get("email", ""),
        name=u.get("name", ""),
        role=u.get("role", ""),
        phone=u.get("phone"),
        is_active=u.get("is_active", True),
        created_at=to_str(u.get("created_at", "")),
        last_login=to_str(u.get("last_login")) if u.get("last_login") else None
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
