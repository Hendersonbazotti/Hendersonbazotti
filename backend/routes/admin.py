"""
Router Admin - Funcionalidades administrativas (simplificado)
"""

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import os

router = APIRouter(prefix="/admin", tags=["Admin"])

# Dependências injetadas
db = None

def set_dependencies(database, current_user_dep):
    global db
    db = database


# ============ HELPERS ============

def check_admin(role: str):
    """Verifica se é admin"""
    if role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")


# ============ METRICS ============

@router.get("/metrics")
async def get_admin_metrics(role: str = "admin"):
    """Métricas gerais do admin"""
    check_admin(role)
    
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
async def list_self_registrations(status: Optional[str] = None, role: str = "admin"):
    """Lista cadastros self-service"""
    check_admin(role)
    
    query = {}
    if status:
        query["status"] = status
    
    registrations = await db.self_registrations.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return registrations


# ============ NOTIFICATIONS ============

@router.get("/notifications")
async def list_notifications(role: str = "admin"):
    """Lista notificações do admin"""
    check_admin(role)
    
    notifications = await db.admin_notifications.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return notifications


@router.get("/sidebar-badges")
async def get_sidebar_badges(role: str = "admin"):
    """Retorna contadores para os badges do sidebar do admin"""
    check_admin(role)
    
    # Self-registrations pendentes (aguardando aprovação)
    self_registrations_pending = await db.self_registrations.count_documents({"status": "pending"})
    
    # Empresas inadimplentes
    empresas_inadimplentes = await db.empresas.count_documents({"status": "inadimplente"})
    
    # Resgates pendentes
    resgates_pendentes = await db.resgates.count_documents({"status": "pendente"})
    
    # Leads novos (últimas 24h)
    from datetime import timedelta
    yesterday = datetime.now(timezone.utc) - timedelta(days=1)
    leads_novos = await db.leads_empresa.count_documents({
        "created_at": {"$gte": yesterday.isoformat()}
    })
    
    # Notificações não lidas
    notificacoes_nao_lidas = await db.admin_notifications.count_documents({"read": False})
    
    return {
        "self_registrations": self_registrations_pending,
        "inadimplencia": empresas_inadimplentes,
        "resgates": resgates_pendentes,
        "leads_novos": leads_novos,
        "notificacoes": notificacoes_nao_lidas,
        "total": self_registrations_pending + empresas_inadimplentes + resgates_pendentes + leads_novos + notificacoes_nao_lidas
    }


# ============ SYSTEM HEALTH ============

@router.get("/health")
async def get_system_health(role: str = "admin"):
    """Status do sistema"""
    check_admin(role)
    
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
