"""
Plano de Ação Inteligente - Sistema Baseado em Regras
Mapeia dimensões críticas para ações específicas da biblioteca

SEM USO DE IA - 100% determinístico e assertivo
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import List, Dict, Optional
from datetime import datetime, timezone, timedelta
import uuid

# Import evidence trail service
from services.evidence_trail import (
    log_action_plan_generated,
    log_document_sent_to_responsible,
    log_responsible_signed,
    log_document_sent_to_collaborators,
    log_collaborator_confirmed,
    log_document_archived
)

router = APIRouter(prefix="/plano-acao-inteligente", tags=["plano-acao-inteligente"])
security = HTTPBearer()

db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============================================================
# MAPEAMENTO: DIMENSÃO → CATEGORIA DE RISCO → AÇÕES
# ============================================================
# Cada pergunta do questionário NR-1 pertence a uma dimensão
# Cada dimensão está vinculada a ações específicas da biblioteca

DIMENSAO_PARA_CATEGORIA = {
    "carga_trabalho": {
        "nome": "Carga de Trabalho",
        "descricao": "Sobrecarga, prazos, horas extras",
        "perguntas": ["q1", "q7"],  # IDs das perguntas relacionadas
        "categoria_risco": "sobrecarga_trabalho",
        "acoes_vinculadas": ["acao_001", "acao_002", "acao_003", "acao_034"]
    },
    "equilibrio": {
        "nome": "Equilíbrio Vida-Trabalho",
        "descricao": "Balanço entre trabalho e vida pessoal",
        "perguntas": ["q2"],
        "categoria_risco": "equilibrio_vida_trabalho",
        "acoes_vinculadas": ["acao_009", "acao_039"]
    },
    "saude_mental": {
        "nome": "Saúde Mental",
        "descricao": "Esgotamento, ansiedade, sono",
        "perguntas": ["q3", "q9", "q13"],
        "categoria_risco": "estresse_ansiedade",
        "acoes_vinculadas": ["acao_008", "acao_019", "acao_032", "acao_036", "acao_038"]
    },
    "autonomia": {
        "nome": "Autonomia",
        "descricao": "Liberdade para tomar decisões",
        "perguntas": ["q4"],
        "categoria_risco": "falta_autonomia",
        "acoes_vinculadas": ["acao_020", "acao_017"]
    },
    "relacionamento": {
        "nome": "Relacionamento Interpessoal",
        "descricao": "Relação com colegas e equipe",
        "perguntas": ["q5"],
        "categoria_risco": "relacionamento_interpessoal",
        "acoes_vinculadas": ["acao_011", "acao_016", "acao_018", "acao_037"]
    },
    "reconhecimento": {
        "nome": "Reconhecimento",
        "descricao": "Feedback e valorização",
        "perguntas": ["q6", "q8"],
        "categoria_risco": "falta_reconhecimento",
        "acoes_vinculadas": ["acao_006", "acao_007", "acao_031"]
    },
    "clareza": {
        "nome": "Clareza de Papel",
        "descricao": "Clareza sobre responsabilidades",
        "perguntas": ["q10"],
        "categoria_risco": "ambiguidade_papel",
        "acoes_vinculadas": ["acao_001", "acao_020"]
    },
    "ambiente": {
        "nome": "Ambiente Físico",
        "descricao": "Condições do local de trabalho",
        "perguntas": ["q11"],
        "categoria_risco": "ambiente_inadequado",
        "acoes_vinculadas": ["acao_003", "acao_035", "acao_012"]
    },
    "comunicacao": {
        "nome": "Comunicação",
        "descricao": "Liberdade de expressão",
        "perguntas": ["q12"],
        "categoria_risco": "comunicacao_deficiente",
        "acoes_vinculadas": ["acao_006", "acao_014", "acao_037", "acao_040"]
    },
    "desenvolvimento": {
        "nome": "Desenvolvimento Profissional",
        "descricao": "Oportunidades de crescimento",
        "perguntas": ["q14"],
        "categoria_risco": "estagnacao_carreira",
        "acoes_vinculadas": ["acao_017", "acao_007"]
    },
    "lideranca": {
        "nome": "Suporte da Liderança",
        "descricao": "Apoio dos gestores",
        "perguntas": ["q15"],
        "categoria_risco": "lideranca_inadequada",
        "acoes_vinculadas": ["acao_031", "acao_006", "acao_015"]
    },
    "assedio": {
        "nome": "Assédio e Respeito",
        "descricao": "Ambiente livre de assédio",
        "perguntas": [],  # Pode ser detectado por padrões
        "categoria_risco": "assedio_moral",
        "acoes_vinculadas": ["acao_004", "acao_005", "acao_033"]
    }
}

# Perguntas que são "invertidas" (maior valor = melhor)
PERGUNTAS_INVERTIDAS = ["q2", "q4", "q5", "q6", "q8", "q10", "q11", "q12", "q14", "q15"]


# ============================================================
# FUNÇÕES DE CÁLCULO
# ============================================================

def calcular_scores_por_dimensao(respostas: List[Dict]) -> Dict:
    """
    Calcula o score médio de cada dimensão baseado nas respostas
    
    Returns: {dimensao_id: {"score": 3.5, "classificacao": "medio", "total_respostas": 10}}
    """
    dimensoes_scores = {}
    
    for dimensao_id, config in DIMENSAO_PARA_CATEGORIA.items():
        perguntas = config["perguntas"]
        if not perguntas:
            continue
            
        valores = []
        for resposta in respostas:
            answers = resposta.get("answers", {})
            for q_id in perguntas:
                if q_id in answers:
                    valor = answers[q_id]
                    # Normalizar perguntas invertidas
                    if q_id in PERGUNTAS_INVERTIDAS:
                        # Inverter: 0 vira 4, 1 vira 3, etc.
                        # Assim, valor alto = problema (consistente)
                        valor = 4 - valor
                    valores.append(valor)
        
        if valores:
            score_medio = sum(valores) / len(valores)
            # Classificar: 0-1.5 = baixo, 1.5-2.5 = medio, 2.5+ = alto
            if score_medio <= 1.5:
                classificacao = "baixo"
            elif score_medio <= 2.5:
                classificacao = "medio"
            else:
                classificacao = "alto"
            
            dimensoes_scores[dimensao_id] = {
                "nome": config["nome"],
                "score": round(score_medio, 2),
                "classificacao": classificacao,
                "total_valores": len(valores),
                "categoria_risco": config["categoria_risco"],
                "acoes_vinculadas": config["acoes_vinculadas"]
            }
    
    return dimensoes_scores


def identificar_dimensoes_criticas(dimensoes_scores: Dict, limite_critico: float = 2.0) -> List[Dict]:
    """
    Identifica as dimensões com score acima do limite crítico
    Ordena da mais crítica para a menos crítica
    """
    criticas = []
    
    for dimensao_id, dados in dimensoes_scores.items():
        if dados["score"] >= limite_critico:
            criticas.append({
                "dimensao_id": dimensao_id,
                **dados
            })
    
    # Ordenar por score (maior = mais crítico)
    criticas.sort(key=lambda x: x["score"], reverse=True)
    
    return criticas


def selecionar_acoes_assertivas(dimensoes_criticas: List[Dict], biblioteca_acoes: List[Dict], max_acoes: int = 5) -> List[Dict]:
    """
    Seleciona ações da biblioteca baseado nas dimensões críticas
    Prioriza ações que atacam múltiplas dimensões
    """
    # Contar quantas vezes cada ação aparece nas dimensões críticas
    acoes_contagem = {}
    acoes_dimensoes = {}
    
    for dim in dimensoes_criticas:
        for acao_id in dim["acoes_vinculadas"]:
            if acao_id not in acoes_contagem:
                acoes_contagem[acao_id] = 0
                acoes_dimensoes[acao_id] = []
            acoes_contagem[acao_id] += dim["score"]  # Peso pelo score da dimensão
            acoes_dimensoes[acao_id].append(dim["nome"])
    
    # Ordenar ações por relevância (peso acumulado)
    acoes_ordenadas = sorted(acoes_contagem.items(), key=lambda x: x[1], reverse=True)
    
    # Buscar detalhes das ações da biblioteca
    acoes_selecionadas = []
    for acao_id, peso in acoes_ordenadas[:max_acoes]:
        acao = next((a for a in biblioteca_acoes if a["id"] == acao_id), None)
        if acao:
            acoes_selecionadas.append({
                **acao,
                "relevancia_score": round(peso, 2),
                "dimensoes_impactadas": acoes_dimensoes[acao_id],
                "justificativa": f"Ação recomendada para tratar: {', '.join(acoes_dimensoes[acao_id])}"
            })
    
    return acoes_selecionadas


def determinar_nivel_risco_geral(dimensoes_scores: Dict) -> Dict:
    """
    Determina o nível de risco geral do setor
    """
    if not dimensoes_scores:
        return {"nivel": "baixo", "score_geral": 0, "descricao": "Sem dados suficientes"}
    
    scores = [d["score"] for d in dimensoes_scores.values()]
    score_geral = sum(scores) / len(scores)
    
    # Contar dimensões por classificação
    altas = sum(1 for d in dimensoes_scores.values() if d["classificacao"] == "alto")
    medias = sum(1 for d in dimensoes_scores.values() if d["classificacao"] == "medio")
    
    # Regras de classificação geral
    if altas >= 3 or score_geral >= 3.0:
        nivel = "alto"
        descricao = f"Risco alto - {altas} dimensões críticas identificadas"
        prazo_reavaliacao = 30
    elif altas >= 1 or medias >= 3 or score_geral >= 2.0:
        nivel = "medio"
        descricao = f"Risco moderado - {altas} dimensões altas, {medias} médias"
        prazo_reavaliacao = 60
    else:
        nivel = "baixo"
        descricao = "Ambiente saudável - manter monitoramento preventivo"
        prazo_reavaliacao = 90
    
    return {
        "nivel": nivel,
        "score_geral": round(score_geral, 2),
        "descricao": descricao,
        "prazo_reavaliacao_dias": prazo_reavaliacao,
        "dimensoes_altas": altas,
        "dimensoes_medias": medias
    }


# ============================================================
# ENDPOINTS
# ============================================================

class PlanoAcaoResponse(BaseModel):
    setor_id: str
    setor_nome: str
    risco_geral: Dict
    dimensoes_analisadas: Dict
    dimensoes_criticas: List[Dict]
    acoes_recomendadas: List[Dict]
    resumo_executivo: str
    gerado_em: str


@router.get("/gerar/{empresa_id}/{campaign_id}/{setor_id}")
async def gerar_plano_acao_setor(
    empresa_id: str,
    campaign_id: str,
    setor_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Gera plano de ação assertivo para um setor específico
    Baseado em regras de mapeamento dimensão → ação
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar respostas do setor
    respostas = await db.nr1_responses.find({
        "campaign_id": campaign_id,
        "department_id": setor_id
    }, {"_id": 0}).to_list(1000)
    
    if len(respostas) < 5:
        raise HTTPException(
            status_code=400, 
            detail=f"Mínimo de 5 respostas necessárias para gerar plano. Atual: {len(respostas)}"
        )
    
    # Buscar dados do setor
    setor = await db.nr1_departments.find_one({"id": setor_id}, {"_id": 0})
    setor_nome = setor.get("name", "Setor") if setor else "Setor"
    responsavel_setor = setor.get("responsavel") if setor else None
    
    # Buscar biblioteca de ações
    from routes.biblioteca_acoes import BIBLIOTECA_ACOES
    
    # 1. Calcular scores por dimensão
    dimensoes_scores = calcular_scores_por_dimensao(respostas)
    
    # 2. Identificar dimensões críticas
    dimensoes_criticas = identificar_dimensoes_criticas(dimensoes_scores)
    
    # 3. Determinar risco geral
    risco_geral = determinar_nivel_risco_geral(dimensoes_scores)
    
    # 4. Selecionar ações assertivas
    max_acoes = 5 if risco_geral["nivel"] == "alto" else (4 if risco_geral["nivel"] == "medio" else 2)
    acoes = selecionar_acoes_assertivas(dimensoes_criticas, BIBLIOTECA_ACOES, max_acoes)
    
    # 5. Gerar resumo executivo
    if dimensoes_criticas:
        dims_texto = ", ".join([d["nome"] for d in dimensoes_criticas[:3]])
        resumo = f"Análise identificou {len(dimensoes_criticas)} dimensões críticas: {dims_texto}. "
        resumo += f"Recomendadas {len(acoes)} ações prioritárias com prazo de reavaliação em {risco_geral['prazo_reavaliacao_dias']} dias."
    else:
        resumo = "Setor apresenta indicadores saudáveis. Manter práticas atuais e monitoramento preventivo."
    
    return {
        "setor_id": setor_id,
        "setor_nome": setor_nome,
        "total_respostas": len(respostas),
        "risco_geral": risco_geral,
        "dimensoes_analisadas": dimensoes_scores,
        "dimensoes_criticas": dimensoes_criticas,
        "acoes_recomendadas": acoes,
        "responsavel_setor": responsavel_setor,
        "resumo_executivo": resumo,
        "gerado_em": datetime.now(timezone.utc).isoformat()
    }


@router.get("/gerar-completo/{empresa_id}/{campaign_id}")
async def gerar_planos_todos_setores(
    empresa_id: str,
    campaign_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Gera planos de ação para TODOS os setores de uma campanha
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar todos os setores que têm respostas
    pipeline = [
        {"$match": {"campaign_id": campaign_id}},
        {"$group": {"_id": "$department_id", "count": {"$sum": 1}}},
        {"$match": {"count": {"$gte": 5}}}  # Mínimo 5 respostas
    ]
    setores_com_respostas = await db.nr1_responses.aggregate(pipeline).to_list(100)
    
    from routes.biblioteca_acoes import BIBLIOTECA_ACOES
    
    planos = []
    for setor_info in setores_com_respostas:
        setor_id = setor_info["_id"]
        
        # Buscar respostas
        respostas = await db.nr1_responses.find({
            "campaign_id": campaign_id,
            "department_id": setor_id
        }, {"_id": 0}).to_list(1000)
        
        # Buscar nome do setor
        setor = await db.nr1_departments.find_one({"id": setor_id}, {"_id": 0})
        setor_nome = setor.get("name", "Setor") if setor else "Setor"
        
        # Calcular
        dimensoes_scores = calcular_scores_por_dimensao(respostas)
        dimensoes_criticas = identificar_dimensoes_criticas(dimensoes_scores)
        risco_geral = determinar_nivel_risco_geral(dimensoes_scores)
        
        max_acoes = 5 if risco_geral["nivel"] == "alto" else (4 if risco_geral["nivel"] == "medio" else 2)
        acoes = selecionar_acoes_assertivas(dimensoes_criticas, BIBLIOTECA_ACOES, max_acoes)
        
        planos.append({
            "setor_id": setor_id,
            "setor_nome": setor_nome,
            "total_respostas": len(respostas),
            "risco_geral": risco_geral,
            "dimensoes_criticas": dimensoes_criticas,
            "acoes_recomendadas": acoes
        })
    
    # Ordenar por risco (alto primeiro)
    ordem_risco = {"alto": 0, "medio": 1, "baixo": 2}
    planos.sort(key=lambda x: ordem_risco.get(x["risco_geral"]["nivel"], 2))
    
    return {
        "empresa_id": empresa_id,
        "campaign_id": campaign_id,
        "total_setores_analisados": len(planos),
        "planos_por_setor": planos,
        "gerado_em": datetime.now(timezone.utc).isoformat()
    }


@router.get("/dimensoes-mapeamento")
async def get_dimensoes_mapeamento():
    """
    Retorna o mapeamento completo de dimensões para ações
    Útil para documentação e auditoria
    """
    return {
        "mapeamento": DIMENSAO_PARA_CATEGORIA,
        "perguntas_invertidas": PERGUNTAS_INVERTIDAS,
        "descricao": "Mapeamento usado para vincular respostas a ações específicas"
    }


# ============================================================
# CRIAÇÃO DE DOCUMENTO E FLUXO DE ASSINATURA
# ============================================================

class DocumentoPlanoAcao(BaseModel):
    empresa_id: str
    campaign_id: str
    setor_id: str
    setor_nome: str
    risco_geral: Dict
    dimensoes_criticas: List[Dict]
    acoes_recomendadas: List[Dict]
    responsavel_setor: Optional[Dict] = None
    responsavel_acao: Optional[Dict] = None
    total_respostas: int
    prazo_execucao_dias: int = 30


@router.post("/criar-documento")
async def criar_documento_plano_acao(
    data: DocumentoPlanoAcao,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Cria documento de plano de ação e envia para o responsável do setor assinar
    
    Fluxo:
    1. Cria documento no banco
    2. Envia para a conta do responsável no Portal do Colaborador
    3. Envia email notificando o responsável
    4. Responsável tem 10 dias para assinar
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar dados do setor para pegar responsável
    setor = await db.nr1_departments.find_one({"id": data.setor_id}, {"_id": 0})
    responsavel_setor = setor.get("responsavel") if setor else None
    
    if not responsavel_setor or not responsavel_setor.get("nome"):
        raise HTTPException(
            status_code=400, 
            detail="O setor não tem um responsável cadastrado. Configure o responsável nas configurações da empresa."
        )
    
    # Buscar campanha para pegar nome
    campanha = await db.nr1_campaigns.find_one({"id": data.campaign_id}, {"_id": 0})
    campanha_nome = campanha.get("name", "Campanha NR-1") if campanha else "Campanha NR-1"
    
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": data.empresa_id}, {"_id": 0})
    empresa_nome = empresa.get("name") or empresa.get("razao_social") or "Empresa"
    
    now = datetime.now(timezone.utc)
    prazo_assinatura = now + timedelta(days=10)
    
    documento_id = str(uuid.uuid4())
    
    # Criar documento principal
    documento = {
        "id": documento_id,
        "tipo": "plano_acao",
        "empresa_id": data.empresa_id,
        "empresa_nome": empresa_nome,
        "campaign_id": data.campaign_id,
        "campanha_nome": campanha_nome,
        "setor_id": data.setor_id,
        "setor_nome": data.setor_nome,
        "risco_geral": data.risco_geral,
        "dimensoes_criticas": data.dimensoes_criticas,
        "acoes_recomendadas": data.acoes_recomendadas,
        "total_respostas": data.total_respostas,
        "prazo_execucao_dias": data.prazo_execucao_dias,
        
        # Responsáveis
        "responsavel_setor": responsavel_setor,
        "responsavel_acao": data.responsavel_acao,
        "responsavel_email": responsavel_setor.get("email", "").lower() if responsavel_setor.get("email") else None,
        "responsavel_cpf": responsavel_setor.get("cpf", "").replace(".", "").replace("-", "") if responsavel_setor.get("cpf") else None,
        
        # Status e prazos (etapa usado para fluxo, status para estado)
        "etapa": "aguardando_responsavel",  # aguardando_responsavel, aguardando_colaboradores, concluido
        "status": "aguardando_responsavel",  # aguardando_responsavel, assinado_responsavel, enviado_colaboradores, concluido
        "prazo_responsavel": prazo_assinatura.isoformat(),
        "prazo_assinatura": prazo_assinatura.isoformat(),
        "assinatura_responsavel": None,
        
        # Metadados
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    
    await db.documentos_plano_acao.insert_one(documento)
    
    # Buscar colaborador responsável no portal
    colaborador_responsavel = None
    if responsavel_setor.get("email"):
        colaborador_responsavel = await db.portal_colaboradores.find_one({
            "email": responsavel_setor["email"],
            "empresa_id": data.empresa_id
        }, {"_id": 0})
    
    if not colaborador_responsavel and responsavel_setor.get("colaborador_id"):
        colaborador_responsavel = await db.portal_colaboradores.find_one({
            "colaborador_id": responsavel_setor["colaborador_id"]
        }, {"_id": 0})
    
    # Criar notificação/documento pendente para o responsável
    notificacao_id = str(uuid.uuid4())
    notificacao = {
        "id": notificacao_id,
        "tipo": "documento_para_assinar",
        "documento_tipo": "plano_acao",
        "documento_id": documento_id,
        "titulo": f"Plano de Ação - {data.setor_nome}",
        "descricao": f"Você tem um plano de ação do setor {data.setor_nome} para assinar como responsável.",
        "empresa_id": data.empresa_id,
        "destinatario_email": responsavel_setor.get("email"),
        "destinatario_nome": responsavel_setor.get("nome"),
        "destinatario_colaborador_id": responsavel_setor.get("colaborador_id"),
        "prazo": prazo_assinatura.isoformat(),
        "dias_restantes": 10,
        "status": "pendente",
        "created_at": now.isoformat()
    }
    
    await db.portal_notificacoes.insert_one(notificacao)
    
    # Simular envio de email (LOG por enquanto)
    email_log = {
        "id": str(uuid.uuid4()),
        "tipo": "documento_plano_acao",
        "destinatario": responsavel_setor.get("email"),
        "destinatario_nome": responsavel_setor.get("nome"),
        "assunto": f"NR-1 Social - Documento para assinar: Plano de Ação {data.setor_nome}",
        "mensagem": f"""
Olá {responsavel_setor.get('nome')},

Você tem um novo documento para assinar no Portal do Colaborador.

DOCUMENTO: Plano de Ação - {data.setor_nome}
EMPRESA: {empresa_nome}
CAMPANHA: {campanha_nome}
PRAZO: 10 dias ({prazo_assinatura.strftime('%d/%m/%Y')})

Acesse o Portal do Colaborador para visualizar e assinar o documento:
[LINK DO PORTAL]

Atenciosamente,
Equipe NR-1 Social
        """,
        "status": "simulado",  # Em produção: enviado
        "created_at": now.isoformat()
    }
    
    await db.email_logs.insert_one(email_log)
    
    # Log da ação
    print(f"[EMAIL SIMULADO] Enviado para {responsavel_setor.get('email')}: Plano de Ação {data.setor_nome}")
    
    # Registrar na Trilha de Evidências
    try:
        await log_action_plan_generated(
            db=db,
            campaign_id=data.campaign_id,
            empresa_id=data.empresa_id,
            setor_id=data.setor_id,
            setor_nome=data.setor_nome,
            risk_level=data.risco_geral.get("nivel", "medio") if data.risco_geral else "medio"
        )
        
        await log_document_sent_to_responsible(
            db=db,
            campaign_id=data.campaign_id,
            empresa_id=data.empresa_id,
            setor_id=data.setor_id,
            setor_nome=data.setor_nome,
            responsible_name=responsavel_setor.get("nome"),
            responsible_email=responsavel_setor.get("email"),
            document_id=documento_id
        )
    except Exception as e:
        print(f"[TRILHA] Erro ao registrar evento: {e}")
    
    return {
        "success": True,
        "documento_id": documento_id,
        "notificacao_id": notificacao_id,
        "responsavel": responsavel_setor.get("nome"),
        "prazo_assinatura": prazo_assinatura.isoformat(),
        "message": f"Documento enviado para {responsavel_setor.get('nome')} assinar. Prazo: 10 dias."
    }


@router.get("/documentos/{empresa_id}")
async def listar_documentos_plano_acao(
    empresa_id: str,
    status: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista documentos de plano de ação de uma empresa"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    filtro = {"empresa_id": empresa_id}
    if status:
        filtro["status"] = status
    
    documentos = await db.documentos_plano_acao.find(
        filtro, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Calcular dias restantes para cada documento
    now = datetime.now(timezone.utc)
    for doc in documentos:
        if doc.get("prazo_assinatura"):
            prazo = datetime.fromisoformat(doc["prazo_assinatura"].replace('Z', '+00:00'))
            dias_restantes = (prazo - now).days
            doc["dias_restantes"] = max(0, dias_restantes)
            doc["expirado"] = dias_restantes < 0
    
    return documentos


@router.post("/documentos/{documento_id}/assinar-responsavel")
async def assinar_como_responsavel(
    documento_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Responsável assina o documento confirmando que as ações foram executadas
    Após assinar, o documento é enviado para todos os colaboradores do setor
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    documento = await db.documentos_plano_acao.find_one({"id": documento_id}, {"_id": 0})
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    if documento.get("status") != "aguardando_responsavel" and documento.get("etapa") != "aguardando_responsavel":
        raise HTTPException(status_code=400, detail="Documento já foi assinado ou não está aguardando assinatura")
    
    now = datetime.now(timezone.utc)
    
    # Registrar assinatura do responsável
    assinatura = {
        "nome": documento["responsavel_setor"]["nome"],
        "cpf": documento["responsavel_setor"].get("cpf"),
        "data": now.isoformat(),
        "hora": now.strftime("%H:%M:%S"),
        "confirmacao": "Confirmo que as ações descritas neste plano foram executadas"
    }
    
    # Atualizar documento - etapa vai para aguardando_colaboradores
    await db.documentos_plano_acao.update_one(
        {"id": documento_id},
        {"$set": {
            "status": "assinado_responsavel",
            "etapa": "aguardando_colaboradores",
            "assinatura_responsavel": assinatura,
            "updated_at": now.isoformat()
        }}
    )
    
    # Agora enviar para todos os colaboradores do setor
    # Buscar primeiro na collection portal_colaboradores
    colaboradores = await db.portal_colaboradores.find({
        "empresa_id": documento["empresa_id"],
        "$or": [
            {"setor_id": documento["setor_id"]},
            {"department_id": documento["setor_id"]}
        ]
    }, {"_id": 0}).to_list(500)
    
    # Se não encontrou, buscar na collection employees
    if not colaboradores:
        colaboradores = await db.employees.find({
            "empresa_id": documento["empresa_id"],
            "$or": [
                {"setor_id": documento["setor_id"]},
                {"department_id": documento["setor_id"]}
            ]
        }, {"_id": 0}).to_list(500)
    
    documentos_enviados = 0
    prazo_colaboradores = now + timedelta(days=10)
    
    for colab in colaboradores:
        # Criar documento individual para cada colaborador
        doc_colaborador_id = str(uuid.uuid4())
        doc_colaborador = {
            "id": doc_colaborador_id,
            "documento_id": documento_id,  # Referência ao documento principal
            "documento_pai_id": documento_id,
            "tipo": "plano_acao_colaborador",
            "empresa_id": documento["empresa_id"],
            "campaign_id": documento["campaign_id"],
            "setor_id": documento["setor_id"],
            "setor_nome": documento["setor_nome"],
            
            # Dados do colaborador
            "colaborador_id": colab.get("id"),
            "colaborador_nome": colab.get("name") or colab.get("nome"),
            "colaborador_email": colab.get("email"),
            "colaborador_setor": documento["setor_nome"],
            "colaborador_cargo": colab.get("cargo") or colab.get("role_name", "Colaborador"),
            
            # Conteúdo do plano
            "acoes_recomendadas": documento["acoes_recomendadas"],
            "risco_geral": documento["risco_geral"],
            
            # Assinatura do responsável (já preenchida)
            "assinatura_responsavel": assinatura,
            
            # Assinatura do colaborador (a ser preenchida)
            "assinatura_colaborador": None,
            "participou": None,  # True/False
            "observacao": None,
            
            # Status e prazos
            "status": "pendente",  # pendente, assinado, expirado
            "prazo_assinatura": prazo_colaboradores.isoformat(),
            "created_at": now.isoformat()
        }
        
        await db.documentos_plano_acao_colaboradores.insert_one(doc_colaborador)
        
        # Criar notificação para o colaborador
        notif = {
            "id": str(uuid.uuid4()),
            "tipo": "documento_para_assinar",
            "documento_tipo": "plano_acao_colaborador",
            "documento_id": doc_colaborador_id,
            "titulo": f"Plano de Ação - {documento['setor_nome']}",
            "descricao": "Confirme sua participação nas ações realizadas no seu setor.",
            "empresa_id": documento["empresa_id"],
            "destinatario_colaborador_id": colab.get("id"),
            "destinatario_email": colab.get("email"),
            "destinatario_nome": colab.get("name") or colab.get("nome"),
            "prazo": prazo_colaboradores.isoformat(),
            "dias_restantes": 10,
            "status": "pendente",
            "created_at": now.isoformat()
        }
        await db.portal_notificacoes.insert_one(notif)
        
        # Log de email simulado
        print(f"[EMAIL SIMULADO] Enviado para {colab.get('email')}: Plano de Ação para confirmar participação")
        
        documentos_enviados += 1
    
    # Atualizar status do documento pai
    await db.documentos_plano_acao.update_one(
        {"id": documento_id},
        {"$set": {
            "status": "enviado_colaboradores",
            "total_colaboradores_enviados": documentos_enviados,
            "updated_at": now.isoformat()
        }}
    )
    
    # Registrar na Trilha de Evidências
    try:
        await log_responsible_signed(
            db=db,
            campaign_id=documento.get("campaign_id"),
            empresa_id=documento.get("empresa_id"),
            setor_id=documento.get("setor_id"),
            setor_nome=documento.get("setor_nome"),
            responsible_name=assinatura.get("nome"),
            document_id=documento_id
        )
        
        await log_document_sent_to_collaborators(
            db=db,
            campaign_id=documento.get("campaign_id"),
            empresa_id=documento.get("empresa_id"),
            setor_id=documento.get("setor_id"),
            setor_nome=documento.get("setor_nome"),
            collaborator_count=documentos_enviados,
            document_id=documento_id
        )
    except Exception as e:
        print(f"[TRILHA] Erro ao registrar evento: {e}")
    
    return {
        "success": True,
        "message": f"Documento assinado e enviado para {documentos_enviados} colaboradores",
        "documentos_enviados": documentos_enviados,
        "prazo_colaboradores": prazo_colaboradores.isoformat()
    }


class AssinaturaColaboradorRequest(BaseModel):
    participou: bool
    observacao: Optional[str] = None

@router.post("/documentos/{documento_id}/assinar-colaborador")
async def assinar_como_colaborador(
    documento_id: str,
    data: AssinaturaColaboradorRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Colaborador confirma se participou ou não das ações
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    documento = await db.documentos_plano_acao_colaboradores.find_one({"id": documento_id}, {"_id": 0})
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    if documento.get("status") not in ["aguardando_colaborador", "pendente"]:
        raise HTTPException(status_code=400, detail="Documento já foi assinado")
    
    now = datetime.now(timezone.utc)
    participou = data.participou
    observacao = data.observacao
    
    # Registrar assinatura do colaborador
    assinatura = {
        "nome": documento["colaborador_nome"],
        "setor": documento["colaborador_setor"],
        "cargo": documento["colaborador_cargo"],
        "participou": participou,
        "resposta": "SIM - Participei das ações descritas" if participou else "NÃO - Não participei das ações",
        "observacao": observacao,
        "data": now.isoformat(),
        "hora": now.strftime("%H:%M:%S")
    }
    
    # Atualizar documento
    await db.documentos_plano_acao_colaboradores.update_one(
        {"id": documento_id},
        {"$set": {
            "status": "assinado",
            "assinatura_colaborador": assinatura,
            "participou": participou,
            "observacao": observacao,
            "assinado_em": now.isoformat()
        }}
    )
    
    # Mover para documentos em trânsito
    doc_transito = {
        "id": str(uuid.uuid4()),
        "documento_origem_id": documento_id,
        "documento_pai_id": documento.get("documento_pai_id"),
        "tipo": "plano_acao_assinado",
        "empresa_id": documento["empresa_id"],
        "campaign_id": documento["campaign_id"],
        "setor_id": documento["setor_id"],
        "setor_nome": documento["setor_nome"],
        "colaborador_nome": documento["colaborador_nome"],
        "colaborador_cargo": documento["colaborador_cargo"],
        "participou": participou,
        "status": "em_transito",  # em_transito, arquivado
        "assinatura_responsavel": documento["assinatura_responsavel"],
        "assinatura_colaborador": assinatura,
        "created_at": now.isoformat()
    }
    
    await db.documentos_em_transito.insert_one(doc_transito)
    
    # Registrar na Trilha de Evidências
    try:
        await log_collaborator_confirmed(
            db=db,
            campaign_id=documento.get("campaign_id"),
            empresa_id=documento.get("empresa_id"),
            setor_id=documento.get("setor_id"),
            setor_nome=documento.get("setor_nome"),
            collaborator_name=documento.get("colaborador_nome"),
            participated=participou,
            document_id=documento_id
        )
    except Exception as e:
        print(f"[TRILHA] Erro ao registrar evento: {e}")
    
    return {
        "success": True,
        "message": "Documento assinado com sucesso",
        "participou": participou
    }



@router.get("/documentos/hierarquico/{empresa_id}")
async def listar_documentos_hierarquico(
    empresa_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Lista documentos em trânsito de forma hierárquica
    Campanha → Setor → Documentos
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    now = datetime.now(timezone.utc)
    
    # Buscar todos os documentos de plano de ação da empresa
    documentos = await db.documentos_plano_acao.find(
        {"empresa_id": empresa_id},
        {"_id": 0}
    ).to_list(500)
    
    # Organizar por campanha e setor
    campanhas_map = {}
    
    for doc in documentos:
        campaign_id = doc.get("campaign_id", "sem_campanha")
        campanha_nome = doc.get("campanha_nome", "Campanha")
        setor_id = doc.get("setor_id", "sem_setor")
        setor_nome = doc.get("setor_nome", "Setor")
        
        # Criar campanha se não existe
        if campaign_id not in campanhas_map:
            campanhas_map[campaign_id] = {
                "id": campaign_id,
                "nome": campanha_nome,
                "created_at": doc.get("created_at"),
                "setores": {}
            }
        
        # Criar setor se não existe
        if setor_id not in campanhas_map[campaign_id]["setores"]:
            campanhas_map[campaign_id]["setores"][setor_id] = {
                "id": setor_id,
                "nome": setor_nome,
                "documentos": []
            }
        
        # Calcular dias restantes
        dias_restantes = None
        if doc.get("prazo_responsavel") or doc.get("prazo_assinatura"):
            prazo_str = doc.get("prazo_responsavel") or doc.get("prazo_assinatura")
            try:
                prazo = datetime.fromisoformat(prazo_str.replace('Z', '+00:00'))
                dias_restantes = (prazo - now).days
            except Exception:
                pass
        
        # Buscar contagem de colaboradores que assinaram
        total_colaboradores = 0
        assinados_colaboradores = 0
        
        if doc.get("etapa") == "aguardando_colaboradores":
            docs_colaboradores = await db.documentos_plano_acao_colaboradores.find(
                {"documento_id": doc["id"]},
                {"_id": 0, "status": 1, "participou": 1, "colaborador_nome": 1}
            ).to_list(500)
            
            total_colaboradores = len(docs_colaboradores)
            assinados_colaboradores = len([d for d in docs_colaboradores if d.get("status") == "assinado"])
        
        # Adicionar documento ao setor
        campanhas_map[campaign_id]["setores"][setor_id]["documentos"].append({
            "id": doc.get("id"),
            "titulo": doc.get("titulo", f"Plano de Ação - {setor_nome}"),
            "etapa": doc.get("etapa", doc.get("status")),
            "status": doc.get("status"),
            "risco_geral": doc.get("risco_geral"),
            "acoes_recomendadas": doc.get("acoes_recomendadas", []),
            "responsavel_setor": doc.get("responsavel_setor"),
            "assinatura_responsavel": doc.get("assinatura_responsavel"),
            "prazo_assinatura": doc.get("prazo_responsavel") or doc.get("prazo_assinatura"),
            "dias_restantes": dias_restantes,
            "expirado": dias_restantes is not None and dias_restantes < 0,
            "total_colaboradores": total_colaboradores,
            "assinados_colaboradores": assinados_colaboradores,
            "created_at": doc.get("created_at")
        })
    
    # Converter para lista
    campanhas_lista = []
    for camp_id, camp_data in campanhas_map.items():
        setores_lista = []
        for setor_id, setor_data in camp_data["setores"].items():
            setores_lista.append(setor_data)
        
        campanhas_lista.append({
            "id": camp_data["id"],
            "nome": camp_data["nome"],
            "created_at": camp_data["created_at"],
            "setores": setores_lista
        })
    
    # Ordenar por data
    campanhas_lista.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    return {"campanhas": campanhas_lista}


@router.post("/documentos/{documento_id}/arquivar")
async def arquivar_documento(
    documento_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Arquiva um documento concluído na biblioteca de evidências
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    documento = await db.documentos_plano_acao.find_one({"id": documento_id}, {"_id": 0})
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    now = datetime.now(timezone.utc)
    
    # Buscar todos os documentos de colaboradores
    docs_colaboradores = await db.documentos_plano_acao_colaboradores.find(
        {"documento_id": documento_id},
        {"_id": 0}
    ).to_list(500)
    
    # Criar registro na biblioteca de evidências
    evidencia = {
        "id": str(uuid.uuid4()),
        "tipo": "plano_acao_arquivado",
        "empresa_id": documento["empresa_id"],
        "campaign_id": documento["campaign_id"],
        "setor_id": documento["setor_id"],
        "setor_nome": documento["setor_nome"],
        "campanha_nome": documento.get("campanha_nome"),
        "titulo": documento.get("titulo", f"Plano de Ação - {documento['setor_nome']}"),
        "documento_original": documento,
        "assinaturas_colaboradores": docs_colaboradores,
        "total_colaboradores": len(docs_colaboradores),
        "confirmaram_participacao": len([d for d in docs_colaboradores if d.get("participou") is True]),
        "nao_confirmaram": len([d for d in docs_colaboradores if d.get("participou") is False]),
        "pendentes_expirados": len([d for d in docs_colaboradores if d.get("status") not in ["assinado"]]),
        "arquivado_em": now.isoformat(),
        "created_at": documento.get("created_at")
    }
    
    await db.biblioteca_evidencias.insert_one(evidencia)
    
    # Atualizar status do documento
    await db.documentos_plano_acao.update_one(
        {"id": documento_id},
        {"$set": {
            "etapa": "arquivado",
            "status": "arquivado",
            "arquivado_em": now.isoformat()
        }}
    )
    
    # Registrar na Trilha de Evidências
    try:
        await log_document_archived(
            db=db,
            campaign_id=documento.get("campaign_id"),
            empresa_id=documento.get("empresa_id"),
            setor_id=documento.get("setor_id"),
            setor_nome=documento.get("setor_nome"),
            document_id=documento_id,
            archive_id=evidencia["id"]
        )
    except Exception as e:
        print(f"[TRILHA] Erro ao registrar evento: {e}")
    
    return {
        "success": True,
        "message": "Documento arquivado na biblioteca de evidências",
        "evidencia_id": evidencia["id"]
    }


@router.post("/documentos/{documento_id}/reenviar-notificacao")
async def reenviar_notificacao(
    documento_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Reenvia notificação para pendentes
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    documento = await db.documentos_plano_acao.find_one({"id": documento_id}, {"_id": 0})
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    notificacoes_enviadas = 0
    
    if documento.get("etapa") == "aguardando_responsavel":
        # Reenviar para responsável
        responsavel = documento.get("responsavel_setor", {})
        print(f"[EMAIL SIMULADO] Reenviado para {responsavel.get('email')}: Lembrete - Plano de Ação aguardando assinatura")
        notificacoes_enviadas = 1
        
    elif documento.get("etapa") == "aguardando_colaboradores":
        # Reenviar para colaboradores pendentes
        docs_pendentes = await db.documentos_plano_acao_colaboradores.find(
            {"documento_id": documento_id, "status": "pendente"},
            {"_id": 0}
        ).to_list(500)
        
        for doc_colab in docs_pendentes:
            print(f"[EMAIL SIMULADO] Reenviado para {doc_colab.get('colaborador_email')}: Lembrete - Confirme sua participação")
            notificacoes_enviadas += 1
    
    return {
        "success": True,
        "message": f"Notificações reenviadas: {notificacoes_enviadas}",
        "total": notificacoes_enviadas
    }

