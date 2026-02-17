"""
Router CRM - Pipeline de vendas, Tasks e Follow-up
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/crm", tags=["CRM"])

# Database injetado
db = None

def set_database(database):
    global db
    db = database


# ============ CONSTANTES ============

CRM_STAGES = [
    {"id": "novo", "label": "Novo", "color": "blue", "order": 1},
    {"id": "qualificado", "label": "Qualificado", "color": "cyan", "order": 2},
    {"id": "reuniao", "label": "Reunião", "color": "purple", "order": 3},
    {"id": "proposta", "label": "Proposta", "color": "orange", "order": 4},
    {"id": "negociacao", "label": "Negociação", "color": "yellow", "order": 5},
    {"id": "ganho", "label": "Ganho", "color": "green", "order": 6},
    {"id": "perdido", "label": "Perdido", "color": "red", "order": 7}
]


# ============ MODELS ============

class CRMLeadUpdate(BaseModel):
    stage: Optional[str] = None
    responsavel_id: Optional[str] = None
    notas: Optional[str] = None
    temperatura: Optional[str] = None
    valor_estimado: Optional[float] = None
    motivo_perda: Optional[str] = None


class CRMLeadCreate(BaseModel):
    tipo: str  # empresa, contabilidade, representante
    responsavel: str
    empresa: Optional[str] = None
    email: str
    whatsapp: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    mensagem: Optional[str] = None


class CRMTaskCreate(BaseModel):
    lead_id: str
    lead_type: str
    title: str
    description: Optional[str] = None
    due_date: str
    due_time: Optional[str] = "09:00"
    priority: Optional[str] = "media"
    task_type: Optional[str] = "follow_up"

class CRMTaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    notes: Optional[str] = None


# ============ HELPERS ============

def get_lead_collection(lead_type: str):
    collections = {
        "empresa": "leads_empresa",
        "contabilidade": "leads_contabilidade",
        "representante": "leads_representante"
    }
    return collections.get(lead_type)


# ============ STAGES ============

@router.get("/stages")
async def get_crm_stages():
    """Retorna os estágios do pipeline CRM"""
    return CRM_STAGES


# ============ LEADS ============

@router.post("/leads")
async def create_lead(lead: CRMLeadCreate):
    """Cria um novo lead no CRM"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    collection = get_lead_collection(lead.tipo)
    if not collection:
        raise HTTPException(status_code=400, detail="Tipo de lead inválido")
    
    # Criar documento do lead
    lead_doc = {
        "id": str(uuid.uuid4()),
        "responsavel": lead.responsavel,
        "empresa": lead.empresa,
        "email": lead.email,
        "whatsapp": lead.whatsapp,
        "cidade": lead.cidade,
        "uf": lead.uf,
        "mensagem": lead.mensagem,
        "stage": "novo",
        "origem": "manual_crm",
        "created_at": datetime.now(timezone.utc),
        "lgpd_consent": False
    }
    
    await db[collection].insert_one(lead_doc)
    
    # Remover _id antes de retornar
    lead_doc.pop("_id", None)
    
    return {
        "success": True,
        "message": "Lead criado com sucesso",
        "lead": lead_doc
    }


@router.get("/leads")
async def get_crm_leads(lead_type: Optional[str] = None, stage: Optional[str] = None):
    """Lista leads do CRM com filtros"""
    if db is None:
        return []
    
    leads = []
    
    # Leads de empresas
    if not lead_type or lead_type == "empresa":
        query = {"stage": stage} if stage else {}
        empresas = await db.leads_empresa.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
        for e in empresas:
            e["tipo"] = "empresa"
            e["stage"] = e.get("stage", "novo")
        leads.extend(empresas)
    
    # Leads de contabilidades
    if not lead_type or lead_type == "contabilidade":
        query = {"stage": stage} if stage else {}
        contabilidades = await db.leads_contabilidade.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
        for c in contabilidades:
            c["tipo"] = "contabilidade"
            c["stage"] = c.get("stage", "novo")
        leads.extend(contabilidades)
    
    # Leads de representantes
    if not lead_type or lead_type == "representante":
        query = {"stage": stage} if stage else {}
        representantes = await db.leads_representante.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
        for r in representantes:
            r["tipo"] = "representante"
            r["stage"] = r.get("stage", "novo")
        leads.extend(representantes)
    
    # Ordenar por created_at (tratando tipos mistos)
    def get_sort_key(x):
        created = x.get("created_at")
        if created is None:
            return ""
        if isinstance(created, str):
            return created
        return created.isoformat() if hasattr(created, "isoformat") else str(created)
    leads.sort(key=get_sort_key, reverse=True)
    return leads


@router.get("/leads/{lead_type}/{lead_id}")
async def get_crm_lead_detail(lead_type: str, lead_id: str):
    """Detalhes de um lead específico"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    collection = get_lead_collection(lead_type)
    if not collection:
        raise HTTPException(status_code=400, detail="Tipo de lead inválido")
    
    lead = await db[collection].find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    lead["tipo"] = lead_type
    
    # Buscar tasks
    tasks = await db.crm_tasks.find(
        {"lead_id": lead_id, "lead_type": lead_type},
        {"_id": 0}
    ).sort("due_date", 1).to_list(50)
    lead["tasks"] = tasks
    
    # Buscar follow-ups
    follow_ups = await db.crm_follow_ups.find(
        {"lead_id": lead_id, "lead_type": lead_type},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    lead["follow_ups"] = follow_ups
    
    return lead


@router.put("/leads/{lead_type}/{lead_id}")
async def update_crm_lead(lead_type: str, lead_id: str, update: CRMLeadUpdate):
    """Atualiza um lead no CRM"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    collection = get_lead_collection(lead_type)
    if not collection:
        raise HTTPException(status_code=400, detail="Tipo de lead inválido")
    
    lead = await db[collection].find_one({"id": lead_id})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    # Registrar mudança de estágio
    if update.stage and update.stage != lead.get("stage"):
        stage_change = {
            "id": str(uuid.uuid4()),
            "lead_id": lead_id,
            "lead_type": lead_type,
            "from_stage": lead.get("stage", "novo"),
            "to_stage": update.stage,
            "changed_at": datetime.now(timezone.utc).isoformat()
        }
        await db.crm_stage_history.insert_one(stage_change)
    
    await db[collection].update_one({"id": lead_id}, {"$set": update_data})
    return {"success": True, "message": "Lead atualizado"}


# ============ PIPELINE VIEW ============

@router.get("/pipeline")
async def get_pipeline_view():
    """Visão do pipeline por estágios"""
    if db is None:
        return []
    
    # Formato esperado pelo frontend: {id, label, leads, count, ...}
    pipeline = {
        stage["id"]: {
            "id": stage["id"],
            "label": stage["label"],
            "color": stage["color"],
            "order": stage["order"],
            "leads": [],
            "count": 0,
            "total_value": 0
        }
        for stage in CRM_STAGES
    }
    
    for collection, tipo in [("leads_empresa", "empresa"), ("leads_contabilidade", "contabilidade"), ("leads_representante", "representante")]:
        leads = await db[collection].find({}, {"_id": 0}).to_list(500)
        for lead in leads:
            stage = lead.get("stage", "novo")
            if stage in pipeline:
                lead["tipo"] = tipo
                pipeline[stage]["leads"].append(lead)
                pipeline[stage]["count"] += 1
                pipeline[stage]["total_value"] += lead.get("valor_estimado", 0) or 0
    
    # Retornar ordenado pelo campo order
    return sorted(pipeline.values(), key=lambda x: x["order"])


# ============ TASKS ============

@router.post("/tasks")
async def create_task(task: CRMTaskCreate):
    """Criar tarefa no CRM"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    task_dict = task.model_dump()
    task_dict["id"] = str(uuid.uuid4())
    task_dict["status"] = "pendente"
    task_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.crm_tasks.insert_one(task_dict)
    return {"success": True, "task": {k: v for k, v in task_dict.items() if k != "_id"}}


@router.get("/tasks")
async def list_tasks(status: Optional[str] = None, lead_id: Optional[str] = None):
    """Listar tarefas do CRM"""
    if db is None:
        return []
    
    query = {}
    if status:
        query["status"] = status
    if lead_id:
        query["lead_id"] = lead_id
    
    tasks = await db.crm_tasks.find(query, {"_id": 0}).sort("due_date", 1).to_list(200)
    return tasks


@router.put("/tasks/{task_id}")
async def update_task(task_id: str, update: CRMTaskUpdate):
    """Atualizar tarefa"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    
    if update.status == "concluida":
        update_data["completed_at"] = datetime.now(timezone.utc).isoformat()
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.crm_tasks.update_one({"id": task_id}, {"$set": update_data})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    
    return {"success": True, "message": "Tarefa atualizada"}


@router.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    """Deletar tarefa"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.crm_tasks.delete_one({"id": task_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    
    return {"success": True, "message": "Tarefa removida"}


# ============ STATS ============

@router.get("/stats")
async def get_crm_stats():
    """Estatísticas do CRM"""
    if db is None:
        return {}
    
    stage_counts = {stage["id"]: 0 for stage in CRM_STAGES}
    total_leads = 0
    total_value = 0
    
    for collection in ["leads_empresa", "leads_contabilidade", "leads_representante"]:
        leads = await db[collection].find({}, {"stage": 1, "valor_estimado": 1}).to_list(1000)
        for lead in leads:
            stage = lead.get("stage", "novo")
            if stage in stage_counts:
                stage_counts[stage] += 1
            total_leads += 1
            total_value += lead.get("valor_estimado", 0) or 0
    
    pending_tasks = await db.crm_tasks.count_documents({"status": "pendente"})
    overdue_tasks = await db.crm_tasks.count_documents({
        "status": "pendente",
        "due_date": {"$lt": datetime.now(timezone.utc).isoformat()}
    })
    
    return {
        "total_leads": total_leads,
        "total_value": total_value,
        "stage_counts": stage_counts,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "conversion_rate": round((stage_counts.get("ganho", 0) / total_leads * 100) if total_leads > 0 else 0, 1)
    }


# ============ FOLLOW-UP ============

class CRMFollowUpCreate(BaseModel):
    lead_type: str  # "empresa", "contabilidade", "representante"
    lead_id: str
    action_type: str  # "email", "whatsapp", "call", "meeting"
    notes: Optional[str] = None
    scheduled_for: Optional[str] = None


@router.post("/follow-up")
async def create_follow_up(data: CRMFollowUpCreate):
    """Registra um follow-up com lead"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database not initialized")
    
    # Verificar lead existe
    collection_map = {
        "empresa": "leads_empresa",
        "contabilidade": "leads_contabilidade",
        "representante": "leads_representante"
    }
    collection = collection_map.get(data.lead_type)
    if not collection:
        raise HTTPException(status_code=400, detail="Tipo de lead inválido")
    
    lead = await db[collection].find_one({"id": data.lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    follow_up = {
        "id": str(uuid.uuid4()),
        "lead_type": data.lead_type,
        "lead_id": data.lead_id,
        "action_type": data.action_type,
        "notes": data.notes,
        "scheduled_for": data.scheduled_for,
        "status": "pendente",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.crm_follow_ups.insert_one(follow_up)
    
    # Atualizar último contato no lead
    await db[collection].update_one(
        {"id": data.lead_id},
        {"$set": {"last_contact": datetime.now(timezone.utc).isoformat()}}
    )
    
    if "_id" in follow_up:
        del follow_up["_id"]
    return follow_up


@router.get("/email-history/{lead_type}/{lead_id}")
async def get_email_history(lead_type: str, lead_id: str):
    """Histórico de emails enviados para um lead"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database not initialized")
    
    # Buscar lead para pegar email
    collection_map = {
        "empresa": "leads_empresa",
        "contabilidade": "leads_contabilidade",
        "representante": "leads_representante"
    }
    collection = collection_map.get(lead_type)
    if not collection:
        raise HTTPException(status_code=400, detail="Tipo de lead inválido")
    
    lead = await db[collection].find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    email = lead.get("email")
    if not email:
        return []
    
    # Buscar logs de email
    logs = await db.email_logs.find(
        {"to_email": email},
        {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    
    return logs


@router.post("/accept-lgpd/{token}")
async def accept_lgpd(token: str):
    """Aceita consentimento LGPD via token"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database not initialized")
    
    token_doc = await db.lgpd_tokens.find_one({"token": token})
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token inválido")
    
    if token_doc.get("used"):
        raise HTTPException(status_code=400, detail="Token já utilizado")
    
    # Marcar token como usado
    await db.lgpd_tokens.update_one(
        {"token": token},
        {"$set": {"used": True, "used_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Atualizar lead com aceite LGPD
    lead_type = token_doc.get("lead_type")
    lead_id = token_doc.get("lead_id")
    
    collection_map = {
        "empresa": "leads_empresa",
        "contabilidade": "leads_contabilidade",
        "representante": "leads_representante"
    }
    collection = collection_map.get(lead_type)
    
    if collection:
        await db[collection].update_one(
            {"id": lead_id},
            {"$set": {
                "lgpd_accepted": True,
                "lgpd_accepted_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    return {"success": True, "message": "Consentimento LGPD registrado com sucesso"}
