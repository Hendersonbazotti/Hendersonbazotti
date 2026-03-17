"""
Router de Campanhas NR-1 Psicossocial
Gerencia campanhas de avaliação, respostas e relatórios
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone, timedelta
import uuid
import jwt
import os

router = APIRouter(prefix="/nr1", tags=["NR-1 Campanhas"])
security = HTTPBearer()

# Dependencies
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    """Injeta dependências do módulo"""
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")


# ============ PERGUNTAS NR-1 ============

PERGUNTAS_NR1 = [
    {"id": 1, "text": "Minha carga de trabalho está acima do que consigo cumprir no horário normal.", "dimension": "carga"},
    {"id": 2, "text": "Sinto pressão constante por metas e prazos.", "dimension": "pressao"},
    {"id": 3, "text": "Tenho pouca autonomia para decidir como fazer meu trabalho.", "dimension": "autonomia"},
    {"id": 4, "text": "Falta clareza sobre minhas responsabilidades e prioridades.", "dimension": "clareza"},
    {"id": 5, "text": "Recebo cobranças conflitantes de diferentes pessoas.", "dimension": "conflito"},
    {"id": 6, "text": "Sinto que não tenho apoio suficiente do meu gestor.", "dimension": "suporte_gestor"},
    {"id": 7, "text": "Sinto falta de apoio e cooperação da equipe.", "dimension": "suporte_equipe"},
    {"id": 8, "text": "Sofro ou presencio conflitos interpessoais com frequência.", "dimension": "conflitos"},
    {"id": 9, "text": "Já me senti desrespeitado(a), humilhado(a) ou tratado(a) com injustiça.", "dimension": "respeito"},
    {"id": 10, "text": "Tenho medo de punição ao relatar problemas ou dificuldades.", "dimension": "seguranca_psicologica"},
    {"id": 11, "text": "Sinto insegurança quanto ao meu emprego ou estabilidade.", "dimension": "estabilidade"},
    {"id": 12, "text": "Tenho dificuldade de desligar do trabalho fora do expediente.", "dimension": "equilibrio"},
    {"id": 13, "text": "Sinto exaustão mental ou emocional após o trabalho.", "dimension": "exaustao"},
    {"id": 14, "text": "Sinto que meu trabalho afeta negativamente minha saúde física ou emocional.", "dimension": "saude"},
    {"id": 15, "text": "O ambiente de trabalho tem ruídos, condições ou organização que aumentam meu estresse.", "dimension": "ambiente"}
]

OPCOES_RESPOSTA = [
    {"value": 0, "label": "Nunca / Não se aplica", "color": "#22c55e"},
    {"value": 1, "label": "Raramente", "color": "#84cc16"},
    {"value": 2, "label": "Às vezes", "color": "#f59e0b"},
    {"value": 3, "label": "Frequentemente / Sempre", "color": "#ef4444"}
]

PERGUNTAS_PULSE = [
    {"id": 1, "text": "Como você avalia seu nível de estresse nesta semana?", "type": "escala", "min": 1, "max": 5},
    {"id": 2, "text": "Você sentiu apoio suficiente da sua equipe?", "type": "escala", "min": 1, "max": 5},
    {"id": 3, "text": "Como está seu equilíbrio entre trabalho e vida pessoal?", "type": "escala", "min": 1, "max": 5},
    {"id": 4, "text": "Algo te incomodou especialmente esta semana?", "type": "texto_opcional"},
    {"id": 5, "text": "Sugestão de melhoria (opcional):", "type": "texto_opcional"}
]


# ============ MODELS ============

class CampaignCreate(BaseModel):
    name: str
    start_date: str
    end_date: str
    target_sectors: Optional[List[str]] = None
    target_shifts: Optional[List[str]] = None
    is_anonymous: bool = True
    campaign_type: str = "completa"


class SurveySubmission(BaseModel):
    department_id: str
    shift_id: str
    role_id: Optional[str] = None
    unit_id: Optional[str] = None
    answers: Dict[str, int]


# ============ HELPERS ============

def calcular_classificacao(pontuacao: int) -> str:
    """Classifica o risco baseado na pontuação
    
    Escala: 15 perguntas, cada uma de 1-5 pontos
    - Mínimo: 15 (1x15)
    - Máximo: 75 (5x15)
    - Média ideal: 45 (3x15)
    
    Classificação:
    - Baixo: 15-34 (média < 2.3)
    - Médio: 35-52 (média 2.3-3.5)
    - Alto: 53-75 (média > 3.5)
    """
    if pontuacao <= 34:
        return "baixo"
    elif pontuacao <= 52:
        return "medio"
    else:
        return "alto"


def gerar_plano_acao(classificacao: str) -> str:
    """Gera plano de ação baseado na classificação"""
    planos = {
        "baixo": "Manter comunicação ativa e check-ins mensais. Reforçar boas práticas. Aplicar nova avaliação em 90 dias.",
        "medio": "Reunião com gestores para revisar rotinas. Implementar canal de escuta. Aplicar nova avaliação em 45 dias.",
        "alto": "Plano emergencial de intervenção. Revisar carga de trabalho. Suporte psicológico. Nova avaliação em 15 dias."
    }
    return planos.get(classificacao, "")


# ============ ENDPOINTS - PERGUNTAS ============

@router.get("/questions")
async def get_questions():
    """Retorna perguntas NR-1 com opções (público)"""
    return {
        "questions": PERGUNTAS_NR1,
        "options": OPCOES_RESPOSTA,
        "total_questions": len(PERGUNTAS_NR1)
    }


@router.get("/pulse/questions")
async def get_pulse_questions():
    """Retorna perguntas do pulso semanal (público)"""
    return {"questions": PERGUNTAS_PULSE}


# ============ ENDPOINTS - CAMPANHAS ============

@router.get("/company/{company_id}/campaigns")
async def list_campaigns(
    company_id: str,
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista campanhas de uma empresa"""
    query = {"company_id": company_id}
    if status:
        query["status"] = status
    
    campaigns_cursor = db.nr1_campaigns.find(query).sort("created_at", -1)
    campaigns = await campaigns_cursor.to_list(100)
    
    # Ensure each campaign has an 'id' field
    result = []
    for c in campaigns:
        campaign_dict = {k: v for k, v in c.items() if k != '_id'}
        if 'id' not in campaign_dict and '_id' in c:
            campaign_dict['id'] = str(c['_id'])
        result.append(campaign_dict)
    
    return result


@router.post("/company/{company_id}/campaigns")
async def create_campaign(
    company_id: str,
    data: CampaignCreate,
    current_user: dict = Depends(get_current_user)
):
    """Cria nova campanha de avaliação"""
    # Gerar token único
    token = str(uuid.uuid4())[:8].upper()
    
    campaign = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": data.name,
        "token": token,
        "status": "rascunho",
        "start_date": data.start_date,
        "end_date": data.end_date,
        "target_sectors": data.target_sectors or [],
        "target_shifts": data.target_shifts or [],
        "is_anonymous": data.is_anonymous,
        "campaign_type": data.campaign_type,
        "responses_count": 0,
        "created_by": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.nr1_campaigns.insert_one(campaign)
    
    # Remove MongoDB _id before returning (not JSON serializable)
    campaign.pop("_id", None)
    
    # Gerar URL
    app_url = os.environ.get("APP_URL", "https://nr1psicossocial.com.br")
    campaign["survey_url"] = f"{app_url}/responder/{token}"
    
    return campaign


@router.put("/campaigns/{campaign_id}/status")
async def update_campaign_status(
    campaign_id: str,
    status: str = Query(..., description="Status: rascunho, ativa, encerrada, cancelada"),
    current_user: dict = Depends(get_current_user)
):
    """Atualiza status da campanha"""
    valid_status = ["rascunho", "ativa", "encerrada", "cancelada"]
    if status not in valid_status:
        raise HTTPException(status_code=400, detail=f"Status inválido. Válidos: {valid_status}")
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    update_data = {
        "status": status,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if status == "ativa" and not campaign.get("started_at"):
        update_data["started_at"] = datetime.now(timezone.utc).isoformat()
    elif status == "encerrada":
        update_data["ended_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.nr1_campaigns.update_one({"id": campaign_id}, {"$set": update_data})
    
    return {"message": f"Status atualizado para {status}", "campaign_id": campaign_id}


@router.delete("/campaigns/{campaign_id}")
async def delete_campaign(
    campaign_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Exclui uma campanha e suas respostas associadas"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Verificar se o usuário tem permissão (mesma empresa)
    user_empresa = current_user.get("empresa_id") or current_user.get("tenant_id")
    if campaign.get("company_id") != user_empresa:
        raise HTTPException(status_code=403, detail="Sem permissão para excluir esta campanha")
    
    # Excluir respostas associadas
    delete_responses = await db.nr1_responses.delete_many({"campaign_id": campaign_id})
    
    # Excluir a campanha
    await db.nr1_campaigns.delete_one({"id": campaign_id})
    
    return {
        "message": "Campanha excluída com sucesso",
        "campaign_id": campaign_id,
        "responses_deleted": delete_responses.deleted_count
    }


@router.get("/campaigns/{campaign_id}")
async def get_campaign(campaign_id: str, current_user: dict = Depends(get_current_user)):
    """Retorna detalhes de uma campanha"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Adicionar URL
    app_url = os.environ.get("APP_URL", "https://nr1psicossocial.com.br")
    campaign["survey_url"] = f"{app_url}/responder/{campaign['token']}"
    
    return campaign


@router.get("/company/{company_id}/campaigns/history")
async def get_campaigns_history(
    company_id: str,
    limit: int = 10,
    current_user: dict = Depends(get_current_user)
):
    """Histórico de campanhas com estatísticas"""
    campaigns = await db.nr1_campaigns.find(
        {"company_id": company_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    
    for campaign in campaigns:
        # Contar respostas
        responses_count = await db.nr1_responses.count_documents({"campaign_id": campaign["id"]})
        campaign["responses_count"] = responses_count
        
        # Calcular média se houver respostas
        if responses_count > 0:
            pipeline = [
                {"$match": {"campaign_id": campaign["id"]}},
                {"$group": {"_id": None, "avg_score": {"$avg": "$total_score"}}}
            ]
            result = await db.nr1_responses.aggregate(pipeline).to_list(1)
            campaign["average_score"] = round(result[0]["avg_score"], 1) if result else 0
    
    return campaigns


# ============ ENDPOINTS - SURVEY (PÚBLICO) ============

@router.get("/survey/{token}")
async def get_survey_by_token(token: str):
    """Retorna dados da campanha pelo token (público para responder)"""
    campaign = await db.nr1_campaigns.find_one({"token": token.upper()}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campaign["status"] != "ativa":
        raise HTTPException(status_code=400, detail="Esta campanha não está aberta para respostas")
    
    # Verificar período - corrigir comparação timezone-aware
    now = datetime.now(timezone.utc)
    
    # Converter datas para timezone-aware (podem ser string YYYY-MM-DD ou datetime)
    start_raw = campaign["start_date"]
    end_raw = campaign["end_date"]
    
    def parse_date(date_val, is_end=False):
        """Converte data para datetime timezone-aware"""
        if isinstance(date_val, str):
            # Se formato YYYY-MM-DD (sem hora)
            if len(date_val) == 10 and "-" in date_val:
                if is_end:
                    # Para data final, usar 23:59:59
                    return datetime.strptime(date_val, "%Y-%m-%d").replace(hour=23, minute=59, second=59, tzinfo=timezone.utc)
                else:
                    return datetime.strptime(date_val, "%Y-%m-%d").replace(tzinfo=timezone.utc)
            # Se formato ISO com timezone
            return datetime.fromisoformat(date_val.replace("Z", "+00:00"))
        else:
            # Se já é datetime
            if date_val.tzinfo is None:
                return date_val.replace(tzinfo=timezone.utc)
            return date_val
    
    start = parse_date(start_raw, is_end=False)
    end = parse_date(end_raw, is_end=True)
    
    if now < start:
        raise HTTPException(status_code=400, detail="Esta campanha ainda não iniciou")
    if now > end:
        raise HTTPException(status_code=400, detail="Esta campanha já foi encerrada")
    
    # Buscar empresa
    company = await db.empresas.find_one({"id": campaign["company_id"]}, {"_id": 0, "name": 1, "id": 1})
    
    # Buscar estrutura (setores, turnos, cargos)
    departments = await db.departments.find({"company_id": campaign["company_id"]}, {"_id": 0}).to_list(100)
    shifts = await db.shifts.find({"company_id": campaign["company_id"]}, {"_id": 0}).to_list(100)
    roles = await db.roles.find({"company_id": campaign["company_id"]}, {"_id": 0}).to_list(100)
    
    return {
        "campaign": {
            "id": campaign["id"],
            "name": campaign["name"],
            "is_anonymous": campaign.get("is_anonymous", True),
            "campaign_type": campaign.get("campaign_type", "completa")
        },
        "company": company,
        "departments": departments,
        "shifts": shifts,
        "roles": roles,
        "questions": PERGUNTAS_NR1,
        "options": OPCOES_RESPOSTA
    }


@router.post("/survey/{token}/submit")
async def submit_survey(token: str, data: SurveySubmission):
    """Submete resposta de avaliação (público)"""
    campaign = await db.nr1_campaigns.find_one({"token": token.upper()})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campaign["status"] != "ativa":
        raise HTTPException(status_code=400, detail="Esta campanha não está ativa")
    
    # Calcular pontuação
    total_score = sum(data.answers.values())
    classificacao = calcular_classificacao(total_score)
    
    response = {
        "id": str(uuid.uuid4()),
        "campaign_id": campaign["id"],
        "company_id": campaign["company_id"],
        "department_id": data.department_id,
        "shift_id": data.shift_id,
        "role_id": data.role_id,
        "unit_id": data.unit_id,
        "answers": data.answers,
        "total_score": total_score,
        "classification": classificacao,
        "submitted_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.nr1_responses.insert_one(response)
    
    # Incrementar contador
    await db.nr1_campaigns.update_one(
        {"id": campaign["id"]},
        {"$inc": {"responses_count": 1}}
    )
    
    return {
        "success": True,
        "message": "Resposta registrada com sucesso",
        "classification": classificacao
    }


# ============ ENDPOINTS - RESULTADOS ============

@router.get("/campaigns/{campaign_id}/results")
async def get_campaign_results(campaign_id: str, current_user: dict = Depends(get_current_user)):
    """Retorna resultados consolidados da campanha"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    responses = await db.nr1_responses.find({"campaign_id": campaign_id}, {"_id": 0}).to_list(10000)
    
    if not responses:
        return {
            "campaign": campaign,
            "total_responses": 0,
            "results": None
        }
    
    # Estatísticas gerais
    total = len(responses)
    scores = [r["total_score"] for r in responses]
    
    classifications = {"baixo": 0, "medio": 0, "alto": 0}
    for r in responses:
        classifications[r.get("classification", "medio")] += 1
    
    # Por dimensão
    dimension_scores = {}
    for q in PERGUNTAS_NR1:
        dim = q["dimension"]
        q_id = str(q["id"])
        values = [r["answers"].get(q_id, 0) for r in responses if q_id in r.get("answers", {})]
        if values:
            dimension_scores[dim] = {
                "average": round(sum(values) / len(values), 2),
                "count": len(values)
            }
    
    # Por setor
    by_department = {}
    for r in responses:
        dept_id = r.get("department_id", "unknown")
        shift_id = r.get("shift_id", "unknown")
        key = f"{dept_id}_{shift_id}"
        
        if key not in by_department:
            by_department[key] = {
                "department_id": dept_id,
                "shift_id": shift_id,
                "scores": [], 
                "count": 0,
                "classifications": {"baixo": 0, "medio": 0, "alto": 0}
            }
        by_department[key]["scores"].append(r["total_score"])
        by_department[key]["count"] += 1
        classification = r.get("classification", "medio")
        by_department[key]["classifications"][classification] += 1
    
    # Buscar nomes dos setores e turnos
    dept_names = {}
    shift_names = {}
    
    dept_ids = list(set([d["department_id"] for d in by_department.values()]))
    shift_ids = list(set([d["shift_id"] for d in by_department.values()]))
    
    for dept_id in dept_ids:
        dept = await db.nr1_departments.find_one({"id": dept_id}, {"_id": 0, "name": 1})
        dept_names[dept_id] = dept.get("name", "Setor") if dept else "Setor"
    
    for shift_id in shift_ids:
        shift = await db.nr1_shifts.find_one({"id": shift_id}, {"_id": 0, "name": 1})
        shift_names[shift_id] = shift.get("name", "Turno") if shift else "Turno"
    
    # Criar array formatado para o frontend
    by_department_shift = []
    for key, data in by_department.items():
        avg_score = round(sum(data["scores"]) / len(data["scores"]), 1)
        avg_pct = round(avg_score / 135 * 100, 1)
        
        # Determinar risk_level
        if avg_pct >= 60:
            risk_level = "high"
        elif avg_pct >= 40:
            risk_level = "medium"
        else:
            risk_level = "low"
        
        by_department_shift.append({
            "department_id": data["department_id"],
            "department_name": dept_names.get(data["department_id"], "Setor"),
            "shift_id": data["shift_id"],
            "shift_name": shift_names.get(data["shift_id"], "Turno"),
            "count": data["count"],
            "sufficient": data["count"] >= 5,
            "average": avg_score,
            "avg_percentage": avg_pct,
            "risk_level": risk_level,
            "distribution": data["classifications"],
            "distribution_percent": {
                "low": round((data["classifications"]["baixo"] / data["count"]) * 100, 1) if data["count"] > 0 else 0,
                "medium": round((data["classifications"]["medio"] / data["count"]) * 100, 1) if data["count"] > 0 else 0,
                "high": round((data["classifications"]["alto"] / data["count"]) * 100, 1) if data["count"] > 0 else 0
            }
        })
    
    # Ordenar por risco (alto primeiro)
    risk_order = {"high": 0, "medium": 1, "low": 2}
    by_department_shift.sort(key=lambda x: (risk_order.get(x["risk_level"], 1), -x["avg_percentage"]))
    
    # Calcular company_aggregate para compatibilidade com o frontend
    avg_percentage = round((sum(scores) / total) / 135 * 100, 1) if total > 0 else 0
    
    # Determinar risk_level baseado na média
    if avg_percentage >= 60:
        company_risk_level = "high"
    elif avg_percentage >= 40:
        company_risk_level = "medium"
    else:
        company_risk_level = "low"
    
    # Distribuição em porcentagem
    distribution_percent = {
        "low": round((classifications["baixo"] / total) * 100, 1) if total > 0 else 0,
        "medium": round((classifications["medio"] / total) * 100, 1) if total > 0 else 0,
        "high": round((classifications["alto"] / total) * 100, 1) if total > 0 else 0
    }
    
    return {
        "campaign": campaign,
        "total_responses": total,
        "statistics": {
            "average_score": round(sum(scores) / total, 1),
            "min_score": min(scores),
            "max_score": max(scores),
            "classifications": classifications,
            "risk_percentage": round((classifications["alto"] / total) * 100, 1)
        },
        "company_aggregate": {
            "sufficient": total >= 5,  # Mínimo de 5 respostas para ser suficiente
            "avg_percentage": avg_percentage,
            "risk_level": company_risk_level,
            "distribution_percent": distribution_percent,
            "total": total
        },
        "by_dimension": dimension_scores,
        "by_department_shift": by_department_shift,
        "groups_analyzed": len(by_department_shift)
    }


@router.get("/campaigns/{campaign_id}/realtime")
async def get_campaign_realtime(campaign_id: str, current_user: dict = Depends(get_current_user)):
    """Dados em tempo real da campanha"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    responses = await db.nr1_responses.find({"campaign_id": campaign_id}, {"_id": 0}).to_list(10000)
    
    total = len(responses)
    if total == 0:
        return {
            "total": 0,
            "average_score": 0,
            "classifications": {"baixo": 0, "medio": 0, "alto": 0}
        }
    
    scores = [r["total_score"] for r in responses]
    classifications = {"baixo": 0, "medio": 0, "alto": 0}
    for r in responses:
        classifications[r.get("classification", "medio")] += 1
    
    # Timeline de respostas (últimas 24h)
    now = datetime.now(timezone.utc)
    timeline = {}
    for r in responses:
        submitted = r.get("submitted_at", "")[:13]  # YYYY-MM-DDTHH
        timeline[submitted] = timeline.get(submitted, 0) + 1
    
    return {
        "total": total,
        "average_score": round(sum(scores) / total, 1),
        "classifications": classifications,
        "timeline": timeline,
        "last_update": now.isoformat()
    }


# ============ ENDPOINTS - PULSE SEMANAL ============

@router.post("/company/{company_id}/campaigns/pulse")
async def create_pulse_campaign(
    company_id: str,
    name: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Cria campanha de pulso semanal"""
    now = datetime.now(timezone.utc)
    end = now + timedelta(days=7)
    
    token = str(uuid.uuid4())[:8].upper()
    
    campaign = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": name or f"Pulso Semanal - {now.strftime('%d/%m')}",
        "token": token,
        "campaign_type": "pulse",
        "status": "ativa",
        "start_date": now.isoformat(),
        "end_date": end.isoformat(),
        "is_anonymous": True,
        "responses_count": 0,
        "created_by": current_user["id"],
        "created_at": now.isoformat()
    }
    
    await db.nr1_campaigns.insert_one(campaign)
    
    # Remove MongoDB _id before returning
    campaign.pop("_id", None)
    
    app_url = os.environ.get("APP_URL", "https://nr1psicossocial.com.br")
    campaign["survey_url"] = f"{app_url}/pulse/{token}"
    
    return campaign


@router.get("/survey/{token}/pulse")
async def get_pulse_survey(token: str):
    """Retorna dados do pulso pelo token (público)"""
    campaign = await db.nr1_campaigns.find_one(
        {"token": token.upper(), "campaign_type": "pulse"},
        {"_id": 0}
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Pulso não encontrado")
    
    if campaign["status"] != "ativa":
        raise HTTPException(status_code=400, detail="Este pulso não está ativo")
    
    company = await db.empresas.find_one({"id": campaign["company_id"]}, {"_id": 0, "name": 1})
    
    return {
        "campaign": campaign,
        "company": company,
        "questions": PERGUNTAS_PULSE
    }


# ============ ENDPOINTS - KIOSK ============

@router.get("/kiosk/{company_id}/{campaign_id}")
async def get_kiosk_data(company_id: str, campaign_id: str):
    """Dados para modo kiosk (público)"""
    campaign = await db.nr1_campaigns.find_one(
        {"id": campaign_id, "company_id": company_id},
        {"_id": 0}
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campaign["status"] != "ativa":
        raise HTTPException(status_code=400, detail="Campanha não está ativa")
    
    company = await db.empresas.find_one({"id": company_id}, {"_id": 0, "name": 1})
    departments = await db.departments.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    shifts = await db.shifts.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    
    return {
        "company": company,
        "campaign": campaign,
        "departments": departments,
        "shifts": shifts,
        "questions": PERGUNTAS_NR1,
        "options": OPCOES_RESPOSTA
    }


@router.post("/kiosk/{company_id}/{campaign_id}/submit")
async def submit_kiosk(company_id: str, campaign_id: str, data: SurveySubmission):
    """Submete resposta do kiosk (público)"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id, "company_id": company_id})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Reusar lógica do submit normal
    total_score = sum(data.answers.values())
    classificacao = calcular_classificacao(total_score)
    
    response = {
        "id": str(uuid.uuid4()),
        "campaign_id": campaign_id,
        "company_id": company_id,
        "department_id": data.department_id,
        "shift_id": data.shift_id,
        "role_id": data.role_id,
        "answers": data.answers,
        "total_score": total_score,
        "classification": classificacao,
        "source": "kiosk",
        "submitted_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.nr1_responses.insert_one(response)
    await db.nr1_campaigns.update_one({"id": campaign_id}, {"$inc": {"responses_count": 1}})
    
    return {"success": True, "classification": classificacao}
