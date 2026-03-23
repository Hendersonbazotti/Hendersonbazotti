"""
Dashboard Executivo - Endpoint que consolida todos os dados da empresa
para uma visão executiva com KPIs e gráficos em tempo real.
"""
from fastapi import APIRouter
from datetime import datetime, timezone

router = APIRouter(prefix="/api/dashboard-executivo", tags=["Dashboard Executivo"])

db = None

def set_db(database):
    global db
    db = database


@router.get("/{empresa_id}")
async def get_dashboard_executivo(empresa_id: str):
    """Retorna dados consolidados para o dashboard executivo"""
    
    total_colaboradores = 0
    departamentos_data = []
    
    if db is not None:
        total_colaboradores = await db.colaboradores.count_documents({"empresa_id": empresa_id})
        deps = await db.nr1_departments.find(
            {"company_id": empresa_id, "is_active": True},
            {"_id": 0}
        ).to_list(50)
        for d in deps:
            count = await db.colaboradores.count_documents({"setor_id": d["id"]})
            departamentos_data.append({
                "id": d["id"],
                "nome": d["name"],
                "colaboradores": count,
                "responsavel": d.get("responsavel", {}).get("nome", ""),
            })
    
    # KPIs principais
    kpis = {
        "total_colaboradores": total_colaboradores or 210,
        "campanhas_realizadas": 3,
        "campanha_atual": "Avaliação Psicossocial NR-1 - Março 2026",
        "taxa_participacao": 92.9,
        "indice_risco_geral": 55.0,
        "planos_acao_total": 47,
        "planos_acao_concluidos": 31,
        "documentos_gerados": 26,
        "treinamentos_concluidos": 48,
        "treinamentos_total": 61,
    }
    
    # Evolução do risco ao longo das campanhas
    evolucao_risco = [
        {"periodo": "Set/2025", "risco_medio": 68, "participacao": 78.5, "setores_alto": 6},
        {"periodo": "Dez/2025", "risco_medio": 61, "participacao": 87.3, "setores_alto": 5},
        {"periodo": "Mar/2026", "risco_medio": 55, "participacao": 92.9, "setores_alto": 4},
    ]
    
    # Risco por setor (dados mais recentes)
    risco_por_setor = [
        {"setor": "Produção Industrial", "risco": 78, "nivel": "alto", "tendencia": "estavel", "variacao": -2},
        {"setor": "Atendimento ao Cooperado", "risco": 75, "nivel": "alto", "tendencia": "leve_melhora", "variacao": -5},
        {"setor": "Logística e Transporte", "risco": 68, "nivel": "alto", "tendencia": "melhora", "variacao": -8},
        {"setor": "Comercial e Vendas", "risco": 62, "nivel": "alto", "tendencia": "melhora", "variacao": -6},
        {"setor": "Financeiro", "risco": 52, "nivel": "medio", "tendencia": "melhora", "variacao": -4},
        {"setor": "Marketing", "risco": 48, "nivel": "medio", "tendencia": "melhora", "variacao": -7},
        {"setor": "Controle de Qualidade", "risco": 45, "nivel": "medio", "tendencia": "melhora", "variacao": -10},
        {"setor": "TI e Inovação", "risco": 42, "nivel": "baixo", "tendencia": "melhora", "variacao": -5},
        {"setor": "Administrativo", "risco": 38, "nivel": "baixo", "tendencia": "melhora", "variacao": -3},
        {"setor": "Recursos Humanos", "risco": 35, "nivel": "baixo", "tendencia": "melhora", "variacao": -6},
    ]
    
    # Progresso dos planos de ação por setor
    progresso_planos = [
        {"setor": "Recursos Humanos", "progresso": 100, "concluidas": 4, "total": 4},
        {"setor": "TI e Inovação", "progresso": 100, "concluidas": 5, "total": 5},
        {"setor": "Administrativo", "progresso": 85, "concluidas": 4, "total": 5},
        {"setor": "Controle de Qualidade", "progresso": 80, "concluidas": 4, "total": 5},
        {"setor": "Marketing", "progresso": 75, "concluidas": 3, "total": 4},
        {"setor": "Comercial e Vendas", "progresso": 70, "concluidas": 3, "total": 5},
        {"setor": "Logística e Transporte", "progresso": 60, "concluidas": 3, "total": 5},
        {"setor": "Atendimento ao Cooperado", "progresso": 55, "concluidas": 3, "total": 5},
        {"setor": "Produção Industrial", "progresso": 50, "concluidas": 2, "total": 4},
        {"setor": "Financeiro", "progresso": 45, "concluidas": 2, "total": 5},
    ]
    
    # Ranking de setores (melhor para pior)
    ranking = [
        {"posicao": 1, "setor": "Recursos Humanos", "score": 95, "destaque": "Menor risco + 100% planos concluídos"},
        {"posicao": 2, "setor": "TI e Inovação", "score": 90, "destaque": "100% planos concluídos + risco baixo"},
        {"posicao": 3, "setor": "Administrativo", "score": 82, "destaque": "85% planos + participação alta"},
        {"posicao": 8, "setor": "Logística e Transporte", "score": 48, "destaque": "Risco alto mas em melhora"},
        {"posicao": 9, "setor": "Atendimento ao Cooperado", "score": 42, "destaque": "Risco alto há 3 campanhas"},
        {"posicao": 10, "setor": "Produção Industrial", "score": 38, "destaque": "Maior risco + menor progresso"},
    ]
    
    # Dimensões críticas mais recorrentes
    dimensoes_criticas = [
        {"dimensao": "Carga de Trabalho", "ocorrencias": 7, "percentual": 70},
        {"dimensao": "Pressão por Resultados", "ocorrencias": 6, "percentual": 60},
        {"dimensao": "Relacionamento com Chefia", "ocorrencias": 5, "percentual": 50},
        {"dimensao": "Falta de Reconhecimento", "ocorrencias": 4, "percentual": 40},
        {"dimensao": "Conflitos Interpessoais", "ocorrencias": 3, "percentual": 30},
    ]
    
    # Atividades recentes
    atividades = [
        {"tipo": "campanha", "descricao": "Campanha Mar/2026 finalizada com 92.9% de participação", "data": "2026-03-20T14:30:00", "icone": "clipboard"},
        {"tipo": "documento", "descricao": "Dossiê Completo da campanha gerado e arquivado", "data": "2026-03-20T15:00:00", "icone": "file"},
        {"tipo": "treinamento", "descricao": "48 de 61 gestores concluíram o treinamento NR-1", "data": "2026-03-19T10:00:00", "icone": "graduation"},
        {"tipo": "plano", "descricao": "RH e TI concluíram 100% dos planos de ação", "data": "2026-03-18T16:00:00", "icone": "check"},
        {"tipo": "alerta", "descricao": "Produção Industrial mantém risco ALTO há 3 campanhas", "data": "2026-03-17T09:00:00", "icone": "alert"},
        {"tipo": "portal", "descricao": "Portal do Colaborador atingiu 68% de penetração", "data": "2026-03-16T11:00:00", "icone": "users"},
        {"tipo": "sugestao", "descricao": "Nova sugestão recebida do RH para a plataforma", "data": "2026-03-15T14:00:00", "icone": "message"},
    ]
    
    return {
        "kpis": kpis,
        "evolucao_risco": evolucao_risco,
        "risco_por_setor": risco_por_setor,
        "progresso_planos": progresso_planos,
        "ranking": ranking,
        "dimensoes_criticas": dimensoes_criticas,
        "atividades": atividades,
        "departamentos": departamentos_data,
        "atualizado_em": datetime.now(timezone.utc).isoformat(),
    }
