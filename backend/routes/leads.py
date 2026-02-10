"""
Router de Leads - Gerenciamento de leads de empresas, contabilidades e representantes
"""

from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/leads", tags=["Leads"])

# Database será injetado
db = None
get_current_user = None
is_email_configured = None
send_email = None
create_acceptance_token = None
template_lead_empresa_confirmacao = None
template_lgpd_consent = None
template_contrato_representante = None

def set_dependencies(
    database,
    current_user_dep,
    email_configured_func,
    send_email_func,
    create_token_func,
    template_lead_func,
    template_lgpd_func,
    template_contrato_func
):
    global db, get_current_user, is_email_configured, send_email
    global create_acceptance_token, template_lead_empresa_confirmacao
    global template_lgpd_consent, template_contrato_representante
    
    db = database
    get_current_user = current_user_dep
    is_email_configured = email_configured_func
    send_email = send_email_func
    create_acceptance_token = create_token_func
    template_lead_empresa_confirmacao = template_lead_func
    template_lgpd_consent = template_lgpd_func
    template_contrato_representante = template_contrato_func


# ============ MODELS ============

class ContabilidadeParceiraLead(BaseModel):
    nome_escritorio: str
    responsavel: str
    email: EmailStr
    telefone: Optional[str] = None
    whatsapp: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    qtd_clientes: Optional[str] = None
    interesse: Optional[str] = None
    mensagem: Optional[str] = None
    origem: Optional[str] = None


class EmpresaLead(BaseModel):
    empresa: Optional[str] = None
    responsavel: str
    email: EmailStr
    telefone: Optional[str] = None
    whatsapp: Optional[str] = None
    cnpj: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    colaboradores: Optional[str] = None
    interesse: Optional[str] = None
    melhor_horario: Optional[str] = None
    mensagem: Optional[str] = None
    origem: Optional[str] = None
    utm_source: Optional[str] = None
    utm_campaign: Optional[str] = None
    utm_content: Optional[str] = None


class RepresentanteLead(BaseModel):
    nome: str
    email: EmailStr
    whatsapp: str
    cidade: Optional[str] = None
    uf: Optional[str] = None
    experiencia: Optional[str] = None
    mensagem: Optional[str] = None
    status: Optional[str] = "pendente"
    origem: Optional[str] = None


# ============ CONTABILIDADE PARCEIRA ============

@router.post("/contabilidade-parceira")
async def create_contabilidade_parceira_lead(lead: ContabilidadeParceiraLead):
    """Cadastro de lead de contabilidade parceira - Kit do Parceiro"""
    existing = await db.leads_contabilidade.find_one({"email": lead.email})
    if existing:
        await db.leads_contabilidade.update_one(
            {"email": lead.email},
            {"$set": {
                **lead.model_dump(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        return {"message": "Lead atualizado", "status": "updated"}
    
    lead_dict = lead.model_dump()
    lead_dict["id"] = str(uuid.uuid4())
    lead_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    lead_dict["status"] = "novo"
    lead_dict["kit_enviado"] = False
    
    await db.leads_contabilidade.insert_one(lead_dict)
    
    return {"message": "Lead cadastrado com sucesso", "status": "created", "id": lead_dict["id"]}


@router.get("/contabilidade-parceira")
async def list_contabilidade_leads(current_user: dict = Depends(lambda: get_current_user)):
    """Lista todos os leads de contabilidades parceiras (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    leads = await db.leads_contabilidade.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return leads


@router.put("/contabilidade-parceira/{lead_id}/marcar-kit-enviado")
async def marcar_kit_enviado(lead_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Marca o kit como enviado para um lead (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    result = await db.leads_contabilidade.update_one(
        {"id": lead_id},
        {"$set": {"kit_enviado": True, "kit_enviado_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    return {"message": "Kit marcado como enviado"}


# ============ EMPRESA ============

@router.post("/empresa")
async def create_empresa_lead(lead: EmpresaLead):
    """Cadastro de lead de empresa interessada"""
    lead_dict = lead.model_dump()
    lead_dict["id"] = str(uuid.uuid4())
    lead_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    lead_dict["status"] = "novo"
    lead_dict["tipo"] = "empresa"
    
    await db.leads_empresa.insert_one(lead_dict)
    
    # Enviar email de confirmacao (se SMTP configurado)
    if is_email_configured and is_email_configured():
        html_content, text_content = template_lead_empresa_confirmacao(
            lead.responsavel,
            lead.empresa
        )
        await send_email(
            to_email=lead.email,
            to_name=lead.responsavel,
            subject="Recebemos seu pedido - NR-1 SOCIAL",
            html_content=html_content,
            text_content=text_content,
            template_type="lead_confirmacao",
            metadata={"lead_id": lead_dict["id"]},
            db=db
        )
        
        # Criar token LGPD
        token_obj = create_acceptance_token(
            token_type="lgpd_consent",
            entity_type="lead",
            entity_id=lead_dict["id"],
            email=lead.email
        )
        token_dict = token_obj.model_dump()
        token_dict["created_at"] = token_dict["created_at"].isoformat()
        token_dict["expires_at"] = token_dict["expires_at"].isoformat()
        await db.acceptance_tokens.insert_one(token_dict)
        
        # Enviar email de aceite LGPD
        html_lgpd, text_lgpd = template_lgpd_consent(lead.responsavel, token_obj.token)
        await send_email(
            to_email=lead.email,
            to_name=lead.responsavel,
            subject="Confirme seu consentimento - LGPD",
            html_content=html_lgpd,
            text_content=text_lgpd,
            template_type="lgpd_consent",
            metadata={"lead_id": lead_dict["id"]},
            db=db
        )
    
    return {"message": "Lead cadastrado com sucesso", "id": lead_dict["id"]}


# ============ REPRESENTANTE ============

@router.post("/representante")
async def create_representante_lead(lead: RepresentanteLead):
    """Cadastro de lead de representante interessado"""
    lead_dict = lead.model_dump()
    lead_dict["id"] = str(uuid.uuid4())
    lead_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.leads_representante.insert_one(lead_dict)
    
    # Enviar email de contrato (se SMTP configurado)
    if is_email_configured and is_email_configured():
        # Criar token de contrato
        token_obj = create_acceptance_token(
            token_type="contract_representante",
            entity_type="representante",
            entity_id=lead_dict["id"],
            email=lead.email
        )
        token_dict = token_obj.model_dump()
        token_dict["created_at"] = token_dict["created_at"].isoformat()
        token_dict["expires_at"] = token_dict["expires_at"].isoformat()
        await db.acceptance_tokens.insert_one(token_dict)
        
        html_content, text_content = template_contrato_representante(lead.nome, token_obj.token)
        await send_email(
            to_email=lead.email,
            to_name=lead.nome,
            subject=f"Convite Representante Comercial - {lead.nome}",
            html_content=html_content,
            text_content=text_content,
            template_type="contrato_representante",
            metadata={"lead_id": lead_dict["id"]},
            db=db
        )
    
    return {"message": "Cadastro de representante recebido", "id": lead_dict["id"]}


@router.get("/representante")
async def list_representante_leads(current_user: dict = Depends(lambda: get_current_user)):
    """Lista todos os leads de representantes (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    leads = await db.leads_representante.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return leads
