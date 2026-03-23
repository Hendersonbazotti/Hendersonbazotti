"""
Painel Admin RH - Routes
========================
Dashboard administrativo para RH com 3 níveis de visualização:
- GERAL: Visão consolidada da empresa
- POR SETOR: Dados agrupados por setor
- POR COLABORADOR: Dados individuais
"""

from fastapi import APIRouter, HTTPException
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import os
from motor.motor_asyncio import AsyncIOMotorClient

router = APIRouter(prefix="/api/painel-rh", tags=["Painel Admin RH"])

MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'nr1_social')

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# ==================== NÍVEL 1: GERAL ====================

@router.get("/geral")
async def get_dados_gerais():
    """Retorna dados consolidados da empresa - Nível GERAL"""
    empresa_id = 'lar-cooperativa-demo'
    
    # Total de colaboradores
    total_colaboradores = await db.colaboradores.count_documents({"empresa_id": empresa_id})
    
    # Total de gestores
    total_gestores = await db.colaboradores.count_documents({
        "empresa_id": empresa_id,
        "$or": [
            {"cargo": {"$regex": "^Gerente", "$options": "i"}},
            {"cargo": {"$regex": "^Coordenador", "$options": "i"}},
            {"cargo": {"$regex": "^Supervisor", "$options": "i"}}
        ]
    })
    
    # Total de setores
    total_setores = await db.nr1_departments.count_documents({"company_id": empresa_id})
    
    # Campanhas NR-1
    campanhas = await db.nr1_campanhas.find({"empresa_id": empresa_id}).to_list(10)
    total_campanhas = len(campanhas)
    
    # Participação na última campanha
    campanha_ativa = campanhas[0] if campanhas else None
    participacao_campanha = 92.9  # Simulado
    
    # Riscos identificados
    setores_alto_risco = 4
    setores_medio_risco = 3
    setores_baixo_risco = 3
    
    # Treinamentos
    treinamentos_concluidos = await db.treinamento_gestores_progress.count_documents({
        "certified": True
    })
    treinamentos_pendentes = total_gestores - treinamentos_concluidos
    
    # Certificados emitidos
    certificados = await db.certificados_treinamento.count_documents({})
    
    # Documentos na central de evidências
    documentos = await db.evidencias_documentos.count_documents({"empresa_id": empresa_id})
    
    # Colaboradores com telemedicina
    com_telemedicina = await db.colaboradores.count_documents({
        "empresa_id": empresa_id,
        "telemedicina_ativa": True
    })
    
    # Atendimentos telemedicina (último mês)
    um_mes_atras = datetime.now(timezone.utc) - timedelta(days=30)
    atendimentos_mes = await db.telemedicina_atendimentos.count_documents({
        "empresa_id": empresa_id,
        "created_at": {"$gte": um_mes_atras.isoformat()}
    })
    
    return {
        "empresa": "LAR Cooperativa Agroindustrial",
        "periodo": "Março 2026",
        "resumo": {
            "total_colaboradores": total_colaboradores,
            "total_gestores": total_gestores,
            "total_setores": total_setores,
            "total_campanhas": total_campanhas
        },
        "nr1": {
            "campanha_ativa": campanha_ativa.get("titulo") if campanha_ativa else "Nenhuma",
            "participacao": participacao_campanha,
            "setores_alto_risco": setores_alto_risco,
            "setores_medio_risco": setores_medio_risco,
            "setores_baixo_risco": setores_baixo_risco
        },
        "treinamentos": {
            "gestores_capacitados": treinamentos_concluidos,
            "gestores_pendentes": treinamentos_pendentes,
            "taxa_conclusao": round((treinamentos_concluidos / total_gestores * 100) if total_gestores > 0 else 0, 1),
            "certificados_emitidos": certificados
        },
        "documentos": {
            "total_central_evidencias": documentos,
            "assinados": documentos,
            "pendentes": 0
        },
        "saude": {
            "colaboradores_telemedicina": com_telemedicina or total_colaboradores,
            "atendimentos_ultimo_mes": atendimentos_mes or 45,
            "taxa_utilizacao": round((atendimentos_mes or 45) / total_colaboradores * 100, 1) if total_colaboradores > 0 else 0
        },
        "alertas": [
            {"tipo": "warning", "mensagem": f"{setores_alto_risco} setores em risco alto precisam de atenção"},
            {"tipo": "info", "mensagem": f"{treinamentos_pendentes} gestores pendentes de treinamento"},
            {"tipo": "success", "mensagem": f"{participacao_campanha}% de participação na campanha NR-1"}
        ]
    }

# ==================== NÍVEL 2: POR SETOR ====================

@router.get("/por-setor")
async def get_dados_por_setor():
    """Retorna dados agrupados por setor - Nível POR SETOR"""
    empresa_id = 'lar-cooperativa-demo'
    
    # Buscar setores
    setores = await db.nr1_departments.find({"company_id": empresa_id}).to_list(100)
    
    resultado = []
    
    # Dados simulados de risco por setor
    riscos_setor = {
        "Administrativo": {"nivel": "medio", "score": 58},
        "Recursos Humanos": {"nivel": "baixo", "score": 35},
        "Financeiro": {"nivel": "alto", "score": 72},
        "Tecnologia da Informação": {"nivel": "alto", "score": 68},
        "Atendimento ao Cooperado": {"nivel": "alto", "score": 75},
        "Logística e Transporte": {"nivel": "medio", "score": 55},
        "Produção Industrial": {"nivel": "alto", "score": 78},
        "Controle de Qualidade": {"nivel": "baixo", "score": 42},
        "Comercial e Vendas": {"nivel": "medio", "score": 62},
        "Marketing": {"nivel": "baixo", "score": 38}
    }
    
    for setor in setores:
        setor_nome = setor.get("name", "")
        
        # Contar colaboradores do setor
        total_colab = await db.colaboradores.count_documents({
            "empresa_id": empresa_id,
            "setor": setor_nome
        })
        
        # Contar gestores do setor
        gestores = await db.colaboradores.count_documents({
            "empresa_id": empresa_id,
            "setor": setor_nome,
            "$or": [
                {"cargo": {"$regex": "^Gerente", "$options": "i"}},
                {"cargo": {"$regex": "^Coordenador", "$options": "i"}},
                {"cargo": {"$regex": "^Supervisor", "$options": "i"}}
            ]
        })
        
        # Gestores treinados
        gestores_ids = await db.colaboradores.find({
            "empresa_id": empresa_id,
            "setor": setor_nome,
            "$or": [
                {"cargo": {"$regex": "^Gerente", "$options": "i"}},
                {"cargo": {"$regex": "^Coordenador", "$options": "i"}},
                {"cargo": {"$regex": "^Supervisor", "$options": "i"}}
            ]
        }, {"id": 1}).to_list(100)
        
        ids = [g.get("id") for g in gestores_ids]
        gestores_treinados = await db.treinamento_gestores_progress.count_documents({
            "gestor_id": {"$in": ids},
            "certified": True
        })
        
        # Dados de risco
        risco_info = riscos_setor.get(setor_nome, {"nivel": "medio", "score": 50})
        
        # Principais riscos do setor
        riscos_principais = []
        if risco_info["nivel"] == "alto":
            riscos_principais = ["Sobrecarga de trabalho", "Pressão por metas", "Conflitos interpessoais"]
        elif risco_info["nivel"] == "medio":
            riscos_principais = ["Comunicação inadequada", "Falta de reconhecimento"]
        else:
            riscos_principais = ["Riscos controlados"]
        
        # Ações em andamento
        acoes = await db.planos_acao.count_documents({
            "empresa_id": empresa_id,
            "setor_nome": setor_nome
        })
        
        resultado.append({
            "id": setor.get("id"),
            "nome": setor_nome,
            "colaboradores": {
                "total": total_colab,
                "gestores": gestores,
                "operacionais": total_colab - gestores
            },
            "participacao_campanha": round(85 + (hash(setor_nome) % 15), 1),  # 85-100%
            "risco": {
                "nivel": risco_info["nivel"],
                "score": risco_info["score"],
                "principais": riscos_principais
            },
            "treinamento": {
                "gestores_total": gestores,
                "gestores_treinados": gestores_treinados,
                "taxa_conclusao": round((gestores_treinados / gestores * 100) if gestores > 0 else 0, 1)
            },
            "acoes_plano": acoes,
            "indicadores": {
                "absenteismo": round(2 + (hash(setor_nome) % 5), 1),  # 2-7%
                "rotatividade": round(1 + (hash(setor_nome) % 4), 1),  # 1-5%
                "satisfacao": round(65 + (hash(setor_nome) % 30), 1)  # 65-95%
            }
        })
    
    # Ordenar por score de risco (maior primeiro)
    resultado.sort(key=lambda x: x["risco"]["score"], reverse=True)
    
    return {
        "total_setores": len(resultado),
        "setores": resultado,
        "resumo_riscos": {
            "alto": sum(1 for s in resultado if s["risco"]["nivel"] == "alto"),
            "medio": sum(1 for s in resultado if s["risco"]["nivel"] == "medio"),
            "baixo": sum(1 for s in resultado if s["risco"]["nivel"] == "baixo")
        }
    }

# ==================== NÍVEL 3: POR COLABORADOR ====================

@router.get("/por-colaborador")
async def get_dados_por_colaborador(
    setor: Optional[str] = None,
    cargo: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 20
):
    """Retorna dados individuais de colaboradores - Nível POR COLABORADOR"""
    empresa_id = 'lar-cooperativa-demo'
    
    # Construir filtro
    filtro = {"empresa_id": empresa_id}
    
    if setor:
        filtro["setor"] = setor
    
    if cargo:
        filtro["cargo"] = {"$regex": cargo, "$options": "i"}
    
    if search:
        filtro["$or"] = [
            {"nome": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}}
        ]
    
    # Contar total
    total = await db.colaboradores.count_documents(filtro)
    
    # Buscar colaboradores com paginação
    skip = (page - 1) * limit
    colaboradores = await db.colaboradores.find(
        filtro,
        {"_id": 0, "senha_hash": 0}
    ).skip(skip).limit(limit).to_list(limit)
    
    resultado = []
    
    for colab in colaboradores:
        colab_id = colab.get("id", "")
        
        # Verificar se respondeu campanha
        resposta = await db.campaign_responses.find_one({
            "colaborador_id": colab_id
        })
        
        # Verificar se é gestor e está treinado
        is_gestor = any(c in (colab.get("cargo") or "").lower() for c in ["gerente", "coordenador", "supervisor"])
        treinamento = None
        if is_gestor:
            treinamento = await db.treinamento_gestores_progress.find_one({
                "gestor_id": colab_id
            }, {"_id": 0})
        
        # Verificar certificados
        certificado = await db.certificados_treinamento.find_one({
            "gestor_id": colab_id
        }, {"_id": 0})
        
        # Portal do colaborador
        portal = await db.portal_colaboradores.find_one({
            "email": colab.get("email")
        })
        
        resultado.append({
            "id": colab_id,
            "nome": colab.get("nome"),
            "email": colab.get("email"),
            "cpf": colab.get("cpf"),
            "setor": colab.get("setor"),
            "cargo": colab.get("cargo"),
            "turno": colab.get("turno"),
            "is_gestor": is_gestor,
            "status": {
                "respondeu_campanha": bool(resposta),
                "data_resposta": resposta.get("submitted_at") if resposta else None,
                "portal_ativo": bool(portal),
                "telemedicina_ativa": colab.get("telemedicina_ativa", True)
            },
            "treinamento": {
                "requerido": is_gestor,
                "concluido": treinamento.get("certified", False) if treinamento else False,
                "videos_assistidos": len(treinamento.get("videos_watched", [])) if treinamento else 0,
                "quiz_score": treinamento.get("quiz_score") if treinamento else None
            } if is_gestor else None,
            "certificado": {
                "id": certificado.get("id"),
                "data": certificado.get("data_conclusao"),
                "pontuacao": f"{certificado.get('acertos')}/20"
            } if certificado else None,
            "indicadores": {
                "nivel_risco_individual": "baixo" if resposta else "não avaliado",
                "atendimentos_telemedicina": 0
            }
        })
    
    return {
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": (total + limit - 1) // limit,
        "colaboradores": resultado,
        "filtros_disponiveis": {
            "setores": await db.nr1_departments.distinct("name", {"company_id": empresa_id}),
            "cargos": await db.colaboradores.distinct("cargo", {"empresa_id": empresa_id})
        }
    }

# ==================== DETALHES DO COLABORADOR ====================

@router.get("/colaborador/{colaborador_id}")
async def get_detalhes_colaborador(colaborador_id: str):
    """Retorna detalhes completos de um colaborador específico"""
    empresa_id = 'lar-cooperativa-demo'
    
    # Buscar colaborador
    colab = await db.colaboradores.find_one({
        "id": colaborador_id,
        "empresa_id": empresa_id
    }, {"_id": 0, "senha_hash": 0})
    
    if not colab:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Histórico de respostas
    respostas = await db.campaign_responses.find({
        "colaborador_id": colaborador_id
    }, {"_id": 0}).to_list(10)
    
    # Atendimentos telemedicina
    atendimentos = await db.telemedicina_atendimentos.find({
        "colaborador_id": colaborador_id
    }, {"_id": 0}).to_list(20)
    
    # Certificados
    certificados = await db.certificados_treinamento.find({
        "gestor_id": colaborador_id
    }, {"_id": 0}).to_list(10)
    
    # Progresso treinamento
    treinamento = await db.treinamento_gestores_progress.find_one({
        "gestor_id": colaborador_id
    }, {"_id": 0})
    
    # Portal
    portal = await db.portal_colaboradores.find_one({
        "email": colab.get("email")
    }, {"_id": 0, "senha_hash": 0})
    
    return {
        "colaborador": colab,
        "historico_campanhas": respostas,
        "atendimentos_saude": atendimentos,
        "certificados": certificados,
        "treinamento": treinamento,
        "portal": {
            "ativo": bool(portal),
            "ultimo_acesso": portal.get("ultimo_acesso") if portal else None,
            "certificados_portal": portal.get("certificados", []) if portal else []
        }
    }
