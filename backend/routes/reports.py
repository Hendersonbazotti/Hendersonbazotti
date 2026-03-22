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
    representantes = await db.representantes.find({}).to_list(1000)
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    commissions = await db.commission_ledger.find({"role": "representante"}, {"_id": 0}).to_list(10000)
    
    # Agrupar empresas por estado
    por_estado = {}
    for emp in empresas:
        estado = emp.get("state") or emp.get("uf") or "N/A"
        if estado not in por_estado:
            por_estado[estado] = {"ativas": 0, "inativas": 0}
        
        if emp.get("is_active") or emp.get("status") == "ativa":
            por_estado[estado]["ativas"] += 1
        else:
            por_estado[estado]["inativas"] += 1
    
    # Stats por representante
    rep_stats = {}
    for rep in representantes:
        rep_id = rep.get("id") or str(rep.get("_id"))
        rep_empresas = [e for e in empresas if e.get("rep_id") == rep_id or e.get("representante_id") == rep_id]
        rep_payments = [p for p in payments if any(e.get("id") == p.get("company_id") for e in rep_empresas if e.get("id"))]
        rep_commissions = [c for c in commissions if c.get("rep_id") == rep_id]
        
        rep_stats[rep_id] = {
            "name": rep.get("name") or rep.get("nome") or "",
            "email": rep.get("email", ""),
            "estado": rep.get("estado") or rep.get("state") or "N/A",
            "total_empresas": len(rep_empresas),
            "empresas_ativas": len([e for e in rep_empresas if e.get("is_active") or e.get("status") == "ativa"]),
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
    
    empresas = await db.empresas.find({}).to_list(10000)
    contabilidades = await db.contabilidades.find({}).to_list(1000)
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    commissions = await db.commission_ledger.find({"role": "contabilidade"}, {"_id": 0}).to_list(10000)
    
    # Agrupar empresas por estado
    por_estado = {}
    for emp in empresas:
        estado = emp.get("state") or emp.get("uf") or "N/A"
        if estado not in por_estado:
            por_estado[estado] = {"ativas": 0, "inativas": 0, "total": 0}
        
        por_estado[estado]["total"] += 1
        if emp.get("is_active") or emp.get("status") == "ativa":
            por_estado[estado]["ativas"] += 1
        else:
            por_estado[estado]["inativas"] += 1
    
    # Stats por contabilidade
    cont_stats = {}
    for cont in contabilidades:
        cont_id = cont.get("id") or str(cont.get("_id"))
        cont_empresas = [e for e in empresas if e.get("cont_id") == cont_id or e.get("contabilidade_id") == cont_id]
        cont_payments = [p for p in payments if any(e.get("id") == p.get("company_id") for e in cont_empresas if e.get("id"))]
        cont_commissions = [c for c in commissions if c.get("cont_id") == cont_id]
        
        cont_stats[cont_id] = {
            "name": cont.get("name") or cont.get("nome") or "",
            "email": cont.get("email", ""),
            "estado": cont.get("state") or cont.get("uf") or "N/A",
            "total_empresas": len(cont_empresas),
            "empresas_ativas": len([e for e in cont_empresas if e.get("is_active") or e.get("status") == "ativa"]),
            "receita_confirmada": sum(p.get("amount", 0) for p in cont_payments),
            "comissoes_geradas": sum(c.get("amount", 0) for c in cont_commissions)
        }
    
    # Rankings
    ranking_por_empresas = sorted(cont_stats.items(), key=lambda x: x[1]["empresas_ativas"], reverse=True)[:10]
    ranking_por_receita = sorted(cont_stats.items(), key=lambda x: x[1]["receita_confirmada"], reverse=True)[:10]
    
    return {
        "por_estado": por_estado,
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
    }).to_list(5000)
    
    # Representantes
    reps = await db.representantes.find({}).to_list(500)
    rep_ranking = []
    for rep in reps:
        rep_id = rep.get("id") or str(rep.get("_id"))
        rep_empresas = [e for e in empresas if e.get("rep_id") == rep_id or e.get("representante_id") == rep_id]
        rep_payments = [p for p in payments if any(e.get("id") == p.get("company_id") for e in rep_empresas if e.get("id"))]
        
        rep_ranking.append({
            "id": rep_id,
            "name": rep.get("name") or rep.get("nome") or "",
            "novas_empresas": len(rep_empresas),
            "receita_mes": sum(p.get("amount", 0) for p in rep_payments)
        })
    
    rep_ranking.sort(key=lambda x: x["receita_mes"], reverse=True)
    
    # Contabilidades
    conts = await db.contabilidades.find({}).to_list(500)
    cont_ranking = []
    for cont in conts:
        cont_id = cont.get("id") or str(cont.get("_id"))
        cont_empresas = [e for e in empresas if e.get("cont_id") == cont_id or e.get("contabilidade_id") == cont_id]
        cont_payments = [p for p in payments if any(e.get("id") == p.get("company_id") for e in cont_empresas if e.get("id"))]
        
        cont_ranking.append({
            "id": cont_id,
            "name": cont.get("name") or cont.get("nome") or "",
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
    reps = await db.representantes.find({}).to_list(1000)
    
    for rep in reps:
        rep_id = rep.get("id") or str(rep.get("_id"))
        rep_name = rep.get("name") or rep.get("nome") or "N/A"
        empresas_mes = await db.empresas.count_documents({
            "$or": [
                {"rep_id": rep_id},
                {"representante_id": rep_id}
            ],
            "created_at": {"$gte": f"{mes_atual}-01"}
        })
        if empresas_mes == 0:
            alertas.append({
                "tipo": "sem_vendas",
                "entidade": "representante",
                "id": rep_id,
                "nome": rep_name,
                "mensagem": f"Sem vendas no mês de {mes_atual}"
            })
    
    # Empresas com avaliações de alto risco
    avaliacoes_alto = await db.avaliacoes_nr1.find(
        {"classificacao": "alto"},
        {"_id": 0, "empresa_id": 1}
    ).to_list(100)
    
    for aval in avaliacoes_alto:
        empresa = await db.empresas.find_one({"id": aval.get("empresa_id")})
        if empresa:
            alertas.append({
                "tipo": "risco_alto",
                "entidade": "empresa",
                "id": aval.get("empresa_id"),
                "nome": empresa.get("name") or empresa.get("razao_social") or "N/A",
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



# ============ EPIC 5: LEADS POR SEGMENTO ============

SEGMENTOS = [
    {"id": "consultoria_sst", "nome": "Consultoria de SST"},
    {"id": "consultoria_rh", "nome": "Consultoria de RH"},
    {"id": "treinamento_corporativo", "nome": "Treinamento Corporativo"},
    {"id": "seguros_empresariais", "nome": "Seguros Empresariais"},
    {"id": "medicina_ocupacional", "nome": "Medicina Ocupacional"},
    {"id": "contabilidade", "nome": "Contabilidade"},
    {"id": "engenheiro_seguranca", "nome": "Engenheiros de Segurança do Trabalho"},
    {"id": "profissional_autonomo", "nome": "Profissionais Autônomos de Consultoria"},
]


@router.get("/leads-por-segmento")
async def get_leads_por_segmento(role: str = "admin"):
    """Relatório de leads por segmento - EPIC 5"""
    check_admin(role)
    
    # Buscar todos os leads de empresas parceiras
    parceiros = await db.empresas_parceiras.find({}).to_list(10000)
    
    # Agrupar por segmento
    por_segmento = {}
    for seg in SEGMENTOS:
        seg_id = seg["id"]
        seg_parceiros = [p for p in parceiros if p.get("segmento") == seg_id]
        
        # Status "ativo" e "aprovado" contam como aprovados
        aprovados = [p for p in seg_parceiros if p.get("status") in ["aprovado", "ativo"]]
        pendentes = [p for p in seg_parceiros if p.get("status") == "pendente"]
        arquivados = [p for p in seg_parceiros if p.get("status") in ["arquivado", "rejeitado", "descadastrado"]]
        
        por_segmento[seg_id] = {
            "nome": seg["nome"],
            "total": len(seg_parceiros),
            "aprovados": len(aprovados),
            "pendentes": len(pendentes),
            "arquivados": len(arquivados),
            "por_estado": {}
        }
        
        # Agrupar por estado dentro do segmento
        for parceiro in seg_parceiros:
            estado = parceiro.get("estado") or parceiro.get("state") or "N/A"
            if estado not in por_segmento[seg_id]["por_estado"]:
                por_segmento[seg_id]["por_estado"][estado] = 0
            por_segmento[seg_id]["por_estado"][estado] += 1
    
    # Total geral
    total_geral = sum(s["total"] for s in por_segmento.values())
    
    return {
        "segmentos": SEGMENTOS,
        "por_segmento": por_segmento,
        "total_geral": total_geral,
        "resumo": {
            "total_aprovados": sum(s["aprovados"] for s in por_segmento.values()),
            "total_pendentes": sum(s["pendentes"] for s in por_segmento.values()),
            "total_arquivados": sum(s["arquivados"] for s in por_segmento.values())
        }
    }


# ============ EPIC 6: RANKINGS POR SEGMENTO ============

@router.get("/ranking-segmentos")
async def get_ranking_segmentos(role: str = "admin"):
    """Rankings de parceiros por segmento - EPIC 6"""
    check_admin(role)
    
    # Buscar todos os parceiros aprovados
    parceiros = await db.empresas_parceiras.find({"status": "aprovado"}, {"_id": 0}).to_list(10000)
    
    # Buscar empresas associadas a parceiros
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(10000)
    
    # Buscar pagamentos
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    
    rankings = {}
    
    for seg in SEGMENTOS:
        seg_id = seg["id"]
        seg_parceiros = [p for p in parceiros if p.get("segmento") == seg_id]
        
        # Calcular métricas para cada parceiro do segmento
        parceiros_com_metricas = []
        for parceiro in seg_parceiros:
            parceiro_id = parceiro.get("id")
            
            # Empresas indicadas pelo parceiro
            parceiro_empresas = [e for e in empresas if e.get("parceiro_id") == parceiro_id]
            empresas_ativas = [e for e in parceiro_empresas if e.get("status") in ["active", "ativa"] or e.get("is_active")]
            
            # Receita dos pagamentos das empresas indicadas
            receita = sum(
                p.get("amount", 0) 
                for p in payments 
                if any(e.get("id") == p.get("company_id") for e in parceiro_empresas)
            )
            
            parceiros_com_metricas.append({
                "id": parceiro_id,
                "nome": parceiro.get("nome_empresa", ""),
                "email": parceiro.get("email", ""),
                "cidade": parceiro.get("cidade", ""),
                "estado": parceiro.get("estado") or parceiro.get("state", ""),
                "total_empresas": len(parceiro_empresas),
                "empresas_ativas": len(empresas_ativas),
                "receita_gerada": receita,
                "taxa_conversao": round((len(empresas_ativas) / len(parceiro_empresas) * 100) if len(parceiro_empresas) > 0 else 0, 1)
            })
        
        # Ordenar por empresas ativas
        parceiros_com_metricas.sort(key=lambda x: x["empresas_ativas"], reverse=True)
        
        rankings[seg_id] = {
            "nome": seg["nome"],
            "total_parceiros": len(seg_parceiros),
            "ranking": parceiros_com_metricas[:10],  # Top 10
            "totais": {
                "total_empresas": sum(p["total_empresas"] for p in parceiros_com_metricas),
                "empresas_ativas": sum(p["empresas_ativas"] for p in parceiros_com_metricas),
                "receita_total": sum(p["receita_gerada"] for p in parceiros_com_metricas)
            }
        }
    
    return {
        "segmentos": SEGMENTOS,
        "rankings": rankings
    }


@router.get("/segmento/{segmento_id}")
async def get_detalhes_segmento(segmento_id: str, role: str = "admin"):
    """Detalhes de um segmento específico - EPIC 6"""
    check_admin(role)
    
    # Validar segmento
    segmento = next((s for s in SEGMENTOS if s["id"] == segmento_id), None)
    if not segmento:
        raise HTTPException(status_code=404, detail="Segmento não encontrado")
    
    # Buscar parceiros do segmento
    parceiros = await db.empresas_parceiras.find({"segmento": segmento_id}, {"_id": 0}).to_list(1000)
    
    # Buscar empresas associadas
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(10000)
    
    # Buscar pagamentos
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    
    # Calcular métricas
    parceiros_detalhados = []
    for parceiro in parceiros:
        parceiro_id = parceiro.get("id")
        parceiro_empresas = [e for e in empresas if e.get("parceiro_id") == parceiro_id]
        empresas_ativas = [e for e in parceiro_empresas if e.get("status") in ["active", "ativa"] or e.get("is_active")]
        
        receita = sum(
            p.get("amount", 0) 
            for p in payments 
            if any(e.get("id") == p.get("company_id") for e in parceiro_empresas)
        )
        
        parceiros_detalhados.append({
            "id": parceiro_id,
            "nome": parceiro.get("nome_empresa", ""),
            "email": parceiro.get("email", ""),
            "telefone": parceiro.get("telefone", ""),
            "cidade": parceiro.get("cidade", ""),
            "estado": parceiro.get("estado") or parceiro.get("state", ""),
            "status": parceiro.get("status", "pendente"),
            "created_at": parceiro.get("created_at", ""),
            "total_empresas": len(parceiro_empresas),
            "empresas_ativas": len(empresas_ativas),
            "receita_gerada": receita
        })
    
    # Agrupar por estado
    por_estado = {}
    for p in parceiros:
        estado = p.get("estado") or p.get("state") or "N/A"
        if estado not in por_estado:
            por_estado[estado] = {"total": 0, "aprovados": 0, "pendentes": 0}
        por_estado[estado]["total"] += 1
        if p.get("status") == "aprovado":
            por_estado[estado]["aprovados"] += 1
        elif p.get("status") == "pendente":
            por_estado[estado]["pendentes"] += 1
    
    return {
        "segmento": segmento,
        "parceiros": parceiros_detalhados,
        "por_estado": por_estado,
        "totais": {
            "total_parceiros": len(parceiros),
            "aprovados": len([p for p in parceiros if p.get("status") == "aprovado"]),
            "pendentes": len([p for p in parceiros if p.get("status") == "pendente"]),
            "arquivados": len([p for p in parceiros if p.get("status") == "arquivado"]),
            "total_empresas": sum(p["total_empresas"] for p in parceiros_detalhados),
            "empresas_ativas": sum(p["empresas_ativas"] for p in parceiros_detalhados),
            "receita_total": sum(p["receita_gerada"] for p in parceiros_detalhados)
        }
    }


# ============ ADMIN: CAMPANHAS NR-1 ============

@router.get("/admin/campanhas-nr1")
async def get_admin_campanhas_nr1(role: str = "admin"):
    """
    Visão consolidada de todas as campanhas NR-1 para o admin.
    Mostra campanhas de todas as empresas com métricas e status.
    """
    check_admin(role)
    
    # Buscar todas as campanhas
    campanhas = await db.nr1_campaigns.find({}, {"_id": 0}).to_list(10000)
    
    # Buscar empresas para enriquecer os dados (usando _id como string)
    empresas_dict = {}
    async for e in db.empresas.find({}):
        empresa_id = str(e.get("_id"))
        empresas_dict[empresa_id] = {
            "name": e.get("nome") or e.get("name", ""),
            "cnpj": e.get("cnpj", ""),
            "city": e.get("cidade") or e.get("city", ""),
            "state": e.get("uf") or e.get("state", "")
        }
        # Também mapear pelo campo id se existir
        if e.get("id"):
            empresas_dict[e.get("id")] = empresas_dict[empresa_id]
    
    # Buscar contagem de respostas por campanha
    respostas_por_campanha = {}
    async for r in db.nr1_responses.aggregate([
        {"$group": {"_id": "$campaign_id", "total": {"$sum": 1}}}
    ]):
        respostas_por_campanha[r["_id"]] = r["total"]
    
    # Processar campanhas
    campanhas_processadas = []
    for camp in campanhas:
        empresa = empresas_dict.get(camp.get("company_id"), {})
        
        campanhas_processadas.append({
            "id": camp.get("id"),
            "nome": camp.get("name", "Campanha sem nome"),
            "empresa_id": camp.get("company_id"),
            "empresa_nome": empresa.get("name", "Empresa não encontrada"),
            "empresa_cnpj": empresa.get("cnpj", ""),
            "empresa_cidade": empresa.get("city", ""),
            "empresa_estado": empresa.get("state", ""),
            "status": camp.get("status", "rascunho"),
            "data_inicio": camp.get("start_date") or camp.get("created_at"),
            "data_fim": camp.get("end_date"),
            "total_colaboradores": camp.get("total_employees", 0),
            "respostas": respostas_por_campanha.get(camp.get("id"), 0),
            "taxa_participacao": round(
                (respostas_por_campanha.get(camp.get("id"), 0) / camp.get("total_employees", 1)) * 100, 1
            ) if camp.get("total_employees", 0) > 0 else 0,
            "classificacao_risco": camp.get("risk_classification", "não avaliado"),
            "created_at": camp.get("created_at"),
            "updated_at": camp.get("updated_at")
        })
    
    # Ordenar por data de criação (mais recentes primeiro)
    campanhas_processadas.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    # Calcular métricas
    total = len(campanhas_processadas)
    por_status = {}
    por_risco = {}
    por_estado = {}
    
    for camp in campanhas_processadas:
        # Por status
        status = camp.get("status", "rascunho")
        por_status[status] = por_status.get(status, 0) + 1
        
        # Por classificação de risco
        risco = camp.get("classificacao_risco", "não avaliado")
        por_risco[risco] = por_risco.get(risco, 0) + 1
        
        # Por estado
        estado = camp.get("empresa_estado", "N/A") or "N/A"
        por_estado[estado] = por_estado.get(estado, 0) + 1
    
    return {
        "campanhas": campanhas_processadas,
        "metricas": {
            "total": total,
            "por_status": por_status,
            "por_risco": por_risco,
            "por_estado": por_estado,
            "taxa_participacao_media": round(
                sum(c.get("taxa_participacao", 0) for c in campanhas_processadas) / total, 1
            ) if total > 0 else 0
        }
    }
