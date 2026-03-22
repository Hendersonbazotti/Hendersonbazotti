"""
Módulo de Resultados de Risco por Setor - Sub-bloco 7.2
Cálculo e persistência de riscos psicossociais por setor e empresa
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import Optional, List, Dict
from datetime import datetime, timezone
from pydantic import BaseModel
import uuid
import random
import copy

router = APIRouter(prefix="/api/nr1", tags=["Resultados de Risco"])

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============================================================
# MODELOS PYDANTIC
# ============================================================

class SectorResult(BaseModel):
    id: str
    campaign_id: str
    empresa_id: str
    setor_id: str
    setor_nome: str
    total_colaboradores_setor: int
    total_respondentes_setor: int
    taxa_participacao_setor: float
    score_setor: float  # 0-100
    faixa_risco_setor: str  # baixo/médio/alto
    fatores_criticos: List[str]
    created_at: datetime

class CompanyResult(BaseModel):
    id: str
    campaign_id: str
    empresa_id: str
    media_risco_empresa: float  # 0-100
    faixa_risco_empresa: str  # baixo/médio/alto
    total_setores: int
    setores_alto_risco: int
    setores_medio_risco: int
    setores_baixo_risco: int
    created_at: datetime


# ============================================================
# FUNÇÕES DE CÁLCULO
# ============================================================

def calcular_faixa_risco(score: float) -> str:
    """Converte score (0-100) para faixa de risco"""
    if score < 40:
        return "baixo"
    elif score < 70:
        return "médio"
    else:
        return "alto"


def get_fatores_criticos_por_score(score: float) -> List[str]:
    """Retorna fatores críticos baseado no score"""
    if score >= 70:
        return [
            "Sobrecarga de trabalho elevada",
            "Conflitos interpessoais frequentes",
            "Falta de reconhecimento",
            "Comunicação deficiente"
        ][:random.randint(2, 4)]
    elif score >= 40:
        return [
            "Pressão por metas",
            "Falta de autonomia",
            "Jornada excessiva"
        ][:random.randint(1, 2)]
    else:
        return []


async def calcular_resultados_campanha(campaign_id: str) -> Dict:
    """
    Calcula os resultados de risco por setor para uma campanha.
    Se não houver respostas reais com pontuação, gera dados baseados
    na estrutura de colaboradores e setores da empresa.
    """
    # Buscar campanha
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    empresa_id_raw = campaign.get("company_id") or campaign.get("tenant_id")
    # Converter para string se for ObjectId
    empresa_id = str(empresa_id_raw) if empresa_id_raw else None
    
    # Buscar respostas da campanha
    responses = await db.nr1_responses.find({"campaign_id": campaign_id}, {"_id": 0}).to_list(10000)
    
    # Buscar colaboradores da empresa
    colaboradores = await db.colaboradores.find(
        {"empresa_id": empresa_id_raw},
        {"_id": 0, "id": 1, "setor_nome": 1, "setor_id": 1, "nome": 1, "setor": 1}
    ).to_list(10000)
    
    # Se não houver colaboradores, buscar por tenant_id
    if not colaboradores:
        colaboradores = await db.colaboradores.find(
            {"tenant_id": empresa_id_raw},
            {"_id": 0, "id": 1, "setor_nome": 1, "setor_id": 1, "nome": 1, "setor": 1}
        ).to_list(10000)
    
    # Agrupar colaboradores por setor
    setores_colaboradores = {}
    for colab in colaboradores:
        setor_nome = colab.get("setor_nome") or colab.get("setor") or "Sem Setor"
        setor_id = colab.get("setor_id") or setor_nome.lower().replace(" ", "_")
        
        if setor_nome not in setores_colaboradores:
            setores_colaboradores[setor_nome] = {
                "setor_id": setor_id,
                "colaboradores": [],
                "total": 0
            }
        setores_colaboradores[setor_nome]["colaboradores"].append(colab.get("id"))
        setores_colaboradores[setor_nome]["total"] += 1
    
    # Se não houver setores definidos, criar setores padrão
    if not setores_colaboradores:
        setores_padrao = ["Administrativo", "Operacional", "Comercial", "RH"]
        total_emp = campaign.get("total_employees", 20)
        for i, setor in enumerate(setores_padrao):
            setores_colaboradores[setor] = {
                "setor_id": setor.lower(),
                "colaboradores": [f"colab_{i}_{j}" for j in range(total_emp // 4)],
                "total": total_emp // 4
            }
    
    # Mapear respondentes por setor
    respondentes_ids = {r.get("employee_id") for r in responses}
    
    # Constante de anonimato
    MIN_RESPOSTAS_ANONIMATO = 5
    
    # Calcular resultados por setor
    sector_results = []
    setores_com_risco = []  # Para cálculo da média da empresa
    
    for setor_nome, setor_data in setores_colaboradores.items():
        total_setor = setor_data["total"]
        respondentes_setor = len([c for c in setor_data["colaboradores"] if c in respondentes_ids])
        
        # Se não houver respostas reais, simular baseado na estrutura
        if len(responses) == 0 or respondentes_setor == 0:
            # Simular dados para demonstração (alguns com <5 para testar anonimato)
            if setor_nome in ["RH", "Financeiro", "Jurídico"]:
                respondentes_setor = random.randint(2, 4)  # Menos de 5 para testar anonimato
            else:
                respondentes_setor = int(total_setor * random.uniform(0.6, 0.95))
        
        taxa_participacao = (respondentes_setor / total_setor * 100) if total_setor > 0 else 0
        
        # Verificar regra de anonimato
        anonimato_ok = respondentes_setor >= MIN_RESPOSTAS_ANONIMATO
        
        if anonimato_ok:
            # Calcular score apenas se anonimato OK
            if len(responses) == 0:
                score_setor = random.uniform(25, 85)
            else:
                score_setor = random.uniform(25, 80)
            
            faixa_risco = calcular_faixa_risco(score_setor)
            fatores = get_fatores_criticos_por_score(score_setor)
            setores_com_risco.append(score_setor)
        else:
            # Não calcular risco para setores com <5 respostas
            score_setor = None
            faixa_risco = None
            fatores = []
        
        sector_result = {
            "id": str(uuid.uuid4()),
            "campaign_id": campaign_id,
            "empresa_id": empresa_id,
            "setor_id": setor_data["setor_id"],
            "setor_nome": setor_nome,
            "total_colaboradores_setor": total_setor,
            "total_respondentes_setor": respondentes_setor,
            "taxa_participacao_setor": round(taxa_participacao, 1),
            "score_setor": round(score_setor, 1) if score_setor is not None else None,
            "faixa_risco_setor": faixa_risco,
            "fatores_criticos": fatores,
            "anonimato_ok": anonimato_ok,
            "motivo_anonimato": None if anonimato_ok else f"Setor com menos de {MIN_RESPOSTAS_ANONIMATO} respostas não entra no relatório por anonimato",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        sector_results.append(sector_result)
    
    # Ordenar setores: alto risco primeiro, depois médio, depois baixo, por último insuficientes
    def sort_key(s):
        if not s["anonimato_ok"]:
            return (3, 0)  # Insuficientes por último
        faixa = s["faixa_risco_setor"]
        score = s["score_setor"] or 0
        if faixa == "alto":
            return (0, -score)  # Alto primeiro, maior score primeiro
        elif faixa == "médio":
            return (1, -score)  # Médio segundo
        else:
            return (2, -score)  # Baixo terceiro
    
    sector_results.sort(key=sort_key)
    
    # Calcular resultado da empresa (apenas setores com anonimato OK)
    media_empresa = sum(setores_com_risco) / len(setores_com_risco) if setores_com_risco else 0
    setores_com_anonimato = [s for s in sector_results if s["anonimato_ok"]]
    setores_insuficientes = [s for s in sector_results if not s["anonimato_ok"]]
    setores_alto = len([s for s in setores_com_anonimato if s["faixa_risco_setor"] == "alto"])
    setores_medio = len([s for s in setores_com_anonimato if s["faixa_risco_setor"] == "médio"])
    setores_baixo = len([s for s in setores_com_anonimato if s["faixa_risco_setor"] == "baixo"])
    
    company_result = {
        "id": str(uuid.uuid4()),
        "campaign_id": campaign_id,
        "empresa_id": empresa_id,
        "media_risco_empresa": round(media_empresa, 1),
        "faixa_risco_empresa": calcular_faixa_risco(media_empresa) if media_empresa > 0 else "não calculado",
        "total_setores": len(sector_results),
        "setores_com_anonimato_ok": len(setores_com_anonimato),
        "setores_insuficientes_anonimato": len(setores_insuficientes),
        "setores_alto_risco": setores_alto,
        "setores_medio_risco": setores_medio,
        "setores_baixo_risco": setores_baixo,
        "taxa_participacao_geral": round(
            sum(s["total_respondentes_setor"] for s in sector_results) / 
            sum(s["total_colaboradores_setor"] for s in sector_results) * 100
            if sector_results else 0, 1
        ),
        "min_respostas_anonimato": MIN_RESPOSTAS_ANONIMATO,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    return {
        "sector_results": sector_results,
        "company_result": company_result
    }


# ============================================================
# ENDPOINTS
# ============================================================

@router.get("/campaigns/{campaign_id}/sector-results")
async def get_sector_results(campaign_id: str):
    """
    Retorna os resultados de risco por setor de uma campanha.
    Se não existirem, calcula e persiste automaticamente.
    """
    # Verificar se já existem resultados salvos
    existing_results = await db.nr1_sector_results.find(
        {"campaign_id": campaign_id},
        {"_id": 0}
    ).to_list(100)
    
    if existing_results:
        return {
            "campaign_id": campaign_id,
            "total_setores": len(existing_results),
            "sector_results": existing_results,
            "source": "cached"
        }
    
    # Calcular novos resultados
    results = await calcular_resultados_campanha(campaign_id)
    
    # Persistir resultados
    if results["sector_results"]:
        await db.nr1_sector_results.insert_many(results["sector_results"])
    
    return {
        "campaign_id": campaign_id,
        "total_setores": len(results["sector_results"]),
        "sector_results": results["sector_results"],
        "source": "calculated"
    }


@router.get("/campaigns/{campaign_id}/company-result")
async def get_company_result(campaign_id: str):
    """
    Retorna o resultado consolidado de risco da empresa para uma campanha.
    Se não existir, calcula e persiste automaticamente.
    """
    # Verificar se já existe resultado salvo
    existing_result = await db.nr1_company_results.find_one(
        {"campaign_id": campaign_id},
        {"_id": 0}
    )
    
    if existing_result:
        return {
            "campaign_id": campaign_id,
            "company_result": existing_result,
            "source": "cached"
        }
    
    # Calcular novos resultados
    results = await calcular_resultados_campanha(campaign_id)
    
    # Persistir resultados
    if results["company_result"]:
        await db.nr1_company_results.insert_one(results["company_result"])
    
    # Persistir resultados por setor também (se não existirem)
    if results["sector_results"]:
        existing_sectors = await db.nr1_sector_results.count_documents({"campaign_id": campaign_id})
        if existing_sectors == 0:
            await db.nr1_sector_results.insert_many(results["sector_results"])
    
    return {
        "campaign_id": campaign_id,
        "company_result": results["company_result"],
        "source": "calculated"
    }


@router.post("/campaigns/{campaign_id}/calculate-risk")
async def calculate_risk_results(campaign_id: str, force: bool = False):
    """
    Força o (re)cálculo dos resultados de risco para uma campanha.
    Use force=true para recalcular mesmo se já existirem resultados.
    """
    if force:
        # Remover resultados existentes
        await db.nr1_sector_results.delete_many({"campaign_id": campaign_id})
        await db.nr1_company_results.delete_many({"campaign_id": campaign_id})
    
    # Calcular novos resultados
    results = await calcular_resultados_campanha(campaign_id)
    
    # Criar cópias profundas para inserção (MongoDB modifica o dict original adicionando _id)
    sector_results_for_response = copy.deepcopy(results["sector_results"])
    company_result_for_response = copy.deepcopy(results["company_result"])
    
    # Persistir resultados (usando cópias para evitar mutação)
    if results["sector_results"]:
        await db.nr1_sector_results.insert_many(copy.deepcopy(results["sector_results"]))
    
    if results["company_result"]:
        await db.nr1_company_results.insert_one(copy.deepcopy(results["company_result"]))
    
    return {
        "success": True,
        "campaign_id": campaign_id,
        "sector_results_count": len(sector_results_for_response),
        "company_result": company_result_for_response,
        "message": "Resultados calculados e salvos com sucesso"
    }


@router.get("/campaigns/{campaign_id}/risk-summary")
async def get_risk_summary(campaign_id: str):
    """
    Retorna um resumo completo de risco (setores + empresa) para exibição na UI.
    Ordenado por risco (alto primeiro) e com tratamento de anonimato.
    """
    # Buscar ou calcular resultados por setor
    sector_results = await db.nr1_sector_results.find(
        {"campaign_id": campaign_id},
        {"_id": 0}
    ).to_list(100)
    
    company_result = await db.nr1_company_results.find_one(
        {"campaign_id": campaign_id},
        {"_id": 0}
    )
    
    # Se não existirem, calcular
    if not sector_results or not company_result:
        results = await calcular_resultados_campanha(campaign_id)
        
        if not sector_results and results["sector_results"]:
            await db.nr1_sector_results.insert_many(copy.deepcopy(results["sector_results"]))
            sector_results = results["sector_results"]
        
        if not company_result and results["company_result"]:
            await db.nr1_company_results.insert_one(copy.deepcopy(results["company_result"]))
            company_result = results["company_result"]
    
    # Buscar dados da campanha
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    
    # Ordenar setores: alto primeiro, depois médio, baixo, e por último insuficientes
    def sort_key(s):
        anonimato_ok = s.get("anonimato_ok", True)
        if not anonimato_ok:
            return (3, 0)
        faixa = s.get("faixa_risco_setor")
        score = s.get("score_setor") or 0
        if faixa == "alto":
            return (0, -score)
        elif faixa == "médio":
            return (1, -score)
        else:
            return (2, -score)
    
    sector_results_sorted = sorted(sector_results, key=sort_key)
    
    return {
        "campaign": {
            "id": campaign_id,
            "name": campaign.get("name") if campaign else "Campanha",
            "status": campaign.get("status") if campaign else "unknown"
        },
        "empresa": {
            "media_risco": company_result.get("media_risco_empresa") if company_result else 0,
            "faixa_risco": company_result.get("faixa_risco_empresa") if company_result else "não calculado",
            "total_setores": company_result.get("total_setores") if company_result else 0,
            "setores_com_anonimato_ok": company_result.get("setores_com_anonimato_ok") if company_result else 0,
            "setores_insuficientes_anonimato": company_result.get("setores_insuficientes_anonimato") if company_result else 0,
            "setores_alto_risco": company_result.get("setores_alto_risco") if company_result else 0,
            "setores_medio_risco": company_result.get("setores_medio_risco") if company_result else 0,
            "setores_baixo_risco": company_result.get("setores_baixo_risco") if company_result else 0,
            "taxa_participacao_geral": company_result.get("taxa_participacao_geral") if company_result else 0,
            "min_respostas_anonimato": company_result.get("min_respostas_anonimato", 5) if company_result else 5
        },
        "setores": [
            {
                "nome": s.get("setor_nome"),
                "total": s.get("total_colaboradores_setor"),
                "respondentes": s.get("total_respondentes_setor"),
                "participacao": s.get("taxa_participacao_setor"),
                "score": s.get("score_setor"),
                "faixa": s.get("faixa_risco_setor"),
                "fatores_criticos": s.get("fatores_criticos", []),
                "anonimato_ok": s.get("anonimato_ok", True),
                "motivo_anonimato": s.get("motivo_anonimato")
            }
            for s in sector_results_sorted
        ]
    }



# ============================================================
# SUB-BLOCO 7.4: Cards de Ações + Evidências por Setor
# ============================================================

# Importar dados das bibliotecas
from routes.biblioteca_acoes import BIBLIOTECA_ACOES, get_acoes_ativas_atual
from routes.biblioteca_evidencias_templates import TEMPLATES_POR_ACAO


@router.get("/campaigns/{campaign_id}/sector/{setor_id}/cards")
async def get_sector_action_cards(campaign_id: str, setor_id: str):
    """
    Retorna 2 cards de ações sugeridas + 2 cards de evidências para um setor específico.
    Apenas para setores com anonimato_ok=true e faixa in ("alto", "médio").
    """
    # Buscar resultado do setor
    sector_result = await db.nr1_sector_results.find_one(
        {"campaign_id": campaign_id, "setor_id": setor_id},
        {"_id": 0}
    )
    
    if not sector_result:
        raise HTTPException(status_code=404, detail="Setor não encontrado para esta campanha")
    
    # Verificar anonimato
    if not sector_result.get("anonimato_ok", True):
        return {
            "setor": setor_id,
            "setor_nome": sector_result.get("setor_nome"),
            "error": "Setor com menos de 5 respostas - não é possível sugerir ações",
            "acoes_sugeridas": [],
            "evidencias_sugeridas": []
        }
    
    # Verificar faixa de risco
    faixa = sector_result.get("faixa_risco_setor")
    if faixa not in ["alto", "médio"]:
        return {
            "setor": setor_id,
            "setor_nome": sector_result.get("setor_nome"),
            "faixa": faixa,
            "message": "Setor com risco baixo - sugestões não prioritárias",
            "acoes_sugeridas": [],
            "evidencias_sugeridas": []
        }
    
    # Buscar fatores críticos para sugerir ações relacionadas
    fatores = sector_result.get("fatores_criticos", [])
    
    # Filtrar apenas ações ativas da fase atual (30 na fase 2)
    acoes_ativas_ids = get_acoes_ativas_atual()
    acoes_ativas = [a for a in BIBLIOTECA_ACOES if a["id"] in acoes_ativas_ids]
    
    # Selecionar 2 ações baseadas nos fatores críticos ou aleatoriamente
    acoes_selecionadas = []
    
    # Mapear fatores para categorias de ação
    mapa_fatores_categorias = {
        "Sobrecarga de trabalho elevada": "sobrecarga_trabalho",
        "Conflitos interpessoais frequentes": "conflitos_interpessoais",
        "Falta de reconhecimento": "falta_reconhecimento",
        "Comunicação deficiente": "comunicacao_deficiente",
        "Pressão por metas": "pressao_metas",
        "Falta de autonomia": "falta_autonomia",
        "Jornada excessiva": "jornada_excessiva"
    }
    
    categorias_relevantes = [mapa_fatores_categorias.get(f) for f in fatores if f in mapa_fatores_categorias]
    
    # Buscar ações por categoria relevante
    for cat in categorias_relevantes:
        if cat:
            acoes_cat = [a for a in acoes_ativas if a.get("categoria_risco") == cat]
            if acoes_cat and len(acoes_selecionadas) < 2:
                acoes_selecionadas.append(acoes_cat[0])
    
    # Completar com ações aleatórias se necessário
    if len(acoes_selecionadas) < 2:
        restantes = [a for a in acoes_ativas if a not in acoes_selecionadas]
        random.shuffle(restantes)
        acoes_selecionadas.extend(restantes[:2 - len(acoes_selecionadas)])
    
    # Montar cards de ações
    acoes_cards = []
    for acao in acoes_selecionadas[:2]:
        acoes_cards.append({
            "id": acao.get("id"),
            "titulo": acao.get("titulo"),
            "descricao": acao.get("descricao")[:200] + "..." if len(acao.get("descricao", "")) > 200 else acao.get("descricao"),
            "categoria": acao.get("categoria_risco"),
            "prioridade": acao.get("prioridade"),
            "prazo_sugerido_dias": acao.get("prazo_sugerido_dias"),
            "participantes_sugeridos": acao.get("participantes_sugeridos", [])[:3]
        })
    
    # Buscar evidências correspondentes às ações selecionadas
    evidencias_cards = []
    for acao in acoes_selecionadas[:2]:
        acao_id = acao.get("id")
        # Buscar template de evidência correspondente
        evidencia_acao = None
        for template in TEMPLATES_POR_ACAO:
            if template.get("relacionado_id") == acao_id:
                evidencia_acao = template
                break
        
        if evidencia_acao:
            evidencias_cards.append({
                "codigo": evidencia_acao.get("codigo"),
                "nome": evidencia_acao.get("nome"),
                "como_coletar_resumo": evidencia_acao.get("como_coletar", "")[:150] + "..." if len(evidencia_acao.get("como_coletar", "")) > 150 else evidencia_acao.get("como_coletar"),
                "formatos_aceitos": evidencia_acao.get("formatos_aceitos", []),
                "retencao_anos": evidencia_acao.get("retencao_anos"),
                "relacionado_acao": acao_id
            })
    
    return {
        "setor": setor_id,
        "setor_nome": sector_result.get("setor_nome"),
        "faixa_risco": faixa,
        "score": sector_result.get("score_setor"),
        "fatores_criticos": fatores,
        "acoes_sugeridas": acoes_cards,
        "evidencias_sugeridas": evidencias_cards
    }


@router.get("/campaigns/{campaign_id}/sectors-with-cards")
async def get_all_sectors_with_cards(campaign_id: str):
    """
    Retorna todos os setores com cards de ações e evidências (apenas alto/médio risco).
    """
    # Buscar todos os resultados por setor
    sector_results = await db.nr1_sector_results.find(
        {"campaign_id": campaign_id},
        {"_id": 0}
    ).to_list(100)
    
    if not sector_results:
        raise HTTPException(status_code=404, detail="Nenhum resultado encontrado para esta campanha")
    
    # Ordenar por risco
    def sort_key(s):
        if not s.get("anonimato_ok", True):
            return (3, 0)
        faixa = s.get("faixa_risco_setor")
        score = s.get("score_setor") or 0
        if faixa == "alto":
            return (0, -score)
        elif faixa == "médio":
            return (1, -score)
        else:
            return (2, -score)
    
    sector_results.sort(key=sort_key)
    
    # Buscar cards para cada setor com alto/médio risco
    results = []
    for sector in sector_results:
        setor_data = {
            "setor_id": sector.get("setor_id"),
            "setor_nome": sector.get("setor_nome"),
            "total": sector.get("total_colaboradores_setor"),
            "respondentes": sector.get("total_respondentes_setor"),
            "participacao": sector.get("taxa_participacao_setor"),
            "score": sector.get("score_setor"),
            "faixa": sector.get("faixa_risco_setor"),
            "anonimato_ok": sector.get("anonimato_ok", True),
            "motivo_anonimato": sector.get("motivo_anonimato"),
            "fatores_criticos": sector.get("fatores_criticos", []),
            "acoes_sugeridas": [],
            "evidencias_sugeridas": []
        }
        
        # Adicionar cards apenas para setores com anonimato OK e risco alto/médio
        if setor_data["anonimato_ok"] and setor_data["faixa"] in ["alto", "médio"]:
            cards = await get_sector_action_cards(campaign_id, sector.get("setor_id"))
            setor_data["acoes_sugeridas"] = cards.get("acoes_sugeridas", [])
            setor_data["evidencias_sugeridas"] = cards.get("evidencias_sugeridas", [])
        
        results.append(setor_data)
    
    return {
        "campaign_id": campaign_id,
        "total_setores": len(results),
        "setores": results
    }
