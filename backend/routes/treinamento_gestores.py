"""
Treinamento de Gestores LAR - Routes
=====================================
Sistema de treinamento com:
- 8 vídeos de 30 minutos (4 horas total)
- Pausa de 20 minutos após 2 horas
- 20 questões de múltipla escolha
- Certificação automática (mínimo 14 acertos)
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import uuid
import os
from motor.motor_asyncio import AsyncIOMotorClient

router = APIRouter(prefix="/api/treinamento-gestores", tags=["Treinamento Gestores"])

MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'nr1_social')

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# ==================== MODELOS ====================

class VideoProgress(BaseModel):
    video_id: str
    watched: bool = False
    watched_at: Optional[str] = None

class QuizAnswer(BaseModel):
    question_id: str
    answer: str

class QuizSubmission(BaseModel):
    gestor_id: str
    answers: List[QuizAnswer]

class TreinamentoProgress(BaseModel):
    gestor_id: str
    videos_watched: List[str] = []
    quiz_completed: bool = False
    quiz_score: Optional[float] = None
    quiz_correct: Optional[int] = None
    certified: bool = False
    certificate_id: Optional[str] = None

# ==================== DADOS DO TREINAMENTO ====================

TREINAMENTO_INFO = {
    "titulo": "Treinamento NR-1 para Gestores - Cooperativa LAR",
    "descricao": "Capacitação obrigatória para gestores sobre riscos psicossociais e programa NR-1",
    "local": "Auditório Principal - Sede Administrativa LAR, Medianeira/PR",
    "data": "28/03/2026",
    "horario_inicio": "08:00",
    "horario_fim": "12:20",
    "duracao_total": "4 horas + 20 min pausa",
    "pausa": "10:00 - 10:20 (após 2 horas)",
    "carga_horaria": "4 horas"
}

VIDEOS = [
    {
        "id": "video_1",
        "ordem": 1,
        "titulo": "Introdução à NR-1 e Riscos Psicossociais",
        "descricao": "Contexto legal, importância da norma e visão geral dos riscos psicossociais no ambiente de trabalho",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "thumbnail": "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=225&fit=crop",
        "url_video": "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        "id": "video_2",
        "ordem": 2,
        "titulo": "Identificação de Fatores de Risco",
        "descricao": "Como identificar sobrecarga de trabalho, pressão por metas, conflitos interpessoais e outros fatores",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "thumbnail": "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=400&h=225&fit=crop",
        "url_video": "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        "id": "video_3",
        "ordem": 3,
        "titulo": "Sinais de Alerta na Equipe",
        "descricao": "Reconhecendo sintomas de estresse, burnout e outros problemas de saúde mental nos colaboradores",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "thumbnail": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=225&fit=crop",
        "url_video": "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        "id": "video_4",
        "ordem": 4,
        "titulo": "Comunicação Assertiva e Feedback",
        "descricao": "Técnicas de comunicação para abordar questões sensíveis e dar feedback construtivo",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "thumbnail": "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=225&fit=crop",
        "url_video": "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        "id": "video_5",
        "ordem": 5,
        "titulo": "Gestão de Conflitos e Mediação",
        "descricao": "Estratégias para resolver conflitos interpessoais e promover ambiente harmonioso",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "thumbnail": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&h=225&fit=crop",
        "url_video": "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        "id": "video_6",
        "ordem": 6,
        "titulo": "Plano de Ação e Medidas Preventivas",
        "descricao": "Como elaborar e implementar planos de ação para redução de riscos psicossociais",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "thumbnail": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=225&fit=crop",
        "url_video": "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        "id": "video_7",
        "ordem": 7,
        "titulo": "Recursos de Apoio e Encaminhamentos",
        "descricao": "Canal de denúncias, telemedicina, psicólogos e outros recursos disponíveis na LAR",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "thumbnail": "https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?w=400&h=225&fit=crop",
        "url_video": "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        "id": "video_8",
        "ordem": 8,
        "titulo": "Monitoramento e Melhoria Contínua",
        "descricao": "Indicadores de acompanhamento, relatórios e ciclo de melhoria do programa NR-1",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "thumbnail": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=225&fit=crop",
        "url_video": "https://www.youtube.com/embed/dQw4w9WgXcQ"
    }
]

QUESTOES = [
    {
        "id": "q1",
        "pergunta": "Qual é o principal objetivo da NR-1 em relação aos riscos psicossociais?",
        "opcoes": [
            "A) Aumentar a produtividade da empresa",
            "B) Prevenir e gerenciar riscos que afetam a saúde mental dos trabalhadores",
            "C) Reduzir custos com planos de saúde",
            "D) Substituir a CIPA"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q2",
        "pergunta": "O que caracteriza um risco psicossocial no trabalho?",
        "opcoes": [
            "A) Apenas riscos físicos como ruído e temperatura",
            "B) Fatores relacionados à organização do trabalho que podem causar danos à saúde mental",
            "C) Somente assédio moral comprovado",
            "D) Riscos que afetam apenas gestores"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q3",
        "pergunta": "Qual é o prazo máximo para uma empresa se adequar às exigências da NR-1 sobre riscos psicossociais?",
        "opcoes": [
            "A) 6 meses",
            "B) 1 ano",
            "C) Imediato, conforme cronograma do PGR",
            "D) 2 anos"
        ],
        "resposta_correta": "C"
    },
    {
        "id": "q4",
        "pergunta": "Qual sinal pode indicar que um colaborador está sofrendo com burnout?",
        "opcoes": [
            "A) Aumento de produtividade",
            "B) Exaustão emocional, cinismo e redução da eficácia profissional",
            "C) Pedidos frequentes de hora extra",
            "D) Maior participação em eventos sociais"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q5",
        "pergunta": "Como gestor, qual a primeira ação ao identificar um colaborador com sinais de estresse?",
        "opcoes": [
            "A) Comunicar imediatamente ao RH para demissão",
            "B) Ignorar e esperar que melhore sozinho",
            "C) Ter uma conversa acolhedora e privada para entender a situação",
            "D) Aumentar a carga de trabalho para distraí-lo"
        ],
        "resposta_correta": "C"
    },
    {
        "id": "q6",
        "pergunta": "O que é a técnica do feedback sanduíche?",
        "opcoes": [
            "A) Dar feedback durante o almoço",
            "B) Iniciar com ponto positivo, abordar a melhoria e finalizar com incentivo",
            "C) Criticar duramente para motivar",
            "D) Evitar dar feedback negativo"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q7",
        "pergunta": "Qual fator NÃO é considerado um risco psicossocial?",
        "opcoes": [
            "A) Jornadas excessivas de trabalho",
            "B) Falta de autonomia nas tarefas",
            "C) Temperatura inadequada no ambiente",
            "D) Assédio moral"
        ],
        "resposta_correta": "C"
    },
    {
        "id": "q8",
        "pergunta": "Qual documento deve conter a avaliação de riscos psicossociais?",
        "opcoes": [
            "A) Folha de pagamento",
            "B) PGR - Programa de Gerenciamento de Riscos",
            "C) Contrato de trabalho",
            "D) Recibo de férias"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q9",
        "pergunta": "Na mediação de conflitos, o gestor deve:",
        "opcoes": [
            "A) Tomar partido de um dos lados",
            "B) Ignorar o conflito esperando que se resolva",
            "C) Ouvir todas as partes de forma imparcial e buscar solução conjunta",
            "D) Punir ambos os envolvidos"
        ],
        "resposta_correta": "C"
    },
    {
        "id": "q10",
        "pergunta": "O que é o N-mínimo na avaliação NR-1?",
        "opcoes": [
            "A) Número mínimo de funcionários para abrir empresa",
            "B) Quantidade mínima de respostas por grupo para garantir anonimato",
            "C) Salário mínimo dos colaboradores",
            "D) Número de gestores obrigatórios"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q11",
        "pergunta": "Qual recurso a LAR disponibiliza para apoio à saúde mental?",
        "opcoes": [
            "A) Apenas plano de saúde básico",
            "B) Telemedicina, psicólogos e canal de denúncias",
            "C) Nenhum recurso específico",
            "D) Apenas para gestores"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q12",
        "pergunta": "De quanto em quanto tempo deve ser feita a reavaliação dos riscos psicossociais?",
        "opcoes": [
            "A) Apenas quando houver acidente",
            "B) Anualmente ou quando houver mudanças significativas",
            "C) A cada 5 anos",
            "D) Nunca, a avaliação inicial é suficiente"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q13",
        "pergunta": "O que caracteriza assédio moral no trabalho?",
        "opcoes": [
            "A) Qualquer desentendimento entre colegas",
            "B) Condutas abusivas repetitivas que atentam contra a dignidade",
            "C) Cobrar resultados da equipe",
            "D) Dar feedback sobre desempenho"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q14",
        "pergunta": "Qual a postura adequada ao receber denúncia de assédio?",
        "opcoes": [
            "A) Ignorar se não houver provas",
            "B) Acolher, manter sigilo e encaminhar para investigação adequada",
            "C) Confrontar o acusado imediatamente",
            "D) Divulgar para a equipe"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q15",
        "pergunta": "O que é importante ao elaborar um plano de ação para riscos psicossociais?",
        "opcoes": [
            "A) Criar apenas para cumprir fiscalização",
            "B) Definir ações, responsáveis, prazos e indicadores de acompanhamento",
            "C) Copiar plano de outra empresa",
            "D) Deixar genérico para facilitar"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q16",
        "pergunta": "Qual indicador pode sinalizar problemas de saúde mental na equipe?",
        "opcoes": [
            "A) Aumento de produtividade",
            "B) Alto índice de absenteísmo e rotatividade",
            "C) Maior participação em treinamentos",
            "D) Redução de horas extras"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q17",
        "pergunta": "Como deve ser a comunicação sobre o programa NR-1 para a equipe?",
        "opcoes": [
            "A) Manter em sigilo total",
            "B) Transparente, explicando objetivos e garantindo confidencialidade das respostas",
            "C) Apenas por e-mail sem explicações",
            "D) Obrigar participação sem esclarecer"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q18",
        "pergunta": "Qual a consequência de não adequação à NR-1?",
        "opcoes": [
            "A) Nenhuma, é apenas recomendação",
            "B) Multas, interdição e responsabilização em casos de adoecimento",
            "C) Apenas advertência verbal",
            "D) Redução de impostos"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q19",
        "pergunta": "O que é 'escuta ativa' na gestão de pessoas?",
        "opcoes": [
            "A) Ouvir enquanto faz outras tarefas",
            "B) Prestar atenção plena, demonstrar interesse e validar sentimentos",
            "C) Apenas ouvir sem responder",
            "D) Interromper para dar conselhos"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q20",
        "pergunta": "Qual o mínimo de acertos necessário para aprovação neste treinamento?",
        "opcoes": [
            "A) 10 questões (50%)",
            "B) 14 questões (70%)",
            "C) 20 questões (100%)",
            "D) 5 questões (25%)"
        ],
        "resposta_correta": "B"
    }
]

# ==================== ENDPOINTS ====================

@router.get("/info")
async def get_treinamento_info():
    """Retorna informações do treinamento"""
    return TREINAMENTO_INFO

@router.get("/videos")
async def get_videos():
    """Retorna lista de vídeos do treinamento"""
    return VIDEOS

@router.get("/questoes")
async def get_questoes():
    """Retorna questões do quiz (sem as respostas corretas)"""
    questoes_sem_resposta = []
    for q in QUESTOES:
        questoes_sem_resposta.append({
            "id": q["id"],
            "pergunta": q["pergunta"],
            "opcoes": q["opcoes"]
        })
    return questoes_sem_resposta

@router.get("/gestores")
async def get_gestores():
    """Retorna lista de gestores da LAR para o treinamento"""
    empresa_id = 'lar-cooperativa-demo'
    
    # Buscar gestores (cargos de liderança) - usando regex para pegar "Gerente de...", "Coordenador de...", etc.
    gestores = await db.colaboradores.find({
        "empresa_id": empresa_id,
        "$or": [
            {"cargo": {"$regex": "^Gerente", "$options": "i"}},
            {"cargo": {"$regex": "^Gerenta", "$options": "i"}},
            {"cargo": {"$regex": "^Coordenador", "$options": "i"}},
            {"cargo": {"$regex": "^Coordenadora", "$options": "i"}},
            {"cargo": {"$regex": "^Supervisor", "$options": "i"}},
            {"cargo": {"$regex": "^Supervisora", "$options": "i"}}
        ]
    }, {"_id": 0, "senha_hash": 0}).to_list(100)
    
    # Buscar progresso de cada gestor
    for gestor in gestores:
        progresso = await db.treinamento_gestores_progress.find_one({
            "gestor_id": gestor.get("id") or str(gestor.get("_id", ""))
        }, {"_id": 0})
        
        if progresso:
            gestor["progresso"] = progresso
        else:
            gestor["progresso"] = {
                "videos_watched": [],
                "quiz_completed": False,
                "certified": False
            }
    
    return gestores

@router.post("/progress/video")
async def registrar_video_assistido(data: dict):
    """Registra que um gestor assistiu um vídeo"""
    gestor_id = data.get("gestor_id")
    video_id = data.get("video_id")
    
    if not gestor_id or not video_id:
        raise HTTPException(status_code=400, detail="gestor_id e video_id são obrigatórios")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Atualizar ou criar progresso
    await db.treinamento_gestores_progress.update_one(
        {"gestor_id": gestor_id},
        {
            "$addToSet": {"videos_watched": video_id},
            "$set": {"updated_at": now}
        },
        upsert=True
    )
    
    return {"success": True, "message": f"Vídeo {video_id} registrado para gestor {gestor_id}"}

@router.post("/quiz/submit")
async def submeter_quiz(submission: QuizSubmission):
    """Submete as respostas do quiz e calcula pontuação"""
    gestor_id = submission.gestor_id
    answers = {a.question_id: a.answer for a in submission.answers}
    
    # Calcular pontuação
    correct_count = 0
    for q in QUESTOES:
        if answers.get(q["id"]) == q["resposta_correta"]:
            correct_count += 1
    
    score = correct_count * 0.5  # Cada questão vale 0,5 pontos
    passed = correct_count >= 14  # Mínimo 14 acertos (7 pontos)
    
    now = datetime.now(timezone.utc)
    certificate_id = None
    
    # Se passou, gerar certificado
    if passed:
        certificate_id = f"CERT-LAR-{gestor_id[:8].upper()}-{now.strftime('%Y%m%d')}"
        
        # Buscar dados do gestor
        gestor = await db.colaboradores.find_one({"id": gestor_id}, {"_id": 0})
        
        # Criar certificado
        certificado = {
            "id": certificate_id,
            "gestor_id": gestor_id,
            "gestor_nome": gestor.get("nome") if gestor else "Gestor",
            "gestor_email": gestor.get("email") if gestor else "",
            "treinamento": TREINAMENTO_INFO["titulo"],
            "carga_horaria": TREINAMENTO_INFO["carga_horaria"],
            "data_conclusao": now.isoformat(),
            "pontuacao": score,
            "acertos": correct_count,
            "total_questoes": 20,
            "percentual": round((correct_count / 20) * 100, 1),
            "empresa": "LAR Cooperativa Agroindustrial",
            "valido": True,
            "created_at": now.isoformat()
        }
        
        await db.certificados_treinamento.insert_one(certificado)
        
        # Adicionar certificado ao portal do colaborador
        portal_colab = await db.portal_colaboradores.find_one({"email": gestor.get("email")})
        if portal_colab:
            await db.portal_colaboradores.update_one(
                {"email": gestor.get("email")},
                {
                    "$push": {
                        "certificados": {
                            "id": certificate_id,
                            "titulo": TREINAMENTO_INFO["titulo"],
                            "data": now.isoformat(),
                            "carga_horaria": TREINAMENTO_INFO["carga_horaria"],
                            "pontuacao": f"{correct_count}/20 ({round((correct_count / 20) * 100, 1)}%)"
                        }
                    }
                }
            )
    
    # Atualizar progresso
    await db.treinamento_gestores_progress.update_one(
        {"gestor_id": gestor_id},
        {
            "$set": {
                "quiz_completed": True,
                "quiz_score": score,
                "quiz_correct": correct_count,
                "quiz_passed": passed,
                "certified": passed,
                "certificate_id": certificate_id,
                "quiz_submitted_at": now.isoformat(),
                "needs_retake": not passed,
                "updated_at": now.isoformat()
            }
        },
        upsert=True
    )
    
    return {
        "success": True,
        "correct_count": correct_count,
        "total_questions": 20,
        "score": score,
        "max_score": 10,
        "passed": passed,
        "minimum_required": 14,
        "certificate_id": certificate_id,
        "message": "Parabéns! Você foi aprovado e seu certificado já está disponível no Portal!" if passed else "Você não atingiu a pontuação mínima. Revise o conteúdo e tente novamente."
    }

@router.get("/certificado/{gestor_id}")
async def get_certificado(gestor_id: str):
    """Retorna certificado do gestor"""
    certificado = await db.certificados_treinamento.find_one(
        {"gestor_id": gestor_id, "valido": True},
        {"_id": 0}
    )
    
    if not certificado:
        raise HTTPException(status_code=404, detail="Certificado não encontrado")
    
    return certificado

@router.get("/progress/{gestor_id}")
async def get_progress(gestor_id: str):
    """Retorna progresso do gestor no treinamento"""
    progress = await db.treinamento_gestores_progress.find_one(
        {"gestor_id": gestor_id},
        {"_id": 0}
    )
    
    if not progress:
        return {
            "gestor_id": gestor_id,
            "videos_watched": [],
            "quiz_completed": False,
            "certified": False
        }
    
    return progress

@router.post("/reset/{gestor_id}")
async def reset_quiz(gestor_id: str):
    """Reseta o quiz para o gestor fazer reciclagem"""
    await db.treinamento_gestores_progress.update_one(
        {"gestor_id": gestor_id},
        {
            "$set": {
                "quiz_completed": False,
                "quiz_score": None,
                "quiz_correct": None,
                "quiz_passed": False,
                "needs_retake": False,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"success": True, "message": "Quiz resetado. O gestor pode tentar novamente."}
