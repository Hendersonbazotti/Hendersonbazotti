"""
Router de Rate Limiting e Controle de Capacidade
- Controla número máximo de usuários simultâneos respondendo questionários
- Modo de manutenção da plataforma
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, Dict
from datetime import datetime, timezone, timedelta
import uuid
import jwt
import asyncio

router = APIRouter(tags=["Rate Limiting"])
security = HTTPBearer()

# Dependencies
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"

# ============ CONFIGURAÇÕES DE CAPACIDADE ============
# Baseado em: 4 CPUs, 15GB RAM, 79GB disco
# Margem de segurança: 50% da capacidade teórica

CAPACITY_CONFIG = {
    "max_concurrent_survey_users": 50,      # Máximo de usuários respondendo simultaneamente
    "session_timeout_minutes": 30,           # Tempo máximo de sessão de resposta
    "retry_wait_minutes": 30,                # Tempo para tentar novamente se lotado
    "cleanup_interval_minutes": 5,           # Intervalo de limpeza de sessões expiradas
    "maintenance_mode": False,               # Modo de manutenção ativo
    "maintenance_message": "Plataforma em manutenção. Voltaremos em breve."
}

# Cache em memória para sessões ativas (será persistido no MongoDB também)
active_survey_sessions: Dict[str, datetime] = {}
_last_cleanup: datetime = datetime.now(timezone.utc)


def set_dependencies(database, jwt_secret):
    """Injeta dependências do módulo"""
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


# ============ HELPERS ============

async def cleanup_expired_sessions():
    """Remove sessões expiradas do cache e do banco"""
    global _last_cleanup, active_survey_sessions
    
    now = datetime.now(timezone.utc)
    
    # Só faz cleanup a cada X minutos
    if (now - _last_cleanup).total_seconds() < CAPACITY_CONFIG["cleanup_interval_minutes"] * 60:
        return
    
    _last_cleanup = now
    timeout = timedelta(minutes=CAPACITY_CONFIG["session_timeout_minutes"])
    
    # Limpar cache em memória
    expired_keys = [k for k, v in active_survey_sessions.items() if now - v > timeout]
    for key in expired_keys:
        del active_survey_sessions[key]
    
    # Limpar banco de dados
    expiration_time = (now - timeout).isoformat()
    await db.survey_rate_limit.delete_many({
        "started_at": {"$lt": expiration_time}
    })


async def get_active_session_count() -> int:
    """Retorna número de sessões ativas"""
    await cleanup_expired_sessions()
    
    # Buscar do banco (mais preciso que cache)
    now = datetime.now(timezone.utc)
    timeout = timedelta(minutes=CAPACITY_CONFIG["session_timeout_minutes"])
    cutoff = (now - timeout).isoformat()
    
    count = await db.survey_rate_limit.count_documents({
        "started_at": {"$gte": cutoff},
        "completed": False
    })
    
    return count


async def can_start_survey(session_id: str) -> dict:
    """Verifica se pode iniciar uma nova sessão de questionário"""
    # Verificar modo de manutenção
    config = await db.platform_config.find_one({"key": "rate_limiting"}, {"_id": 0})
    if config and config.get("maintenance_mode"):
        return {
            "allowed": False,
            "reason": "maintenance",
            "message": config.get("maintenance_message", CAPACITY_CONFIG["maintenance_message"]),
            "retry_in_minutes": None
        }
    
    # Verificar se já tem sessão ativa para este ID
    existing = await db.survey_rate_limit.find_one({"session_id": session_id, "completed": False})
    if existing:
        return {
            "allowed": True,
            "reason": "existing_session",
            "message": "Sessão existente encontrada",
            "session_id": session_id
        }
    
    # Verificar capacidade
    current_count = await get_active_session_count()
    max_users = CAPACITY_CONFIG["max_concurrent_survey_users"]
    
    if current_count >= max_users:
        return {
            "allowed": False,
            "reason": "capacity_exceeded",
            "message": f"A plataforma atingiu o número máximo de usuários simultâneos ({max_users}). Por favor, aguarde {CAPACITY_CONFIG['retry_wait_minutes']} minutos e tente novamente.",
            "retry_in_minutes": CAPACITY_CONFIG["retry_wait_minutes"],
            "current_users": current_count,
            "max_users": max_users
        }
    
    return {
        "allowed": True,
        "reason": "capacity_available",
        "message": "Acesso liberado",
        "current_users": current_count,
        "max_users": max_users
    }


async def register_survey_session(session_id: str, campaign_id: str, user_info: dict = None) -> dict:
    """Registra uma nova sessão de questionário"""
    now = datetime.now(timezone.utc)
    
    session = {
        "id": str(uuid.uuid4()),
        "session_id": session_id,
        "campaign_id": campaign_id,
        "started_at": now.isoformat(),
        "completed": False,
        "user_info": user_info or {},
        "last_activity": now.isoformat()
    }
    
    await db.survey_rate_limit.insert_one(session)
    active_survey_sessions[session_id] = now
    
    return session


async def complete_survey_session(session_id: str):
    """Marca sessão como completa (libera vaga)"""
    await db.survey_rate_limit.update_one(
        {"session_id": session_id},
        {"$set": {
            "completed": True,
            "completed_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if session_id in active_survey_sessions:
        del active_survey_sessions[session_id]


# ============ ENDPOINTS PÚBLICOS ============

@router.get("/capacity/check")
async def check_capacity():
    """
    Verifica se há capacidade para iniciar questionário (PÚBLICO)
    Usado pelo frontend antes de mostrar o questionário
    """
    # Verificar modo de manutenção
    config = await db.platform_config.find_one({"key": "rate_limiting"}, {"_id": 0})
    if config and config.get("maintenance_mode"):
        return {
            "available": False,
            "reason": "maintenance",
            "message": config.get("maintenance_message", CAPACITY_CONFIG["maintenance_message"]),
            "retry_in_minutes": None
        }
    
    current_count = await get_active_session_count()
    max_users = CAPACITY_CONFIG["max_concurrent_survey_users"]
    available = current_count < max_users
    
    return {
        "available": available,
        "current_users": current_count,
        "max_users": max_users,
        "available_slots": max(0, max_users - current_count),
        "message": "Acesso liberado" if available else f"Plataforma com capacidade máxima. Aguarde {CAPACITY_CONFIG['retry_wait_minutes']} minutos.",
        "retry_in_minutes": None if available else CAPACITY_CONFIG["retry_wait_minutes"]
    }


@router.post("/capacity/request-access")
async def request_survey_access(campaign_id: str, session_id: Optional[str] = None):
    """
    Solicita acesso para responder questionário (PÚBLICO)
    Retorna session_id se autorizado
    """
    # Gerar session_id se não fornecido
    if not session_id:
        session_id = str(uuid.uuid4())
    
    # Verificar se pode acessar
    result = await can_start_survey(session_id)
    
    if not result["allowed"]:
        raise HTTPException(
            status_code=503,
            detail={
                "error": "capacity_exceeded" if result["reason"] == "capacity_exceeded" else "maintenance",
                "message": result["message"],
                "retry_in_minutes": result.get("retry_in_minutes"),
                "current_users": result.get("current_users"),
                "max_users": result.get("max_users")
            }
        )
    
    # Se é sessão existente, apenas retornar
    if result["reason"] == "existing_session":
        return {
            "access_granted": True,
            "session_id": session_id,
            "message": "Sessão existente restaurada",
            "expires_in_minutes": CAPACITY_CONFIG["session_timeout_minutes"]
        }
    
    # Registrar nova sessão
    session = await register_survey_session(session_id, campaign_id)
    
    return {
        "access_granted": True,
        "session_id": session_id,
        "message": "Acesso liberado. Você tem 30 minutos para completar o questionário.",
        "expires_in_minutes": CAPACITY_CONFIG["session_timeout_minutes"]
    }


@router.post("/capacity/release/{session_id}")
async def release_survey_session(session_id: str):
    """
    Libera sessão quando questionário é completado (PÚBLICO)
    """
    await complete_survey_session(session_id)
    return {"released": True, "session_id": session_id}


@router.post("/capacity/heartbeat/{session_id}")
async def heartbeat_session(session_id: str):
    """
    Atualiza timestamp da sessão (mantém viva) - PÚBLICO
    Frontend deve chamar a cada 5 minutos
    """
    result = await db.survey_rate_limit.update_one(
        {"session_id": session_id, "completed": False},
        {"$set": {"last_activity": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Sessão não encontrada ou já expirada")
    
    return {"alive": True, "session_id": session_id}


# ============ MODO DE MANUTENÇÃO (Admin) ============

class MaintenanceRequest(BaseModel):
    enabled: bool
    message: Optional[str] = None


@router.get("/maintenance/status")
async def get_maintenance_status():
    """Verifica status do modo de manutenção (PÚBLICO)"""
    config = await db.platform_config.find_one({"key": "rate_limiting"}, {"_id": 0})
    
    if not config:
        return {
            "maintenance_mode": False,
            "message": None
        }
    
    return {
        "maintenance_mode": config.get("maintenance_mode", False),
        "message": config.get("maintenance_message")
    }


@router.post("/maintenance/toggle")
async def toggle_maintenance_mode(
    request: MaintenanceRequest,
    current_user: dict = Depends(get_current_user)
):
    """Ativa/desativa modo de manutenção (Admin only)"""
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    message = request.message or CAPACITY_CONFIG["maintenance_message"]
    
    await db.platform_config.update_one(
        {"key": "rate_limiting"},
        {"$set": {
            "maintenance_mode": request.enabled,
            "maintenance_message": message,
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "updated_by": current_user["email"]
        }},
        upsert=True
    )
    
    # Log de evento
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "maintenance_mode_changed",
        "enabled": request.enabled,
        "message": message,
        "performed_by": current_user["email"],
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "maintenance_mode": request.enabled,
        "message": message,
        "action": "ativado" if request.enabled else "desativado"
    }


# ============ CONFIGURAÇÕES (Admin) ============

class CapacityConfigRequest(BaseModel):
    max_concurrent_users: Optional[int] = None
    session_timeout_minutes: Optional[int] = None
    retry_wait_minutes: Optional[int] = None


@router.get("/capacity/config")
async def get_capacity_config(current_user: dict = Depends(get_current_user)):
    """Retorna configurações de capacidade (Admin only)"""
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    config = await db.platform_config.find_one({"key": "rate_limiting"}, {"_id": 0})
    
    current_count = await get_active_session_count()
    
    return {
        "max_concurrent_users": config.get("max_concurrent_users", CAPACITY_CONFIG["max_concurrent_survey_users"]) if config else CAPACITY_CONFIG["max_concurrent_survey_users"],
        "session_timeout_minutes": config.get("session_timeout_minutes", CAPACITY_CONFIG["session_timeout_minutes"]) if config else CAPACITY_CONFIG["session_timeout_minutes"],
        "retry_wait_minutes": config.get("retry_wait_minutes", CAPACITY_CONFIG["retry_wait_minutes"]) if config else CAPACITY_CONFIG["retry_wait_minutes"],
        "current_active_sessions": current_count,
        "maintenance_mode": config.get("maintenance_mode", False) if config else False,
        "system_info": {
            "cpu_cores": 4,
            "ram_total_gb": 15,
            "ram_available_gb": 7,
            "disk_available_gb": 79
        }
    }


@router.put("/capacity/config")
async def update_capacity_config(
    request: CapacityConfigRequest,
    current_user: dict = Depends(get_current_user)
):
    """Atualiza configurações de capacidade (Admin only)"""
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    update_fields = {}
    
    if request.max_concurrent_users is not None:
        if request.max_concurrent_users < 10 or request.max_concurrent_users > 200:
            raise HTTPException(status_code=400, detail="max_concurrent_users deve estar entre 10 e 200")
        update_fields["max_concurrent_users"] = request.max_concurrent_users
        CAPACITY_CONFIG["max_concurrent_survey_users"] = request.max_concurrent_users
    
    if request.session_timeout_minutes is not None:
        if request.session_timeout_minutes < 10 or request.session_timeout_minutes > 120:
            raise HTTPException(status_code=400, detail="session_timeout_minutes deve estar entre 10 e 120")
        update_fields["session_timeout_minutes"] = request.session_timeout_minutes
        CAPACITY_CONFIG["session_timeout_minutes"] = request.session_timeout_minutes
    
    if request.retry_wait_minutes is not None:
        if request.retry_wait_minutes < 5 or request.retry_wait_minutes > 60:
            raise HTTPException(status_code=400, detail="retry_wait_minutes deve estar entre 5 e 60")
        update_fields["retry_wait_minutes"] = request.retry_wait_minutes
        CAPACITY_CONFIG["retry_wait_minutes"] = request.retry_wait_minutes
    
    if update_fields:
        update_fields["updated_at"] = datetime.now(timezone.utc).isoformat()
        update_fields["updated_by"] = current_user["email"]
        
        await db.platform_config.update_one(
            {"key": "rate_limiting"},
            {"$set": update_fields},
            upsert=True
        )
    
    return {
        "message": "Configurações atualizadas",
        "updated_fields": list(update_fields.keys())
    }


# ============ ESTATÍSTICAS (Admin) ============

@router.get("/capacity/stats")
async def get_capacity_stats(current_user: dict = Depends(get_current_user)):
    """Estatísticas de uso de capacidade (Admin only)"""
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_ago = now - timedelta(days=7)
    
    # Sessões ativas agora
    active_count = await get_active_session_count()
    
    # Total de sessões hoje
    sessions_today = await db.survey_rate_limit.count_documents({
        "started_at": {"$gte": today_start.isoformat()}
    })
    
    # Total de sessões na semana
    sessions_week = await db.survey_rate_limit.count_documents({
        "started_at": {"$gte": week_ago.isoformat()}
    })
    
    # Taxa de conclusão
    completed_week = await db.survey_rate_limit.count_documents({
        "started_at": {"$gte": week_ago.isoformat()},
        "completed": True
    })
    
    completion_rate = (completed_week / sessions_week * 100) if sessions_week > 0 else 0
    
    # Picos de uso (última semana)
    pipeline = [
        {"$match": {"started_at": {"$gte": week_ago.isoformat()}}},
        {"$group": {
            "_id": {"$substr": ["$started_at", 0, 13]},  # Agrupa por hora
            "count": {"$sum": 1}
        }},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]
    peak_hours = await db.survey_rate_limit.aggregate(pipeline).to_list(5)
    
    return {
        "current_active_sessions": active_count,
        "max_capacity": CAPACITY_CONFIG["max_concurrent_survey_users"],
        "usage_percent": round(active_count / CAPACITY_CONFIG["max_concurrent_survey_users"] * 100, 1),
        "sessions_today": sessions_today,
        "sessions_this_week": sessions_week,
        "completion_rate_percent": round(completion_rate, 1),
        "peak_hours": [{"hour": p["_id"], "sessions": p["count"]} for p in peak_hours]
    }
