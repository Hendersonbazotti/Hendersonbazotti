"""
Router Admin - Funcionalidades administrativas
"""

from fastapi import APIRouter, HTTPException, Depends, Response
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import os

router = APIRouter(prefix="/admin", tags=["Admin"])

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============ HELPERS ============

def admin_only(current_user: dict):
    """Verifica se é admin"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")


# ============ MODELS ============

class TenantActivation(BaseModel):
    plan: str = "portal_nr1"
    trial_days: int = 30

class NotificationCreate(BaseModel):
    title: str
    message: str
    type: str = "info"  # info, warning, error, success
    target_roles: List[str] = ["empresa"]
    target_tenant_id: Optional[str] = None

class AddendumCreate(BaseModel):
    title: str
    content: str
    type: str  # commission, policy, terms
    target_roles: List[str] = ["representante"]


# ============ METRICS ============

@router.get("/metrics")
async def get_admin_metrics(current_user: dict = Depends(lambda: get_current_user)):
    """Métricas gerais do admin"""
    admin_only(current_user)
    
    # Contagens
    empresas = await db.empresas.count_documents({})
    empresas_ativas = await db.empresas.count_documents({"is_active": True})
    representantes = await db.representantes.count_documents({})
    contabilidades = await db.contabilidades.count_documents({})
    usuarios = await db.users.count_documents({})
    
    # Leads
    leads_empresa = await db.leads_empresa.count_documents({})
    leads_contabilidade = await db.leads_contabilidade.count_documents({})
    leads_representante = await db.leads_representante.count_documents({})
    
    # NR-1
    campanhas = await db.nr1_campaigns.count_documents({})
    respostas = await db.nr1_responses.count_documents({})
    
    return {
        "empresas": {
            "total": empresas,
            "ativas": empresas_ativas,
            "inativas": empresas - empresas_ativas
        },
        "parceiros": {
            "representantes": representantes,
            "contabilidades": contabilidades
        },
        "usuarios": usuarios,
        "leads": {
            "empresa": leads_empresa,
            "contabilidade": leads_contabilidade,
            "representante": leads_representante,
            "total": leads_empresa + leads_contabilidade + leads_representante
        },
        "nr1": {
            "campanhas": campanhas,
            "respostas": respostas
        }
    }


# ============ SELF REGISTRATIONS ============

@router.get("/self-registrations")
async def list_self_registrations(
    status: Optional[str] = None,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Lista cadastros self-service"""
    admin_only(current_user)
    
    query = {}
    if status:
        query["status"] = status
    
    registrations = await db.self_registrations.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return registrations


@router.post("/self-registrations/{registration_id}/confirm-payment")
async def confirm_payment(registration_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Confirma pagamento de cadastro self-service"""
    admin_only(current_user)
    
    registration = await db.self_registrations.find_one({"id": registration_id})
    if not registration:
        raise HTTPException(status_code=404, detail="Cadastro não encontrado")
    
    # Atualizar status
    await db.self_registrations.update_one(
        {"id": registration_id},
        {"$set": {
            "status": "paid",
            "paid_at": datetime.now(timezone.utc).isoformat(),
            "confirmed_by": current_user["id"]
        }}
    )
    
    # Ativar empresa se existir
    if registration.get("empresa_id"):
        await db.empresas.update_one(
            {"id": registration["empresa_id"]},
            {"$set": {"is_active": True, "status": "active"}}
        )
    
    return {"success": True, "message": "Pagamento confirmado"}


@router.post("/self-registrations/{registration_id}/block")
async def block_registration(registration_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Bloqueia cadastro self-service"""
    admin_only(current_user)
    
    result = await db.self_registrations.update_one(
        {"id": registration_id},
        {"$set": {
            "status": "blocked",
            "blocked_at": datetime.now(timezone.utc).isoformat(),
            "blocked_by": current_user["id"]
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Cadastro não encontrado")
    
    return {"success": True, "message": "Cadastro bloqueado"}


@router.post("/self-registrations/{registration_id}/cancel")
async def cancel_registration(registration_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Cancela cadastro self-service"""
    admin_only(current_user)
    
    result = await db.self_registrations.update_one(
        {"id": registration_id},
        {"$set": {
            "status": "cancelled",
            "cancelled_at": datetime.now(timezone.utc).isoformat(),
            "cancelled_by": current_user["id"]
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Cadastro não encontrado")
    
    return {"success": True, "message": "Cadastro cancelado"}


# ============ NOTIFICATIONS ============

@router.get("/notifications")
async def list_notifications(current_user: dict = Depends(lambda: get_current_user)):
    """Lista notificações do admin"""
    admin_only(current_user)
    
    notifications = await db.admin_notifications.find(
        {},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return notifications


@router.post("/notifications")
async def create_notification(
    notification: NotificationCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Cria notificação global"""
    admin_only(current_user)
    
    notif_dict = notification.model_dump()
    notif_dict["id"] = str(uuid.uuid4())
    notif_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    notif_dict["created_by"] = current_user["id"]
    notif_dict["read_by"] = []
    
    await db.admin_notifications.insert_one(notif_dict)
    
    return {"success": True, "notification": {k: v for k, v in notif_dict.items() if k != "_id"}}


@router.post("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Marca notificação como lida"""
    await db.admin_notifications.update_one(
        {"id": notification_id},
        {"$addToSet": {"read_by": current_user["id"]}}
    )
    
    return {"success": True}


# ============ TENANTS ============

@router.post("/tenants/{tenant_id}/activate")
async def activate_tenant(
    tenant_id: str,
    activation: TenantActivation,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Ativa um tenant"""
    admin_only(current_user)
    
    # Atualizar empresa
    result = await db.empresas.update_one(
        {"tenant_id": tenant_id},
        {"$set": {
            "is_active": True,
            "status": "active",
            "plan": activation.plan,
            "activated_at": datetime.now(timezone.utc).isoformat(),
            "activated_by": current_user["id"]
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Tenant não encontrado")
    
    # Ativar usuários do tenant
    await db.users.update_many(
        {"tenant_id": tenant_id},
        {"$set": {"is_active": True}}
    )
    
    return {"success": True, "message": "Tenant ativado"}


@router.post("/tenants/{tenant_id}/deactivate")
async def deactivate_tenant(tenant_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Desativa um tenant"""
    admin_only(current_user)
    
    # Atualizar empresa
    result = await db.empresas.update_one(
        {"tenant_id": tenant_id},
        {"$set": {
            "is_active": False,
            "status": "inactive",
            "deactivated_at": datetime.now(timezone.utc).isoformat(),
            "deactivated_by": current_user["id"]
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Tenant não encontrado")
    
    return {"success": True, "message": "Tenant desativado"}


# ============ EMPLOYEE EXPORTS ============

@router.get("/employee-exports")
async def list_employee_exports(current_user: dict = Depends(lambda: get_current_user)):
    """Lista exportações de colaboradores"""
    admin_only(current_user)
    
    exports = await db.employee_exports.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return exports


@router.get("/employee-exports/{file_id}/download")
async def download_employee_export(file_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Download de arquivo de exportação"""
    admin_only(current_user)
    
    export = await db.employee_exports.find_one({"id": file_id})
    if not export:
        raise HTTPException(status_code=404, detail="Arquivo não encontrado")
    
    file_path = export.get("file_path")
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Arquivo não disponível")
    
    with open(file_path, "rb") as f:
        content = f.read()
    
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": f'attachment; filename="{export.get("filename", "export.xlsx")}"'
        }
    )


# ============ ADDENDUMS ============

@router.get("/addendums")
async def list_addendums(current_user: dict = Depends(lambda: get_current_user)):
    """Lista aditivos/políticas"""
    admin_only(current_user)
    
    addendums = await db.addendums.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return addendums


@router.post("/addendums")
async def create_addendum(
    addendum: AddendumCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Cria novo aditivo/política"""
    admin_only(current_user)
    
    addendum_dict = addendum.model_dump()
    addendum_dict["id"] = str(uuid.uuid4())
    addendum_dict["status"] = "draft"
    addendum_dict["version"] = 1
    addendum_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    addendum_dict["created_by"] = current_user["id"]
    
    await db.addendums.insert_one(addendum_dict)
    
    return {"success": True, "addendum": {k: v for k, v in addendum_dict.items() if k != "_id"}}


@router.post("/addendums/{addendum_id}/publish")
async def publish_addendum(addendum_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Publica aditivo"""
    admin_only(current_user)
    
    result = await db.addendums.update_one(
        {"id": addendum_id},
        {"$set": {
            "status": "published",
            "published_at": datetime.now(timezone.utc).isoformat(),
            "published_by": current_user["id"]
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Aditivo não encontrado")
    
    return {"success": True, "message": "Aditivo publicado"}


@router.get("/addendums/signatures")
async def get_addendum_signatures(current_user: dict = Depends(lambda: get_current_user)):
    """Lista assinaturas de aditivos"""
    admin_only(current_user)
    
    signatures = await db.addendum_signatures.find({}, {"_id": 0}).sort("signed_at", -1).to_list(500)
    return signatures


# ============ SYSTEM HEALTH ============

@router.get("/health")
async def get_system_health(current_user: dict = Depends(lambda: get_current_user)):
    """Status do sistema"""
    admin_only(current_user)
    
    # Verificar conexão com banco
    try:
        await db.command("ping")
        db_status = "healthy"
    except Exception:
        db_status = "unhealthy"
    
    # Verificar collections principais
    collections = await db.list_collection_names()
    
    return {
        "status": "healthy" if db_status == "healthy" else "degraded",
        "database": db_status,
        "collections_count": len(collections),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
