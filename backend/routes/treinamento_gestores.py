"""
Treinamento de Gestores LAR - Routes
=====================================
Sistema de treinamento com:
- 8 vídeos de 30 minutos (4 horas total)
- Agenda: Manhã 09h-12h, Almoço 12h-14h, Tarde 14h-16h, Pausa 16h-17h, Prova 17h-18h
- 20 questões (mix múltipla escolha + V/F)
- Certificação automática (mínimo 14 acertos = nota 7)
- Controle de sessão: start, pause, finish por vídeo
- Timer de prova de 1 hora
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timezone
import uuid
import os
from motor.motor_asyncio import AsyncIOMotorClient

router = APIRouter(prefix="/api/treinamento-gestores", tags=["Treinamento Gestores"])

MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'nr1_social')

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# ==================== MODELOS ====================

class VideoAction(BaseModel):
    gestor_id: str
    video_id: str
    action: str  # "start", "pause", "finish"

class QuizAnswer(BaseModel):
    question_id: str
    answer: str

class QuizSubmission(BaseModel):
    gestor_id: str
    answers: List[QuizAnswer]

class ExamSessionStart(BaseModel):
    gestor_id: str

# ==================== DADOS DO TREINAMENTO ====================

TREINAMENTO_INFO = {
    "titulo": "Treinamento NR-1 para Gestores - Cooperativa LAR",
    "descricao": "Capacitação obrigatória para gestores sobre riscos psicossociais e programa NR-1",
    "local": "Auditório Principal - Sede Administrativa LAR, Medianeira/PR",
    "data": "28/03/2026",
    "duracao_total": "8 horas (incluindo pausas e prova)",
    "carga_horaria": "4 horas de conteúdo + 1 hora de prova",
    "agenda": [
        {"hora": "09:00", "fim": "09:30", "tipo": "video", "video_id": "video_1", "label": "Vídeo 1 - Integração de Novos Colaboradores"},
        {"hora": "09:30", "fim": "10:00", "tipo": "video", "video_id": "video_2", "label": "Vídeo 2 - Preparação para Emergências"},
        {"hora": "10:00", "fim": "10:30", "tipo": "video", "video_id": "video_3", "label": "Vídeo 3 - Como Monitorar Indicadores de Saúde"},
        {"hora": "10:30", "fim": "11:00", "tipo": "video", "video_id": "video_4", "label": "Vídeo 4 - Prevenção de Doenças Ocupacionais"},
        {"hora": "11:00", "fim": "12:00", "tipo": "pausa", "label": "Intervalo / Preparação Almoço"},
        {"hora": "12:00", "fim": "14:00", "tipo": "almoco", "label": "Almoço"},
        {"hora": "14:00", "fim": "14:30", "tipo": "video", "video_id": "video_5", "label": "Vídeo 5 - Gestão de Conflitos"},
        {"hora": "14:30", "fim": "15:00", "tipo": "video", "video_id": "video_6", "label": "Vídeo 6 - Como Criar Campanhas Internas"},
        {"hora": "15:00", "fim": "15:30", "tipo": "video", "video_id": "video_7", "label": "Vídeo 7 - Como Engajar os Funcionários"},
        {"hora": "15:30", "fim": "16:00", "tipo": "video", "video_id": "video_8", "label": "Vídeo 8 - Ações de Saúde Mental na Equipe"},
        {"hora": "16:00", "fim": "17:00", "tipo": "pausa", "label": "Pausa / Preparação para Prova"},
        {"hora": "17:00", "fim": "18:00", "tipo": "prova", "label": "Prova Final - 20 Questões (1 hora)"},
    ]
}

VIDEOS = [
    {
        "id": "video_1",
        "ordem": 1,
        "titulo": "Integração de Novos Colaboradores",
        "descricao": "Como integrar novos colaboradores ao ambiente de trabalho com foco em saúde e segurança",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "sessao": "manha",
        "horario": "09:00 - 09:30",
        "youtube_id": "-_GBOt0fAGU",
        "youtube_url": "https://www.youtube.com/embed/-_GBOt0fAGU"
    },
    {
        "id": "video_2",
        "ordem": 2,
        "titulo": "Preparação para Emergências",
        "descricao": "Procedimentos e protocolos de preparação para situações de emergência no ambiente de trabalho",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "sessao": "manha",
        "horario": "09:30 - 10:00",
        "youtube_id": "-vk7cXJ-aCc",
        "youtube_url": "https://www.youtube.com/embed/-vk7cXJ-aCc"
    },
    {
        "id": "video_3",
        "ordem": 3,
        "titulo": "Como Monitorar Indicadores de Saúde",
        "descricao": "Ferramentas e técnicas para acompanhar indicadores de saúde ocupacional da equipe",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "sessao": "manha",
        "horario": "10:00 - 10:30",
        "youtube_id": "qRnhs77_ZNk",
        "youtube_url": "https://www.youtube.com/embed/qRnhs77_ZNk"
    },
    {
        "id": "video_4",
        "ordem": 4,
        "titulo": "Prevenção de Doenças Ocupacionais",
        "descricao": "Estratégias de prevenção de doenças relacionadas ao trabalho e promoção de saúde",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "sessao": "manha",
        "horario": "10:30 - 11:00",
        "youtube_id": "UphpBKaypxc",
        "youtube_url": "https://www.youtube.com/embed/UphpBKaypxc"
    },
    {
        "id": "video_5",
        "ordem": 5,
        "titulo": "Gestão de Conflitos",
        "descricao": "Técnicas de mediação e resolução de conflitos interpessoais no ambiente corporativo",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "sessao": "tarde",
        "horario": "14:00 - 14:30",
        "youtube_id": "Acm3uNCmIos",
        "youtube_url": "https://www.youtube.com/embed/Acm3uNCmIos"
    },
    {
        "id": "video_6",
        "ordem": 6,
        "titulo": "Como Criar Campanhas Internas",
        "descricao": "Passo a passo para criar campanhas de conscientização e engajamento dentro da empresa",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "sessao": "tarde",
        "horario": "14:30 - 15:00",
        "youtube_id": "Ql6PgqmU5dc",
        "youtube_url": "https://www.youtube.com/embed/Ql6PgqmU5dc"
    },
    {
        "id": "video_7",
        "ordem": 7,
        "titulo": "Como Engajar os Funcionários",
        "descricao": "Estratégias para aumentar o engajamento e motivação dos colaboradores",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "sessao": "tarde",
        "horario": "15:00 - 15:30",
        "youtube_id": "NchGUUOTeTY",
        "youtube_url": "https://www.youtube.com/embed/NchGUUOTeTY"
    },
    {
        "id": "video_8",
        "ordem": 8,
        "titulo": "Como Implementar Ações de Saúde Mental na Equipe",
        "descricao": "Guia prático para gestores implementarem programas de saúde mental no dia a dia",
        "duracao": "30 minutos",
        "duracao_segundos": 1800,
        "sessao": "tarde",
        "horario": "15:30 - 16:00",
        "youtube_id": "QbNG1ETxqAI",
        "youtube_url": "https://www.youtube.com/embed/QbNG1ETxqAI"
    }
]

# Mix de Múltipla Escolha e Verdadeiro/Falso
QUESTOES = [
    {
        "id": "q1", "tipo": "multipla_escolha",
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
        "id": "q2", "tipo": "verdadeiro_falso",
        "pergunta": "O risco psicossocial no trabalho refere-se apenas ao assédio moral comprovado.",
        "opcoes": ["Verdadeiro", "Falso"],
        "resposta_correta": "Falso"
    },
    {
        "id": "q3", "tipo": "multipla_escolha",
        "pergunta": "Qual é o prazo para uma empresa se adequar às exigências da NR-1 sobre riscos psicossociais?",
        "opcoes": [
            "A) 6 meses",
            "B) 1 ano",
            "C) Imediato, conforme cronograma do PGR",
            "D) 2 anos"
        ],
        "resposta_correta": "C"
    },
    {
        "id": "q4", "tipo": "verdadeiro_falso",
        "pergunta": "Burnout se manifesta por exaustão emocional, cinismo e redução da eficácia profissional.",
        "opcoes": ["Verdadeiro", "Falso"],
        "resposta_correta": "Verdadeiro"
    },
    {
        "id": "q5", "tipo": "multipla_escolha",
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
        "id": "q6", "tipo": "verdadeiro_falso",
        "pergunta": "A técnica do feedback sanduíche consiste em iniciar com ponto positivo, abordar a melhoria e finalizar com incentivo.",
        "opcoes": ["Verdadeiro", "Falso"],
        "resposta_correta": "Verdadeiro"
    },
    {
        "id": "q7", "tipo": "multipla_escolha",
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
        "id": "q8", "tipo": "verdadeiro_falso",
        "pergunta": "A avaliação de riscos psicossociais deve constar no PGR (Programa de Gerenciamento de Riscos).",
        "opcoes": ["Verdadeiro", "Falso"],
        "resposta_correta": "Verdadeiro"
    },
    {
        "id": "q9", "tipo": "multipla_escolha",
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
        "id": "q10", "tipo": "verdadeiro_falso",
        "pergunta": "O N-mínimo na avaliação NR-1 garante o anonimato, sendo a quantidade mínima de respostas por grupo.",
        "opcoes": ["Verdadeiro", "Falso"],
        "resposta_correta": "Verdadeiro"
    },
    {
        "id": "q11", "tipo": "multipla_escolha",
        "pergunta": "Qual recurso a LAR disponibiliza para apoio à saúde mental?",
        "opcoes": [
            "A) Apenas plano de saúde básico",
            "B) Telemedicina 24/7, psicólogos e canal de denúncias",
            "C) Nenhum recurso específico",
            "D) Apenas para gestores"
        ],
        "resposta_correta": "B"
    },
    {
        "id": "q12", "tipo": "verdadeiro_falso",
        "pergunta": "A reavaliação dos riscos psicossociais deve ser feita apenas quando houver acidente de trabalho.",
        "opcoes": ["Verdadeiro", "Falso"],
        "resposta_correta": "Falso"
    },
    {
        "id": "q13", "tipo": "multipla_escolha",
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
        "id": "q14", "tipo": "verdadeiro_falso",
        "pergunta": "Ao receber uma denúncia de assédio, o gestor deve confrontar o acusado imediatamente na frente da equipe.",
        "opcoes": ["Verdadeiro", "Falso"],
        "resposta_correta": "Falso"
    },
    {
        "id": "q15", "tipo": "multipla_escolha",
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
        "id": "q16", "tipo": "verdadeiro_falso",
        "pergunta": "Alto índice de absenteísmo e rotatividade podem sinalizar problemas de saúde mental na equipe.",
        "opcoes": ["Verdadeiro", "Falso"],
        "resposta_correta": "Verdadeiro"
    },
    {
        "id": "q17", "tipo": "multipla_escolha",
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
        "id": "q18", "tipo": "verdadeiro_falso",
        "pergunta": "A não adequação à NR-1 pode resultar em multas, interdição e responsabilização em casos de adoecimento.",
        "opcoes": ["Verdadeiro", "Falso"],
        "resposta_correta": "Verdadeiro"
    },
    {
        "id": "q19", "tipo": "multipla_escolha",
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
        "id": "q20", "tipo": "verdadeiro_falso",
        "pergunta": "Para ser aprovado neste treinamento, é necessário acertar no mínimo 14 das 20 questões (nota 7).",
        "opcoes": ["Verdadeiro", "Falso"],
        "resposta_correta": "Verdadeiro"
    }
]

# ==================== ENDPOINTS ====================

@router.get("/info")
async def get_treinamento_info():
    return TREINAMENTO_INFO

@router.get("/videos")
async def get_videos():
    return VIDEOS

@router.get("/questoes")
async def get_questoes():
    questoes_sem_resposta = []
    for q in QUESTOES:
        questoes_sem_resposta.append({
            "id": q["id"],
            "tipo": q["tipo"],
            "pergunta": q["pergunta"],
            "opcoes": q["opcoes"]
        })
    return questoes_sem_resposta

@router.get("/gestores")
async def get_gestores():
    empresa_id = 'lar-cooperativa-demo'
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
    
    for gestor in gestores:
        progresso = await db.treinamento_gestores_progress.find_one({
            "gestor_id": gestor.get("id") or str(gestor.get("_id", ""))
        }, {"_id": 0})
        gestor["progresso"] = progresso or {
            "videos_watched": [],
            "video_sessions": {},
            "quiz_completed": False,
            "certified": False
        }
    
    return gestores

@router.post("/video/action")
async def video_action(data: VideoAction):
    """Registra ação de vídeo: start, pause, finish"""
    now = datetime.now(timezone.utc).isoformat()
    gestor_id = data.gestor_id
    video_id = data.video_id
    action = data.action
    
    if action not in ("start", "pause", "finish"):
        raise HTTPException(status_code=400, detail="Ação deve ser: start, pause ou finish")
    
    # Get current progress
    progress = await db.treinamento_gestores_progress.find_one({"gestor_id": gestor_id})
    video_sessions = {}
    if progress:
        video_sessions = progress.get("video_sessions", {})
    
    session = video_sessions.get(video_id, {"status": "not_started", "events": []})
    session["events"].append({"action": action, "timestamp": now})
    session["status"] = action if action != "finish" else "completed"
    session["last_action_at"] = now
    
    if action == "start" and "started_at" not in session:
        session["started_at"] = now
    if action == "finish":
        session["finished_at"] = now
    
    video_sessions[video_id] = session
    
    update_data = {
        f"video_sessions.{video_id}": session,
        "updated_at": now
    }
    
    # If finishing, also add to videos_watched
    if action == "finish":
        await db.treinamento_gestores_progress.update_one(
            {"gestor_id": gestor_id},
            {
                "$addToSet": {"videos_watched": video_id},
                "$set": update_data
            },
            upsert=True
        )
    else:
        await db.treinamento_gestores_progress.update_one(
            {"gestor_id": gestor_id},
            {"$set": update_data},
            upsert=True
        )
    
    return {"success": True, "action": action, "video_id": video_id, "timestamp": now}

# Keep old endpoint for backward compat
@router.post("/progress/video")
async def registrar_video_assistido(data: dict):
    gestor_id = data.get("gestor_id")
    video_id = data.get("video_id")
    if not gestor_id or not video_id:
        raise HTTPException(status_code=400, detail="gestor_id e video_id são obrigatórios")
    now = datetime.now(timezone.utc).isoformat()
    await db.treinamento_gestores_progress.update_one(
        {"gestor_id": gestor_id},
        {"$addToSet": {"videos_watched": video_id}, "$set": {"updated_at": now}},
        upsert=True
    )
    return {"success": True}

@router.post("/exam/start")
async def start_exam(data: ExamSessionStart):
    """Inicia sessão de prova com timer de 1 hora"""
    now = datetime.now(timezone.utc)
    expires_at = now + __import__('datetime').timedelta(hours=1)
    
    # Check if gestor watched all videos
    progress = await db.treinamento_gestores_progress.find_one({"gestor_id": data.gestor_id}, {"_id": 0})
    watched = progress.get("videos_watched", []) if progress else []
    if len(watched) < 8:
        raise HTTPException(status_code=400, detail=f"O gestor precisa assistir todos os 8 vídeos antes da prova. Assistidos: {len(watched)}/8")
    
    # Check if already has active exam session
    if progress and progress.get("exam_started_at") and not progress.get("quiz_completed"):
        return {
            "success": True,
            "exam_started_at": progress["exam_started_at"],
            "exam_expires_at": progress["exam_expires_at"],
            "already_started": True
        }
    
    await db.treinamento_gestores_progress.update_one(
        {"gestor_id": data.gestor_id},
        {"$set": {
            "exam_started_at": now.isoformat(),
            "exam_expires_at": expires_at.isoformat(),
            "quiz_completed": False
        }},
        upsert=True
    )
    
    return {
        "success": True,
        "exam_started_at": now.isoformat(),
        "exam_expires_at": expires_at.isoformat(),
        "already_started": False
    }

@router.post("/quiz/submit")
async def submeter_quiz(submission: QuizSubmission):
    gestor_id = submission.gestor_id
    answers = {a.question_id: a.answer for a in submission.answers}
    
    correct_count = 0
    results_detail = []
    for q in QUESTOES:
        user_answer = answers.get(q["id"], "")
        is_correct = user_answer == q["resposta_correta"]
        if is_correct:
            correct_count += 1
        results_detail.append({
            "question_id": q["id"],
            "correct": is_correct,
            "user_answer": user_answer,
            "correct_answer": q["resposta_correta"]
        })
    
    score = correct_count * 0.5
    passed = correct_count >= 14
    
    now = datetime.now(timezone.utc)
    certificate_id = None
    
    if passed:
        certificate_id = f"CERT-LAR-{gestor_id[:8].upper()}-{now.strftime('%Y%m%d')}"
        gestor = await db.colaboradores.find_one({"id": gestor_id}, {"_id": 0})
        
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
        
        # Send certificate to portal
        portal_colab = await db.portal_colaboradores.find_one({"email": gestor.get("email")})
        if portal_colab:
            await db.portal_colaboradores.update_one(
                {"email": gestor.get("email")},
                {"$push": {"certificados": {
                    "id": certificate_id,
                    "titulo": TREINAMENTO_INFO["titulo"],
                    "data": now.isoformat(),
                    "carga_horaria": TREINAMENTO_INFO["carga_horaria"],
                    "pontuacao": f"{correct_count}/20 ({round((correct_count / 20) * 100, 1)}%)"
                }}}
            )
        
        # Send notification to portal
        await db.portal_notificacoes.insert_one({
            "id": str(uuid.uuid4()),
            "gestor_id": gestor_id,
            "email": gestor.get("email") if gestor else "",
            "tipo": "certificado_treinamento",
            "titulo": "Certificado de Treinamento NR-1",
            "mensagem": f"Parabéns! Você foi aprovado com nota {score}/10 e seu certificado {certificate_id} está disponível.",
            "lido": False,
            "created_at": now.isoformat()
        })
    else:
        # Notify that they need retake
        gestor = await db.colaboradores.find_one({"id": gestor_id}, {"_id": 0})
        await db.portal_notificacoes.insert_one({
            "id": str(uuid.uuid4()),
            "gestor_id": gestor_id,
            "email": gestor.get("email") if gestor else "",
            "tipo": "treinamento_reprovado",
            "titulo": "Treinamento NR-1 - Aguarde Novo Treinamento",
            "mensagem": f"Sua nota foi {score}/10 ({correct_count}/20 acertos). O mínimo é 7,0. Aguarde novo treinamento.",
            "lido": False,
            "created_at": now.isoformat()
        })
    
    await db.treinamento_gestores_progress.update_one(
        {"gestor_id": gestor_id},
        {"$set": {
            "quiz_completed": True,
            "quiz_score": score,
            "quiz_correct": correct_count,
            "quiz_passed": passed,
            "certified": passed,
            "certificate_id": certificate_id,
            "quiz_submitted_at": now.isoformat(),
            "needs_retake": not passed,
            "results_detail": results_detail,
            "updated_at": now.isoformat()
        }},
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
        "message": "Parabéns! Aprovado! Certificado enviado ao Portal do Colaborador." if passed else "Nota insuficiente. Aguarde novo treinamento para nova tentativa."
    }

@router.get("/certificado/{gestor_id}")
async def get_certificado(gestor_id: str):
    certificado = await db.certificados_treinamento.find_one(
        {"gestor_id": gestor_id, "valido": True}, {"_id": 0}
    )
    if not certificado:
        raise HTTPException(status_code=404, detail="Certificado não encontrado")
    return certificado

@router.get("/progress/{gestor_id}")
async def get_progress(gestor_id: str):
    progress = await db.treinamento_gestores_progress.find_one(
        {"gestor_id": gestor_id}, {"_id": 0}
    )
    if not progress:
        return {"gestor_id": gestor_id, "videos_watched": [], "video_sessions": {}, "quiz_completed": False, "certified": False}
    return progress

@router.post("/reset/{gestor_id}")
async def reset_quiz(gestor_id: str):
    await db.treinamento_gestores_progress.update_one(
        {"gestor_id": gestor_id},
        {"$set": {
            "quiz_completed": False, "quiz_score": None, "quiz_correct": None,
            "quiz_passed": False, "needs_retake": False, "exam_started_at": None,
            "exam_expires_at": None, "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    return {"success": True, "message": "Quiz resetado."}

@router.get("/evolucao")
async def get_evolucao_geral():
    """Retorna evolução em tempo real de todos os gestores para o admin"""
    all_progress = await db.treinamento_gestores_progress.find({}, {"_id": 0}).to_list(200)
    
    summary = {
        "total_gestores": 0,
        "videos_concluidos": 0,
        "provas_realizadas": 0,
        "aprovados": 0,
        "reprovados": 0,
        "em_andamento": 0,
        "gestores": []
    }
    
    empresa_id = 'lar-cooperativa-demo'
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
    }, {"_id": 0, "nome": 1, "id": 1, "cargo": 1, "setor": 1}).to_list(100)
    
    progress_map = {p["gestor_id"]: p for p in all_progress}
    summary["total_gestores"] = len(gestores)
    
    for g in gestores:
        gid = g.get("id", "")
        p = progress_map.get(gid, {})
        watched = len(p.get("videos_watched", []))
        summary["videos_concluidos"] += watched
        
        status = "nao_iniciado"
        if p.get("certified"):
            status = "aprovado"
            summary["aprovados"] += 1
        elif p.get("quiz_completed") and not p.get("quiz_passed"):
            status = "reprovado"
            summary["reprovados"] += 1
        elif p.get("quiz_completed"):
            summary["provas_realizadas"] += 1
        elif watched > 0:
            status = "em_andamento"
            summary["em_andamento"] += 1
        
        video_sessions = p.get("video_sessions", {})
        current_video_status = None
        for vid in ["video_1","video_2","video_3","video_4","video_5","video_6","video_7","video_8"]:
            vs = video_sessions.get(vid, {})
            if vs.get("status") in ("start", "pause"):
                current_video_status = {"video_id": vid, "status": vs["status"]}
                break
        
        summary["gestores"].append({
            "id": gid,
            "nome": g.get("nome", ""),
            "cargo": g.get("cargo", ""),
            "setor": g.get("setor", ""),
            "videos_assistidos": watched,
            "status": status,
            "quiz_score": p.get("quiz_score"),
            "quiz_correct": p.get("quiz_correct"),
            "certified": p.get("certified", False),
            "certificate_id": p.get("certificate_id"),
            "current_video": current_video_status
        })
    
    return summary


class EnviarPortalRequest(BaseModel):
    gestor_id: str
    score: float
    passed: bool
    certificate_id: Optional[str] = None

class EnviarEvidenciasRequest(BaseModel):
    gestor_id: str
    score: float
    passed: bool
    certificate_id: Optional[str] = None
    correct_count: int = 0
    total_questions: int = 20

@router.post("/enviar-portal")
async def enviar_resultado_portal(data: EnviarPortalRequest):
    """Envia nota e certificado ao Portal do Colaborador"""
    gestor = await db.colaboradores.find_one({"id": data.gestor_id}, {"_id": 0})
    if not gestor:
        raise HTTPException(status_code=404, detail="Gestor não encontrado")
    
    now = datetime.now(timezone.utc)
    
    # Create notification in portal
    notificacao = {
        "id": str(uuid.uuid4()),
        "gestor_id": data.gestor_id,
        "email": gestor.get("email", ""),
        "tipo": "resultado_treinamento",
        "titulo": "Resultado do Treinamento NR-1" if not data.passed else "Aprovado no Treinamento NR-1",
        "mensagem": "",
        "lido": False,
        "created_at": now.isoformat()
    }
    
    if data.passed:
        notificacao["mensagem"] = (
            f"Parabéns {gestor.get('nome', 'Gestor')}! Você foi aprovado no Treinamento NR-1 "
            f"com nota {data.score}/10. Seu certificado {data.certificate_id} está disponível no portal."
        )
        
        # Add certificate to portal_colaboradores
        cert_data = {
            "id": data.certificate_id,
            "titulo": TREINAMENTO_INFO["titulo"],
            "data": now.isoformat(),
            "carga_horaria": TREINAMENTO_INFO["carga_horaria"],
            "pontuacao": f"{data.score}/10",
            "gestor_nome": gestor.get("nome", ""),
            "empresa": "LAR Cooperativa Agroindustrial",
            "valido": True
        }
        
        # Try to update portal_colaboradores with certificate
        await db.portal_colaboradores.update_one(
            {"email": gestor.get("email")},
            {"$push": {"certificados": cert_data}},
            upsert=False
        )
    else:
        notificacao["mensagem"] = (
            f"{gestor.get('nome', 'Gestor')}, sua nota no Treinamento NR-1 foi {data.score}/10. "
            f"O mínimo para aprovação é 7,0. Aguarde novo treinamento para nova tentativa."
        )
    
    await db.portal_notificacoes.insert_one(notificacao)
    
    return {
        "success": True,
        "message": "Resultado enviado ao Portal do Colaborador",
        "gestor_nome": gestor.get("nome"),
        "notificacao_id": notificacao["id"]
    }

@router.post("/enviar-evidencias")
async def enviar_central_evidencias(data: EnviarEvidenciasRequest):
    """Envia resultado à Central de Evidências"""
    gestor = await db.colaboradores.find_one({"id": data.gestor_id}, {"_id": 0})
    if not gestor:
        raise HTTPException(status_code=404, detail="Gestor não encontrado")
    
    now = datetime.now(timezone.utc)
    
    evidencia = {
        "id": str(uuid.uuid4()),
        "tipo": "treinamento_gestores",
        "subtipo": "prova_nr1",
        "empresa_id": "lar-cooperativa-demo",
        "gestor_id": data.gestor_id,
        "gestor_nome": gestor.get("nome", ""),
        "gestor_cargo": gestor.get("cargo", ""),
        "gestor_setor": gestor.get("setor", ""),
        "treinamento": TREINAMENTO_INFO["titulo"],
        "data_treinamento": TREINAMENTO_INFO["data"],
        "resultado": {
            "score": data.score,
            "max_score": 10,
            "acertos": data.correct_count,
            "total_questoes": data.total_questions,
            "percentual": round((data.correct_count / data.total_questions) * 100, 1),
            "aprovado": data.passed,
            "nota_minima": 7.0
        },
        "certificate_id": data.certificate_id,
        "status": "registrada",
        "created_at": now.isoformat()
    }
    
    await db.central_evidencias.insert_one(evidencia)
    
    return {
        "success": True,
        "message": "Resultado registrado na Central de Evidências",
        "evidencia_id": evidencia["id"]
    }

