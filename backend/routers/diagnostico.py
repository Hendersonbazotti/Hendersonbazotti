"""
Diagnostic Quiz router for NR-1 Platform
/diagnostico/* endpoints
TAREFA 14 - Mini "Diagnóstico Rápido" (Isca 2)
"""
from fastapi import APIRouter, BackgroundTasks
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone
import uuid

from config import db
from email_module import send_email, get_email_config

router = APIRouter(tags=["Diagnostico"])


# ============ MODELS ============

class DiagnosticoAnswer(BaseModel):
    question_id: int
    answer: int  # 0-3 scale


class DiagnosticoSubmission(BaseModel):
    answers: List[DiagnosticoAnswer]
    nome: Optional[str] = None
    email: Optional[EmailStr] = None
    whatsapp: Optional[str] = None
    empresa: Optional[str] = None
    perfil: Optional[str] = None


# ============ QUESTIONS CONFIG ============

DIAGNOSTICO_QUESTIONS = [
    {
        "id": 1,
        "category": "politica_interna",
        "question": "Sua empresa possui uma política interna documentada sobre saúde mental e bem-estar no trabalho?",
        "options": [
            {"value": 0, "label": "Não temos nada documentado"},
            {"value": 1, "label": "Temos algo informal/verbal"},
            {"value": 2, "label": "Temos documentado mas não divulgado"},
            {"value": 3, "label": "Temos documentado e todos conhecem"}
        ]
    },
    {
        "id": 2,
        "category": "evidencias",
        "question": "Vocês já realizaram alguma avaliação de riscos psicossociais nos últimos 12 meses?",
        "options": [
            {"value": 0, "label": "Nunca realizamos"},
            {"value": 1, "label": "Fizemos há mais de 12 meses"},
            {"value": 2, "label": "Fizemos nos últimos 12 meses (informal)"},
            {"value": 3, "label": "Fizemos com relatório documentado"}
        ]
    },
    {
        "id": 3,
        "category": "canal_acolhimento",
        "question": "Existe um canal confidencial para colaboradores reportarem situações de estresse, assédio ou sobrecarga?",
        "options": [
            {"value": 0, "label": "Não existe canal específico"},
            {"value": 1, "label": "Podem falar com RH, mas não é confidencial"},
            {"value": 2, "label": "Temos canal, mas pouco divulgado"},
            {"value": 3, "label": "Temos canal confidencial e bem divulgado"}
        ]
    },
    {
        "id": 4,
        "category": "treinamento_lideres",
        "question": "Os gestores/líderes receberam treinamento sobre identificação de sinais de estresse e como agir?",
        "options": [
            {"value": 0, "label": "Nenhum treinamento"},
            {"value": 1, "label": "Treinamento informal/pontual"},
            {"value": 2, "label": "Treinamento formal para alguns"},
            {"value": 3, "label": "Todos os líderes treinados"}
        ]
    },
    {
        "id": 5,
        "category": "acompanhamento",
        "question": "A empresa monitora indicadores como absenteísmo, turnover ou afastamentos por saúde mental?",
        "options": [
            {"value": 0, "label": "Não monitoramos"},
            {"value": 1, "label": "Monitoramos só quando há problema"},
            {"value": 2, "label": "Monitoramos periodicamente"},
            {"value": 3, "label": "Monitoramos e temos metas/ações"}
        ]
    },
    {
        "id": 6,
        "category": "historico_acoes",
        "question": "Nos últimos 2 anos, a empresa implementou alguma ação de melhoria do ambiente psicossocial?",
        "options": [
            {"value": 0, "label": "Nenhuma ação"},
            {"value": 1, "label": "Ações pontuais sem documentação"},
            {"value": 2, "label": "Ações planejadas em andamento"},
            {"value": 3, "label": "Ações implementadas e documentadas"}
        ]
    },
    {
        "id": 7,
        "category": "pgr",
        "question": "O PGR (Programa de Gerenciamento de Riscos) da empresa já inclui riscos psicossociais?",
        "options": [
            {"value": 0, "label": "Não temos PGR atualizado"},
            {"value": 1, "label": "PGR não menciona psicossociais"},
            {"value": 2, "label": "PGR menciona mas superficialmente"},
            {"value": 3, "label": "PGR inclui seção completa"}
        ]
    },
    {
        "id": 8,
        "category": "comunicacao",
        "question": "Os colaboradores são informados sobre seus direitos e os canais disponíveis para questões de saúde mental?",
        "options": [
            {"value": 0, "label": "Não comunicamos"},
            {"value": 1, "label": "Comunicação eventual"},
            {"value": 2, "label": "Comunicação no onboarding"},
            {"value": 3, "label": "Comunicação constante e clara"}
        ]
    },
    {
        "id": 9,
        "category": "segmentacao",
        "question": "A empresa consegue identificar quais setores, cargos ou turnos têm maior risco psicossocial?",
        "options": [
            {"value": 0, "label": "Não temos essa visão"},
            {"value": 1, "label": "Temos percepção informal"},
            {"value": 2, "label": "Temos dados parciais"},
            {"value": 3, "label": "Temos mapeamento completo"}
        ]
    },
    {
        "id": 10,
        "category": "prazo",
        "question": "A empresa tem um plano de adequação à NR-1 Psicossocial para maio/2026?",
        "options": [
            {"value": 0, "label": "Não sabíamos do prazo"},
            {"value": 1, "label": "Sabemos mas não temos plano"},
            {"value": 2, "label": "Temos plano inicial"},
            {"value": 3, "label": "Temos plano completo em execução"}
        ]
    }
]


# ============ SCORING LOGIC ============

def calculate_diagnostic_result(answers: List[DiagnosticoAnswer]) -> dict:
    """
    Calculate diagnostic score and determine result color
    Max score: 30 (10 questions * 3 max points)
    - Green (70-100%): 21-30 points - Empresa bem preparada
    - Yellow (40-69%): 12-20 points - Precisa de atenção
    - Red (0-39%): 0-11 points - Risco significativo
    """
    total_score = sum(a.answer for a in answers)
    max_score = len(DIAGNOSTICO_QUESTIONS) * 3
    percentage = (total_score / max_score) * 100
    
    if percentage >= 70:
        color = "verde"
        title = "Sua empresa está bem encaminhada!"
        subtitle = "Você já tem uma base sólida para a adequação à NR-1 Psicossocial."
        recommendations = [
            "Continue documentando todas as ações de saúde mental",
            "Realize avaliações periódicas (semestrais) para manter evidências",
            "Atualize o PGR com a seção de riscos psicossociais",
            "Mantenha os treinamentos de líderes em dia",
            "Considere automatizar a coleta de dados com uma plataforma especializada"
        ]
    elif percentage >= 40:
        color = "amarelo"
        title = "Sua empresa precisa de atenção"
        subtitle = "Há pontos importantes a melhorar antes da fiscalização em maio/2026."
        recommendations = [
            "Priorize a criação de uma política documentada de saúde mental",
            "Realize uma avaliação formal de riscos psicossociais",
            "Implemente um canal de acolhimento confidencial",
            "Treine seus gestores para identificar sinais de estresse",
            "Comece a documentar todas as ações no PGR"
        ]
    else:
        color = "vermelho"
        title = "Atenção: risco significativo de não conformidade"
        subtitle = "Sua empresa precisa agir rapidamente para se adequar até maio/2026."
        recommendations = [
            "Urgente: documente uma política básica de saúde mental",
            "Realize imediatamente uma avaliação de riscos psicossociais",
            "Crie um canal para colaboradores reportarem problemas",
            "Capacite líderes sobre o tema (pode ser online)",
            "Busque apoio especializado para acelerar a adequação"
        ]
    
    # Category scores
    category_scores = {}
    for answer in answers:
        question = next((q for q in DIAGNOSTICO_QUESTIONS if q["id"] == answer.question_id), None)
        if question:
            cat = question["category"]
            if cat not in category_scores:
                category_scores[cat] = {"score": 0, "max": 0}
            category_scores[cat]["score"] += answer.answer
            category_scores[cat]["max"] += 3
    
    # Calculate category percentages
    category_results = []
    category_labels = {
        "politica_interna": "Política Interna",
        "evidencias": "Evidências Documentadas",
        "canal_acolhimento": "Canal de Acolhimento",
        "treinamento_lideres": "Treinamento de Líderes",
        "acompanhamento": "Acompanhamento/Monitoramento",
        "historico_acoes": "Histórico de Ações",
        "pgr": "PGR Atualizado",
        "comunicacao": "Comunicação Interna",
        "segmentacao": "Segmentação de Riscos",
        "prazo": "Planejamento NR-1"
    }
    
    for cat, data in category_scores.items():
        pct = (data["score"] / data["max"]) * 100 if data["max"] > 0 else 0
        category_results.append({
            "category": cat,
            "label": category_labels.get(cat, cat),
            "score": data["score"],
            "max": data["max"],
            "percentage": round(pct, 0)
        })
    
    return {
        "score": total_score,
        "max_score": max_score,
        "percentage": round(percentage, 0),
        "color": color,
        "title": title,
        "subtitle": subtitle,
        "recommendations": recommendations,
        "category_results": category_results
    }


def get_diagnostic_email_template(nome: str, result: dict, app_url: str) -> tuple[str, str]:
    """Generate email template for diagnostic result"""
    
    color_styles = {
        "verde": {"bg": "#dcfce7", "text": "#166534", "emoji": "🟢"},
        "amarelo": {"bg": "#fef3c7", "text": "#92400e", "emoji": "🟡"},
        "vermelho": {"bg": "#fee2e2", "text": "#dc2626", "emoji": "🔴"}
    }
    
    style = color_styles.get(result["color"], color_styles["amarelo"])
    
    recs_html = "".join([f"<li style='margin-bottom: 8px;'>{rec}</li>" for rec in result["recommendations"]])
    
    html_content = f"""
        <h2 style="color: #1e293b; margin: 0 0 20px;">Olá, {nome}!</h2>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Aqui está o resultado do seu <strong>Diagnóstico Rápido NR-1</strong>:
        </p>
        
        <div style="background: {style['bg']}; border-radius: 12px; padding: 25px; margin: 25px 0; text-align: center;">
            <div style="font-size: 48px; margin-bottom: 10px;">{style['emoji']}</div>
            <h3 style="color: {style['text']}; font-size: 20px; margin: 0 0 10px;">{result['title']}</h3>
            <p style="color: {style['text']}; opacity: 0.8; margin: 0;">{result['subtitle']}</p>
            <div style="margin-top: 15px; font-size: 24px; font-weight: bold; color: {style['text']};">
                {result['score']}/{result['max_score']} pontos ({result['percentage']}%)
            </div>
        </div>
        
        <h4 style="color: #1e293b; margin: 20px 0 15px;">📋 Recomendações para sua empresa:</h4>
        <ol style="color: #475569; font-size: 15px; line-height: 1.8; padding-left: 20px;">
            {recs_html}
        </ol>
        
        <div style="background: #f0fdfa; border-radius: 8px; padding: 20px; margin: 25px 0; text-align: center;">
            <p style="color: #0f766e; font-size: 16px; margin: 0 0 15px;">
                <strong>Quer uma orientação personalizada?</strong><br>
                Nossos especialistas podem ajudar sua empresa a se adequar à NR-1.
            </p>
            <a href="{app_url}/quero-contato?utm_source=email&utm_campaign=diagnostico_nr1" 
               style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #fff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                Falar com Especialista
            </a>
        </div>
        
        <p style="color: #64748b; font-size: 14px; margin-top: 25px;">
            Atenciosamente,<br>
            <strong>Equipe CONTABILIDADE NR-1</strong>
        </p>
    """
    
    text_content = f"""Olá, {nome}!

Resultado do Diagnóstico Rápido NR-1:

{style['emoji']} {result['title']}
{result['subtitle']}

Pontuação: {result['score']}/{result['max_score']} ({result['percentage']}%)

Recomendações:
""" + "\n".join([f"{i+1}. {rec}" for i, rec in enumerate(result["recommendations"])]) + f"""

Quer uma orientação personalizada?
Acesse: {app_url}/quero-contato?utm_source=email&utm_campaign=diagnostico_nr1

Atenciosamente,
Equipe CONTABILIDADE NR-1"""
    
    return html_content, text_content


# ============ ENDPOINTS ============

@router.get("/diagnostico/questions")
async def get_diagnostic_questions():
    """Get all diagnostic questions (public)"""
    return {
        "questions": DIAGNOSTICO_QUESTIONS,
        "total": len(DIAGNOSTICO_QUESTIONS),
        "max_score": len(DIAGNOSTICO_QUESTIONS) * 3
    }


@router.post("/diagnostico/submit")
async def submit_diagnostic(data: DiagnosticoSubmission, background_tasks: BackgroundTasks):
    """
    Submit diagnostic answers and get result
    - Calculates score and color (verde/amarelo/vermelho)
    - Creates lead in CRM
    - Sends email with result if email provided
    """
    config = get_email_config()
    app_url = config["app_url"]
    
    # Calculate result
    result = calculate_diagnostic_result(data.answers)
    
    # Create lead
    lead_id = str(uuid.uuid4())
    lead = {
        "id": lead_id,
        "tipo": "LEAD_DIAGNOSTICO",
        "nome": data.nome,
        "email": data.email,
        "whatsapp": data.whatsapp,
        "empresa": data.empresa,
        "perfil": data.perfil,
        "origem": "DIAGNOSTICO",
        "stage": "novo",
        "diagnostico": {
            "score": result["score"],
            "max_score": result["max_score"],
            "percentage": result["percentage"],
            "color": result["color"],
            "answers": [{"question_id": a.question_id, "answer": a.answer} for a in data.answers]
        },
        "created_at": datetime.now(timezone.utc).isoformat(),
        "source_url": "/diagnostico-rapido"
    }
    await db.leads_diagnostico.insert_one(lead)
    
    # Also add to general CRM leads
    crm_lead = {
        **lead,
        "collection_origin": "leads_diagnostico"
    }
    await db.leads_empresa.insert_one(crm_lead)
    
    # Send email if provided
    email_sent = False
    if data.email and data.nome:
        html_content, text_content = get_diagnostic_email_template(data.nome, result, app_url)
        
        background_tasks.add_task(
            send_email,
            to_email=data.email,
            to_name=data.nome,
            subject=f"Seu Diagnóstico NR-1: {result['title']}",
            html_content=html_content,
            text_content=text_content,
            template_type="diagnostico_result",
            metadata={"lead_id": lead_id, "score": result["score"], "color": result["color"]},
            db=db
        )
        email_sent = True
    
    return {
        "success": True,
        "lead_id": lead_id,
        "result": result,
        "email_sent": email_sent
    }


@router.get("/diagnostico/leads")
async def list_diagnostic_leads():
    """List all diagnostic leads (admin only)"""
    leads = await db.leads_diagnostico.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    
    # Stats
    total = len(leads)
    by_color = {"verde": 0, "amarelo": 0, "vermelho": 0}
    for lead in leads:
        color = lead.get("diagnostico", {}).get("color", "amarelo")
        by_color[color] = by_color.get(color, 0) + 1
    
    return {
        "leads": leads,
        "total": total,
        "by_color": by_color
    }
