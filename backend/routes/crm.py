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

# Stages específicos para empresas em trial (indicadas por parceiros)
TRIAL_STAGES = [
    {"id": "trial_dia_1", "label": "Trial - Dia 1-2", "color": "blue", "order": 1, "days": [1, 2]},
    {"id": "trial_dia_3_6", "label": "Trial - Dia 3-6", "color": "cyan", "order": 2, "days": [3, 4, 5, 6]},
    {"id": "trial_dia_7", "label": "Trial - Dia 7 (Aviso)", "color": "yellow", "order": 3, "days": [7]},
    {"id": "trial_dia_8_9", "label": "Trial - Dia 8-9", "color": "orange", "order": 4, "days": [8, 9]},
    {"id": "trial_bloqueado", "label": "Trial Bloqueado (Dia 10)", "color": "red", "order": 5, "days": [10, 11]},
    {"id": "trial_excluir", "label": "Excluir (Dia 12+)", "color": "gray", "order": 6, "days": [12]},
    {"id": "ativado", "label": "Cliente Ativo", "color": "green", "order": 7, "days": []},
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



# ============ PIPELINE DE TRIAL (EMPRESAS INDICADAS POR PARCEIROS) ============

@router.get("/trial-stages")
async def get_trial_stages():
    """Retorna os estágios do pipeline de trial"""
    return TRIAL_STAGES


@router.get("/trial-pipeline")
async def get_trial_pipeline():
    """Visão do pipeline de empresas em trial"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar empresas em trial (indicadas por parceiros)
    empresas_trial = await db.empresas.find({
        "trial_ativo": True,
        "indicada_por_parceiro": True
    }).to_list(100)
    
    # Buscar parceiros para mapear nomes
    parceiros_ids = list(set(e.get("parceiro_id") for e in empresas_trial if e.get("parceiro_id")))
    parceiros_map = {}
    if parceiros_ids:
        parceiros = await db.empresas_parceiras.find(
            {"id": {"$in": parceiros_ids}},
            {"_id": 0, "id": 1, "nome_empresa": 1}
        ).to_list(100)
        parceiros_map = {p["id"]: p["nome_empresa"] for p in parceiros}
    
    # Organizar por estágio baseado nos dias
    pipeline = {}
    for stage in TRIAL_STAGES:
        pipeline[stage["id"]] = {
            "id": stage["id"],
            "label": stage["label"],
            "color": stage["color"],
            "order": stage["order"],
            "empresas": [],
            "count": 0
        }
    
    now = datetime.now(timezone.utc)
    
    for empresa in empresas_trial:
        # Calcular dias desde cadastro
        created_at = empresa.get("created_at")
        if isinstance(created_at, str):
            created_at = datetime.fromisoformat(created_at.replace('Z', '+00:00'))
        
        if created_at:
            days_since = (now - created_at).days + 1
        else:
            days_since = 1
        
        # Determinar estágio
        stage_id = "trial_dia_1"
        if days_since >= 12:
            stage_id = "trial_excluir"
        elif days_since >= 10:
            stage_id = "trial_bloqueado"
        elif days_since >= 8:
            stage_id = "trial_dia_8_9"
        elif days_since == 7:
            stage_id = "trial_dia_7"
        elif days_since >= 3:
            stage_id = "trial_dia_3_6"
        
        # Se empresa foi ativada
        if empresa.get("ativada"):
            stage_id = "ativado"
        
        # Buscar nome do parceiro
        parceiro_id = empresa.get("parceiro_id") or (empresa.get("origem") or {}).get("parceiro_id")
        parceiro_nome = parceiros_map.get(parceiro_id) if parceiro_id else None
        
        empresa_data = {
            "id": empresa.get("id"),
            "razao_social": empresa.get("razao_social") or empresa.get("name") or empresa.get("nome"),
            "email": empresa.get("email") or empresa.get("finance_email"),
            "telefone": empresa.get("telefone"),
            "parceiro_id": parceiro_id,
            "parceiro_nome": parceiro_nome,
            "dias_trial": days_since,
            "created_at": empresa.get("created_at"),
            "num_funcionarios": empresa.get("employees_count") or empresa.get("num_funcionarios", 0),
            "bloqueada": empresa.get("bloqueada", False)
        }
        
        if stage_id in pipeline:
            pipeline[stage_id]["empresas"].append(empresa_data)
            pipeline[stage_id]["count"] += 1
    
    return sorted(pipeline.values(), key=lambda x: x["order"])


@router.post("/trial-pipeline/bloquear/{empresa_id}")
async def bloquear_empresa_trial(empresa_id: str):
    """Bloqueia acesso de empresa em trial"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.empresas.update_one(
        {"id": empresa_id},
        {"$set": {
            "bloqueada": True,
            "bloqueada_em": datetime.now(timezone.utc).isoformat(),
            "motivo_bloqueio": "Trial expirado - Dia 10"
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Também bloquear usuários da empresa
    await db.users.update_many(
        {"tenant_id": empresa_id},
        {"$set": {"is_active": False}}
    )
    
    return {"success": True, "message": "Empresa bloqueada"}


@router.delete("/trial-pipeline/excluir/{empresa_id}")
async def excluir_empresa_trial(empresa_id: str):
    """Exclui empresa em trial e todos seus dados"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Verificar se empresa existe e está em trial
    empresa = await db.empresas.find_one({"id": empresa_id})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    if not empresa.get("trial_ativo"):
        raise HTTPException(status_code=400, detail="Empresa não está em trial")
    
    # Excluir todos os dados relacionados
    await db.users.delete_many({"tenant_id": empresa_id})
    await db.colaboradores.delete_many({"empresa_id": empresa_id})
    await db.portal_colaboradores.delete_many({"empresa_id": empresa_id})
    await db.nr1_campaigns.delete_many({"$or": [{"empresa_id": empresa_id}, {"company_id": empresa_id}]})
    await db.campanhas_nr1.delete_many({"empresa_id": empresa_id})
    await db.planos_acao_nr1.delete_many({"empresa_id": empresa_id})
    await db.trilhas_evidencias.delete_many({"company_id": empresa_id})
    await db.evidencias_documentos.delete_many({"company_id": empresa_id})
    await db.complaints.delete_many({"tenant_id": empresa_id})
    await db.portal_sugestoes.delete_many({"empresa_id": empresa_id})
    await db.subscriptions.delete_many({"tenant_id": empresa_id})
    
    # Finalmente, excluir a empresa
    await db.empresas.delete_one({"id": empresa_id})
    
    return {"success": True, "message": "Empresa e todos os dados excluídos"}


@router.post("/trial-pipeline/ativar/{empresa_id}")
async def ativar_empresa_trial(empresa_id: str):
    """Ativa empresa que estava em trial (após pagamento)"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.empresas.update_one(
        {"id": empresa_id},
        {"$set": {
            "trial_ativo": False,
            "ativada": True,
            "ativada_em": datetime.now(timezone.utc).isoformat(),
            "bloqueada": False,
            "status": "ativa"
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Reativar usuários
    await db.users.update_many(
        {"tenant_id": empresa_id},
        {"$set": {"is_active": True}}
    )
    
    return {"success": True, "message": "Empresa ativada com sucesso"}


# ============ AUTOMAÇÃO DO TRIAL PIPELINE (CRON JOB) ============

@router.post("/trial-pipeline/processar-automatico")
async def processar_trial_automatico():
    """
    Processa automaticamente o ciclo de vida das empresas em trial.
    
    REGRAS DO TRIAL PIPELINE:
    - Dia 1-2: Empresa cadastrada, em uso normal
    - Dia 3-6: Empresa testando a plataforma
    - Dia 7: Enviar aviso de que o trial está terminando
    - Dia 8-9: Último prazo para conversão
    - Dia 10: Bloquear acesso da empresa
    - Dia 12+: Excluir empresa e todos os dados
    
    Este endpoint deve ser chamado via cron job diariamente.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    now = datetime.now(timezone.utc)
    stats = {
        "processadas": 0,
        "avisos_enviados": 0,
        "bloqueadas": 0,
        "excluidas": 0,
        "erros": []
    }
    
    # Buscar todas as empresas em trial (indicadas por parceiros)
    empresas_trial = await db.empresas.find({
        "trial_ativo": True,
        "indicada_por_parceiro": True
    }).to_list(500)
    
    for empresa in empresas_trial:
        try:
            empresa_id = empresa.get("id")
            razao_social = empresa.get("razao_social") or empresa.get("nome", "Empresa")
            
            # Calcular dias desde cadastro
            created_at = empresa.get("created_at")
            if isinstance(created_at, str):
                created_at = datetime.fromisoformat(created_at.replace('Z', '+00:00'))
            
            if not created_at:
                continue
            
            days_since = (now - created_at).days + 1
            
            stats["processadas"] += 1
            
            # REGRA: Dia 12+ - Excluir empresa e dados
            if days_since >= 12 and not empresa.get("ativada"):
                # Excluir todos os dados relacionados
                await db.users.delete_many({"tenant_id": empresa_id})
                await db.colaboradores.delete_many({"empresa_id": empresa_id})
                await db.portal_colaboradores.delete_many({"empresa_id": empresa_id})
                await db.nr1_campaigns.delete_many({"$or": [{"empresa_id": empresa_id}, {"company_id": empresa_id}]})
                await db.campanhas_nr1.delete_many({"empresa_id": empresa_id})
                await db.planos_acao_nr1.delete_many({"empresa_id": empresa_id})
                await db.trilhas_evidencias.delete_many({"company_id": empresa_id})
                await db.evidencias_documentos.delete_many({"company_id": empresa_id})
                await db.complaints.delete_many({"tenant_id": empresa_id})
                await db.portal_sugestoes.delete_many({"empresa_id": empresa_id})
                await db.subscriptions.delete_many({"tenant_id": empresa_id})
                await db.empresas.delete_one({"id": empresa_id})
                
                # Log da exclusão
                await db.trial_automation_logs.insert_one({
                    "id": str(uuid.uuid4()),
                    "empresa_id": empresa_id,
                    "razao_social": razao_social,
                    "acao": "excluida",
                    "dias_trial": days_since,
                    "created_at": now.isoformat()
                })
                
                stats["excluidas"] += 1
                continue
            
            # REGRA: Dia 10-11 - Bloquear empresa
            if days_since >= 10 and not empresa.get("bloqueada") and not empresa.get("ativada"):
                await db.empresas.update_one(
                    {"id": empresa_id},
                    {"$set": {
                        "bloqueada": True,
                        "bloqueada_em": now.isoformat(),
                        "motivo_bloqueio": f"Trial expirado - Dia {days_since}"
                    }}
                )
                
                # Bloquear usuários da empresa
                await db.users.update_many(
                    {"tenant_id": empresa_id},
                    {"$set": {"is_active": False}}
                )
                
                # Log do bloqueio
                await db.trial_automation_logs.insert_one({
                    "id": str(uuid.uuid4()),
                    "empresa_id": empresa_id,
                    "razao_social": razao_social,
                    "acao": "bloqueada",
                    "dias_trial": days_since,
                    "created_at": now.isoformat()
                })
                
                stats["bloqueadas"] += 1
                continue
            
            # REGRA: Dia 7 - Enviar aviso de término do trial
            if days_since == 7 and not empresa.get("aviso_dia_7_enviado") and not empresa.get("ativada"):
                # Marcar que o aviso foi enviado
                await db.empresas.update_one(
                    {"id": empresa_id},
                    {"$set": {
                        "aviso_dia_7_enviado": True,
                        "aviso_dia_7_enviado_em": now.isoformat()
                    }}
                )
                
                # Log do aviso
                await db.trial_automation_logs.insert_one({
                    "id": str(uuid.uuid4()),
                    "empresa_id": empresa_id,
                    "razao_social": razao_social,
                    "acao": "aviso_enviado",
                    "dias_trial": days_since,
                    "mensagem": "Aviso de término do trial enviado",
                    "created_at": now.isoformat()
                })
                
                # TODO: Enviar email de aviso para a empresa
                # Pode-se integrar com o email_module aqui
                
                stats["avisos_enviados"] += 1
            
        except Exception as e:
            stats["erros"].append({
                "empresa_id": empresa.get("id"),
                "erro": str(e)
            })
    
    return {
        "success": True,
        "message": f"Processamento automático concluído",
        "stats": stats,
        "executado_em": now.isoformat()
    }


@router.get("/trial-pipeline/logs")
async def get_trial_logs(limit: int = 50):
    """Retorna logs da automação do trial pipeline"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    logs = await db.trial_automation_logs.find(
        {}, {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    
    return logs


@router.get("/trial-pipeline/stats")
async def get_trial_stats():
    """Retorna estatísticas do trial pipeline"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    now = datetime.now(timezone.utc)
    
    # Contar empresas em cada estágio
    total_trial = await db.empresas.count_documents({
        "trial_ativo": True,
        "indicada_por_parceiro": True
    })
    
    total_bloqueadas = await db.empresas.count_documents({
        "trial_ativo": True,
        "indicada_por_parceiro": True,
        "bloqueada": True
    })
    
    total_ativadas = await db.empresas.count_documents({
        "indicada_por_parceiro": True,
        "ativada": True
    })
    
    # Últimas ações de automação
    ultimas_acoes = await db.trial_automation_logs.find(
        {}, {"_id": 0}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    return {
        "total_em_trial": total_trial,
        "total_bloqueadas": total_bloqueadas,
        "total_ativadas": total_ativadas,
        "ultimas_acoes": ultimas_acoes
    }

