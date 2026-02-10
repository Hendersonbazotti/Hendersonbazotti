"""
Router Admin Expandido - Funcionalidades administrativas adicionais
Endpoints de self-registrations, notifications, exports, tenants, addendums
"""

from fastapi import APIRouter, HTTPException, Depends, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import jwt
import os

router = APIRouter(prefix="/admin", tags=["Admin Expandido"])
security = HTTPBearer()

# Database e dependências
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


def check_admin(current_user):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")


# ============ MODELS ============

class AddendumCreate(BaseModel):
    title: str
    content: str
    version: str
    effective_date: str
    type: str = "terms"  # terms, privacy, contract


# ============ SELF-REGISTRATIONS ============

@router.get("/self-registrations")
async def get_self_registrations(status: Optional[str] = None, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista todas as solicitações de auto-cadastro"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    query = {}
    if status:
        query["status"] = status
    
    registrations = await db.self_registrations.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return registrations


@router.post("/self-registrations/{registration_id}/confirm-payment")
async def confirm_registration_payment(registration_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Confirma pagamento de uma solicitação de cadastro"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    registration = await db.self_registrations.find_one({"id": registration_id})
    if not registration:
        raise HTTPException(status_code=404, detail="Cadastro não encontrado")
    
    if registration.get("status") == "active":
        raise HTTPException(status_code=400, detail="Cadastro já está ativo")
    
    # Atualizar status
    await db.self_registrations.update_one(
        {"id": registration_id},
        {"$set": {
            "status": "active",
            "payment_confirmed": True,
            "payment_confirmed_at": datetime.now(timezone.utc).isoformat(),
            "payment_confirmed_by": current_user["id"],
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Se tiver tenant_id, ativar empresa também
    tenant_id = registration.get("tenant_id")
    if tenant_id:
        await db.empresas.update_one(
            {"tenant_id": tenant_id},
            {"$set": {
                "is_active": True,
                "is_trial": False,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    print(f"[ADMIN] Pagamento confirmado para cadastro {registration_id}")
    return {"success": True, "message": "Pagamento confirmado"}


@router.post("/self-registrations/{registration_id}/block")
async def block_registration(registration_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Bloqueia uma solicitação de cadastro"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    result = await db.self_registrations.update_one(
        {"id": registration_id},
        {"$set": {
            "status": "blocked",
            "blocked_at": datetime.now(timezone.utc).isoformat(),
            "blocked_by": current_user["id"],
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Cadastro não encontrado")
    
    return {"success": True, "message": "Cadastro bloqueado"}


@router.post("/self-registrations/{registration_id}/cancel")
async def cancel_registration(registration_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Cancela uma solicitação de cadastro"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    result = await db.self_registrations.update_one(
        {"id": registration_id},
        {"$set": {
            "status": "cancelled",
            "cancelled_at": datetime.now(timezone.utc).isoformat(),
            "cancelled_by": current_user["id"],
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Cadastro não encontrado")
    
    return {"success": True, "message": "Cadastro cancelado"}


# ============ NOTIFICATIONS ============

@router.get("/notifications")
async def get_admin_notifications(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista notificações do admin"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    notifications = await db.admin_notifications.find({}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return notifications


@router.post("/notifications/{notification_id}/read")
async def mark_admin_notification_read(notification_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Marca notificação como lida"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    result = await db.admin_notifications.update_one(
        {"id": notification_id},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    
    return {"success": True}


# ============ EXPORTS ============

@router.get("/employee-exports")
async def get_employee_exports(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista exports de colaboradores"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    exports = await db.employee_exports.find({}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return exports


@router.get("/employee-exports/{file_id}/download")
async def download_employee_export(file_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Download de um export de colaboradores"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    export = await db.employee_exports.find_one({"id": file_id}, {"_id": 0})
    if not export:
        raise HTTPException(status_code=404, detail="Export não encontrado")
    
    file_path = export.get("file_path")
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Arquivo não encontrado")
    
    with open(file_path, "rb") as f:
        content = f.read()
    
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={export.get('filename', 'export.xlsx')}"}
    )


# ============ TENANTS ============

@router.post("/tenants/{tenant_id}/activate")
async def activate_tenant(tenant_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Ativa um tenant/empresa"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    result = await db.empresas.update_one(
        {"$or": [{"id": tenant_id}, {"tenant_id": tenant_id}]},
        {"$set": {
            "is_active": True,
            "activated_at": datetime.now(timezone.utc).isoformat(),
            "activated_by": current_user["id"],
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Tenant não encontrado")
    
    return {"success": True, "message": "Tenant ativado"}


# ============ ADDENDUMS ============

@router.post("/addendums")
async def create_addendum(data: AddendumCreate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Cria um novo addendum/termo"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    addendum = {
        "id": str(uuid.uuid4()),
        "title": data.title,
        "content": data.content,
        "version": data.version,
        "effective_date": data.effective_date,
        "type": data.type,
        "status": "draft",
        "created_by": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.addendums.insert_one(addendum)
    
    del addendum["_id"] if "_id" in addendum else None
    return addendum


@router.post("/addendums/{addendum_id}/publish")
async def publish_addendum(addendum_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Publica um addendum"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    addendum = await db.addendums.find_one({"id": addendum_id})
    if not addendum:
        raise HTTPException(status_code=404, detail="Addendum não encontrado")
    
    # Despublicar versões anteriores do mesmo tipo
    await db.addendums.update_many(
        {"type": addendum["type"], "status": "published", "id": {"$ne": addendum_id}},
        {"$set": {"status": "archived", "archived_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    await db.addendums.update_one(
        {"id": addendum_id},
        {"$set": {
            "status": "published",
            "published_at": datetime.now(timezone.utc).isoformat(),
            "published_by": current_user["id"]
        }}
    )
    
    return {"success": True, "message": "Addendum publicado"}


@router.get("/addendums/signatures")
async def get_addendum_signatures(addendum_id: Optional[str] = None, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista assinaturas de addendums"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    query = {}
    if addendum_id:
        query["addendum_id"] = addendum_id
    
    signatures = await db.addendum_signatures.find(query, {"_id": 0}).sort("signed_at", -1).limit(100).to_list(100)
    return signatures


@router.post("/addendums/seed-default")
async def seed_default_addendums(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Cria addendums padrão do sistema"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    default_addendums = [
        {
            "id": str(uuid.uuid4()),
            "title": "Termos de Uso - NR-1 SOCIAL",
            "content": "Este é o termo de uso padrão da plataforma NR-1 SOCIAL...",
            "version": "1.0",
            "effective_date": datetime.now(timezone.utc).isoformat(),
            "type": "terms",
            "status": "published",
            "created_by": current_user["id"],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "published_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Política de Privacidade - NR-1 SOCIAL",
            "content": "Esta é a política de privacidade da plataforma NR-1 SOCIAL...",
            "version": "1.0",
            "effective_date": datetime.now(timezone.utc).isoformat(),
            "type": "privacy",
            "status": "published",
            "created_by": current_user["id"],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "published_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    for addendum in default_addendums:
        existing = await db.addendums.find_one({"type": addendum["type"], "status": "published"})
        if not existing:
            await db.addendums.insert_one(addendum)
    
    return {"success": True, "message": "Addendums padrão criados"}


@router.post("/addendums/seed-brand-policy")
async def seed_brand_policy(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Cria política de marca"""
    current_user = await get_current_user(credentials)
    check_admin(current_user)
    
    brand_policy = {
        "id": str(uuid.uuid4()),
        "title": "Política de Uso da Marca - NR-1 SOCIAL",
        "content": """
POLÍTICA DE USO DA MARCA NR-1 SOCIAL

1. DIREITOS DE USO
A marca NR-1 SOCIAL é de propriedade exclusiva da empresa...

2. DIRETRIZES VISUAIS
- Cores oficiais: #1a73e8 (azul), #34a853 (verde)
- Fontes: Inter, Roboto
- Logo: Deve manter proporções originais

3. RESTRIÇÕES
- Não alterar cores da marca
- Não distorcer o logo
- Não usar em contextos negativos
        """,
        "version": "1.0",
        "effective_date": datetime.now(timezone.utc).isoformat(),
        "type": "brand",
        "status": "published",
        "created_by": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "published_at": datetime.now(timezone.utc).isoformat()
    }
    
    existing = await db.addendums.find_one({"type": "brand", "status": "published"})
    if existing:
        return {"success": False, "message": "Política de marca já existe"}
    
    await db.addendums.insert_one(brand_policy)
    return {"success": True, "message": "Política de marca criada"}
