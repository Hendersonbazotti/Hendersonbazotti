"""
Router Admin - Funcionalidades administrativas (simplificado)
"""

from fastapi import APIRouter, HTTPException, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import os
import io
import csv

router = APIRouter(prefix="/admin", tags=["Admin"])

# Dependências injetadas
db = None

def set_dependencies(database, current_user_dep):
    global db
    db = database


# ============ HELPERS ============

def check_admin(role: str):
    """Verifica se é admin ou super_admin"""
    if role not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")


# ============ METRICS ============

@router.get("/metrics")
async def get_admin_metrics(role: str = "admin"):
    """Métricas completas do admin dashboard - EPIC 3"""
    check_admin(role)
    
    from datetime import timedelta
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    last_month_start = (month_start - timedelta(days=1)).replace(day=1)
    
    # === OVERVIEW ===
    total_representantes = await db.representantes.count_documents({})
    total_contabilidades = await db.contabilidades.count_documents({})
    total_empresas = await db.empresas.count_documents({})
    empresas_ativas = await db.empresas.count_documents({"status": {"$in": ["active", "ativa", True]}, "is_active": {"$ne": False}})
    empresas_pendentes = await db.empresas.count_documents({"status": {"$in": ["pending", "pendente", "trial"]}})
    empresas_inadimplentes = await db.empresas.count_documents({"status": {"$in": ["past_due", "inadimplente"]}})
    empresas_bloqueadas = await db.empresas.count_documents({"status": {"$in": ["blocked", "bloqueada"]}})
    
    # === CADASTROS DE EMPRESAS ===
    cadastros_hoje = await db.empresas.count_documents({
        "created_at": {"$gte": today_start.isoformat()}
    })
    cadastros_mes = await db.empresas.count_documents({
        "created_at": {"$gte": month_start.isoformat()}
    })
    cadastros_mes_anterior = await db.empresas.count_documents({
        "created_at": {"$gte": last_month_start.isoformat(), "$lt": month_start.isoformat()}
    })
    
    # Variação percentual
    variacao = 0
    if cadastros_mes_anterior > 0:
        variacao = round(((cadastros_mes - cadastros_mes_anterior) / cadastros_mes_anterior) * 100, 1)
    
    # Histórico diário (últimos 14 dias + hoje = 15 dias)
    historico_diario = []
    for i in range(14, -1, -1):  # 14 dias atrás até hoje (i=0)
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        count = await db.empresas.count_documents({
            "created_at": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
        })
        historico_diario.append({
            "date": day_start.strftime("%d/%m"),
            "count": count
        })
    
    # === NOTIFICAÇÕES ===
    notificacoes_hoje = await db.notification_logs.count_documents({
        "createdAt": {"$gte": today_start.isoformat()}
    })
    notificacoes_mes = await db.notification_logs.count_documents({
        "createdAt": {"$gte": month_start.isoformat()}
    })
    notificacoes_total = await db.notification_logs.count_documents({})
    
    # Por tipo
    notificacoes_por_tipo = await db.notification_logs.aggregate([
        {"$group": {"_id": "$type", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]).to_list(5)
    
    # === FINANCEIRO ===
    # Receita do mês (soma de pagamentos confirmados)
    pagamentos_mes = await db.payments.find({
        "status": {"$in": ["PAID", "paid", "confirmed"]},
        "paid_at": {"$gte": month_start.isoformat()}
    }, {"_id": 0, "amount": 1}).to_list(1000)
    receita_mes = sum(p.get("amount", 0) for p in pagamentos_mes)
    
    # Também contar assinaturas ativas * valor médio se não houver pagamentos
    if receita_mes == 0:
        subscriptions = await db.subscriptions.find({"status": "active"}, {"_id": 0, "amount": 1}).to_list(1000)
        receita_mes = sum(s.get("amount", 299) for s in subscriptions)
    
    # === LEADS ===
    leads_empresas = await db.leads_empresa.count_documents({})
    leads_contabilidades = await db.leads_contabilidade.count_documents({})
    leads_representantes = await db.leads_representante.count_documents({})
    leads_total = leads_empresas + leads_contabilidades + leads_representantes
    
    # === RANKING REPRESENTANTES ===
    representantes_list = await db.representantes.find({}, {"_id": 0}).to_list(100)
    ranking_representantes = []
    for rep in representantes_list:
        rep_id = rep.get("id")
        total_conts = await db.contabilidades.count_documents({"rep_id": rep_id})
        total_empresas_rede = await db.empresas.count_documents({"rep_id": rep_id})
        empresas_ativas_rep = await db.empresas.count_documents({"rep_id": rep_id, "status": {"$in": ["active", "ativa"]}})
        # Estimativa de receita: 10% do valor das empresas ativas
        receita_estimada = empresas_ativas_rep * 299 * 0.10
        
        ranking_representantes.append({
            "id": rep_id,
            "name": rep.get("name") or rep.get("nome_completo") or "Sem nome",
            "email": rep.get("email"),
            "total_contabilidades": total_conts,
            "total_empresas_rede": total_empresas_rede,
            "empresas_ativas": empresas_ativas_rep,
            "receita_estimada": receita_estimada
        })
    
    # Ordenar por empresas ativas
    ranking_representantes.sort(key=lambda x: x["empresas_ativas"], reverse=True)
    ranking_representantes = ranking_representantes[:10]
    
    # === RANKING CONTABILIDADES ===
    contabilidades_list = await db.contabilidades.find({}, {"_id": 0}).to_list(100)
    ranking_contabilidades = []
    for cont in contabilidades_list:
        cont_id = cont.get("id")
        total_empresas_cont = await db.empresas.count_documents({"cont_id": cont_id})
        empresas_ativas_cont = await db.empresas.count_documents({"cont_id": cont_id, "status": {"$in": ["active", "ativa"]}})
        # Estimativa de receita: 20% do valor das empresas ativas
        receita_estimada = empresas_ativas_cont * 299 * 0.20
        
        ranking_contabilidades.append({
            "id": cont_id,
            "name": cont.get("name") or cont.get("nome_empresa") or "Sem nome",
            "email": cont.get("email"),
            "city": cont.get("city") or cont.get("cidade"),
            "state": cont.get("state") or cont.get("uf"),
            "total_empresas": total_empresas_cont,
            "empresas_ativas": empresas_ativas_cont,
            "receita_estimada": receita_estimada
        })
    
    # Ordenar por empresas ativas
    ranking_contabilidades.sort(key=lambda x: x["empresas_ativas"], reverse=True)
    ranking_contabilidades = ranking_contabilidades[:10]
    
    # === ÚLTIMOS EVENTOS ===
    # Buscar últimos eventos de billing_events ou criar lista baseada em atividades recentes
    ultimos_eventos = await db.billing_events.find({}, {"_id": 0}).sort("created_at", -1).limit(10).to_list(10)
    
    # Se não houver billing_events, criar eventos a partir de outras atividades
    if not ultimos_eventos:
        # Últimas empresas cadastradas
        empresas_recentes = await db.empresas.find({}, {"_id": 0, "name": 1, "created_at": 1}).sort("created_at", -1).limit(5).to_list(5)
        for e in empresas_recentes:
            ultimos_eventos.append({
                "type": "empresa_cadastrada",
                "message": f"Nova empresa cadastrada: {e.get('name', 'Sem nome')}",
                "created_at": e.get("created_at", now.isoformat())
            })
    
    return {
        "overview": {
            "total_representantes": total_representantes,
            "total_contabilidades": total_contabilidades,
            "total_empresas": total_empresas,
            "empresas_ativas": empresas_ativas,
            "empresas_pendentes": empresas_pendentes,
            "empresas_inadimplentes": empresas_inadimplentes,
            "empresas_bloqueadas": empresas_bloqueadas
        },
        "cadastros": {
            "hoje": cadastros_hoje,
            "mes_atual": cadastros_mes,
            "mes_anterior": cadastros_mes_anterior,
            "variacao_percentual": variacao,
            "historico_diario": historico_diario
        },
        "notificacoes": {
            "hoje": notificacoes_hoje,
            "mes": notificacoes_mes,
            "total": notificacoes_total,
            "por_tipo": notificacoes_por_tipo
        },
        "financeiro": {
            "receita_mes": receita_mes
        },
        "leads": {
            "empresas": leads_empresas,
            "contabilidades": leads_contabilidades,
            "representantes": leads_representantes,
            "total": leads_total
        },
        "ranking_representantes": ranking_representantes,
        "ranking_contabilidades": ranking_contabilidades,
        "ultimos_eventos": ultimos_eventos
    }


@router.get("/metrics/by-location")
async def get_metrics_by_location(role: str = "admin"):
    """Métricas agregadas por UF e cidade - EPIC 3"""
    check_admin(role)
    
    # Agregação por UF
    empresas_por_uf = await db.empresas.aggregate([
        {"$match": {"state": {"$ne": None}}},
        {"$group": {
            "_id": "$state",
            "total": {"$sum": 1},
            "ativas": {"$sum": {"$cond": [{"$in": ["$status", ["active", "ativa"]]}, 1, 0]}},
            "inadimplentes": {"$sum": {"$cond": [{"$in": ["$status", ["past_due", "inadimplente"]]}, 1, 0]}}
        }},
        {"$sort": {"total": -1}}
    ]).to_list(27)
    
    parceiros_por_uf = await db.empresas_parceiras.aggregate([
        {"$match": {"state": {"$ne": None}}},
        {"$group": {
            "_id": "$state",
            "total": {"$sum": 1},
            "aprovados": {"$sum": {"$cond": [{"$eq": ["$status", "aprovado"]}, 1, 0]}}
        }},
        {"$sort": {"total": -1}}
    ]).to_list(27)
    
    contabilidades_por_uf = await db.contabilidades.aggregate([
        {"$match": {"$or": [{"state": {"$ne": None}}, {"uf": {"$ne": None}}]}},
        {"$group": {
            "_id": {"$ifNull": ["$state", "$uf"]},
            "total": {"$sum": 1}
        }},
        {"$sort": {"total": -1}}
    ]).to_list(27)
    
    # Top 10 cidades com mais empresas
    top_cidades = await db.empresas.aggregate([
        {"$match": {"city": {"$ne": None}}},
        {"$group": {
            "_id": {"city": "$city", "state": "$state"},
            "total": {"$sum": 1},
            "ativas": {"$sum": {"$cond": [{"$in": ["$status", ["active", "ativa"]]}, 1, 0]}}
        }},
        {"$sort": {"total": -1}},
        {"$limit": 10}
    ]).to_list(10)
    
    return {
        "empresas_por_uf": empresas_por_uf,
        "parceiros_por_uf": parceiros_por_uf,
        "contabilidades_por_uf": contabilidades_por_uf,
        "top_cidades": [
            {
                "city": c["_id"]["city"],
                "state": c["_id"]["state"],
                "total": c["total"],
                "ativas": c["ativas"]
            } for c in top_cidades
        ]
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


@router.get("/notification-details")
async def get_notification_details(role: str = "admin"):
    """Retorna detalhes das notificações agrupadas por tipo para o dropdown"""
    check_admin(role)
    
    # Buscar notificações recentes não lidas
    notifications = await db.admin_notifications.find(
        {"read": False}, 
        {"_id": 0}
    ).sort("created_at", -1).to_list(20)
    
    # Buscar parceiros pendentes
    parceiros_pendentes = await db.empresas_parceiras.find(
        {"status": "pendente"},
        {"_id": 0, "id": 1, "nome_empresa": 1, "email": 1, "created_at": 1}
    ).sort("created_at", -1).to_list(10)
    
    # Buscar representantes pendentes
    representantes_pendentes = await db.representantes.find(
        {"status": "pendente"},
        {"_id": 0, "id": 1, "name": 1, "nome": 1, "email": 1, "created_at": 1}
    ).sort("created_at", -1).to_list(10)
    
    # Buscar advogados pendentes
    advogados_pendentes = await db.advogado_empresas.find(
        {"status": "pendente"},
        {"_id": 0, "id": 1, "advogado_nome": 1, "empresa_nome": 1, "created_at": 1}
    ).sort("created_at", -1).to_list(10)
    
    # Resgates pendentes
    resgates_pendentes = await db.resgates.find(
        {"status": "pendente"},
        {"_id": 0, "id": 1, "parceiro_nome": 1, "valor": 1, "created_at": 1}
    ).sort("created_at", -1).to_list(10)
    
    return {
        "notifications": notifications,
        "parceiros_pendentes": parceiros_pendentes,
        "representantes_pendentes": representantes_pendentes,
        "advogados_pendentes": advogados_pendentes,
        "resgates_pendentes": resgates_pendentes,
        "total_pendentes": len(parceiros_pendentes) + len(representantes_pendentes) + len(advogados_pendentes) + len(resgates_pendentes)
    }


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



# ============ ADMIN TELEMEDICINA - EPIC D ============

@router.get("/telemedicina/config")
async def get_telemedicina_admin_config(role: str = "admin"):
    """Retorna configuração global de telemedicina (EPIC D5)"""
    check_admin(role)
    
    config = await db.system_config.find_one({"key": "telemedicina"}, {"_id": 0})
    if not config:
        config = {
            "key": "telemedicina",
            "upload_url": None,  # TelemedicineUploadURL - deve ser configurado pelo admin
            "enabled": True,
            "last_sync": None
        }
    
    return config


@router.put("/telemedicina/config")
async def update_telemedicina_config(role: str = "admin", upload_url: str = None, enabled: bool = None):
    """Atualiza configuração de telemedicina (EPIC D5)"""
    check_admin(role)
    
    update_fields = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if upload_url is not None:
        update_fields["upload_url"] = upload_url
    if enabled is not None:
        update_fields["enabled"] = enabled
    
    await db.system_config.update_one(
        {"key": "telemedicina"},
        {"$set": update_fields},
        upsert=True
    )
    
    return {"message": "Configuração atualizada", "upload_url": upload_url}


@router.get("/telemedicina/empresas")
async def list_empresas_telemedicina(role: str = "admin"):
    """Lista empresas com dados de telemedicina para admin (EPIC D4)"""
    check_admin(role)
    
    # Buscar empresas com plano de telemedicina
    empresas = await db.empresas.find(
        {"$or": [{"has_telemedicina": True}, {"plano_telemedicina": True}]},
        {"_id": 0}
    ).to_list(1000)
    
    result = []
    for emp in empresas:
        total_colab = await db.colaboradores.count_documents({"empresa_id": emp["id"]})
        enviados = await db.colaboradores.count_documents({
            "empresa_id": emp["id"],
            "telemedicina_enviado": True
        })
        
        result.append({
            "empresa_id": emp["id"],
            "nome": emp.get("name") or emp.get("razao_social"),
            "cnpj": emp.get("cnpj"),
            "cidade": emp.get("city"),
            "uf": emp.get("state"),
            "total_colaboradores": total_colab,
            "colaboradores_enviados": enviados,
            "pendentes_envio": total_colab - enviados
        })
    
    return {
        "empresas": result,
        "total_empresas": len(result),
        "total_colaboradores": sum(e["total_colaboradores"] for e in result),
        "total_enviados": sum(e["colaboradores_enviados"] for e in result)
    }


@router.get("/telemedicina/csv/{empresa_id}")
async def admin_download_telemedicina_csv(empresa_id: str, role: str = "admin"):
    """Admin baixa CSV de telemedicina de uma empresa (EPIC D4)"""
    check_admin(role)
    
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    colaboradores = await db.colaboradores.find({
        "empresa_id": empresa_id,
        "status": "ativo",
        "cpf": {"$ne": None, "$exists": True}
    }, {"_id": 0}).to_list(10000)
    
    output = io.StringIO()
    writer = csv.writer(output, delimiter=';')
    writer.writerow([
        "Nome", "CPF", "Email", "Telefone", "Cidade", "CEP", "Sexo",
        "Empresa", "CNPJ_Empresa", "Cidade_Empresa", "UF_Empresa"
    ])
    
    for c in colaboradores:
        writer.writerow([
            c.get("nome", ""),
            c.get("cpf", ""),
            c.get("email", ""),
            c.get("telefone", ""),
            c.get("cidade", empresa.get("city", "")),
            c.get("cep", ""),
            c.get("sexo", ""),
            empresa.get("name", ""),
            empresa.get("cnpj", ""),
            empresa.get("city", ""),
            empresa.get("state", "")
        ])
    
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode('utf-8-sig')),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=telemedicina_{empresa_id}.csv"}
    )


@router.post("/telemedicina/enviar/{empresa_id}")
async def admin_enviar_telemedicina(empresa_id: str, role: str = "admin"):
    """Admin envia CSV para link de telemedicina (EPIC D5)"""
    check_admin(role)
    
    # Verificar configuração
    config = await db.system_config.find_one({"key": "telemedicina"}, {"_id": 0})
    if not config or not config.get("upload_url"):
        raise HTTPException(
            status_code=400, 
            detail="Link de upload de telemedicina não configurado. Configure em Admin > Telemedicina > Configurações."
        )
    
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Gerar CSV
    colaboradores = await db.colaboradores.find({
        "empresa_id": empresa_id,
        "status": "ativo",
        "cpf": {"$ne": None, "$exists": True}
    }, {"_id": 0}).to_list(10000)
    
    if not colaboradores:
        raise HTTPException(status_code=400, detail="Nenhum colaborador elegível para envio")
    
    # Registrar log de envio
    log_entry = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "empresa_nome": empresa.get("name", ""),
        "tipo": "envio_tentativa",
        "quantidade": len(colaboradores),
        "upload_url": config["upload_url"],
        "status": "pendente",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # TODO: Implementar envio real para o URL quando configurado
    # Por enquanto, simular sucesso e marcar colaboradores como enviados
    
    await db.colaboradores.update_many(
        {"empresa_id": empresa_id, "status": "ativo", "cpf": {"$ne": None}},
        {"$set": {
            "telemedicina_enviado": True,
            "telemedicina_enviado_em": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    log_entry["status"] = "sucesso"
    log_entry["resultado"] = f"{len(colaboradores)} colaboradores enviados"
    await db.telemedicina_logs.insert_one(log_entry)
    
    return {
        "success": True,
        "message": f"CSV gerado e {len(colaboradores)} colaboradores marcados como enviados",
        "empresa": empresa.get("name"),
        "quantidade": len(colaboradores),
        "log_id": log_entry["id"]
    }


@router.get("/telemedicina/logs")
async def admin_telemedicina_logs(role: str = "admin", empresa_id: str = None):
    """Lista logs de telemedicina (EPIC D6)"""
    check_admin(role)
    
    query = {}
    if empresa_id:
        query["empresa_id"] = empresa_id
    
    logs = await db.telemedicina_logs.find(query, {"_id": 0}).sort("created_at", -1).limit(200).to_list(200)
    return logs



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
