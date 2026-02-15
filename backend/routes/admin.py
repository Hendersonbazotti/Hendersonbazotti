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
    
    # Conexões advogado-empresa pendentes de aprovação
    lawyer_connections_pending = await db.advogado_empresas.count_documents({"status": "pendente"})
    
    # Empresas parceiras pendentes de aprovação
    parceiros_pendentes = await db.empresas_parceiras.count_documents({"status": "pendente"})
    
    return {
        "self_registrations": self_registrations_pending,
        "inadimplencia": empresas_inadimplentes,
        "resgates": resgates_pendentes,
        "leads_novos": leads_novos,
        "notificacoes": notificacoes_nao_lidas,
        "lawyer_connections": lawyer_connections_pending,
        "parceiros_pendentes": parceiros_pendentes,
        "total": self_registrations_pending + empresas_inadimplentes + resgates_pendentes + leads_novos + notificacoes_nao_lidas + lawyer_connections_pending + parceiros_pendentes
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


# ============ APROVAÇÃO CONEXÕES ADVOGADO-EMPRESA ============

class ApprovalAction(BaseModel):
    status: str  # "aprovado" ou "rejeitado"
    reason: Optional[str] = None

@router.get("/lawyer-connections")
async def list_lawyer_company_connections(role: str = "admin", status: Optional[str] = None):
    """Lista todas as conexões advogado-empresa para aprovação"""
    check_admin(role)
    
    query = {}
    if status:
        query["status"] = status
    
    connections = await db.advogado_empresas.find(query, {"_id": 0}).to_list(100)
    
    # Enriquecer com dados dos advogados e empresas
    enriched = []
    for conn in connections:
        advogado = await db.users.find_one({"id": conn.get("advogado_id")}, {"_id": 0, "password_hash": 0, "password": 0})
        empresa = await db.empresas.find_one({"id": conn.get("empresa_id")}, {"_id": 0})
        
        enriched.append({
            **conn,
            "advogado": {
                "name": advogado.get("name") if advogado else "Desconhecido",
                "email": advogado.get("email") if advogado else None,
                "oab_number": advogado.get("oab_number") if advogado else None
            } if advogado else None,
            "empresa": {
                "name": empresa.get("name") or empresa.get("razao_social") if empresa else "Desconhecida",
                "cnpj": empresa.get("cnpj") if empresa else None
            } if empresa else None
        })
    
    # Contar pendentes
    pending_count = await db.advogado_empresas.count_documents({"status": "pendente"})
    
    return {
        "connections": enriched,
        "total": len(enriched),
        "pending_count": pending_count
    }


@router.post("/lawyer-connections/{connection_id}/approve")
async def approve_lawyer_connection(connection_id: str, action: ApprovalAction, role: str = "admin"):
    """Aprova ou rejeita uma conexão advogado-empresa"""
    check_admin(role)
    
    now = datetime.now(timezone.utc)
    
    # Buscar conexão
    connection = await db.advogado_empresas.find_one({"id": connection_id}, {"_id": 0})
    if not connection:
        raise HTTPException(status_code=404, detail="Conexão não encontrada")
    
    if action.status not in ["aprovado", "rejeitado"]:
        raise HTTPException(status_code=400, detail="Status deve ser 'aprovado' ou 'rejeitado'")
    
    # Atualizar status
    update_data = {
        "status": action.status,
        "approved_at": now.isoformat() if action.status == "aprovado" else None,
        "rejected_at": now.isoformat() if action.status == "rejeitado" else None,
        "rejection_reason": action.reason if action.status == "rejeitado" else None,
        "reviewed_at": now.isoformat()
    }
    
    await db.advogado_empresas.update_one(
        {"id": connection_id},
        {"$set": update_data}
    )
    
    # Notificar o advogado
    advogado = await db.users.find_one({"id": connection.get("advogado_id")}, {"_id": 0})
    empresa = await db.empresas.find_one({"id": connection.get("empresa_id")}, {"_id": 0})
    empresa_nome = empresa.get("name") or empresa.get("razao_social") if empresa else "Empresa"
    
    if advogado:
        notification_msg = f"Sua conexão com {empresa_nome} foi {'aprovada' if action.status == 'aprovado' else 'rejeitada'}."
        if action.status == "rejeitado" and action.reason:
            notification_msg += f" Motivo: {action.reason}"
        
        await db.notifications.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": advogado.get("id"),
            "type": f"connection_{action.status}",
            "title": f"Conexão {'Aprovada' if action.status == 'aprovado' else 'Rejeitada'}",
            "message": notification_msg,
            "data": {"empresa_id": connection.get("empresa_id"), "connection_id": connection_id},
            "read": False,
            "created_at": now.isoformat()
        })
    
    # Notificar a empresa também
    if empresa:
        advogado_nome = advogado.get("name") if advogado else "Advogado"
        await db.notifications.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": connection.get("empresa_id"),  # tenant_id é usado como user_id para empresas
            "type": f"lawyer_connection_{action.status}",
            "title": f"Solicitação de Advogado {'Aprovada' if action.status == 'aprovado' else 'Rejeitada'}",
            "message": f"A conexão com o advogado {advogado_nome} foi {'aprovada' if action.status == 'aprovado' else 'rejeitada'}.",
            "data": {"advogado_id": connection.get("advogado_id"), "connection_id": connection_id},
            "read": False,
            "created_at": now.isoformat()
        })
    
    return {
        "success": True,
        "message": f"Conexão {action.status} com sucesso",
        "connection_id": connection_id,
        "status": action.status
    }


@router.get("/lawyer-connections/stats")
async def get_lawyer_connection_stats(role: str = "admin"):
    """Estatísticas de conexões advogado-empresa"""
    check_admin(role)
    
    total = await db.advogado_empresas.count_documents({})
    pendentes = await db.advogado_empresas.count_documents({"status": "pendente"})
    aprovados = await db.advogado_empresas.count_documents({"status": "aprovado"})
    rejeitados = await db.advogado_empresas.count_documents({"status": "rejeitado"})
    
    return {
        "total": total,
        "pendente": pendentes,
        "aprovado": aprovados,
        "rejeitado": rejeitados
    }
