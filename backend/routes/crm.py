"""
Router CRM - Pipeline de vendas, Tasks e Follow-up
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/crm", tags=["CRM"])

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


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
    temperatura: Optional[str] = None  # frio, morno, quente
    valor_estimado: Optional[float] = None
    motivo_perda: Optional[str] = None

class CRMTaskCreate(BaseModel):
    lead_id: str
    lead_type: str  # empresa, contabilidade, representante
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
    due_time: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    completed_at: Optional[str] = None
    notes: Optional[str] = None

class FollowUpCreate(BaseModel):
    lead_id: str
    lead_type: str
    subject: str
    message: str
    contact_method: str = "email"
    schedule_date: Optional[str] = None


# ============ HELPERS ============

def get_lead_collection(lead_type: str):
    """Retorna a collection baseada no tipo de lead"""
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

@router.get("/leads")
async def get_crm_leads(
    lead_type: Optional[str] = None,
    stage: Optional[str] = None,
    responsavel_id: Optional[str] = None,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Lista leads do CRM com filtros"""
    user_role = current_user["role"]
    user_id = current_user["id"]
    
    query = {}
    
    # Filtrar por responsável se não for admin
    if user_role == "representante":
        query["$or"] = [
            {"rep_owner_id": user_id},
            {"responsavel_id": user_id}
        ]
    elif user_role == "contabilidade":
        query["$or"] = [
            {"accounting_owner_id": user_id},
            {"responsavel_id": user_id}
        ]
    
    if stage:
        query["stage"] = stage
    if responsavel_id and user_role == "admin":
        query["responsavel_id"] = responsavel_id
    
    leads = []
    
    # Leads de empresas
    if not lead_type or lead_type == "empresa":
        emp_query = {k: v for k, v in query.items() if k != "tipo"}
        empresas = await db.leads_empresa.find(emp_query, {"_id": 0}).sort("created_at", -1).to_list(500)
        for e in empresas:
            e["tipo"] = "empresa"
            e["stage"] = e.get("stage", "novo")
        leads.extend(empresas)
    
    # Leads de contabilidades
    if not lead_type or lead_type == "contabilidade":
        cont_query = {k: v for k, v in query.items() if k != "tipo"}
        contabilidades = await db.leads_contabilidade.find(cont_query, {"_id": 0}).sort("created_at", -1).to_list(500)
        for c in contabilidades:
            c["tipo"] = "contabilidade"
            c["stage"] = c.get("stage", "novo")
        leads.extend(contabilidades)
    
    # Leads de representantes
    if not lead_type or lead_type == "representante":
        rep_query = {k: v for k, v in query.items() if k != "tipo"}
        representantes = await db.leads_representante.find(rep_query, {"_id": 0}).sort("created_at", -1).to_list(500)
        for r in representantes:
            r["tipo"] = "representante"
            r["stage"] = r.get("stage", "novo")
        leads.extend(representantes)
    
    # Ordenar por data
    leads.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    return leads


@router.get("/leads/{lead_type}/{lead_id}")
async def get_crm_lead_detail(
    lead_type: str,
    lead_id: str,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Detalhes de um lead específico"""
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
    
    # Buscar histórico de follow-ups
    follow_ups = await db.crm_follow_ups.find(
        {"lead_id": lead_id, "lead_type": lead_type},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    lead["follow_ups"] = follow_ups
    
    return lead


@router.put("/leads/{lead_type}/{lead_id}")
async def update_crm_lead(
    lead_type: str,
    lead_id: str,
    update: CRMLeadUpdate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualiza um lead no CRM"""
    collection = get_lead_collection(lead_type)
    if not collection:
        raise HTTPException(status_code=400, detail="Tipo de lead inválido")
    
    lead = await db[collection].find_one({"id": lead_id})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    update_data["updated_by"] = current_user["id"]
    
    # Registrar mudança de estágio no histórico
    if update.stage and update.stage != lead.get("stage"):
        stage_change = {
            "id": str(uuid.uuid4()),
            "lead_id": lead_id,
            "lead_type": lead_type,
            "from_stage": lead.get("stage", "novo"),
            "to_stage": update.stage,
            "changed_by": current_user["id"],
            "changed_at": datetime.now(timezone.utc).isoformat()
        }
        await db.crm_stage_history.insert_one(stage_change)
    
    await db[collection].update_one(
        {"id": lead_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Lead atualizado"}


# ============ PIPELINE VIEW ============

@router.get("/pipeline")
async def get_pipeline_view(current_user: dict = Depends(lambda: get_current_user)):
    """Visão do pipeline por estágios"""
    user_role = current_user["role"]
    user_id = current_user["id"]
    
    query = {}
    if user_role == "representante":
        query["$or"] = [{"rep_owner_id": user_id}, {"responsavel_id": user_id}]
    elif user_role == "contabilidade":
        query["$or"] = [{"accounting_owner_id": user_id}, {"responsavel_id": user_id}]
    
    pipeline = {stage["id"]: {"stage": stage, "leads": [], "count": 0, "total_value": 0} for stage in CRM_STAGES}
    
    # Buscar todos os leads
    for collection, tipo in [("leads_empresa", "empresa"), ("leads_contabilidade", "contabilidade"), ("leads_representante", "representante")]:
        leads = await db[collection].find(query, {"_id": 0}).to_list(500)
        for lead in leads:
            stage = lead.get("stage", "novo")
            if stage in pipeline:
                lead["tipo"] = tipo
                pipeline[stage]["leads"].append(lead)
                pipeline[stage]["count"] += 1
                pipeline[stage]["total_value"] += lead.get("valor_estimado", 0) or 0
    
    return list(pipeline.values())


# ============ TASKS ============

@router.post("/tasks")
async def create_task(task: CRMTaskCreate, current_user: dict = Depends(lambda: get_current_user)):
    """Criar tarefa no CRM"""
    task_dict = task.model_dump()
    task_dict["id"] = str(uuid.uuid4())
    task_dict["status"] = "pendente"
    task_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    task_dict["created_by"] = current_user["id"]
    task_dict["assigned_to"] = current_user["id"]
    
    await db.crm_tasks.insert_one(task_dict)
    
    return {"success": True, "task": {k: v for k, v in task_dict.items() if k != "_id"}}


@router.get("/tasks")
async def list_tasks(
    status: Optional[str] = None,
    lead_type: Optional[str] = None,
    lead_id: Optional[str] = None,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Listar tarefas do CRM"""
    user_role = current_user["role"]
    user_id = current_user["id"]
    
    query = {}
    
    # Filtrar por usuário se não for admin
    if user_role != "admin":
        query["$or"] = [
            {"created_by": user_id},
            {"assigned_to": user_id}
        ]
    
    if status:
        query["status"] = status
    if lead_type:
        query["lead_type"] = lead_type
    if lead_id:
        query["lead_id"] = lead_id
    
    tasks = await db.crm_tasks.find(query, {"_id": 0}).sort("due_date", 1).to_list(200)
    return tasks


@router.put("/tasks/{task_id}")
async def update_task(
    task_id: str,
    update: CRMTaskUpdate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualizar tarefa"""
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    
    if update.status == "concluida" and not update.completed_at:
        update_data["completed_at"] = datetime.now(timezone.utc).isoformat()
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.crm_tasks.update_one(
        {"id": task_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    
    return {"success": True, "message": "Tarefa atualizada"}


@router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Deletar tarefa"""
    result = await db.crm_tasks.delete_one({"id": task_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    
    return {"success": True, "message": "Tarefa removida"}


# ============ FOLLOW-UP ============

@router.post("/follow-up")
async def create_follow_up(
    follow_up: FollowUpCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Registrar follow-up com lead"""
    follow_up_dict = follow_up.model_dump()
    follow_up_dict["id"] = str(uuid.uuid4())
    follow_up_dict["status"] = "pendente" if follow_up.schedule_date else "enviado"
    follow_up_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    follow_up_dict["created_by"] = current_user["id"]
    follow_up_dict["user_name"] = current_user.get("name", "")
    
    await db.crm_follow_ups.insert_one(follow_up_dict)
    
    # Atualizar último contato do lead
    collection = get_lead_collection(follow_up.lead_type)
    if collection:
        await db[collection].update_one(
            {"id": follow_up.lead_id},
            {"$set": {
                "ultimo_contato": datetime.now(timezone.utc).isoformat(),
                "ultimo_contato_por": current_user["id"]
            }}
        )
    
    return {"success": True, "follow_up": {k: v for k, v in follow_up_dict.items() if k != "_id"}}


@router.get("/follow-ups/{lead_type}/{lead_id}")
async def get_follow_ups(
    lead_type: str,
    lead_id: str,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Histórico de follow-ups de um lead"""
    follow_ups = await db.crm_follow_ups.find(
        {"lead_id": lead_id, "lead_type": lead_type},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return follow_ups


# ============ EMAIL HISTORY ============

@router.get("/email-history/{lead_type}/{lead_id}")
async def get_email_history(
    lead_type: str,
    lead_id: str,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Histórico de emails enviados para um lead"""
    # Buscar email do lead
    collection = get_lead_collection(lead_type)
    if not collection:
        raise HTTPException(status_code=400, detail="Tipo de lead inválido")
    
    lead = await db[collection].find_one({"id": lead_id}, {"email": 1})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    email = lead.get("email")
    if not email:
        return []
    
    # Buscar histórico de emails
    emails = await db.email_log.find(
        {"recipient_email": email},
        {"_id": 0}
    ).sort("sent_at", -1).to_list(50)
    
    return emails


# ============ STATS ============

@router.get("/stats")
async def get_crm_stats(current_user: dict = Depends(lambda: get_current_user)):
    """Estatísticas do CRM"""
    user_role = current_user["role"]
    user_id = current_user["id"]
    
    query = {}
    if user_role == "representante":
        query["$or"] = [{"rep_owner_id": user_id}, {"responsavel_id": user_id}]
    elif user_role == "contabilidade":
        query["$or"] = [{"accounting_owner_id": user_id}, {"responsavel_id": user_id}]
    
    # Contagem por estágio
    stage_counts = {stage["id"]: 0 for stage in CRM_STAGES}
    total_leads = 0
    total_value = 0
    
    for collection in ["leads_empresa", "leads_contabilidade", "leads_representante"]:
        leads = await db[collection].find(query, {"stage": 1, "valor_estimado": 1}).to_list(1000)
        for lead in leads:
            stage = lead.get("stage", "novo")
            if stage in stage_counts:
                stage_counts[stage] += 1
            total_leads += 1
            total_value += lead.get("valor_estimado", 0) or 0
    
    # Tasks pendentes
    task_query = {} if user_role == "admin" else {"$or": [{"created_by": user_id}, {"assigned_to": user_id}]}
    task_query["status"] = "pendente"
    pending_tasks = await db.crm_tasks.count_documents(task_query)
    
    # Tasks atrasadas
    task_query["due_date"] = {"$lt": datetime.now(timezone.utc).isoformat()}
    overdue_tasks = await db.crm_tasks.count_documents(task_query)
    
    return {
        "total_leads": total_leads,
        "total_value": total_value,
        "stage_counts": stage_counts,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "conversion_rate": round((stage_counts.get("ganho", 0) / total_leads * 100) if total_leads > 0 else 0, 1)
    }
