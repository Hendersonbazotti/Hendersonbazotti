"""
Tendências e Análises - Routes
==============================
Dados de tendência para gráficos do Painel RH:
1. Campanhas NR-1 + comentário analítico
3. Portal do Colaborador (logins, sugestões, comunicados) + comentário analítico
4. Planos de Ação (ações repetidas, progresso, participação) + comentário analítico
5. Sugestões do RH para a NR-1 Social
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import uuid
import os
from motor.motor_asyncio import AsyncIOMotorClient

router = APIRouter(prefix="/api/tendencias", tags=["Tendências e Análises"])

MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'nr1_social')

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# ==================== MODELOS ====================

class SugestaoRH(BaseModel):
    titulo: str
    descricao: str
    categoria: Optional[str] = "geral"
    prioridade: Optional[str] = "media"

# ==================== 1. CAMPANHAS NR-1 ====================

@router.get("/campanhas-nr1")
async def get_tendencias_campanhas():
    """Tendências das campanhas NR-1 com comentário analítico"""
    empresa_id = 'lar-cooperativa-demo'
    
    # Dados simulados de campanhas anteriores para mostrar tendência
    campanhas_historico = [
        {
            "periodo": "Set/2025",
            "participacao": 78.5,
            "risco_medio": 68,
            "setores_alto_risco": 6,
            "respostas": 164
        },
        {
            "periodo": "Dez/2025",
            "participacao": 85.2,
            "risco_medio": 62,
            "setores_alto_risco": 5,
            "respostas": 179
        },
        {
            "periodo": "Mar/2026",
            "participacao": 92.9,
            "risco_medio": 55,
            "setores_alto_risco": 4,
            "respostas": 195
        }
    ]
    
    # Riscos por setor ao longo do tempo
    riscos_por_setor = [
        {"setor": "Produção Industrial", "set_2025": 85, "dez_2025": 82, "mar_2026": 78},
        {"setor": "Atendimento ao Cooperado", "set_2025": 82, "dez_2025": 78, "mar_2026": 75},
        {"setor": "Financeiro", "set_2025": 78, "dez_2025": 75, "mar_2026": 72},
        {"setor": "Tecnologia da Informação", "set_2025": 75, "dez_2025": 70, "mar_2026": 68},
        {"setor": "Comercial e Vendas", "set_2025": 70, "dez_2025": 65, "mar_2026": 62},
        {"setor": "Administrativo", "set_2025": 65, "dez_2025": 60, "mar_2026": 58},
        {"setor": "Logística e Transporte", "set_2025": 62, "dez_2025": 58, "mar_2026": 55},
        {"setor": "Controle de Qualidade", "set_2025": 50, "dez_2025": 45, "mar_2026": 42},
        {"setor": "Marketing", "set_2025": 45, "dez_2025": 40, "mar_2026": 38},
        {"setor": "Recursos Humanos", "set_2025": 42, "dez_2025": 38, "mar_2026": 35}
    ]
    
    # Calcular métricas de melhoria
    melhoria_participacao = campanhas_historico[-1]["participacao"] - campanhas_historico[0]["participacao"]
    reducao_risco = campanhas_historico[0]["risco_medio"] - campanhas_historico[-1]["risco_medio"]
    reducao_setores_alto = campanhas_historico[0]["setores_alto_risco"] - campanhas_historico[-1]["setores_alto_risco"]
    
    # Comentário analítico automático
    comentario_analitico = f"""
**Análise de Tendência - Campanhas NR-1**

📈 **Participação**: Crescimento de {melhoria_participacao:.1f} pontos percentuais (de {campanhas_historico[0]['participacao']}% para {campanhas_historico[-1]['participacao']}%). 
A adesão dos colaboradores às campanhas está em constante crescimento, indicando maior engajamento com o programa de saúde mental.

📉 **Índice de Risco**: Redução de {reducao_risco} pontos no índice médio de risco (de {campanhas_historico[0]['risco_medio']} para {campanhas_historico[-1]['risco_medio']}). 
As ações implementadas estão gerando resultados positivos na redução dos fatores de risco psicossocial.

🎯 **Setores Críticos**: Redução de {reducao_setores_alto} setores em risco alto (de {campanhas_historico[0]['setores_alto_risco']} para {campanhas_historico[-1]['setores_alto_risco']}). 
Recomenda-se manter foco nos setores Produção Industrial e Atendimento ao Cooperado que ainda apresentam índices elevados.

💡 **Recomendação**: Intensificar ações no setor de Produção Industrial (maior risco) e reconhecer publicamente o setor de RH (melhor desempenho).
"""
    
    return {
        "historico": campanhas_historico,
        "riscos_por_setor": riscos_por_setor,
        "metricas": {
            "melhoria_participacao": round(melhoria_participacao, 1),
            "reducao_risco_medio": reducao_risco,
            "reducao_setores_alto_risco": reducao_setores_alto
        },
        "comentario_analitico": comentario_analitico
    }

# ==================== 3. PORTAL DO COLABORADOR ====================

@router.get("/portal-colaborador")
async def get_tendencias_portal():
    """Tendências do Portal do Colaborador com comentário analítico"""
    empresa_id = 'lar-cooperativa-demo'
    
    # Acessos ao portal por mês
    acessos_mensais = [
        {"mes": "Out/2025", "acessos": 450, "usuarios_unicos": 120},
        {"mes": "Nov/2025", "acessos": 680, "usuarios_unicos": 145},
        {"mes": "Dez/2025", "acessos": 520, "usuarios_unicos": 138},
        {"mes": "Jan/2026", "acessos": 890, "usuarios_unicos": 168},
        {"mes": "Fev/2026", "acessos": 1120, "usuarios_unicos": 185},
        {"mes": "Mar/2026", "acessos": 1450, "usuarios_unicos": 198}
    ]
    
    # Sugestões recebidas por mês
    sugestoes_mensais = [
        {"mes": "Out/2025", "quantidade": 8, "resolvidas": 6},
        {"mes": "Nov/2025", "quantidade": 12, "resolvidas": 10},
        {"mes": "Dez/2025", "quantidade": 5, "resolvidas": 5},
        {"mes": "Jan/2026", "quantidade": 18, "resolvidas": 14},
        {"mes": "Fev/2026", "quantidade": 22, "resolvidas": 18},
        {"mes": "Mar/2026", "quantidade": 28, "resolvidas": 20}
    ]
    
    # Comunicados visualizados
    comunicados = [
        {"mes": "Out/2025", "enviados": 4, "taxa_visualizacao": 65},
        {"mes": "Nov/2025", "enviados": 5, "taxa_visualizacao": 72},
        {"mes": "Dez/2025", "enviados": 3, "taxa_visualizacao": 78},
        {"mes": "Jan/2026", "enviados": 6, "taxa_visualizacao": 82},
        {"mes": "Fev/2026", "enviados": 5, "taxa_visualizacao": 85},
        {"mes": "Mar/2026", "enviados": 7, "taxa_visualizacao": 88}
    ]
    
    # Calcular métricas
    crescimento_acessos = ((acessos_mensais[-1]["acessos"] - acessos_mensais[0]["acessos"]) / acessos_mensais[0]["acessos"]) * 100
    crescimento_usuarios = ((acessos_mensais[-1]["usuarios_unicos"] - acessos_mensais[0]["usuarios_unicos"]) / acessos_mensais[0]["usuarios_unicos"]) * 100
    total_sugestoes = sum(s["quantidade"] for s in sugestoes_mensais)
    total_resolvidas = sum(s["resolvidas"] for s in sugestoes_mensais)
    taxa_resolucao = (total_resolvidas / total_sugestoes) * 100 if total_sugestoes > 0 else 0
    
    comentario_analitico = f"""
**Análise de Tendência - Portal do Colaborador**

📱 **Engajamento Digital**: Crescimento de {crescimento_acessos:.0f}% nos acessos ao portal (de {acessos_mensais[0]['acessos']} para {acessos_mensais[-1]['acessos']} acessos/mês).
O portal está se consolidando como canal principal de comunicação com os colaboradores.

👥 **Usuários Ativos**: Aumento de {crescimento_usuarios:.0f}% nos usuários únicos ({acessos_mensais[-1]['usuarios_unicos']} de 210 colaboradores = {round(acessos_mensais[-1]['usuarios_unicos']/210*100)}% de penetração).
Meta sugerida: atingir 100% de penetração até junho/2026.

💬 **Caixa de Sugestões**: {total_sugestoes} sugestões recebidas com {taxa_resolucao:.0f}% de taxa de resolução.
O canal está funcionando como termômetro do clima organizacional. Tendência de aumento indica confiança dos colaboradores.

📢 **Comunicados**: Taxa de visualização subiu de {comunicados[0]['taxa_visualizacao']}% para {comunicados[-1]['taxa_visualizacao']}%.
A comunicação interna está mais efetiva. Manter frequência de 5-7 comunicados/mês.

💡 **Recomendação**: Implementar notificações push para aumentar ainda mais o engajamento e criar seção de FAQ baseada nas sugestões mais frequentes.
"""
    
    return {
        "acessos_mensais": acessos_mensais,
        "sugestoes_mensais": sugestoes_mensais,
        "comunicados": comunicados,
        "metricas": {
            "crescimento_acessos": round(crescimento_acessos, 1),
            "crescimento_usuarios": round(crescimento_usuarios, 1),
            "total_sugestoes": total_sugestoes,
            "taxa_resolucao": round(taxa_resolucao, 1),
            "penetracao_portal": round(acessos_mensais[-1]['usuarios_unicos']/210*100, 1)
        },
        "comentario_analitico": comentario_analitico
    }

# ==================== 4. PLANOS DE AÇÃO ====================

@router.get("/planos-acao")
async def get_tendencias_planos_acao():
    """Tendências dos Planos de Ação com comentário analítico"""
    empresa_id = 'lar-cooperativa-demo'
    
    # Ações que mais se repetem por setor
    acoes_mais_frequentes = [
        {
            "acao": "Reuniões de feedback individual",
            "ocorrencias": 8,
            "setores": ["Produção Industrial", "Atendimento", "Financeiro", "TI", "Comercial", "Administrativo", "Logística", "Marketing"]
        },
        {
            "acao": "Flexibilização de horários",
            "ocorrencias": 6,
            "setores": ["Produção Industrial", "Atendimento", "Financeiro", "TI", "Comercial", "Administrativo"]
        },
        {
            "acao": "Treinamento de gestão de conflitos",
            "ocorrencias": 5,
            "setores": ["Produção Industrial", "Atendimento", "Financeiro", "TI", "Comercial"]
        },
        {
            "acao": "Pausas programadas durante jornada",
            "ocorrencias": 4,
            "setores": ["Produção Industrial", "Atendimento", "Logística", "Controle de Qualidade"]
        },
        {
            "acao": "Revisão de metas e indicadores",
            "ocorrencias": 4,
            "setores": ["Comercial", "Financeiro", "Produção Industrial", "Atendimento"]
        },
        {
            "acao": "Programa de reconhecimento",
            "ocorrencias": 3,
            "setores": ["Produção Industrial", "Atendimento", "Logística"]
        }
    ]
    
    # Progresso por setor
    progresso_por_setor = [
        {"setor": "Recursos Humanos", "total_acoes": 3, "concluidas": 3, "em_andamento": 0, "progresso": 100},
        {"setor": "Controle de Qualidade", "total_acoes": 3, "concluidas": 2, "em_andamento": 1, "progresso": 85},
        {"setor": "Marketing", "total_acoes": 3, "concluidas": 2, "em_andamento": 1, "progresso": 80},
        {"setor": "Administrativo", "total_acoes": 4, "concluidas": 3, "em_andamento": 1, "progresso": 75},
        {"setor": "Logística e Transporte", "total_acoes": 4, "concluidas": 2, "em_andamento": 2, "progresso": 65},
        {"setor": "Comercial e Vendas", "total_acoes": 4, "concluidas": 2, "em_andamento": 2, "progresso": 60},
        {"setor": "Tecnologia da Informação", "total_acoes": 4, "concluidas": 2, "em_andamento": 2, "progresso": 55},
        {"setor": "Financeiro", "total_acoes": 4, "concluidas": 1, "em_andamento": 3, "progresso": 45},
        {"setor": "Atendimento ao Cooperado", "total_acoes": 5, "concluidas": 1, "em_andamento": 4, "progresso": 35},
        {"setor": "Produção Industrial", "total_acoes": 5, "concluidas": 1, "em_andamento": 4, "progresso": 30}
    ]
    
    # Participação nas avaliações por setor
    participacao_avaliacoes = [
        {"setor": "Recursos Humanos", "set_2025": 95, "dez_2025": 100, "mar_2026": 100},
        {"setor": "Marketing", "set_2025": 88, "dez_2025": 94, "mar_2026": 100},
        {"setor": "Administrativo", "set_2025": 82, "dez_2025": 90, "mar_2026": 96},
        {"setor": "Controle de Qualidade", "set_2025": 80, "dez_2025": 88, "mar_2026": 95},
        {"setor": "Financeiro", "set_2025": 78, "dez_2025": 86, "mar_2026": 94},
        {"setor": "Tecnologia da Informação", "set_2025": 75, "dez_2025": 85, "mar_2026": 93},
        {"setor": "Logística e Transporte", "set_2025": 72, "dez_2025": 82, "mar_2026": 92},
        {"setor": "Comercial e Vendas", "set_2025": 70, "dez_2025": 80, "mar_2026": 90},
        {"setor": "Atendimento ao Cooperado", "set_2025": 68, "dez_2025": 78, "mar_2026": 88},
        {"setor": "Produção Industrial", "set_2025": 65, "dez_2025": 75, "mar_2026": 85}
    ]
    
    # Participação nas campanhas de ação por setor
    participacao_campanhas_acao = [
        {"setor": "Recursos Humanos", "engajamento": 95, "acoes_sugeridas": 3, "acoes_aceitas": 3},
        {"setor": "Marketing", "engajamento": 88, "acoes_sugeridas": 5, "acoes_aceitas": 3},
        {"setor": "Controle de Qualidade", "engajamento": 85, "acoes_sugeridas": 4, "acoes_aceitas": 3},
        {"setor": "Administrativo", "engajamento": 80, "acoes_sugeridas": 6, "acoes_aceitas": 4},
        {"setor": "Logística e Transporte", "engajamento": 72, "acoes_sugeridas": 5, "acoes_aceitas": 4},
        {"setor": "Financeiro", "engajamento": 68, "acoes_sugeridas": 6, "acoes_aceitas": 4},
        {"setor": "Tecnologia da Informação", "engajamento": 65, "acoes_sugeridas": 5, "acoes_aceitas": 4},
        {"setor": "Comercial e Vendas", "engajamento": 60, "acoes_sugeridas": 6, "acoes_aceitas": 4},
        {"setor": "Atendimento ao Cooperado", "engajamento": 55, "acoes_sugeridas": 7, "acoes_aceitas": 5},
        {"setor": "Produção Industrial", "engajamento": 50, "acoes_sugeridas": 8, "acoes_aceitas": 5}
    ]
    
    # Calcular métricas
    total_acoes = sum(p["total_acoes"] for p in progresso_por_setor)
    total_concluidas = sum(p["concluidas"] for p in progresso_por_setor)
    progresso_geral = (total_concluidas / total_acoes) * 100 if total_acoes > 0 else 0
    
    # Setores com menor progresso
    setores_atencao = [p["setor"] for p in progresso_por_setor if p["progresso"] < 50]
    
    comentario_analitico = f"""
**Análise de Tendência - Planos de Ação**

🔄 **Ações Mais Frequentes**: As ações mais recorrentes indicam os principais pontos de dor da organização:
   1. Reuniões de feedback (8 setores) - Comunicação é prioridade
   2. Flexibilização de horários (6 setores) - Equilíbrio trabalho-vida
   3. Gestão de conflitos (5 setores) - Relacionamento interpessoal

📊 **Progresso Geral**: {progresso_geral:.0f}% das ações concluídas ({total_concluidas} de {total_acoes}).
Setores que precisam de atenção: {', '.join(setores_atencao)}.

📈 **Participação nas Avaliações**: Crescimento consistente em todos os setores.
Destaque: RH e Marketing atingiram 100% de participação.
Oportunidade: Produção Industrial subiu de 65% para 85% (+20pp).

🎯 **Engajamento nas Campanhas de Ação**: 
Correlação direta entre engajamento e redução de riscos.
Setores com maior engajamento (RH, Marketing, Controle de Qualidade) apresentam menores índices de risco.

💡 **Recomendação**: 
1. Priorizar conclusão das ações em Produção Industrial e Atendimento
2. Replicar práticas do RH (100% progresso) para outros setores
3. Implementar "Reuniões de feedback" como padrão corporativo
"""
    
    return {
        "acoes_mais_frequentes": acoes_mais_frequentes,
        "progresso_por_setor": progresso_por_setor,
        "participacao_avaliacoes": participacao_avaliacoes,
        "participacao_campanhas_acao": participacao_campanhas_acao,
        "metricas": {
            "total_acoes": total_acoes,
            "total_concluidas": total_concluidas,
            "progresso_geral": round(progresso_geral, 1),
            "setores_100_porcento": len([p for p in progresso_por_setor if p["progresso"] == 100]),
            "setores_atencao": len(setores_atencao)
        },
        "comentario_analitico": comentario_analitico
    }

# ==================== ALERTAS AUTOMÁTICOS (EARLY WARNING) ====================

@router.get("/alertas")
async def get_alertas_automaticos():
    """Alertas automáticos baseados em tendências - Early Warning System"""
    
    # Simular análise de dados de campanhas consecutivas
    alertas = []
    
    # Setores com risco alto em 2+ campanhas consecutivas
    setores_risco_consecutivo = [
        {
            "setor": "Produção Industrial",
            "campanhas_alto_risco": 3,
            "periodos": ["Set/2025", "Dez/2025", "Mar/2026"],
            "risco_atual": 78,
            "tendencia": "estavel",
        },
        {
            "setor": "Atendimento ao Cooperado",
            "campanhas_alto_risco": 3,
            "periodos": ["Set/2025", "Dez/2025", "Mar/2026"],
            "risco_atual": 75,
            "tendencia": "leve_melhora",
        },
    ]
    
    for setor in setores_risco_consecutivo:
        alertas.append({
            "tipo": "risco_consecutivo",
            "severidade": "critico" if setor["campanhas_alto_risco"] >= 3 else "alto",
            "setor": setor["setor"],
            "mensagem": f"{setor['setor']} mantém risco ALTO há {setor['campanhas_alto_risco']} campanhas consecutivas (índice atual: {setor['risco_atual']})",
            "recomendacao": "Intervenção imediata recomendada: reunião com gestão do setor + consultoria especializada em clima organizacional",
            "dados": setor,
        })
    
    # Alerta de queda de participação
    alertas.append({
        "tipo": "participacao_setor",
        "severidade": "medio",
        "setor": "Produção Industrial",
        "mensagem": "Produção Industrial tem a menor taxa de participação (85%) apesar de ser o setor de maior risco",
        "recomendacao": "Avaliar barreiras de acesso à avaliação neste setor (turnos, acesso digital, receio de exposição)",
        "dados": {"participacao": 85, "risco": 78},
    })
    
    # Alerta de planos de ação atrasados
    alertas.append({
        "tipo": "plano_atrasado",
        "severidade": "alto",
        "setor": "Financeiro",
        "mensagem": "Setor Financeiro com apenas 45% de progresso nos planos de ação (3 de 4 ações pendentes)",
        "recomendacao": "Agendar reunião com chefe do departamento para revisar cronograma e remover bloqueios",
        "dados": {"progresso": 45, "acoes_pendentes": 3},
    })
    
    # Alerta positivo
    alertas.append({
        "tipo": "reconhecimento",
        "severidade": "positivo",
        "setor": "Recursos Humanos",
        "mensagem": "RH completou 100% dos planos de ação e mantém o menor índice de risco (35). Exemplo para outros setores!",
        "recomendacao": "Reconhecer publicamente e documentar práticas para replicação em outros setores",
        "dados": {"progresso": 100, "risco": 35},
    })
    
    # Contagem por severidade
    contagem = {
        "critico": len([a for a in alertas if a["severidade"] == "critico"]),
        "alto": len([a for a in alertas if a["severidade"] == "alto"]),
        "medio": len([a for a in alertas if a["severidade"] == "medio"]),
        "positivo": len([a for a in alertas if a["severidade"] == "positivo"]),
    }
    
    return {
        "total": len(alertas),
        "contagem": contagem,
        "alertas": alertas,
    }


# ==================== 5. SUGESTÕES DO RH PARA NR-1 SOCIAL ====================

@router.post("/sugestoes-rh")
async def enviar_sugestao_rh(sugestao: SugestaoRH, empresa_id: str = 'lar-cooperativa-demo'):
    """Envia sugestão do RH para a plataforma NR-1 Social"""
    
    # Buscar nome da empresa
    empresa = await db.empresas.find_one({"_id": {"$exists": True}})
    empresa_nome = empresa.get("razao_social", "Empresa") if empresa else "Empresa"
    
    now = datetime.now(timezone.utc)
    
    sugestao_doc = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "empresa_nome": empresa_nome,
        "titulo": sugestao.titulo,
        "descricao": sugestao.descricao,
        "categoria": sugestao.categoria,
        "prioridade": sugestao.prioridade,
        "status": "recebida",
        "data_envio": now.isoformat(),
        "resposta": None,
        "data_resposta": None
    }
    
    await db.sugestoes_plataforma.insert_one(sugestao_doc)
    
    # Mensagem de agradecimento
    agradecimento = f"""
Olá!

Agradecemos por enviar sua sugestão para a plataforma NR-1 Social!

📝 **Sugestão recebida:** {sugestao.titulo}
📅 **Data:** {now.strftime('%d/%m/%Y às %H:%M')}
🏢 **Empresa:** {empresa_nome}

Sua contribuição é muito importante para a evolução da plataforma. 
Nossa equipe irá analisar a possibilidade de implementação e retornaremos em breve.

Atenciosamente,
Equipe NR-1 Social
"""
    
    return {
        "success": True,
        "sugestao_id": sugestao_doc["id"],
        "mensagem_agradecimento": agradecimento
    }

@router.get("/sugestoes-rh")
async def listar_sugestoes_rh(empresa_id: Optional[str] = None):
    """Lista sugestões enviadas (para o RH ver as suas)"""
    
    filtro = {}
    if empresa_id:
        filtro["empresa_id"] = empresa_id
    
    sugestoes = await db.sugestoes_plataforma.find(
        filtro,
        {"_id": 0}
    ).sort("data_envio", -1).to_list(100)
    
    return {
        "total": len(sugestoes),
        "sugestoes": sugestoes
    }

# ==================== ADMIN: SUGESTÕES RECEBIDAS ====================

@router.get("/admin/sugestoes")
async def admin_listar_sugestoes():
    """Lista todas as sugestões recebidas (para admin NR-1 Social)"""
    
    sugestoes = await db.sugestoes_plataforma.find(
        {},
        {"_id": 0}
    ).sort("data_envio", -1).to_list(500)
    
    # Agrupar por empresa
    por_empresa = {}
    for s in sugestoes:
        empresa = s.get("empresa_nome", "Desconhecida")
        if empresa not in por_empresa:
            por_empresa[empresa] = []
        por_empresa[empresa].append(s)
    
    # Contar por status
    status_count = {
        "recebida": len([s for s in sugestoes if s.get("status") == "recebida"]),
        "em_analise": len([s for s in sugestoes if s.get("status") == "em_analise"]),
        "implementada": len([s for s in sugestoes if s.get("status") == "implementada"]),
        "recusada": len([s for s in sugestoes if s.get("status") == "recusada"])
    }
    
    return {
        "total": len(sugestoes),
        "por_status": status_count,
        "por_empresa": por_empresa,
        "sugestoes": sugestoes
    }

@router.put("/admin/sugestoes/{sugestao_id}")
async def admin_responder_sugestao(sugestao_id: str, status: str, resposta: Optional[str] = None):
    """Admin responde/atualiza status de uma sugestão"""
    
    now = datetime.now(timezone.utc)
    
    update = {
        "status": status,
        "data_atualizacao": now.isoformat()
    }
    
    if resposta:
        update["resposta"] = resposta
        update["data_resposta"] = now.isoformat()
    
    result = await db.sugestoes_plataforma.update_one(
        {"id": sugestao_id},
        {"$set": update}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Sugestão não encontrada")
    
    return {"success": True, "message": "Sugestão atualizada com sucesso"}
