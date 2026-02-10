"""
Router de Canal de Denúncias - Gerenciamento de denúncias e ouvidoria
"""

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/complaints", tags=["Denúncias"])

# Database será injetada
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============ MODELS ============

class ComplaintCreate(BaseModel):
    company_id: str
    category: str
    description: str
    is_anonymous: bool = True
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    reporter_name: Optional[str] = None
    involved_people: Optional[str] = None
    location: Optional[str] = None
    date_occurred: Optional[str] = None
    evidence_urls: Optional[List[str]] = []


class ComplaintUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    assigned_to: Optional[str] = None
    internal_notes: Optional[str] = None
    resolution: Optional[str] = None


class ComplaintMessage(BaseModel):
    message: str
    is_internal: bool = False


# ============ STATUS E PRIORIDADES ============

COMPLAINT_STATUSES = [
    "nova",
    "em_analise", 
    "investigando",
    "aguardando_informacoes",
    "resolvida",
    "arquivada"
]

COMPLAINT_PRIORITIES = ["baixa", "media", "alta", "critica"]

COMPLAINT_CATEGORIES = [
    "assedio_moral",
    "assedio_sexual",
    "discriminacao",
    "corrupcao",
    "fraude",
    "seguranca_trabalho",
    "conflito_interesse",
    "violacao_politica",
    "meio_ambiente",
    "outros"
]


# ============ ENDPOINTS PÚBLICOS ============

@router.post("/")
async def create_complaint(complaint: ComplaintCreate):
    """Criar nova denúncia (público)"""
    complaint_dict = complaint.model_dump()
    complaint_dict["id"] = str(uuid.uuid4())
    complaint_dict["protocol"] = f"DEN-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:6].upper()}"
    complaint_dict["status"] = "nova"
    complaint_dict["priority"] = "media"
    complaint_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    complaint_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
    complaint_dict["messages"] = []
    complaint_dict["history"] = [{
        "action": "created",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "details": "Denúncia registrada"
    }]
    
    await db.complaints.insert_one(complaint_dict)
    
    return {
        "success": True,
        "protocol": complaint_dict["protocol"],
        "message": "Denúncia registrada com sucesso. Guarde seu protocolo para acompanhamento."
    }


@router.get("/track/{protocol}")
async def track_complaint(protocol: str):
    """Acompanhar denúncia pelo protocolo (público)"""
    complaint = await db.complaints.find_one(
        {"protocol": protocol},
        {"_id": 0, "internal_notes": 0, "assigned_to": 0}
    )
    
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    # Filtrar mensagens internas
    if complaint.get("messages"):
        complaint["messages"] = [m for m in complaint["messages"] if not m.get("is_internal")]
    
    return complaint


@router.post("/track/{protocol}/message")
async def add_public_message(protocol: str, message: ComplaintMessage):
    """Adicionar mensagem à denúncia (denunciante)"""
    complaint = await db.complaints.find_one({"protocol": protocol})
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    new_message = {
        "id": str(uuid.uuid4()),
        "message": message.message,
        "is_internal": False,
        "sender": "denunciante",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.complaints.update_one(
        {"protocol": protocol},
        {
            "$push": {"messages": new_message},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    return {"success": True, "message": "Mensagem enviada"}


# ============ ENDPOINTS OUVIDORIA ============

@router.get("/company/{company_id}")
async def list_company_complaints(
    company_id: str,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Listar denúncias da empresa (ouvidoria)"""
    if current_user["role"] not in ["admin", "ouvidoria"]:
        # Verificar se é da empresa
        if current_user.get("empresa_id") != company_id and current_user.get("tenant_id") != company_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    query = {"company_id": company_id}
    if status:
        query["status"] = status
    if priority:
        query["priority"] = priority
    
    complaints = await db.complaints.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return complaints


@router.get("/{complaint_id}")
async def get_complaint(complaint_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Obter detalhes da denúncia (ouvidoria)"""
    complaint = await db.complaints.find_one({"id": complaint_id}, {"_id": 0})
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    # Verificar permissão
    if current_user["role"] not in ["admin", "ouvidoria"]:
        company_id = complaint.get("company_id")
        if current_user.get("empresa_id") != company_id and current_user.get("tenant_id") != company_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    return complaint


@router.put("/{complaint_id}")
async def update_complaint(
    complaint_id: str,
    update: ComplaintUpdate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualizar denúncia (ouvidoria)"""
    complaint = await db.complaints.find_one({"id": complaint_id})
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    # Verificar permissão
    if current_user["role"] not in ["admin", "ouvidoria"]:
        company_id = complaint.get("company_id")
        if current_user.get("empresa_id") != company_id and current_user.get("tenant_id") != company_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    # Adicionar ao histórico
    history_entry = {
        "action": "updated",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "user_id": current_user["id"],
        "user_name": current_user.get("name", "Sistema"),
        "changes": list(update_data.keys())
    }
    
    await db.complaints.update_one(
        {"id": complaint_id},
        {
            "$set": update_data,
            "$push": {"history": history_entry}
        }
    )
    
    return {"success": True, "message": "Denúncia atualizada"}


@router.post("/{complaint_id}/message")
async def add_ouvidoria_message(
    complaint_id: str,
    message: ComplaintMessage,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Adicionar mensagem à denúncia (ouvidoria)"""
    complaint = await db.complaints.find_one({"id": complaint_id})
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    new_message = {
        "id": str(uuid.uuid4()),
        "message": message.message,
        "is_internal": message.is_internal,
        "sender": "ouvidoria",
        "sender_id": current_user["id"],
        "sender_name": current_user.get("name", "Ouvidoria"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.complaints.update_one(
        {"id": complaint_id},
        {
            "$push": {"messages": new_message},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    return {"success": True, "message": "Mensagem adicionada"}


# ============ ESTATÍSTICAS ============

@router.get("/stats/{company_id}")
async def get_complaint_stats(company_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Estatísticas de denúncias da empresa"""
    if current_user["role"] not in ["admin", "ouvidoria", "empresa"]:
        if current_user.get("empresa_id") != company_id and current_user.get("tenant_id") != company_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    pipeline = [
        {"$match": {"company_id": company_id}},
        {"$group": {
            "_id": None,
            "total": {"$sum": 1},
            "novas": {"$sum": {"$cond": [{"$eq": ["$status", "nova"]}, 1, 0]}},
            "em_analise": {"$sum": {"$cond": [{"$eq": ["$status", "em_analise"]}, 1, 0]}},
            "investigando": {"$sum": {"$cond": [{"$eq": ["$status", "investigando"]}, 1, 0]}},
            "resolvidas": {"$sum": {"$cond": [{"$eq": ["$status", "resolvida"]}, 1, 0]}},
            "arquivadas": {"$sum": {"$cond": [{"$eq": ["$status", "arquivada"]}, 1, 0]}},
            "prioridade_alta": {"$sum": {"$cond": [{"$in": ["$priority", ["alta", "critica"]]}, 1, 0]}},
            "anonimas": {"$sum": {"$cond": [{"$eq": ["$is_anonymous", True]}, 1, 0]}}
        }}
    ]
    
    result = await db.complaints.aggregate(pipeline).to_list(1)
    
    if not result:
        return {
            "total": 0,
            "novas": 0,
            "em_analise": 0,
            "investigando": 0,
            "resolvidas": 0,
            "arquivadas": 0,
            "prioridade_alta": 0,
            "anonimas": 0
        }
    
    stats = result[0]
    del stats["_id"]
    return stats
