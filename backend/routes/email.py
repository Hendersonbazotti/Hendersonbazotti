"""
Router de Email - Configuração e envio de emails
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any
from datetime import datetime, timezone, timedelta
import uuid
import jwt

# Import Email Module
from email_module import (
    get_email_config, is_email_configured, send_email,
    create_acceptance_token, generate_temp_password,
    template_lead_empresa_confirmacao, template_lgpd_consent,
    template_contrato_contabilidade, template_contrato_representante,
    template_convite_empresa_rh, template_followup,
    InviteToken
)

router = APIRouter(prefix="/email", tags=["Email"])
security = HTTPBearer()

# Database e dependências - injetadas via set_dependencies
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    """Injeta dependências do banco de dados e JWT"""
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current authenticated user from JWT token"""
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


# ============ MODELS ============

class SendEmailRequest(BaseModel):
    template_type: str  # lead_confirmacao, lgpd_consent, contrato_contabilidade, contrato_representante, convite_empresa, followup
    to_email: EmailStr
    to_name: str
    entity_id: Optional[str] = None
    custom_data: Optional[Dict[str, Any]] = {}


# ============ ENDPOINTS ============

@router.get("/config-status")
async def get_email_config_status(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Verifica se o email está configurado (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    config = get_email_config()
    return {
        "configured": is_email_configured(),
        "smtp_host": config["smtp_host"] or "(nao configurado)",
        "from_address": config["from_address"] or "(nao configurado)",
        "support_email": config["support_email"],
        "app_url": config["app_url"]
    }


@router.get("/logs")
async def get_email_logs(
    limit: int = 50,
    status: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista logs de emails enviados (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if status:
        query["status"] = status
    
    logs = await db.email_logs.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return logs


@router.post("/send")
async def send_email_endpoint(
    request: SendEmailRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Envia email usando template (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    template_type = request.template_type
    to_email = request.to_email
    to_name = request.to_name
    custom_data = request.custom_data or {}
    
    # Gerar conteúdo baseado no template
    if template_type == "lead_confirmacao":
        empresa = custom_data.get("empresa", "Empresa")
        html_content, text_content = template_lead_empresa_confirmacao(to_name, empresa)
        subject = "Recebemos seu pedido - NR-1 SOCIAL"
        
    elif template_type == "lgpd_consent":
        token_obj = create_acceptance_token(
            token_type="lgpd_consent",
            entity_type=custom_data.get("entity_type", "lead"),
            entity_id=request.entity_id or str(uuid.uuid4()),
            email=to_email
        )
        token_dict = token_obj.model_dump()
        token_dict["created_at"] = token_dict["created_at"].isoformat()
        token_dict["expires_at"] = token_dict["expires_at"].isoformat()
        await db.acceptance_tokens.insert_one(token_dict)
        
        html_content, text_content = template_lgpd_consent(to_name, token_obj.token)
        subject = "Confirme seu consentimento - LGPD"
        
    elif template_type == "contrato_contabilidade":
        nome_contabilidade = custom_data.get("nome_contabilidade", "Contabilidade")
        token_obj = create_acceptance_token(
            token_type="contract_contabilidade",
            entity_type="contabilidade",
            entity_id=request.entity_id or str(uuid.uuid4()),
            email=to_email
        )
        token_dict = token_obj.model_dump()
        token_dict["created_at"] = token_dict["created_at"].isoformat()
        token_dict["expires_at"] = token_dict["expires_at"].isoformat()
        await db.acceptance_tokens.insert_one(token_dict)
        
        html_content, text_content = template_contrato_contabilidade(to_name, nome_contabilidade, token_obj.token)
        subject = f"Contrato de Parceria - {nome_contabilidade}"
        
    elif template_type == "contrato_representante":
        token_obj = create_acceptance_token(
            token_type="contract_representante",
            entity_type="representante",
            entity_id=request.entity_id or str(uuid.uuid4()),
            email=to_email
        )
        token_dict = token_obj.model_dump()
        token_dict["created_at"] = token_dict["created_at"].isoformat()
        token_dict["expires_at"] = token_dict["expires_at"].isoformat()
        await db.acceptance_tokens.insert_one(token_dict)
        
        html_content, text_content = template_contrato_representante(to_name, token_obj.token)
        subject = f"Convite Representante Comercial - {to_name}"
        
    elif template_type == "convite_empresa":
        empresa = custom_data.get("empresa", "Empresa")
        empresa_id = request.entity_id or str(uuid.uuid4())
        
        temp_password = generate_temp_password()
        
        invite_token = InviteToken(
            email=to_email,
            empresa_id=empresa_id,
            temp_password=temp_password,
            expires_at=datetime.now(timezone.utc) + timedelta(days=7)
        )
        invite_dict = invite_token.model_dump()
        invite_dict["created_at"] = invite_dict["created_at"].isoformat()
        invite_dict["expires_at"] = invite_dict["expires_at"].isoformat()
        await db.invite_tokens.insert_one(invite_dict)
        
        html_content, text_content = template_convite_empresa_rh(to_name, empresa, to_email, temp_password, invite_token.token)
        subject = f"Seu acesso a plataforma NR-1 - {empresa}"
        
    elif template_type == "followup":
        empresa = custom_data.get("empresa", "sua empresa")
        mensagem = custom_data.get("mensagem", "")
        html_content, text_content = template_followup(to_name, empresa, mensagem)
        subject = f"Podemos ajudar {empresa}?"
        
    else:
        raise HTTPException(status_code=400, detail=f"Template nao encontrado: {template_type}")
    
    result = await send_email(
        to_email=to_email,
        to_name=to_name,
        subject=subject,
        html_content=html_content,
        text_content=text_content,
        template_type=template_type,
        metadata=custom_data,
        db=db
    )
    
    return result


@router.post("/send-lead-confirmation/{lead_id}")
async def send_lead_confirmation_email(lead_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Envia email de confirmação para um lead de empresa"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    lead = await db.leads_empresa.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead nao encontrado")
    
    html_content, text_content = template_lead_empresa_confirmacao(
        lead.get("responsavel", "Cliente"),
        lead.get("empresa", "Empresa")
    )
    
    result = await send_email(
        to_email=lead["email"],
        to_name=lead.get("responsavel", ""),
        subject="Recebemos seu pedido - NR-1 SOCIAL",
        html_content=html_content,
        text_content=text_content,
        template_type="lead_confirmacao",
        metadata={"lead_id": lead_id},
        db=db
    )
    
    return result
