"""
Router de Relatórios - Relatórios gerenciais e estatísticas
"""

from fastapi import APIRouter, HTTPException
from typing import Optional
from datetime import datetime, timezone, timedelta

router = APIRouter(prefix="/reports", tags=["Relatórios"])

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


# ============ RELATÓRIOS DE REPRESENTANTES ============

@router.get("/representantes-por-estado")
async def get_representantes_por_estado(role: str = "admin"):
    """Relatório de representantes por estado"""
    check_admin(role)
    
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
            "name": rep.get("name", ""),
            "email": rep.get("email", ""),
            "total_empresas": len(rep_empresas),
            "empresas_ativas": len([e for e in rep_empresas if e.get("is_active")]),
            "receita_confirmada": sum(p.get("amount", 0) for p in rep_payments),
            "comissoes_geradas": sum(c.get("amount", 0) for c in rep_commissions)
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
async def get_contabilidades_por_estado(role: str = "admin"):
    """Relatório de contabilidades por estado"""
    check_admin(role)
    
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(10000)
    contabilidades = await db.contabilidades.find({}, {"_id": 0}).to_list(1000)
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    commissions = await db.commission_ledger.find({"role": "contabilidade"}, {"_id": 0}).to_list(10000)
    
    # Stats por contabilidade
    cont_stats = {}
    for cont in contabilidades:
        cont_empresas = [e for e in empresas if e.get("cont_id") == cont["id"]]
        cont_payments = [p for p in payments if any(e.get("id") == p.get("company_id") for e in cont_empresas)]
        cont_commissions = [c for c in commissions if c.get("cont_id") == cont["id"]]
        
        cont_stats[cont["id"]] = {
            "name": cont.get("name", ""),
            "email": cont.get("email", ""),
            "total_empresas": len(cont_empresas),
            "empresas_ativas": len([e for e in cont_empresas if e.get("is_active")]),
            "receita_confirmada": sum(p.get("amount", 0) for p in cont_payments),
            "comissoes_geradas": sum(c.get("amount", 0) for c in cont_commissions)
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
async def get_ranking_mensal(mes: Optional[str] = None, role: str = "admin"):
    """Ranking mensal de representantes e contabilidades"""
    check_admin(role)
    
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


# ============ DASHBOARD GERAL ============

@router.get("/dashboard")
async def get_dashboard_geral(role: str = "admin"):
    """Dashboard geral com métricas principais"""
    check_admin(role)
    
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


# ============ ALERTAS PERFORMANCE ============

@router.get("/alertas-performance")
async def get_alertas_performance(role: str = "admin"):
    """Alertas de performance para admin"""
    check_admin(role)
    
    alertas = []
    now = datetime.now(timezone.utc)
    
    # Representantes sem vendas no mês
    mes_atual = now.strftime("%Y-%m")
    reps = await db.representantes.find({"is_active": True}, {"_id": 0}).to_list(1000)
    
    for rep in reps:
        rep_id = rep.get("id")
        empresas_mes = await db.empresas.count_documents({
            "rep_id": rep_id,
            "created_at": {"$gte": f"{mes_atual}-01"}
        })
        if empresas_mes == 0:
            alertas.append({
                "tipo": "sem_vendas",
                "entidade": "representante",
                "id": rep_id,
                "nome": rep.get("name", "N/A"),
                "mensagem": f"Sem vendas no mês de {mes_atual}"
            })
    
    # Empresas com avaliações de alto risco
    avaliacoes_alto = await db.avaliacoes_nr1.find(
        {"classificacao": "alto"},
        {"_id": 0, "empresa_id": 1}
    ).to_list(100)
    
    for aval in avaliacoes_alto:
        empresa = await db.empresas.find_one({"id": aval["empresa_id"]}, {"_id": 0, "name": 1})
        if empresa:
            alertas.append({
                "tipo": "risco_alto",
                "entidade": "empresa",
                "id": aval["empresa_id"],
                "nome": empresa.get("name", "N/A"),
                "mensagem": "Avaliação NR-1 com risco ALTO"
            })
    
    return alertas[:50]


@router.get("/portal-vs-telemedicina")
async def get_portal_vs_telemedicina(role: str = "admin"):
    """Comparativo Portal vs Telemedicina"""
    check_admin(role)
    
    # Contagem por tipo
    portal = await db.empresas.count_documents({"tipo_contrato": {"$ne": "telemedicina"}})
    telemedicina = await db.empresas.count_documents({"tipo_contrato": "telemedicina"})
    
    # MRR por tipo
    subscriptions = await db.subscriptions.find({"status": "active"}, {"_id": 0}).to_list(5000)
    
    mrr_portal = sum(s.get("amount", 0) for s in subscriptions if s.get("tipo") != "telemedicina")
    mrr_telemedicina = sum(s.get("amount", 0) for s in subscriptions if s.get("tipo") == "telemedicina")
    
    return {
        "empresas": {
            "portal": portal,
            "telemedicina": telemedicina,
            "total": portal + telemedicina
        },
        "mrr": {
            "portal": mrr_portal,
            "telemedicina": mrr_telemedicina,
            "total": mrr_portal + mrr_telemedicina
        },
        "percentuais": {
            "portal": round((portal / (portal + telemedicina) * 100) if (portal + telemedicina) > 0 else 0, 1),
            "telemedicina": round((telemedicina / (portal + telemedicina) * 100) if (portal + telemedicina) > 0 else 0, 1)
        }
    }
