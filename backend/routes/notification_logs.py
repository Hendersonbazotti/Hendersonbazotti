"""
Router para Logs de Notificações - Registro de todos emails/notificações enviadas
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/notification-logs", tags=["notification-logs"])

# Dependências injetadas
db = None

def set_dependencies(database):
    global db
    db = database


# ============ ENUMS ============

NOTIFICATION_TYPES = [
    "PARTNER_APPROVED",      # Parceiro aprovado
    "PARTNER_ARCHIVED",      # Parceiro arquivado/rejeitado
    "DUE_D10",              # Aviso 10 dias antes do vencimento
    "OVERDUE",              # Cobrança vencida
    "PAYOUT_REQUESTED",     # Resgate solicitado
    "PAYOUT_PAID",          # Resgate pago
    "COMPANY_WELCOME",      # Boas-vindas empresa
    "COMPANY_BLOCKED",      # Empresa bloqueada
    "COMPANY_UNBLOCKED",    # Empresa desbloqueada
    "COMMISSION_GENERATED", # Comissão gerada
]

NOTIFICATION_CHANNELS = ["EMAIL", "SYSTEM", "SMS", "WHATSAPP"]
NOTIFICATION_STATUS = ["PENDING", "SENT", "ERROR", "SKIPPED"]


# ============ MODELS ============

class NotificationLogCreate(BaseModel):
    type: str
    channel: str = "EMAIL"
    to_email: Optional[str] = None
    from_email: str = "contato@nr1.social.br"
    subject: Optional[str] = None
    body_preview: Optional[str] = None
    status: str = "PENDING"
    error_message: Optional[str] = None
    metadata: Optional[dict] = None


class NotificationLogResponse(BaseModel):
    id: str
    type: str
    channel: str
    to_email: Optional[str]
    from_email: str
    subject: Optional[str]
    body_preview: Optional[str]
    status: str
    error_message: Optional[str]
    created_at: str


# ============ HELPERS ============

async def create_notification_log(
    type: str,
    channel: str = "EMAIL",
    to_email: str = None,
    from_email: str = "contato@nr1.social.br",
    subject: str = None,
    body_preview: str = None,
    status: str = "PENDING",
    error_message: str = None,
    metadata: dict = None
) -> dict:
    """
    Cria um registro de notificação no banco de dados.
    Usar esta função sempre que enviar qualquer notificação.
    """
    if db is None:
        print("WARNING: Database not available for notification log")
        return None
    
    log_entry = {
        "id": str(uuid.uuid4()),
        "type": type,
        "channel": channel,
        "to_email": to_email,
        "from_email": from_email,
        "subject": subject,
        "body_preview": body_preview[:500] if body_preview else None,
        "status": status,
        "error_message": error_message,
        "metadata": metadata or {},
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.notification_logs.insert_one(log_entry)
    return log_entry


async def update_notification_status(log_id: str, status: str, error_message: str = None):
    """Atualiza o status de um log de notificação."""
    if db is None:
        return
    
    update_data = {
        "status": status,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    if error_message:
        update_data["error_message"] = error_message
    
    await db.notification_logs.update_one(
        {"id": log_id},
        {"$set": update_data}
    )


# ============ ROTAS ADMIN ============

@router.get("/admin/list")
async def list_notification_logs(
    type: Optional[str] = None,
    channel: Optional[str] = None,
    status: Optional[str] = None,
    limit: int = 100
):
    """Lista logs de notificações para o admin."""
    query = {}
    if type:
        query["type"] = type
    if channel:
        query["channel"] = channel
    if status:
        query["status"] = status
    
    logs = await db.notification_logs.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).to_list(limit)
    
    # Contar por status
    total = await db.notification_logs.count_documents({})
    sent = await db.notification_logs.count_documents({"status": "SENT"})
    error = await db.notification_logs.count_documents({"status": "ERROR"})
    pending = await db.notification_logs.count_documents({"status": "PENDING"})
    
    return {
        "logs": logs,
        "stats": {
            "total": total,
            "sent": sent,
            "error": error,
            "pending": pending
        }
    }


@router.get("/admin/types")
async def get_notification_types():
    """Retorna os tipos de notificação disponíveis."""
    return {"types": NOTIFICATION_TYPES}


@router.get("/admin/{log_id}")
async def get_notification_log(log_id: str):
    """Retorna detalhes de um log específico."""
    log = await db.notification_logs.find_one({"id": log_id}, {"_id": 0})
    if not log:
        raise HTTPException(status_code=404, detail="Log não encontrado")
    return log


# ============ ROTAS DE EVENTOS DO SISTEMA ============

@router.get("/admin/events")
async def get_system_events(limit: int = 50):
    """
    Retorna os últimos eventos do sistema combinando:
    - notification_logs (emails enviados)
    - activity_logs (mudanças de status)
    """
    # Buscar notification_logs
    notifications = await db.notification_logs.find(
        {},
        {"_id": 0, "id": 1, "type": 1, "to_email": 1, "status": 1, "created_at": 1, "subject": 1}
    ).sort("created_at", -1).to_list(limit)
    
    # Buscar activity_logs (mudanças de status, etc)
    activities = await db.activity_logs.find(
        {},
        {"_id": 0}
    ).sort("created_at", -1).to_list(limit) if await db.list_collection_names() else []
    
    # Combinar e ordenar
    events = []
    
    for n in notifications:
        events.append({
            "id": n["id"],
            "type": "notification",
            "subtype": n["type"],
            "description": n.get("subject") or f"Notificação {n['type']} para {n.get('to_email')}",
            "status": n["status"],
            "created_at": n["created_at"]
        })
    
    for a in activities:
        events.append({
            "id": a.get("id"),
            "type": "activity",
            "subtype": a.get("action"),
            "description": a.get("description"),
            "actor": a.get("actor"),
            "created_at": a.get("created_at")
        })
    
    # Ordenar por data
    events.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    return {"events": events[:limit]}


# Exportar helper para uso em outros módulos
__all__ = ['create_notification_log', 'update_notification_status', 'router']
