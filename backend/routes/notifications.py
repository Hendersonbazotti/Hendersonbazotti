"""
Router de Notificações - Sistema de notificações do usuário
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import uuid
import jwt

router = APIRouter(prefix="/notifications", tags=["Notificações"])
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


# ============ MODELS ============

class NotificationCreate(BaseModel):
    recipient_id: str
    title: str
    message: str
    type: str  # 'info', 'warning', 'success', 'error', 'sla_alert'
    related_entity_id: Optional[str] = None
    related_entity_type: Optional[str] = None  # 'empresa', 'pagamento', etc


# ============ ENDPOINTS ============

@router.get("")
async def get_notifications(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista notificações do usuário logado"""
    current_user = await get_current_user(credentials)
    user_id = current_user["id"]
    
    notifications = await db.notifications.find(
        {"recipient_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    
    return notifications


@router.get("/unread-count")
async def get_unread_count(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Retorna contagem de notificações não lidas"""
    current_user = await get_current_user(credentials)
    user_id = current_user["id"]
    count = await db.notifications.count_documents({
        "recipient_id": user_id,
        "read": False
    })
    return {"count": count}


@router.put("/{notification_id}/read")
async def mark_notification_read(notification_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Marca notificação como lida"""
    current_user = await get_current_user(credentials)
    user_id = current_user["id"]
    result = await db.notifications.update_one(
        {"id": notification_id, "recipient_id": user_id},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    return {"message": "Notificação marcada como lida"}


@router.put("/mark-all-read")
async def mark_all_notifications_read(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Marca todas as notificações como lidas"""
    current_user = await get_current_user(credentials)
    user_id = current_user["id"]
    await db.notifications.update_many(
        {"recipient_id": user_id, "read": False},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"message": "Todas as notificações marcadas como lidas"}


# ============ HELPER FUNCTIONS ============

async def create_notification(
    recipient_id: str,
    title: str,
    message: str,
    notification_type: str,
    related_entity_id: Optional[str] = None,
    related_entity_type: Optional[str] = None
):
    """Função helper para criar notificações - pode ser chamada de outros módulos"""
    notification = {
        "id": str(uuid.uuid4()),
        "recipient_id": recipient_id,
        "title": title,
        "message": message,
        "type": notification_type,
        "related_entity_id": related_entity_id,
        "related_entity_type": related_entity_type,
        "read": False,
        "read_at": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notification)
    return notification
