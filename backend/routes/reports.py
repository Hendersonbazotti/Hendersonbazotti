"""
Router de Relatórios - Relatórios gerenciais e estatísticas
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import Optional
from datetime import datetime, timezone, timedelta

router = APIRouter(prefix="/reports", tags=["Relatórios"])

# Dependências injetadas
db = None
_get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, _get_current_user
    db = database
    _get_current_user = current_user_dep

async def get_current_user_wrapper():
    return await _get_current_user()

# ============ HELPERS ============

def admin_only(current_user: dict):
    """Verifica se é admin"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")


# ============ RELATÓRIOS DE REPRESENTANTES ============

@router.get("/representantes-por-estado")
async def get_representantes_por_estado(current_user: dict = Depends(get_current_user_wrapper)):
    """Relatório de representantes por estado"""
    admin_only(current_user)
    
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(10000)
    representantes = await db.representantes.find({}, {"_id": 0}).to_list(1000)
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    commissions = await db.commission_ledger.find({"role": "representante"}, {"_id": 0}).to_list(10000)
    
    # Agrupar por estado
    por_estado = {}
    for emp in empresas:
        estado = emp.get("state", "N/A")
        if estado not in por_estado:
            por_estado[estado] = {"ativas": 0, "inativas": 0}
        
        if emp.get("is_active"):
            por_estado[estado]["ativas"] += 1
        else:
            por_estado[estado]["inativas"] += 1
    
    # Stats por representante
    rep_stats = {}
    for rep in representantes:
        rep_empresas = [e for e in empresas if e.get("rep_id") == rep["id"]]
        rep_payments = [p for p in payments if any(e["id"] == p["company_id"] for e in rep_empresas)]
        rep_commissions = [c for c in commissions if c.get("rep_id") == rep["id"]]
        
        rep_stats[rep["id"]] = {
            "name": rep["name"],
            "email": rep["email"],
            "total_empresas": len(rep_empresas),
            "empresas_ativas": len([e for e in rep_empresas if e.get("is_active")]),
            "receita_confirmada": sum(p["amount"] for p in rep_payments),
            "comissoes_geradas": sum(c["amount"] for c in rep_commissions)
        }
    
    # Rankings
    ranking_por_empresas = sorted(rep_stats.items(), key=lambda x: x[1]["empresas_ativas"], reverse=True)[:10]
    ranking_por_receita = sorted(rep_stats.items(), key=lambda x: x[1]["receita_confirmada"], reverse=True)[:10]
    
    return {
        "por_estado": por_estado,
        "representantes": rep_stats,
        "ranking_por_empresas": [{"rep_id": r[0], **r[1]} for r in ranking_por_empresas],
        "ranking_por_receita": [{"rep_id": r[0], **r[1]} for r in ranking_por_receita]
    }


@router.get("/contabilidades-por-estado")
async def get_contabilidades_por_estado(current_user: dict = Depends(get_current_user_wrapper)):
    """Relatório de contabilidades por estado"""
    admin_only(current_user)
    
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(10000)
    contabilidades = await db.contabilidades.find({}, {"_id": 0}).to_list(1000)
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    commissions = await db.commission_ledger.find({"role": "contabilidade"}, {"_id": 0}).to_list(10000)
    
    # Stats por contabilidade
    cont_stats = {}
    for cont in contabilidades:
        cont_empresas = [e for e in empresas if e.get("cont_id") == cont["id"]]
        cont_payments = [p for p in payments if any(e["id"] == p["company_id"] for e in cont_empresas)]
        cont_commissions = [c for c in commissions if c.get("cont_id") == cont["id"]]
        
        cont_stats[cont["id"]] = {
            "name": cont["name"],
            "email": cont["email"],
            "total_empresas": len(cont_empresas),
            "empresas_ativas": len([e for e in cont_empresas if e.get("is_active")]),
            "receita_confirmada": sum(p["amount"] for p in cont_payments),
            "comissoes_geradas": sum(c["amount"] for c in cont_commissions)
        }
    
    # Rankings
    ranking_por_empresas = sorted(cont_stats.items(), key=lambda x: x[1]["empresas_ativas"], reverse=True)[:10]
    ranking_por_receita = sorted(cont_stats.items(), key=lambda x: x[1]["receita_confirmada"], reverse=True)[:10]
    
    return {
        "contabilidades": cont_stats,
        "ranking_por_empresas": [{"cont_id": c[0], **c[1]} for c in ranking_por_empresas],
        "ranking_por_receita": [{"cont_id": c[0], **c[1]} for c in ranking_por_receita]
    }


# ============ RANKING MENSAL ============

@router.get("/ranking-mensal")
async def get_ranking_mensal(
    mes: Optional[str] = None,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Ranking mensal de representantes e contabilidades"""
    admin_only(current_user)
    
    # Default: mês atual
    if not mes:
        mes = datetime.now(timezone.utc).strftime("%Y-%m")
    
    # Buscar dados do mês
    start_date = f"{mes}-01T00:00:00"
    year, month = map(int, mes.split("-"))
    if month == 12:
        end_date = f"{year + 1}-01-01T00:00:00"
    else:
        end_date = f"{year}-{month + 1:02d}-01T00:00:00"
    
    # Pagamentos do mês
    payments = await db.payment_records.find({
        "status": "paid",
        "paid_at": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(5000)
    
    # Novas empresas do mês
    empresas = await db.empresas.find({
        "created_at": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(5000)
    
    # Representantes
    reps = await db.representantes.find({}, {"_id": 0}).to_list(500)
    rep_ranking = []
    for rep in reps:
        rep_empresas = [e for e in empresas if e.get("rep_id") == rep["id"]]
        rep_payments = [p for p in payments if any(e.get("id") == p.get("company_id") for e in rep_empresas)]
        
        rep_ranking.append({
            "id": rep["id"],
            "name": rep.get("name", ""),
            "novas_empresas": len(rep_empresas),
            "receita_mes": sum(p.get("amount", 0) for p in rep_payments)
        })
    
    rep_ranking.sort(key=lambda x: x["receita_mes"], reverse=True)
    
    # Contabilidades
    conts = await db.contabilidades.find({}, {"_id": 0}).to_list(500)
    cont_ranking = []
    for cont in conts:
        cont_empresas = [e for e in empresas if e.get("cont_id") == cont["id"]]
        cont_payments = [p for p in payments if any(e.get("id") == p.get("company_id") for e in cont_empresas)]
        
        cont_ranking.append({
            "id": cont["id"],
            "name": cont.get("name", ""),
            "novas_empresas": len(cont_empresas),
            "receita_mes": sum(p.get("amount", 0) for p in cont_payments)
        })
    
    cont_ranking.sort(key=lambda x: x["receita_mes"], reverse=True)
    
    return {
        "mes": mes,
        "ranking_representantes": rep_ranking[:20],
        "ranking_contabilidades": cont_ranking[:20],
        "total_novas_empresas": len(empresas),
        "total_receita_mes": sum(p.get("amount", 0) for p in payments)
    }


# ============ ALERTAS DE PERFORMANCE ============

@router.get("/alertas-performance")
async def get_alertas_performance(current_user: dict = Depends(get_current_user_wrapper)):
    """Alertas de performance e riscos"""
    admin_only(current_user)
    
    alertas = []
    now = datetime.now(timezone.utc)
    
    # Empresas sem pagamento há mais de 30 dias
    empresas_sem_pagamento = await db.empresas.find({
        "is_active": True,
        "status": {"$in": ["blocked", "overdue"]}
    }, {"_id": 0, "id": 1, "nome_fantasia": 1, "status": 1}).to_list(100)
    
    for emp in empresas_sem_pagamento:
        alertas.append({
            "tipo": "pagamento_atrasado",
            "severidade": "alta",
            "entidade": "empresa",
            "entidade_id": emp["id"],
            "entidade_nome": emp.get("nome_fantasia", ""),
            "mensagem": f"Empresa com pagamento atrasado: {emp.get('nome_fantasia', '')}"
        })
    
    # Leads sem follow-up há mais de 7 dias
    sete_dias_atras = (now - timedelta(days=7)).isoformat()
    
    leads_inativos = await db.leads_empresa.find({
        "stage": {"$nin": ["ganho", "perdido"]},
        "$or": [
            {"ultimo_contato": {"$lt": sete_dias_atras}},
            {"ultimo_contato": {"$exists": False}}
        ]
    }, {"_id": 0, "id": 1, "empresa": 1, "responsavel": 1}).to_list(50)
    
    for lead in leads_inativos:
        alertas.append({
            "tipo": "lead_sem_followup",
            "severidade": "media",
            "entidade": "lead_empresa",
            "entidade_id": lead["id"],
            "entidade_nome": lead.get("empresa") or lead.get("responsavel", ""),
            "mensagem": f"Lead sem contato há mais de 7 dias"
        })
    
    # Tasks atrasadas
    tasks_atrasadas = await db.crm_tasks.find({
        "status": "pendente",
        "due_date": {"$lt": now.isoformat()}
    }, {"_id": 0}).limit(50).to_list(50)
    
    for task in tasks_atrasadas:
        alertas.append({
            "tipo": "task_atrasada",
            "severidade": "baixa",
            "entidade": "task",
            "entidade_id": task.get("id"),
            "entidade_nome": task.get("title", ""),
            "mensagem": f"Tarefa atrasada: {task.get('title', '')}"
        })
    
    return {
        "total_alertas": len(alertas),
        "alertas": alertas,
        "por_severidade": {
            "alta": len([a for a in alertas if a["severidade"] == "alta"]),
            "media": len([a for a in alertas if a["severidade"] == "media"]),
            "baixa": len([a for a in alertas if a["severidade"] == "baixa"])
        }
    }


# ============ PORTAL VS TELEMEDICINA ============

@router.get("/portal-vs-telemedicina")
async def get_portal_vs_telemedicina(current_user: dict = Depends(get_current_user_wrapper)):
    """Comparativo Portal NR-1 vs Telemedicina"""
    admin_only(current_user)
    
    # Total de empresas
    total_empresas = await db.empresas.count_documents({"is_active": True})
    
    # Empresas com telemedicina
    com_telemedicina = await db.empresas.count_documents({
        "is_active": True,
        "telemedicina_ativa": True
    })
    
    # Colaboradores com telemedicina
    colaboradores_telemedicina = await db.colaboradores.count_documents({
        "incluir_telemedicina": True,
        "is_active": {"$ne": False}
    })
    
    # Familiares cadastrados
    total_familiares = await db.familiares.count_documents({"is_active": {"$ne": False}})
    
    # Receita mensal estimada
    receita_portal = total_empresas * 299  # R$ 299/mês por empresa
    receita_telemedicina = colaboradores_telemedicina * 49.90  # R$ 49,90/colaborador
    
    return {
        "empresas": {
            "total": total_empresas,
            "com_telemedicina": com_telemedicina,
            "percentual_adesao": round((com_telemedicina / total_empresas * 100) if total_empresas > 0 else 0, 1)
        },
        "telemedicina": {
            "colaboradores": colaboradores_telemedicina,
            "familiares": total_familiares,
            "total_vidas": colaboradores_telemedicina + total_familiares
        },
        "receita_estimada_mensal": {
            "portal_nr1": receita_portal,
            "telemedicina": receita_telemedicina,
            "total": receita_portal + receita_telemedicina
        }
    }


# ============ DASHBOARD GERAL ============

@router.get("/dashboard")
async def get_dashboard_geral(current_user: dict = Depends(get_current_user_wrapper)):
    """Dashboard geral com métricas principais"""
    admin_only(current_user)
    
    now = datetime.now(timezone.utc)
    mes_atual = now.strftime("%Y-%m")
    
    # Contagens gerais
    total_empresas = await db.empresas.count_documents({"is_active": True})
    total_representantes = await db.representantes.count_documents({"is_active": True})
    total_contabilidades = await db.contabilidades.count_documents({"is_active": True})
    total_colaboradores = await db.colaboradores.count_documents({"is_active": {"$ne": False}})
    
    # Leads
    leads_novos = await db.leads_empresa.count_documents({"stage": "novo"})
    leads_em_negociacao = await db.leads_empresa.count_documents({"stage": {"$in": ["qualificado", "reuniao", "proposta", "negociacao"]}})
    
    # Financeiro do mês
    start_date = f"{mes_atual}-01T00:00:00"
    payments_mes = await db.payment_records.find({
        "status": "paid",
        "paid_at": {"$gte": start_date}
    }, {"amount": 1}).to_list(5000)
    receita_mes = sum(p.get("amount", 0) for p in payments_mes)
    
    # NR-1
    avaliacoes_concluidas = await db.nr1_responses.count_documents({"completed": True})
    campanhas_ativas = await db.nr1_campaigns.count_documents({"status": "active"})
    
    return {
        "empresas": total_empresas,
        "representantes": total_representantes,
        "contabilidades": total_contabilidades,
        "colaboradores": total_colaboradores,
        "leads": {
            "novos": leads_novos,
            "em_negociacao": leads_em_negociacao
        },
        "financeiro": {
            "receita_mes": receita_mes,
            "mes": mes_atual
        },
        "nr1": {
            "avaliacoes_concluidas": avaliacoes_concluidas,
            "campanhas_ativas": campanhas_ativas
        }
    }
