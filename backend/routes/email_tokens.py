"""
Router de Email e Tokens de Aceite
Gerencia envio de emails, tokens de aceite LGPD, contratos e convites
"""

from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any
from datetime import datetime, timezone, timedelta
import uuid

router = APIRouter(tags=["Email e Tokens"])

# Dependencies - serão injetadas
db = None
get_current_user = None
get_email_config = None
is_email_configured = None
send_email = None
create_acceptance_token = None
InviteToken = None
generate_temp_password = None

# Templates
template_lead_empresa_confirmacao = None
template_lgpd_consent = None
template_contrato_contabilidade = None
template_contrato_representante = None
template_convite_empresa_rh = None
template_followup = None


def set_dependencies(
    database,
    current_user_dep,
    email_config_func,
    email_configured_func,
    send_email_func,
    create_token_func,
    invite_token_class,
    gen_temp_password_func,
    templates: dict
):
    """Injeta todas as dependências necessárias"""
    global db, get_current_user, get_email_config, is_email_configured
    global send_email, create_acceptance_token, InviteToken, generate_temp_password
    global template_lead_empresa_confirmacao, template_lgpd_consent
    global template_contrato_contabilidade, template_contrato_representante
    global template_convite_empresa_rh, template_followup
    
    db = database
    get_current_user = current_user_dep
    get_email_config = email_config_func
    is_email_configured = email_configured_func
    send_email = send_email_func
    create_acceptance_token = create_token_func
    InviteToken = invite_token_class
    generate_temp_password = gen_temp_password_func
    
    template_lead_empresa_confirmacao = templates.get("lead_confirmacao")
    template_lgpd_consent = templates.get("lgpd_consent")
    template_contrato_contabilidade = templates.get("contrato_contabilidade")
    template_contrato_representante = templates.get("contrato_representante")
    template_convite_empresa_rh = templates.get("convite_empresa")
    template_followup = templates.get("followup")


# ============ MODELS ============

class SendEmailRequest(BaseModel):
    template_type: str
    to_email: EmailStr
    to_name: str
    entity_id: Optional[str] = None
    custom_data: Optional[Dict[str, Any]] = {}


class AcceptanceRequest(BaseModel):
    token: str


# ============ EMAIL ENDPOINTS ============

@router.get("/email/config-status")
async def get_email_config_status(current_user: dict = Depends(lambda: get_current_user)):
    """Verifica se o email está configurado (Admin only)"""
    user = await get_current_user(current_user) if callable(get_current_user) else current_user
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    config = get_email_config()
    return {
        "configured": is_email_configured(),
        "smtp_host": config["smtp_host"] or "(nao configurado)",
        "from_address": config["from_address"] or "(nao configurado)",
        "support_email": config["support_email"],
        "app_url": config["app_url"]
    }


@router.get("/email/logs")
async def get_email_logs(
    limit: int = 50,
    status: Optional[str] = None,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Lista logs de emails enviados (Admin only)"""
    user = await get_current_user(current_user) if callable(get_current_user) else current_user
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if status:
        query["status"] = status
    
    logs = await db.email_logs.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return logs


@router.post("/email/send")
async def send_email_endpoint(
    request: SendEmailRequest,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Envia email usando template (Admin only)"""
    user = await get_current_user(current_user) if callable(get_current_user) else current_user
    if user["role"] != "admin":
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


@router.post("/email/send-lead-confirmation/{lead_id}")
async def send_lead_confirmation_email(lead_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Envia email de confirmação para um lead de empresa"""
    user = await get_current_user(current_user) if callable(get_current_user) else current_user
    if user["role"] != "admin":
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


# ============ ACCEPTANCE TOKEN ENDPOINTS (Públicos) ============

@router.get("/aceite/validar/{token}")
async def validate_acceptance_token(token: str):
    """Valida um token de aceite (público)"""
    token_doc = await db.acceptance_tokens.find_one({"token": token}, {"_id": 0})
    
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token invalido ou nao encontrado")
    
    if token_doc.get("used"):
        raise HTTPException(status_code=400, detail="Este token ja foi utilizado")
    
    expires_at = datetime.fromisoformat(token_doc["expires_at"].replace("Z", "+00:00")) if isinstance(token_doc["expires_at"], str) else token_doc["expires_at"]
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Token expirado")
    
    return {
        "valid": True,
        "token_type": token_doc["token_type"],
        "entity_type": token_doc["entity_type"],
        "email": token_doc["email"]
    }


@router.post("/aceite/confirmar/{token}")
async def confirm_acceptance(token: str, request: Request):
    """Confirma aceite usando token (público)"""
    token_doc = await db.acceptance_tokens.find_one({"token": token}, {"_id": 0})
    
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token invalido ou nao encontrado")
    
    if token_doc.get("used"):
        raise HTTPException(status_code=400, detail="Este token ja foi utilizado")
    
    expires_at = datetime.fromisoformat(token_doc["expires_at"].replace("Z", "+00:00")) if isinstance(token_doc["expires_at"], str) else token_doc["expires_at"]
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Token expirado")
    
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    await db.acceptance_tokens.update_one(
        {"token": token},
        {"$set": {
            "used": True,
            "used_at": datetime.now(timezone.utc).isoformat(),
            "used_ip": client_ip,
            "used_user_agent": user_agent
        }}
    )
    
    acceptance_log = {
        "id": str(uuid.uuid4()),
        "token_id": token_doc["id"],
        "token_type": token_doc["token_type"],
        "entity_type": token_doc["entity_type"],
        "entity_id": token_doc["entity_id"],
        "email": token_doc["email"],
        "ip_address": client_ip,
        "user_agent": user_agent,
        "accepted_at": datetime.now(timezone.utc).isoformat()
    }
    await db.acceptance_logs.insert_one(acceptance_log)
    
    if token_doc["token_type"] == "lgpd_consent":
        if token_doc["entity_type"] == "lead":
            await db.leads_empresa.update_one(
                {"id": token_doc["entity_id"]},
                {"$set": {"lgpd_consent": True, "lgpd_consent_at": datetime.now(timezone.utc).isoformat()}}
            )
    
    elif token_doc["token_type"] == "contract_contabilidade":
        await db.contabilidades.update_one(
            {"id": token_doc["entity_id"]},
            {"$set": {
                "status": "ativa",
                "contract_accepted": True,
                "contract_accepted_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    elif token_doc["token_type"] == "contract_representante":
        await db.representantes.update_one(
            {"id": token_doc["entity_id"]},
            {"$set": {
                "contract_accepted": True,
                "contract_accepted_at": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            }}
        )
    
    return {
        "success": True,
        "message": "Aceite confirmado com sucesso",
        "token_type": token_doc["token_type"],
        "accepted_at": acceptance_log["accepted_at"]
    }


@router.get("/aceite/logs")
async def get_acceptance_logs(
    limit: int = 50,
    token_type: Optional[str] = None,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Lista logs de aceites (Admin only)"""
    user = await get_current_user(current_user) if callable(get_current_user) else current_user
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if token_type:
        query["token_type"] = token_type
    
    logs = await db.acceptance_logs.find(query, {"_id": 0}).sort("accepted_at", -1).limit(limit).to_list(limit)
    return logs


# ============ INVITE TOKEN ENDPOINTS ============

@router.get("/invite/validar/{token}")
async def validate_invite_token(token: str):
    """Valida um token de convite de empresa (público)"""
    invite = await db.invite_tokens.find_one({"token": token}, {"_id": 0})
    
    if not invite:
        raise HTTPException(status_code=404, detail="Convite invalido ou nao encontrado")
    
    if invite.get("used"):
        raise HTTPException(status_code=400, detail="Este convite ja foi utilizado")
    
    expires_at = datetime.fromisoformat(invite["expires_at"].replace("Z", "+00:00")) if isinstance(invite["expires_at"], str) else invite["expires_at"]
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Convite expirado")
    
    empresa = await db.empresas.find_one({"id": invite["empresa_id"]}, {"_id": 0, "name": 1})
    
    return {
        "valid": True,
        "email": invite["email"],
        "empresa_id": invite["empresa_id"],
        "empresa_nome": empresa.get("name") if empresa else "Empresa",
        "temp_password": invite["temp_password"]
    }


@router.post("/invite/usar/{token}")
async def use_invite_token(token: str, request: Request):
    """Marca convite como usado após primeiro login"""
    invite = await db.invite_tokens.find_one({"token": token})
    
    if not invite:
        raise HTTPException(status_code=404, detail="Convite nao encontrado")
    
    await db.invite_tokens.update_one(
        {"token": token},
        {"$set": {
            "used": True,
            "used_at": datetime.now(timezone.utc).isoformat(),
            "used_ip": request.client.host if request.client else "unknown"
        }}
    )
    
    return {"success": True}


# ============ DOMAIN CONFIG ENDPOINT ============

@router.get("/config/domain-info")
async def get_domain_config_info(current_user: dict = Depends(lambda: get_current_user)):
    """Retorna informações sobre configuração de domínio próprio"""
    user = await get_current_user(current_user) if callable(get_current_user) else current_user
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    config = get_email_config()
    
    return {
        "current_app_url": config["app_url"],
        "instructions": {
            "title": "Como configurar seu dominio proprio",
            "steps": [
                "1. Acesse o painel DNS do seu provedor de dominio (ex: Registro.br, Cloudflare)",
                "2. Crie um registro CNAME apontando para o endereco do Emergent",
                "3. Exemplo: riscopsico.seudominio.com.br → CNAME → contabilnr1.emergentapp.io",
                "4. Aguarde a propagacao do DNS (pode levar ate 48h)",
                "5. Atualize a variavel APP_URL no arquivo .env do backend",
                "6. Reinicie o servidor para aplicar as mudancas"
            ],
            "dns_records": [
                {
                    "type": "CNAME",
                    "name": "riscopsico (ou @ para dominio raiz)",
                    "value": "contabilnr1.emergentapp.io",
                    "ttl": "3600"
                }
            ],
            "ssl": "O SSL e gerenciado automaticamente pelo Emergent apos configuracao do DNS"
        }
    }
