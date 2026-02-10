from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request, BackgroundTasks, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import requests
import secrets
import hashlib
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
import io

# Import NR-1 Module
from nr1_module import (
    Department, Shift, Role, Unit, Team, SurveyCampaign, SurveyResponse,
    DepartmentCreate, ShiftCreate, RoleCreate, UnitCreate, TeamCreate, TeamUpdate,
    CampaignCreate, SurveySubmission,
    DepartmentUpdate, ShiftUpdate, RoleUpdate,
    CompanyPrivacySettings, PrivacySettingsUpdate, CSVImportResult,
    Colaborador, ColaboradorCreate, ColaboradorUpdate,
    FamiliarSolicitacao, FamiliarSolicitacaoCreate,
    NR1_QUESTIONS, NR1_PULSE_QUESTIONS, ANSWER_OPTIONS, ACTION_PLANS,
    calculate_score, calculate_group_aggregate
)

# Import Email Module
from email_module import (
    EmailLog, AcceptanceToken, InviteToken,
    get_email_config, is_email_configured, send_email,
    create_acceptance_token, generate_temp_password,
    template_lead_empresa_confirmacao, template_lgpd_consent,
    template_contrato_contabilidade, template_contrato_representante,
    template_convite_empresa_rh, template_followup,
    send_welcome_kit_email
)

# Import RBAC Module for Multi-Tenant + Permissions
from rbac_module import (
    UserRole, Permission, AuditActionType, ROLE_PERMISSIONS,
    TenantUser, TenantUserCreate, TenantUserUpdate, TenantUserResponse,
    AuditLog, AuditLogResponse,
    has_permission, get_user_permissions, can_access_department,
    filter_by_tenant, create_audit_entry,
    TenantContext, get_tenant_context, validate_company_access, log_audit_action
)

# Import Complaints Module for Canal de Denúncias
from complaints_module import (
    ComplaintCategory, ComplaintUrgency, ComplaintStatus, ComplaintType,
    ContactPreference, AuditAction,
    ComplaintAttachment, ComplaintMessage, ComplaintAuditEntry,
    ComplaintCreate, ComplaintStatusUpdate, ComplaintMessageCreate, ComplaintSupplementCreate,
    ComplaintCreatedResponse, ComplaintTrackingResponse, ComplaintDetailResponse,
    ComplaintListItem, OuvidoriaStats,
    generate_protocol, generate_tracking_password, hash_tracking_password, verify_tracking_password,
    encrypt_sensitive_data, decrypt_sensitive_data,
    RateLimitTracker, CATEGORY_LABELS, STATUS_LABELS, URGENCY_LABELS
)

# Import Evidências RH Module
from evidencias_rh_module import (
    PolicyStatus, PolicyType, AckStatus,
    ActionItemStatus, ActionItemPriority,
    EventType, EventStatus, CheckInMethod,
    AlertType, AlertSeverity,
    PolicyAttachment, PolicyCreate, PolicyUpdate, PolicyAck, PolicyResponse,
    ActionItemEvidence, ActionItemCreate, ActionItemUpdate, ActionItemStatusUpdate, ActionItemResponse,
    EventAttachment, EventAttendance, EventCreate, EventUpdate, EventResponse,
    AlertRule, AlertInstance, AlertRuleCreate,
    POLICY_TYPE_LABELS, POLICY_STATUS_LABELS,
    ACTION_STATUS_LABELS, ACTION_PRIORITY_LABELS,
    EVENT_TYPE_LABELS, EVENT_STATUS_LABELS, ALERT_TYPE_LABELS,
    generate_event_public_id, calculate_ack_deadline, check_action_overdue
)

# Import Telepsicologia Module
from telepsico_module import (
    RiskLevel, ConvocationStatus, PreventivePlanStatus,
    TelePsicoConfig, HighRiskSector, ColaboradorConvocation, PreventivePlan,
    ConvocationCreate, ConvocationUpdate, MonthlyReport,
    RISK_LEVEL_LABELS, CONVOCATION_STATUS_LABELS, PREVENTIVE_STATUS_LABELS,
    DEFAULT_PREVENTIVE_CHECKLIST, get_risk_color, calculate_risk_level
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Import Meeting Module Routers
import sys
sys.path.insert(0, str(ROOT_DIR))
from routes.meetings import create_meetings_router
from routes.minutes import create_minutes_router
from routes.signatures import create_signatures_router
from routes.pulse import create_pulse_router
from routes import portal_colaborador
from routes import reports as reports_router
from routes import admin as admin_router
from routes import crm as crm_router
from routes import financeiro as financeiro_router
from routes import treinamentos as treinamentos_router
from routes import nr1_structure as nr1_structure_router
from routes import ownership as ownership_router
from routes import rate_limiting as rate_limiting_router
from routes import materials as materials_router
from routes import checkout as checkout_router

JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def generate_temp_password(length: int = 10) -> str:
    """Generate a temporary password with 1 uppercase, 1 lowercase, and 4+ numbers"""
    import random
    import string
    uppercase = random.choice(string.ascii_uppercase)
    lowercase = random.choice(string.ascii_lowercase)
    numbers = ''.join(random.choices(string.digits, k=4))
    remaining = ''.join(random.choices(string.ascii_letters + string.digits, k=length-6))
    password = list(uppercase + lowercase + numbers + remaining)
    random.shuffle(password)
    return ''.join(password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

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

# =============================================================================
# TENANT ISOLATION - Access Validation Helper
# =============================================================================

async def require_company_access(company_id: str, current_user: dict) -> TenantContext:
    """
    Validate that the current user has access to the specified company.
    Returns TenantContext if access is granted, raises HTTPException if denied.
    
    Usage:
        ctx = await require_company_access(company_id, current_user)
        # Now use ctx.tenant_id, ctx.can_access(), etc.
    """
    ctx = get_tenant_context(current_user)
    
    # Admin has access to everything
    if current_user["role"] == "admin":
        return ctx
    
    # Empresa users can only access their own company
    if current_user["role"] == "empresa":
        if current_user.get("empresa_id") != company_id:
            raise HTTPException(status_code=403, detail="Acesso negado: você não tem permissão para acessar dados desta empresa")
        return ctx
    
    # Other roles with empresa_id (rh_admin, company_admin, manager, auditor_readonly)
    if current_user.get("empresa_id"):
        if current_user.get("empresa_id") != company_id:
            raise HTTPException(status_code=403, detail="Acesso negado: você não tem permissão para acessar dados desta empresa")
        return ctx
    
    # Contabilidade and Representante don't have direct company access
    if current_user["role"] in ["contabilidade", "representante"]:
        raise HTTPException(status_code=403, detail="Acesso negado: parceiros não têm acesso direto aos dados da empresa")
    
    raise HTTPException(status_code=403, detail="Acesso negado")

# =============================================================================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str
    empresa_id: Optional[str] = None  # Para usuários do tipo "empresa"
    tenant_id: Optional[str] = None  # For self-registered companies
    phone: Optional[str] = None
    is_trial: Optional[bool] = False  # Trial mode flag
    trial_expires_at: Optional[datetime] = None  # Trial expiration date
    trial_days_left: Optional[int] = None  # Calculated field
    allowed_panel: Optional[str] = None  # Panel user is allowed to access: empresa, parceiro, representante, ouvidoria, admin
    created_by: Optional[str] = None  # ID of user who created this user
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str
    rep_id: Optional[str] = None
    cont_id: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    panel: Optional[str] = None  # Panel user is trying to login: empresa, parceiro, representante, ouvidoria, admin

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: User

class Representante(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: Optional[str] = None
    region: Optional[str] = None
    commission_rate: float = 0.20  # 20% comissão recorrente mensal (PADRÃO OFICIAL)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Contabilidade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: Optional[str] = None
    cnpj: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    rep_id: Optional[str] = None
    status: str = "pre_lead"
    commission_rate: float = 0.20  # 20% comissão recorrente mensal (PADRÃO OFICIAL)
    first_activation_bonus_paid: bool = False  # Flag para bônus R$400 do representante
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Empresa(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    cnpj: str
    city: Optional[str] = None
    state: Optional[str] = None
    employees_count: Optional[str] = None
    sectors: List[str] = []
    shifts: List[str] = []
    cont_id: Optional[str] = None
    rep_id: Optional[str] = None
    # === OWNERSHIP FIELDS (TAREFA 5) ===
    rep_owner_id: Optional[str] = None  # Representante dono do lead
    accounting_owner_id: Optional[str] = None  # Contabilidade dona do lead
    ownership_expires_at: Optional[str] = None  # Data de expiração do ownership (30 dias após LGPD)
    ownership_status: str = "pending"  # pending, active, expired, converted
    # ===================================
    is_active: bool = True
    has_portal: bool = False
    has_telemedicina: bool = False
    finance_email: Optional[str] = None
    asaas_customer_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Avaliacao(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    title: str
    description: Optional[str] = None
    status: str = "pendente"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Treinamento(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = None
    video_url: str
    tipo: str  # 'gestores' ou 'colaboradores'
    order: int = 1
    duration_minutes: Optional[int] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# === TAREFA 6: KITS E CONTRATOS DIGITAIS ===

class Material(BaseModel):
    """Material da biblioteca (PDF, DOC, etc.)"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = None
    file_name: str  # Nome do arquivo no storage
    file_type: str  # pdf, doc, docx, xlsx, etc.
    file_size: int  # Tamanho em bytes
    category: str  # kit_contabilidade, kit_representante, kit_empresa, geral
    tags: List[str] = []  # proposta, pitch, faq, contrato, roteiro, script, regras
    is_active: bool = True
    download_count: int = 0
    uploaded_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ContractSignature(BaseModel):
    """Registro de assinatura de contrato digital"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_email: str
    user_role: str  # contabilidade, representante, empresa
    entity_id: Optional[str] = None  # ID da contabilidade, representante ou empresa
    contract_type: str  # contrato_contabilidade, contrato_representante, contrato_empresa
    contract_version: str = "1.0"
    # Dados capturados no aceite
    signer_name: str
    signer_document: str  # CPF ou CNPJ
    accepted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    ip_address: str
    user_agent: str
    # Checkbox de aceite
    terms_accepted: bool = True
    privacy_accepted: bool = True

# ============ TAREFA 19: ADITIVOS DIGITAIS DE COMISSÃO ============

class CommissionAddendum(BaseModel):
    """Aditivo digital de comissão - documento versionado"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    version: str  # "1.0", "1.1", "2.0" etc
    title: str  # "Aditivo de Comissões v1.0"
    description: str  # Resumo das mudanças
    applies_to: List[str]  # ["contabilidade", "representante"]
    # Conteúdo do aditivo
    content_html: str  # HTML formatado
    content_text: str  # Versão texto puro
    # Regras de comissão
    commission_rules: Dict[str, Any] = {}  # {"contabilidade": 30, "representante": 10, "telemedicina": {...}}
    # Status
    status: str = "draft"  # draft, active, superseded
    effective_date: Optional[datetime] = None  # Data de entrada em vigor
    superseded_by: Optional[str] = None  # ID do aditivo que substituiu este
    # Metadados
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    published_at: Optional[datetime] = None
    requires_signature: bool = True  # Se parceiros precisam assinar

class AddendumSignature(BaseModel):
    """Registro de assinatura de aditivo digital"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    addendum_id: str
    addendum_version: str
    user_id: str
    user_email: str
    user_role: str  # contabilidade, representante
    entity_id: Optional[str] = None  # ID da contabilidade ou representante
    # Dados capturados no aceite
    signer_name: str
    signer_document: str  # CPF ou CNPJ
    accepted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    ip_address: str
    user_agent: str

class TreinamentoProgress(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    user_id: Optional[str] = None
    treinamento_id: str
    completed: bool = False
    completed_at: Optional[datetime] = None

class ContactForm(BaseModel):
    name: str
    email: EmailStr
    company: Optional[str] = None
    message: str

class ContabilidadeParceiraLead(BaseModel):
    nome_contabilidade: str
    cnpj: str
    cidade: str
    uf: str
    responsavel: str
    email: EmailStr
    whatsapp: str
    aceite_comunicacoes: bool = False

# ============ LEADS ENDPOINTS ============

@api_router.post("/leads/contabilidade-parceira")
async def create_contabilidade_parceira_lead(lead: ContabilidadeParceiraLead):
    """Cadastro de lead de contabilidade parceira - Kit do Parceiro"""
    # Verificar se já existe
    existing = await db.leads_contabilidade.find_one({"email": lead.email})
    if existing:
        # Atualizar dados existentes
        await db.leads_contabilidade.update_one(
            {"email": lead.email},
            {"$set": {
                **lead.model_dump(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        return {"message": "Lead atualizado", "status": "updated"}
    
    # Criar novo lead
    lead_dict = lead.model_dump()
    lead_dict["id"] = str(uuid.uuid4())
    lead_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    lead_dict["status"] = "novo"
    lead_dict["kit_enviado"] = False
    
    await db.leads_contabilidade.insert_one(lead_dict)
    
    # TODO: Integrar com serviço de email para enviar o Kit automaticamente
    
    return {"message": "Lead cadastrado com sucesso", "status": "created", "id": lead_dict["id"]}

@api_router.get("/leads/contabilidade-parceira")
async def list_contabilidade_leads(current_user: dict = Depends(get_current_user)):
    """Lista todos os leads de contabilidades parceiras (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    leads = await db.leads_contabilidade.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return leads

@api_router.put("/leads/contabilidade-parceira/{lead_id}/marcar-kit-enviado")
async def marcar_kit_enviado(lead_id: str, current_user: dict = Depends(get_current_user)):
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

@api_router.post("/leads/empresa")
async def create_empresa_lead(lead: EmpresaLead):
    """Cadastro de lead de empresa interessada"""
    lead_dict = lead.model_dump()
    lead_dict["id"] = str(uuid.uuid4())
    lead_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    lead_dict["status"] = "novo"
    lead_dict["tipo"] = "empresa"
    
    await db.leads_empresa.insert_one(lead_dict)
    
    # Enviar email de confirmacao (se SMTP configurado)
    if is_email_configured():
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

# ============ LEADS REPRESENTANTE ============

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

@api_router.post("/leads/representante")
async def create_representante_lead(lead: RepresentanteLead):
    """Cadastro de lead de representante interessado"""
    lead_dict = lead.model_dump()
    lead_dict["id"] = str(uuid.uuid4())
    lead_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.leads_representante.insert_one(lead_dict)
    
    # Enviar email de contrato (se SMTP configurado)
    if is_email_configured():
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

@api_router.get("/leads/representante")
async def list_representante_leads(current_user: dict = Depends(get_current_user)):
    """Lista todos os leads de representantes (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    leads = await db.leads_representante.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return leads

# ============ EMAIL & ACCEPTANCE TOKENS ============

class SendEmailRequest(BaseModel):
    template_type: str  # lead_confirmacao, lgpd_consent, contrato_contabilidade, contrato_representante, convite_empresa, followup
    to_email: EmailStr
    to_name: str
    entity_id: Optional[str] = None
    custom_data: Optional[Dict[str, Any]] = {}

class AcceptanceRequest(BaseModel):
    token: str

@api_router.get("/email/config-status")
async def get_email_config_status(current_user: dict = Depends(get_current_user)):
    """Verifica se o email está configurado (Admin only)"""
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

@api_router.get("/email/logs")
async def get_email_logs(
    limit: int = 50,
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista logs de emails enviados (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if status:
        query["status"] = status
    
    logs = await db.email_logs.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return logs

@api_router.post("/email/send")
async def send_email_endpoint(
    request: SendEmailRequest,
    current_user: dict = Depends(get_current_user)
):
    """Envia email usando template (Admin only)"""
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
        # Criar token de aceite LGPD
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
        # Criar token de aceite contrato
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
        # Criar token de aceite contrato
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
        
        # Gerar senha temporária
        temp_password = generate_temp_password()
        
        # Criar token de convite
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
    
    # Enviar email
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

@api_router.post("/email/send-lead-confirmation/{lead_id}")
async def send_lead_confirmation_email(lead_id: str, current_user: dict = Depends(get_current_user)):
    """Envia email de confirmação para um lead de empresa"""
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

# ============ ACCEPTANCE ENDPOINTS (Públicos) ============

@api_router.get("/aceite/validar/{token}")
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

@api_router.post("/aceite/confirmar/{token}")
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
    
    # Capturar IP e User-Agent
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    # Marcar token como usado
    await db.acceptance_tokens.update_one(
        {"token": token},
        {"$set": {
            "used": True,
            "used_at": datetime.now(timezone.utc).isoformat(),
            "used_ip": client_ip,
            "used_user_agent": user_agent
        }}
    )
    
    # Registrar evento de aceite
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
    
    # Ações específicas por tipo de token
    if token_doc["token_type"] == "lgpd_consent":
        # Atualizar lead/entidade com consentimento LGPD
        if token_doc["entity_type"] == "lead":
            await db.leads_empresa.update_one(
                {"id": token_doc["entity_id"]},
                {"$set": {"lgpd_consent": True, "lgpd_consent_at": datetime.now(timezone.utc).isoformat()}}
            )
    
    elif token_doc["token_type"] == "contract_contabilidade":
        # Ativar contabilidade parceira
        await db.contabilidades.update_one(
            {"id": token_doc["entity_id"]},
            {"$set": {
                "status": "ativa",
                "contract_accepted": True,
                "contract_accepted_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    elif token_doc["token_type"] == "contract_representante":
        # Ativar representante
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

@api_router.get("/aceite/logs")
async def get_acceptance_logs(
    limit: int = 50,
    token_type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista logs de aceites (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if token_type:
        query["token_type"] = token_type
    
    logs = await db.acceptance_logs.find(query, {"_id": 0}).sort("accepted_at", -1).limit(limit).to_list(limit)
    return logs

# ============ INVITE TOKENS (Convite Empresa) ============

@api_router.get("/invite/validar/{token}")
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
    
    # Buscar dados da empresa
    empresa = await db.empresas.find_one({"id": invite["empresa_id"]}, {"_id": 0, "name": 1})
    
    return {
        "valid": True,
        "email": invite["email"],
        "empresa_id": invite["empresa_id"],
        "empresa_nome": empresa.get("name") if empresa else "Empresa",
        "temp_password": invite["temp_password"]
    }

@api_router.post("/invite/usar/{token}")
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

# ============ DOMAIN CONFIGURATION INFO ============

@api_router.get("/config/domain-info")
async def get_domain_config_info(current_user: dict = Depends(get_current_user)):
    """Retorna informações sobre configuração de domínio próprio"""
    if current_user["role"] != "admin":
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

# ============ NR-1 MODULE ENDPOINTS ============

# --- Company Structure Management ---

@api_router.get("/nr1/questions")
async def get_nr1_questions():
    """Retorna as 15 perguntas do questionário NR-1"""
    return {"questions": NR1_QUESTIONS, "options": ANSWER_OPTIONS}

@api_router.get("/nr1/company/{company_id}/structure")
async def get_company_structure(company_id: str, current_user: dict = Depends(get_current_user)):
    """Retorna a estrutura da empresa (setores, turnos, cargos, unidades)"""
    # Multi-tenant validation
    await require_company_access(company_id, current_user)
    
    departments = await db.nr1_departments.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    shifts = await db.nr1_shifts.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    roles = await db.nr1_roles.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    units = await db.nr1_units.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    
    # Ensure employee_count field exists (default to 0 for legacy data)
    for dept in departments:
        if "employee_count" not in dept:
            dept["employee_count"] = 0
    for shift in shifts:
        if "employee_count" not in shift:
            shift["employee_count"] = 0
    for role in roles:
        if "employee_count" not in role:
            role["employee_count"] = 0
    
    return {
        "departments": departments,
        "shifts": shifts,
        "roles": roles,
        "units": units
    }

@api_router.post("/nr1/company/{company_id}/departments")
async def create_department(company_id: str, data: DepartmentCreate, current_user: dict = Depends(get_current_user)):
    """Criar setor/departamento"""
    await require_company_access(company_id, current_user)
    dept = Department(company_id=company_id, name=data.name, employee_count=data.employee_count)
    await db.nr1_departments.insert_one(dept.model_dump())
    return {"message": "Setor criado", "department": dept.model_dump()}

@api_router.put("/nr1/company/{company_id}/departments/{dept_id}")
async def update_department(company_id: str, dept_id: str, data: DepartmentUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar setor (nome e/ou total de colaboradores)"""
    await require_company_access(company_id, current_user)
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_data:
        await db.nr1_departments.update_one(
            {"id": dept_id, "company_id": company_id},
            {"$set": update_data}
        )
    dept = await db.nr1_departments.find_one({"id": dept_id}, {"_id": 0})
    return {"message": "Setor atualizado", "department": dept}

@api_router.delete("/nr1/company/{company_id}/departments/{dept_id}")
async def delete_department(company_id: str, dept_id: str, current_user: dict = Depends(get_current_user)):
    """Desativar setor (não apaga para manter histórico)"""
    await require_company_access(company_id, current_user)
    await db.nr1_departments.update_one(
        {"id": dept_id, "company_id": company_id},
        {"$set": {"is_active": False}}
    )
    return {"message": "Setor desativado"}

@api_router.post("/nr1/company/{company_id}/shifts")
async def create_shift(company_id: str, data: ShiftCreate, current_user: dict = Depends(get_current_user)):
    """Criar turno"""
    await require_company_access(company_id, current_user)
    shift = Shift(company_id=company_id, name=data.name, employee_count=data.employee_count)
    await db.nr1_shifts.insert_one(shift.model_dump())
    return {"message": "Turno criado", "shift": shift.model_dump()}

# Lista de 30 setores padrão
DEFAULT_SECTORS = [
    "Administrativo", "Almoxarifado", "Atendimento ao Cliente", "Comercial",
    "Compras", "Contabilidade", "Controladoria", "Diretoria", "Engenharia",
    "Expedição", "Facilities", "Financeiro", "Fiscal", "Garantia da Qualidade",
    "Gestão de Pessoas (RH)", "Jurídico", "Logística", "Manutenção", "Marketing",
    "Operacional", "PCP (Planejamento)", "Pesquisa e Desenvolvimento", "Produção",
    "Projetos", "Qualidade", "Recebimento", "Segurança do Trabalho", "Suprimentos",
    "TI (Tecnologia)", "Vendas"
]

# Turnos padrão
DEFAULT_SHIFTS = [
    {"name": "Comercial (08:00-18:00)", "start": "08:00", "end": "18:00"},
    {"name": "Manhã (06:00-14:00)", "start": "06:00", "end": "14:00"},
    {"name": "Tarde (14:00-22:00)", "start": "14:00", "end": "22:00"},
    {"name": "Noite (22:00-06:00)", "start": "22:00", "end": "06:00"},
    {"name": "Administrativo (08:00-12:00 / 13:30-18:00)", "start": "08:00", "end": "18:00"},
]

@api_router.post("/nr1/company/{company_id}/init-defaults")
async def init_company_defaults(company_id: str, force: bool = False, current_user: dict = Depends(get_current_user)):
    """Inicializar/completar setores e turnos padrão para a empresa.
    Se force=True, adiciona setores padrão que estão faltando mesmo que já existam outros."""
    await require_company_access(company_id, current_user)
    
    # Get existing department names
    existing_dept_names = set()
    async for dept in db.nr1_departments.find({"company_id": company_id}, {"name": 1}):
        existing_dept_names.add(dept["name"])
    
    # Get existing shift names
    existing_shift_names = set()
    async for shift in db.nr1_shifts.find({"company_id": company_id}, {"name": 1}):
        existing_shift_names.add(shift["name"])
    
    created_depts = 0
    created_shifts = 0
    
    # Create missing default departments
    if len(existing_dept_names) == 0 or force:
        for sector_name in DEFAULT_SECTORS:
            if sector_name not in existing_dept_names:
                dept = Department(company_id=company_id, name=sector_name, employee_count=0)
                await db.nr1_departments.insert_one(dept.model_dump())
                created_depts += 1
    
    # Create missing default shifts
    if len(existing_shift_names) == 0 or force:
        for shift_data in DEFAULT_SHIFTS:
            if shift_data["name"] not in existing_shift_names:
                shift = Shift(
                    company_id=company_id, 
                    name=shift_data["name"], 
                    employee_count=0
                )
                await db.nr1_shifts.insert_one(shift.model_dump())
                created_shifts += 1
    
    return {
        "message": "Configuração inicial concluída",
        "departments_created": created_depts,
        "shifts_created": created_shifts,
        "existing_departments": len(existing_dept_names),
        "existing_shifts": len(existing_shift_names)
    }

@api_router.get("/nr1/company/{company_id}/sectors-list")
async def get_sectors_list(company_id: str, current_user: dict = Depends(get_current_user)):
    """Retorna lista de setores para dropdown"""
    await require_company_access(company_id, current_user)
    
    # Get existing sectors
    sectors = await db.nr1_departments.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0, "id": 1, "name": 1}
    ).sort("name", 1).to_list(100)
    
    # If no sectors, return defaults
    if not sectors:
        return {
            "sectors": [{"id": None, "name": s} for s in DEFAULT_SECTORS],
            "is_default": True
        }
    
    return {
        "sectors": sectors,
        "is_default": False
    }

@api_router.get("/nr1/company/{company_id}/shifts-list")
async def get_shifts_list(company_id: str, current_user: dict = Depends(get_current_user)):
    """Retorna lista de turnos para dropdown"""
    await require_company_access(company_id, current_user)
    
    # Get existing shifts
    shifts = await db.nr1_shifts.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0, "id": 1, "name": 1}
    ).sort("name", 1).to_list(100)
    
    # If no shifts, return defaults
    if not shifts:
        return {
            "shifts": [{"id": None, "name": s["name"]} for s in DEFAULT_SHIFTS],
            "is_default": True
        }
    
    return {
        "shifts": shifts,
        "is_default": False
    }

@api_router.put("/nr1/company/{company_id}/shifts/{shift_id}")
async def update_shift(company_id: str, shift_id: str, data: ShiftUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar turno (nome e/ou total de colaboradores)"""
    await require_company_access(company_id, current_user)
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_data:
        await db.nr1_shifts.update_one(
            {"id": shift_id, "company_id": company_id},
            {"$set": update_data}
        )
    shift = await db.nr1_shifts.find_one({"id": shift_id}, {"_id": 0})
    return {"message": "Turno atualizado", "shift": shift}

@api_router.delete("/nr1/company/{company_id}/shifts/{shift_id}")
async def delete_shift(company_id: str, shift_id: str, current_user: dict = Depends(get_current_user)):
    """Desativar turno"""
    await require_company_access(company_id, current_user)
    await db.nr1_shifts.update_one(
        {"id": shift_id, "company_id": company_id},
        {"$set": {"is_active": False}}
    )
    return {"message": "Turno desativado"}

@api_router.post("/nr1/company/{company_id}/roles")
async def create_role(company_id: str, data: RoleCreate, current_user: dict = Depends(get_current_user)):
    """Criar cargo macro"""
    await require_company_access(company_id, current_user)
    role = Role(company_id=company_id, name=data.name, employee_count=data.employee_count)
    await db.nr1_roles.insert_one(role.model_dump())
    return {"message": "Cargo criado", "role": role.model_dump()}

@api_router.put("/nr1/company/{company_id}/roles/{role_id}")
async def update_role(company_id: str, role_id: str, data: RoleUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar cargo (nome e/ou total de colaboradores)"""
    await require_company_access(company_id, current_user)
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_data:
        await db.nr1_roles.update_one(
            {"id": role_id, "company_id": company_id},
            {"$set": update_data}
        )
    role = await db.nr1_roles.find_one({"id": role_id}, {"_id": 0})
    return {"message": "Cargo atualizado", "role": role}

@api_router.delete("/nr1/company/{company_id}/roles/{role_id}")
async def delete_role(company_id: str, role_id: str, current_user: dict = Depends(get_current_user)):
    """Desativar cargo"""
    await require_company_access(company_id, current_user)
    await db.nr1_roles.update_one(
        {"id": role_id, "company_id": company_id},
        {"$set": {"is_active": False}}
    )
    return {"message": "Cargo desativado"}

@api_router.post("/nr1/company/{company_id}/units")
async def create_unit(company_id: str, data: UnitCreate, current_user: dict = Depends(get_current_user)):
    """Criar unidade"""
    await require_company_access(company_id, current_user)
    unit = Unit(company_id=company_id, name=data.name)
    await db.nr1_units.insert_one(unit.model_dump())
    return {"message": "Unidade criada", "unit": unit.model_dump()}

@api_router.delete("/nr1/company/{company_id}/units/{unit_id}")
async def delete_unit(company_id: str, unit_id: str, current_user: dict = Depends(get_current_user)):
    """Desativar unidade"""
    await require_company_access(company_id, current_user)
    await db.nr1_units.update_one(
        {"id": unit_id, "company_id": company_id},
        {"$set": {"is_active": False}}
    )
    return {"message": "Unidade desativada"}

# --- Teams (Optional) ---

@api_router.get("/nr1/company/{company_id}/teams")
async def list_teams(company_id: str, current_user: dict = Depends(get_current_user)):
    """Listar equipes da empresa"""
    await require_company_access(company_id, current_user)
    teams = await db.nr1_teams.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    return teams

@api_router.post("/nr1/company/{company_id}/teams")
async def create_team(company_id: str, data: TeamCreate, current_user: dict = Depends(get_current_user)):
    """Criar equipe"""
    await require_company_access(company_id, current_user)
    team = Team(company_id=company_id, name=data.name, department_id=data.department_id, employee_count=data.employee_count)
    await db.nr1_teams.insert_one(team.model_dump())
    return {"message": "Equipe criada", "team": team.model_dump()}

@api_router.put("/nr1/company/{company_id}/teams/{team_id}")
async def update_team(company_id: str, team_id: str, data: TeamUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar equipe"""
    await require_company_access(company_id, current_user)
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_data:
        await db.nr1_teams.update_one({"id": team_id, "company_id": company_id}, {"$set": update_data})
    team = await db.nr1_teams.find_one({"id": team_id}, {"_id": 0})
    return {"message": "Equipe atualizada", "team": team}

@api_router.delete("/nr1/company/{company_id}/teams/{team_id}")
async def delete_team(company_id: str, team_id: str, current_user: dict = Depends(get_current_user)):
    """Desativar equipe"""
    await require_company_access(company_id, current_user)
    await db.nr1_teams.update_one({"id": team_id, "company_id": company_id}, {"$set": {"is_active": False}})
    return {"message": "Equipe desativada"}

# --- Privacy Settings (k-anonimato) ---

@api_router.get("/nr1/company/{company_id}/privacy-settings")
async def get_privacy_settings(company_id: str, current_user: dict = Depends(get_current_user)):
    """Obter configurações de privacidade da empresa"""
    await require_company_access(company_id, current_user)
    
    settings = await db.company_privacy_settings.find_one({"company_id": company_id}, {"_id": 0})
    if not settings:
        # Retornar defaults
        settings = {
            "company_id": company_id,
            "n_min": 5,
            "microenterprise_mode": False,
            "microenterprise_threshold": 10
        }
    
    # Calcular total de colaboradores
    departments = await db.nr1_departments.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    total_employees = sum(d.get("employee_count", 0) for d in departments)
    
    settings["total_employees"] = total_employees
    settings["is_microenterprise"] = total_employees <= settings.get("microenterprise_threshold", 10)
    settings["microenterprise_suggested"] = settings["is_microenterprise"] and not settings.get("microenterprise_mode", False)
    
    return settings

@api_router.put("/nr1/company/{company_id}/privacy-settings")
async def update_privacy_settings(company_id: str, data: PrivacySettingsUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar configurações de privacidade da empresa"""
    await require_company_access(company_id, current_user)
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.company_privacy_settings.update_one(
        {"company_id": company_id},
        {"$set": update_data},
        upsert=True
    )
    
    return {"message": "Configurações de privacidade atualizadas"}

# --- CSV Import ---

@api_router.post("/nr1/company/{company_id}/import/departments")
async def import_departments_csv(company_id: str, file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Importar setores via CSV (colunas: nome, quantidade_colaboradores)"""
    await require_company_access(company_id, current_user)
    
    import csv
    import io
    
    content = await file.read()
    try:
        decoded = content.decode('utf-8-sig')  # Handle BOM
    except:
        decoded = content.decode('latin-1')
    
    reader = csv.DictReader(io.StringIO(decoded), delimiter=';')
    
    imported = 0
    errors = []
    warnings = []
    
    for idx, row in enumerate(reader, start=2):
        try:
            # Aceita variações de nome da coluna
            name = row.get('nome') or row.get('name') or row.get('setor') or row.get('Setor') or row.get('Nome')
            emp_count_str = row.get('quantidade_colaboradores') or row.get('colaboradores') or row.get('qtd') or row.get('employee_count') or '0'
            
            if not name:
                errors.append(f"Linha {idx}: Nome do setor não encontrado")
                continue
            
            name = name.strip()
            if not name:
                continue
            
            try:
                emp_count = int(emp_count_str.strip() or '0')
            except:
                emp_count = 0
                warnings.append(f"Linha {idx}: Quantidade inválida, usando 0")
            
            # Verificar duplicado
            existing = await db.nr1_departments.find_one({"company_id": company_id, "name": name, "is_active": True})
            if existing:
                warnings.append(f"Linha {idx}: Setor '{name}' já existe, ignorado")
                continue
            
            dept = Department(company_id=company_id, name=name, employee_count=emp_count)
            await db.nr1_departments.insert_one(dept.model_dump())
            imported += 1
            
        except Exception as e:
            errors.append(f"Linha {idx}: Erro - {str(e)}")
    
    return {
        "success": len(errors) == 0,
        "imported_count": imported,
        "errors": errors,
        "warnings": warnings
    }

@api_router.post("/nr1/company/{company_id}/import/shifts")
async def import_shifts_csv(company_id: str, file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Importar turnos via CSV (colunas: nome, quantidade_colaboradores)"""
    await require_company_access(company_id, current_user)
    
    import csv
    import io
    
    content = await file.read()
    try:
        decoded = content.decode('utf-8-sig')
    except:
        decoded = content.decode('latin-1')
    
    reader = csv.DictReader(io.StringIO(decoded), delimiter=';')
    
    imported = 0
    errors = []
    warnings = []
    
    for idx, row in enumerate(reader, start=2):
        try:
            name = row.get('nome') or row.get('name') or row.get('turno') or row.get('Turno') or row.get('Nome')
            emp_count_str = row.get('quantidade_colaboradores') or row.get('colaboradores') or row.get('qtd') or row.get('employee_count') or '0'
            
            if not name:
                errors.append(f"Linha {idx}: Nome do turno não encontrado")
                continue
            
            name = name.strip()
            if not name:
                continue
            
            try:
                emp_count = int(emp_count_str.strip() or '0')
            except:
                emp_count = 0
                warnings.append(f"Linha {idx}: Quantidade inválida, usando 0")
            
            existing = await db.nr1_shifts.find_one({"company_id": company_id, "name": name, "is_active": True})
            if existing:
                warnings.append(f"Linha {idx}: Turno '{name}' já existe, ignorado")
                continue
            
            shift = Shift(company_id=company_id, name=name, employee_count=emp_count)
            await db.nr1_shifts.insert_one(shift.model_dump())
            imported += 1
            
        except Exception as e:
            errors.append(f"Linha {idx}: Erro - {str(e)}")
    
    return {
        "success": len(errors) == 0,
        "imported_count": imported,
        "errors": errors,
        "warnings": warnings
    }

@api_router.post("/nr1/company/{company_id}/import/roles")
async def import_roles_csv(company_id: str, file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Importar cargos via CSV (colunas: nome, quantidade_colaboradores)"""
    await require_company_access(company_id, current_user)
    
    import csv
    import io
    
    content = await file.read()
    try:
        decoded = content.decode('utf-8-sig')
    except:
        decoded = content.decode('latin-1')
    
    reader = csv.DictReader(io.StringIO(decoded), delimiter=';')
    
    imported = 0
    errors = []
    warnings = []
    
    for idx, row in enumerate(reader, start=2):
        try:
            name = row.get('nome') or row.get('name') or row.get('cargo') or row.get('Cargo') or row.get('Nome')
            emp_count_str = row.get('quantidade_colaboradores') or row.get('colaboradores') or row.get('qtd') or row.get('employee_count') or '0'
            
            if not name:
                errors.append(f"Linha {idx}: Nome do cargo não encontrado")
                continue
            
            name = name.strip()
            if not name:
                continue
            
            try:
                emp_count = int(emp_count_str.strip() or '0')
            except:
                emp_count = 0
                warnings.append(f"Linha {idx}: Quantidade inválida, usando 0")
            
            existing = await db.nr1_roles.find_one({"company_id": company_id, "name": name, "is_active": True})
            if existing:
                warnings.append(f"Linha {idx}: Cargo '{name}' já existe, ignorado")
                continue
            
            role = Role(company_id=company_id, name=name, employee_count=emp_count)
            await db.nr1_roles.insert_one(role.model_dump())
            imported += 1
            
        except Exception as e:
            errors.append(f"Linha {idx}: Erro - {str(e)}")
    
    return {
        "success": len(errors) == 0,
        "imported_count": imported,
        "errors": errors,
        "warnings": warnings
    }

@api_router.get("/nr1/company/{company_id}/import/template")
async def get_csv_template(company_id: str, type: str = "departments"):
    """Baixar template CSV para importação"""
    import io
    
    templates = {
        "departments": "nome;quantidade_colaboradores\nProducao;50\nAdministrativo;20\nLogistica;15",
        "shifts": "nome;quantidade_colaboradores\nManha;30\nTarde;25\nNoite;20",
        "roles": "nome;quantidade_colaboradores\nOperacional;50\nAdministrativo;20\nLideranca;10\nDiretoria;5"
    }
    
    content = templates.get(type, templates["departments"])
    
    return StreamingResponse(
        io.BytesIO(content.encode('utf-8-sig')),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=template_{type}.csv"}
    )

# --- Campaign Management ---

@api_router.get("/nr1/company/{company_id}/campaigns")
async def get_campaigns(company_id: str, current_user: dict = Depends(get_current_user)):
    """Listar campanhas/rodadas da empresa"""
    await require_company_access(company_id, current_user)
    campaigns = await db.nr1_campaigns.find(
        {"company_id": company_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Add response count for each campaign
    for c in campaigns:
        c["response_count"] = await db.nr1_responses.count_documents({"campaign_id": c["id"]})
    
    return campaigns

@api_router.post("/nr1/company/{company_id}/campaigns")
async def create_campaign(company_id: str, data: CampaignCreate, current_user: dict = Depends(get_current_user)):
    """Criar nova campanha/rodada"""
    await require_company_access(company_id, current_user)
    # Gerar token único curto
    token = str(uuid.uuid4())[:8].upper()
    
    # Buscar dados da empresa para mensagem WhatsApp
    empresa = await db.empresas.find_one({"id": company_id}, {"_id": 0, "name": 1})
    empresa_name = empresa["name"] if empresa else "Empresa"
    
    # Gerar mensagem WhatsApp padrão
    base_url = os.environ.get("APP_URL", "https://portal-refactor-2.preview.emergentagent.com")
    survey_url = f"{base_url}/responder/{token}"
    
    whatsapp_msg = f"""Olá! 👋

A *{empresa_name}* está realizando uma pesquisa rápida e anônima sobre o ambiente de trabalho.

📋 *{data.name}*
⏱️ Tempo: 5-10 minutos
🔒 100% anônimo

Acesse aqui: {survey_url}

Sua participação é muito importante!

RH"""
    
    campaign = SurveyCampaign(
        company_id=company_id,
        name=data.name,
        description=data.description,
        start_date=data.start_date,
        end_date=data.end_date,
        created_by_user_id=current_user["id"],
        token=token,
        min_responses_per_group=data.min_responses_per_group,
        target_responses=data.target_responses,
        distribution_mode=data.distribution_mode,
        whatsapp_message=whatsapp_msg
    )
    await db.nr1_campaigns.insert_one(campaign.model_dump())
    
    # Audit log - Campaign created
    audit_entry = create_audit_entry(
        tenant_id=company_id,
        user_id=current_user["id"],
        user_email=current_user.get("email", ""),
        action_type=AuditActionType.CAMPAIGN_CREATED,
        entity="campaign",
        entity_id=campaign.id,
        metadata={"campaign_name": data.name, "token": token}
    )
    await db.audit_logs.insert_one(audit_entry)
    
    return {"message": "Campanha criada", "campaign": campaign.model_dump()}

@api_router.put("/nr1/campaigns/{campaign_id}/status")
async def update_campaign_status(campaign_id: str, status: str, current_user: dict = Depends(get_current_user)):
    """Alterar status da campanha (draft, open, closed)"""
    if status not in ["draft", "open", "closed"]:
        raise HTTPException(status_code=400, detail="Status inválido")
    
    # Get campaign to validate tenant access
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    await require_company_access(campaign["company_id"], current_user)
    
    old_status = campaign.get("status", "draft")
    
    await db.nr1_campaigns.update_one(
        {"id": campaign_id},
        {"$set": {"status": status}}
    )
    
    # Audit log - Campaign status changed
    action_type = AuditActionType.CAMPAIGN_STARTED if status == "open" else (
        AuditActionType.CAMPAIGN_CLOSED if status == "closed" else AuditActionType.CAMPAIGN_UPDATED
    )
    audit_entry = create_audit_entry(
        tenant_id=campaign["company_id"],
        user_id=current_user["id"],
        user_email=current_user.get("email", ""),
        action_type=action_type,
        entity="campaign",
        entity_id=campaign_id,
        metadata={"old_status": old_status, "new_status": status}
    )
    await db.audit_logs.insert_one(audit_entry)
    
    return {"message": f"Campanha atualizada para {status}"}

@api_router.get("/nr1/campaigns/{campaign_id}")
async def get_campaign(campaign_id: str, current_user: dict = Depends(get_current_user)):
    """Obter detalhes da campanha com estatísticas"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Validate tenant access
    await require_company_access(campaign["company_id"], current_user)
    
    # Estatísticas básicas
    campaign["response_count"] = await db.nr1_responses.count_documents({"campaign_id": campaign_id})
    
    # Estatísticas por setor
    pipeline = [
        {"$match": {"campaign_id": campaign_id}},
        {"$group": {
            "_id": "$department_id",
            "count": {"$sum": 1},
            "avg_score": {"$avg": "$score_percentage"}
        }}
    ]
    dept_stats = await db.nr1_responses.aggregate(pipeline).to_list(100)
    campaign["stats_by_department"] = {s["_id"]: {"count": s["count"], "avg_score": s["avg_score"]} for s in dept_stats}
    
    # Estatísticas por turno
    pipeline_shift = [
        {"$match": {"campaign_id": campaign_id}},
        {"$group": {
            "_id": "$shift_id",
            "count": {"$sum": 1},
            "avg_score": {"$avg": "$score_percentage"}
        }}
    ]
    shift_stats = await db.nr1_responses.aggregate(pipeline_shift).to_list(100)
    campaign["stats_by_shift"] = {s["_id"]: {"count": s["count"], "avg_score": s["avg_score"]} for s in shift_stats}
    
    return campaign

# --- TAREFA 7: Endpoint público para responder via token ---

@api_router.get("/nr1/survey/{token}")
async def get_survey_by_token(token: str):
    """Obter dados da campanha pelo token (endpoint público)"""
    campaign = await db.nr1_campaigns.find_one({"token": token.upper()}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campaign["status"] != "open":
        raise HTTPException(status_code=400, detail="Esta campanha não está aberta para respostas")
    
    company = await db.empresas.find_one({"id": campaign["company_id"]}, {"_id": 0, "name": 1, "id": 1})
    departments = await db.nr1_departments.find({"company_id": campaign["company_id"], "is_active": True}, {"_id": 0}).to_list(100)
    shifts = await db.nr1_shifts.find({"company_id": campaign["company_id"], "is_active": True}, {"_id": 0}).to_list(100)
    roles = await db.nr1_roles.find({"company_id": campaign["company_id"], "is_active": True}, {"_id": 0}).to_list(100)
    
    # Check if this is demo company - add flag for frontend redirect
    is_demo = campaign["company_id"] == DEMO_COMPANY_ID
    
    return {
        "company": company,
        "campaign": {
            "id": campaign["id"],
            "name": campaign["name"],
            "description": campaign.get("description"),
            "end_date": campaign.get("end_date")
        },
        "departments": departments,
        "shifts": shifts,
        "roles": roles,
        "questions": NR1_QUESTIONS,
        "options": ANSWER_OPTIONS,
        "is_demo": is_demo,
        "redirect_to_simulator": is_demo
    }


# ============ PULSE SURVEYS & HISTORICAL COMPARISON ============

@api_router.get("/nr1/company/{company_id}/campaigns/history")
async def get_campaigns_history(company_id: str, current_user: dict = Depends(get_current_user)):
    """Get historical campaign data for comparison - shows evolution over time"""
    await require_company_access(company_id, current_user)
    
    # Get all closed campaigns with their aggregate scores
    campaigns = await db.nr1_campaigns.find(
        {"company_id": company_id, "status": "closed"},
        {"_id": 0}
    ).sort("end_date", 1).to_list(50)
    
    history = []
    for c in campaigns:
        # Get aggregate stats for this campaign
        responses = await db.nr1_responses.find(
            {"campaign_id": c["id"]},
            {"_id": 0, "score_percentage": 1, "risk_level": 1}
        ).to_list(1000)
        
        if not responses:
            continue
        
        total_responses = len(responses)
        avg_score = sum(r["score_percentage"] for r in responses) / total_responses if total_responses > 0 else 0
        
        risk_counts = {"low": 0, "medium": 0, "high": 0}
        for r in responses:
            risk_counts[r["risk_level"]] = risk_counts.get(r["risk_level"], 0) + 1
        
        history.append({
            "campaign_id": c["id"],
            "campaign_name": c["name"],
            "campaign_type": c.get("campaign_type", "baseline"),
            "end_date": c.get("end_date"),
            "created_at": c.get("created_at"),
            "total_responses": total_responses,
            "avg_score": round(avg_score, 1),
            "risk_distribution": {
                "low": round(risk_counts["low"] / total_responses * 100, 1) if total_responses > 0 else 0,
                "medium": round(risk_counts["medium"] / total_responses * 100, 1) if total_responses > 0 else 0,
                "high": round(risk_counts["high"] / total_responses * 100, 1) if total_responses > 0 else 0
            },
            "risk_counts": risk_counts
        })
    
    # Calculate trends if we have multiple campaigns
    trends = {}
    if len(history) >= 2:
        first = history[0]
        last = history[-1]
        trends = {
            "score_change": round(last["avg_score"] - first["avg_score"], 1),
            "score_trend": "improving" if last["avg_score"] > first["avg_score"] else "declining" if last["avg_score"] < first["avg_score"] else "stable",
            "high_risk_change": round(last["risk_distribution"]["high"] - first["risk_distribution"]["high"], 1),
            "campaigns_count": len(history)
        }
    
    return {
        "company_id": company_id,
        "history": history,
        "trends": trends
    }


@api_router.post("/nr1/company/{company_id}/campaigns/pulse")
async def create_pulse_campaign(company_id: str, data: CampaignCreate, current_user: dict = Depends(get_current_user)):
    """Create a pulse survey (shorter questionnaire for follow-up)"""
    await require_company_access(company_id, current_user)
    
    # Generate unique token
    token = str(uuid.uuid4())[:8].upper()
    
    # Get company name
    empresa = await db.empresas.find_one({"id": company_id}, {"_id": 0, "name": 1})
    empresa_name = empresa["name"] if empresa else "Empresa"
    
    # Generate WhatsApp message for pulse
    base_url = os.environ.get("APP_URL", "https://portal-refactor-2.preview.emergentagent.com")
    survey_url = f"{base_url}/responder/{token}"
    
    whatsapp_msg = f"""Olá! 👋

A *{empresa_name}* está realizando uma pesquisa rápida de acompanhamento.

📋 *{data.name}*
⏱️ Tempo: apenas 2 minutos
🔒 100% anônimo

Acesse aqui: {survey_url}

Sua participação é muito importante para melhorarmos!

RH"""
    
    campaign = SurveyCampaign(
        company_id=company_id,
        name=data.name,
        description=data.description or "Pesquisa de pulso - acompanhamento rápido",
        start_date=data.start_date,
        end_date=data.end_date,
        created_by_user_id=current_user["id"],
        token=token,
        min_responses_per_group=data.min_responses_per_group,
        target_responses=data.target_responses,
        distribution_mode=data.distribution_mode,
        whatsapp_message=whatsapp_msg,
        campaign_type="pulse",
        parent_campaign_id=data.parent_campaign_id,
        is_pulse=True
    )
    
    campaign_dict = campaign.model_dump()
    campaign_dict["campaign_type"] = "pulse"
    campaign_dict["is_pulse"] = True
    campaign_dict["parent_campaign_id"] = data.parent_campaign_id
    
    await db.nr1_campaigns.insert_one(campaign_dict)
    
    return {
        "message": "Campanha de pulso criada",
        "campaign": campaign_dict,
        "questions": NR1_PULSE_QUESTIONS,
        "whatsapp_message": whatsapp_msg
    }


@api_router.get("/nr1/pulse/questions")
async def get_pulse_questions():
    """Get pulse survey questions (public endpoint)"""
    return {
        "questions": NR1_PULSE_QUESTIONS,
        "options": ANSWER_OPTIONS,
        "estimated_time": "2 minutos"
    }


@api_router.get("/nr1/survey/{token}/pulse")
async def get_pulse_survey_by_token(token: str):
    """Get pulse survey data by token (public endpoint)"""
    campaign = await db.nr1_campaigns.find_one({"token": token.upper()}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campaign["status"] != "open":
        raise HTTPException(status_code=400, detail="Esta campanha não está aberta para respostas")
    
    # Check if it's a pulse campaign
    is_pulse = campaign.get("is_pulse", False) or campaign.get("campaign_type") == "pulse"
    
    # Get departments, shifts, roles for the company
    departments = await db.nr1_departments.find(
        {"company_id": campaign["company_id"], "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    shifts = await db.nr1_shifts.find(
        {"company_id": campaign["company_id"], "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    roles = await db.nr1_roles.find(
        {"company_id": campaign["company_id"], "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    # Return pulse questions if it's a pulse campaign
    questions = NR1_PULSE_QUESTIONS if is_pulse else NR1_QUESTIONS
    
    return {
        "campaign_id": campaign["id"],
        "campaign_name": campaign["name"],
        "campaign_type": campaign.get("campaign_type", "baseline"),
        "is_pulse": is_pulse,
        "company_id": campaign["company_id"],
        "departments": departments,
        "shifts": shifts,
        "roles": roles,
        "questions": questions,
        "options": ANSWER_OPTIONS,
        "estimated_time": "2 minutos" if is_pulse else "5-10 minutos"
    }


@api_router.get("/nr1/campaigns/{campaign_id}/compare/{baseline_id}")
async def compare_campaigns(campaign_id: str, baseline_id: str, current_user: dict = Depends(get_current_user)):
    """Compare two campaigns (typically a pulse vs baseline)"""
    # Get both campaigns
    current_campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    baseline_campaign = await db.nr1_campaigns.find_one({"id": baseline_id}, {"_id": 0})
    
    if not current_campaign or not baseline_campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Validate access
    await require_company_access(current_campaign["company_id"], current_user)
    
    # Get responses for both campaigns
    current_responses = await db.nr1_responses.find(
        {"campaign_id": campaign_id},
        {"_id": 0, "score_percentage": 1, "risk_level": 1, "department_id": 1}
    ).to_list(1000)
    
    baseline_responses = await db.nr1_responses.find(
        {"campaign_id": baseline_id},
        {"_id": 0, "score_percentage": 1, "risk_level": 1, "department_id": 1}
    ).to_list(1000)
    
    # Calculate stats
    def calc_stats(responses):
        if not responses:
            return {"avg_score": 0, "risk_counts": {"low": 0, "medium": 0, "high": 0}, "total": 0}
        total = len(responses)
        avg = sum(r["score_percentage"] for r in responses) / total
        risk_counts = {"low": 0, "medium": 0, "high": 0}
        for r in responses:
            risk_counts[r["risk_level"]] = risk_counts.get(r["risk_level"], 0) + 1
        return {
            "avg_score": round(avg, 1),
            "risk_counts": risk_counts,
            "risk_distribution": {
                "low": round(risk_counts["low"] / total * 100, 1),
                "medium": round(risk_counts["medium"] / total * 100, 1),
                "high": round(risk_counts["high"] / total * 100, 1)
            },
            "total": total
        }
    
    current_stats = calc_stats(current_responses)
    baseline_stats = calc_stats(baseline_responses)
    
    # Calculate changes
    score_change = round(current_stats["avg_score"] - baseline_stats["avg_score"], 1)
    high_risk_change = round(
        current_stats["risk_distribution"]["high"] - baseline_stats["risk_distribution"]["high"], 1
    ) if current_stats["total"] > 0 and baseline_stats["total"] > 0 else 0
    
    return {
        "current_campaign": {
            "id": campaign_id,
            "name": current_campaign["name"],
            "type": current_campaign.get("campaign_type", "pulse"),
            "stats": current_stats
        },
        "baseline_campaign": {
            "id": baseline_id,
            "name": baseline_campaign["name"],
            "type": baseline_campaign.get("campaign_type", "baseline"),
            "stats": baseline_stats
        },
        "comparison": {
            "score_change": score_change,
            "score_trend": "improving" if score_change > 0 else "declining" if score_change < 0 else "stable",
            "high_risk_change": high_risk_change,
            "high_risk_trend": "improving" if high_risk_change < 0 else "worsening" if high_risk_change > 0 else "stable"
        }
    }


@api_router.post("/nr1/survey/{token}/submit")
async def submit_survey_by_token(token: str, data: SurveySubmission):
    """Submeter resposta via token (endpoint público)"""
    campaign = await db.nr1_campaigns.find_one({"token": token.upper()}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campaign["status"] != "open":
        raise HTTPException(status_code=400, detail="Esta campanha não está aberta para respostas")
    
    # Calcular score
    score_total, score_percentage, risk_level = calculate_score(data.answers)
    
    response = SurveyResponse(
        company_id=campaign["company_id"],
        campaign_id=campaign["id"],
        department_id=data.department_id,
        shift_id=data.shift_id,
        role_id=data.role_id,
        unit_id=data.unit_id,
        answers=data.answers,
        score_total=score_total,
        score_percentage=score_percentage,
        risk_level=risk_level
    )
    
    await db.nr1_responses.insert_one(response.model_dump())
    
    return {"message": "Resposta registrada com sucesso! Obrigado pela participação.", "id": response.id}

# --- TAREFA 7: Dashboard em tempo real ---

@api_router.get("/nr1/campaigns/{campaign_id}/realtime")
async def get_campaign_realtime(campaign_id: str, current_user: dict = Depends(get_current_user)):
    """Estatísticas em tempo real da campanha com regras de k-anonimato"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Validate tenant access
    await require_company_access(campaign["company_id"], current_user)
    
    company_id = campaign["company_id"]
    
    # Buscar configurações de privacidade da empresa (k-anonimato)
    privacy_settings = await db.company_privacy_settings.find_one({"company_id": company_id}, {"_id": 0})
    n_min = privacy_settings.get("n_min", 5) if privacy_settings else campaign.get("min_responses_per_group", 5)
    microenterprise_mode = privacy_settings.get("microenterprise_mode", False) if privacy_settings else False
    
    # Buscar estrutura da empresa (com employee_count)
    departments = await db.nr1_departments.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    shifts = await db.nr1_shifts.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    roles = await db.nr1_roles.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    
    dept_map = {d["id"]: {"name": d["name"], "employee_count": d.get("employee_count", 0)} for d in departments}
    shift_map = {s["id"]: {"name": s["name"], "employee_count": s.get("employee_count", 0)} for s in shifts}
    role_map = {r["id"]: {"name": r["name"], "employee_count": r.get("employee_count", 0)} for r in roles}
    
    # Total de respostas
    total_responses = await db.nr1_responses.count_documents({"campaign_id": campaign_id})
    
    # Calcular meta total de colaboradores
    total_employees = sum(d.get("employee_count", 0) for d in departments)
    
    # Verificar modo microempresa
    is_microenterprise = total_employees <= (privacy_settings.get("microenterprise_threshold", 10) if privacy_settings else 10)
    aggregate_only_mode = microenterprise_mode or is_microenterprise
    
    # Mensagem de privacidade quando aplicável
    privacy_message = None
    if aggregate_only_mode:
        privacy_message = "Resultados detalhados por setor/turno/cargo ocultados para preservar anonimato em grupos pequenos."
    
    dept_stats = []
    shift_stats = []
    role_stats = []
    
    # Se NÃO estiver em modo agregado, calcular estatísticas detalhadas
    if not aggregate_only_mode:
        # Respostas por setor
        pipeline_dept = [
            {"$match": {"campaign_id": campaign_id}},
            {"$group": {
                "_id": "$department_id",
                "count": {"$sum": 1},
                "avg_score": {"$avg": "$score_percentage"},
                "risk_counts": {"$push": "$risk_level"}
            }}
        ]
        dept_stats_raw = await db.nr1_responses.aggregate(pipeline_dept).to_list(100)
        
        for d in dept_stats_raw:
            risk_counts = {"low": 0, "medium": 0, "high": 0}
            for r in d.get("risk_counts", []):
                if r in risk_counts:
                    risk_counts[r] += 1
            
            dept_info = dept_map.get(d["_id"], {"name": "Desconhecido", "employee_count": 0})
            target = dept_info["employee_count"]
            has_minimum = d["count"] >= n_min
            
            # Determinar risco do setor (só se tiver mínimo de respostas)
            if has_minimum:
                if risk_counts["high"] / d["count"] > 0.3:
                    sector_risk = "high"
                elif risk_counts["medium"] / d["count"] > 0.3:
                    sector_risk = "medium"
                else:
                    sector_risk = "low"
                
                dept_stats.append({
                    "department_id": d["_id"],
                    "department_name": dept_info["name"],
                    "response_count": d["count"],
                    "target_count": target,
                    "completion_percent": round((d["count"] / target * 100), 1) if target > 0 else 0,
                    "avg_score": round(d["avg_score"], 1) if d["avg_score"] else 0,
                    "risk_level": sector_risk,
                    "has_minimum": True,
                    "risk_distribution": risk_counts
                })
            else:
                # Não mostrar detalhes, apenas contagem
                dept_stats.append({
                    "department_id": d["_id"],
                    "department_name": dept_info["name"],
                    "response_count": d["count"],
                    "target_count": target,
                    "completion_percent": round((d["count"] / target * 100), 1) if target > 0 else 0,
                    "avg_score": None,  # Oculto
                    "risk_level": "insufficient",
                    "has_minimum": False,
                    "risk_distribution": None,  # Oculto
                    "privacy_notice": f"Mínimo de {n_min} respostas necessário para exibir detalhes"
                })
        
        # Respostas por turno
        pipeline_shift = [
            {"$match": {"campaign_id": campaign_id}},
            {"$group": {
                "_id": "$shift_id",
                "count": {"$sum": 1},
                "avg_score": {"$avg": "$score_percentage"}
            }}
        ]
        shift_stats_raw = await db.nr1_responses.aggregate(pipeline_shift).to_list(100)
        
        for s in shift_stats_raw:
            shift_info = shift_map.get(s["_id"], {"name": "Desconhecido", "employee_count": 0})
            target = shift_info["employee_count"]
            has_minimum = s["count"] >= n_min
            
            if has_minimum:
                shift_stats.append({
                    "shift_id": s["_id"],
                    "shift_name": shift_info["name"],
                    "response_count": s["count"],
                    "target_count": target,
                    "completion_percent": round((s["count"] / target * 100), 1) if target > 0 else 0,
                    "avg_score": round(s["avg_score"], 1) if s["avg_score"] else 0,
                    "has_minimum": True
                })
            else:
                shift_stats.append({
                    "shift_id": s["_id"],
                    "shift_name": shift_info["name"],
                    "response_count": s["count"],
                    "target_count": target,
                    "completion_percent": round((s["count"] / target * 100), 1) if target > 0 else 0,
                    "avg_score": None,
                    "has_minimum": False,
                    "privacy_notice": f"Mínimo de {n_min} respostas necessário para exibir detalhes"
                })
        
        # Respostas por cargo
        pipeline_role = [
            {"$match": {"campaign_id": campaign_id, "role_id": {"$ne": None}}},
            {"$group": {
                "_id": "$role_id",
                "count": {"$sum": 1},
                "avg_score": {"$avg": "$score_percentage"},
                "risk_counts": {"$push": "$risk_level"}
            }}
        ]
        role_stats_raw = await db.nr1_responses.aggregate(pipeline_role).to_list(100)
        
        for r in role_stats_raw:
            risk_counts = {"low": 0, "medium": 0, "high": 0}
            for risk in r.get("risk_counts", []):
                if risk in risk_counts:
                    risk_counts[risk] += 1
            
            role_info = role_map.get(r["_id"], {"name": "Desconhecido", "employee_count": 0})
            target = role_info["employee_count"]
            has_minimum = r["count"] >= n_min
            
            if has_minimum:
                if risk_counts["high"] / r["count"] > 0.3:
                    role_risk = "high"
                elif risk_counts["medium"] / r["count"] > 0.3:
                    role_risk = "medium"
                else:
                    role_risk = "low"
                
                role_stats.append({
                    "role_id": r["_id"],
                    "role_name": role_info["name"],
                    "response_count": r["count"],
                    "target_count": target,
                    "completion_percent": round((r["count"] / target * 100), 1) if target > 0 else 0,
                    "avg_score": round(r["avg_score"], 1) if r["avg_score"] else 0,
                    "risk_level": role_risk,
                    "has_minimum": True,
                    "risk_distribution": risk_counts
                })
            else:
                role_stats.append({
                    "role_id": r["_id"],
                    "role_name": role_info["name"],
                    "response_count": r["count"],
                    "target_count": target,
                    "completion_percent": round((r["count"] / target * 100), 1) if target > 0 else 0,
                    "avg_score": None,
                    "risk_level": "insufficient",
                    "has_minimum": False,
                    "risk_distribution": None,
                    "privacy_notice": f"Mínimo de {n_min} respostas necessário para exibir detalhes"
                })
    
    # Risco geral (sempre calculado se tiver n_min respostas)
    if total_responses >= n_min:
        all_responses = await db.nr1_responses.find({"campaign_id": campaign_id}, {"risk_level": 1, "_id": 0}).to_list(1000)
        risk_dist = {"low": 0, "medium": 0, "high": 0}
        for r in all_responses:
            if r["risk_level"] in risk_dist:
                risk_dist[r["risk_level"]] += 1
        
        high_pct = risk_dist["high"] / total_responses if total_responses > 0 else 0
        medium_pct = risk_dist["medium"] / total_responses if total_responses > 0 else 0
        
        if high_pct > 0.3:
            overall_risk = "high"
        elif medium_pct > 0.3 or high_pct > 0.1:
            overall_risk = "medium"
        else:
            overall_risk = "low"
    else:
        overall_risk = "insufficient"
        risk_dist = {"low": 0, "medium": 0, "high": 0}
        if not privacy_message:
            privacy_message = f"Mínimo de {n_min} respostas necessário para exibir resultados agregados."
    
    return {
        "campaign": {
            "id": campaign["id"],
            "name": campaign["name"],
            "status": campaign["status"],
            "min_responses_per_group": n_min,
            "target_responses": campaign.get("target_responses")
        },
        "privacy_settings": {
            "n_min": n_min,
            "is_microenterprise": is_microenterprise,
            "aggregate_only_mode": aggregate_only_mode
        },
        "privacy_message": privacy_message,
        "total_responses": total_responses,
        "total_employees": total_employees,
        "participation_rate": round((total_responses / total_employees * 100), 1) if total_employees > 0 else 0,
        "overall_risk": overall_risk,
        "risk_distribution": risk_dist if total_responses >= n_min else None,
        "by_department": dept_stats if not aggregate_only_mode else [],
        "by_shift": shift_stats if not aggregate_only_mode else [],
        "by_role": role_stats if not aggregate_only_mode else [],
        "departments_count": len(departments),
        "shifts_count": len(shifts),
        "roles_count": len(roles)
    }

# --- TAREFA 7: Geração de Relatório PDF ---

@api_router.get("/nr1/campaigns/{campaign_id}/report/pdf")
async def generate_campaign_report_pdf(campaign_id: str, current_user: dict = Depends(get_current_user)):
    """Gerar relatório PDF da campanha NR-1 com cabeçalho completo"""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
    from reportlab.lib.units import cm
    from reportlab.lib.enums import TA_CENTER, TA_RIGHT
    import io
    import hashlib
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Validate tenant access
    await require_company_access(campaign["company_id"], current_user)
    
    company = await db.empresas.find_one({"id": campaign["company_id"]}, {"_id": 0, "name": 1, "cnpj": 1})
    
    # Buscar configurações de privacidade
    privacy_settings = await db.company_privacy_settings.find_one({"company_id": campaign["company_id"]}, {"_id": 0})
    n_min = privacy_settings.get("n_min", 5) if privacy_settings else campaign.get("min_responses_per_group", 5)
    microenterprise_mode = privacy_settings.get("microenterprise_mode", False) if privacy_settings else False
    
    # Gerar ID único do relatório e hash
    report_id = f"RPT-{datetime.now().strftime('%Y')}-{campaign_id[:8].upper()}"
    hash_input = f"{campaign_id}{datetime.now(timezone.utc).isoformat()}"
    report_hash = hashlib.sha256(hash_input.encode()).hexdigest()[:12].upper()
    
    # Determinar competência (mês/ano da campanha)
    start_date = campaign.get('start_date', '')
    end_date = campaign.get('end_date', '')
    if start_date:
        try:
            competencia = datetime.strptime(start_date.split('T')[0], '%Y-%m-%d').strftime('%B/%Y').capitalize()
        except:
            competencia = datetime.now().strftime('%B/%Y').capitalize()
    else:
        competencia = datetime.now().strftime('%B/%Y').capitalize()
    
    # Versão do questionário
    questionnaire_version = "v1.0"
    
    # Buscar estatísticas
    departments = await db.nr1_departments.find({"company_id": campaign["company_id"], "is_active": True}, {"_id": 0}).to_list(100)
    shifts = await db.nr1_shifts.find({"company_id": campaign["company_id"], "is_active": True}, {"_id": 0}).to_list(100)
    roles = await db.nr1_roles.find({"company_id": campaign["company_id"], "is_active": True}, {"_id": 0}).to_list(100)
    
    dept_map = {d["id"]: d["name"] for d in departments}
    shift_map = {s["id"]: s["name"] for s in shifts}
    role_map = {r["id"]: r["name"] for r in roles}
    
    total_responses = await db.nr1_responses.count_documents({"campaign_id": campaign_id})
    total_employees = sum(d.get("employee_count", 0) for d in departments)
    
    # Estatísticas por setor
    pipeline_dept = [
        {"$match": {"campaign_id": campaign_id}},
        {"$group": {
            "_id": "$department_id",
            "count": {"$sum": 1},
            "avg_score": {"$avg": "$score_percentage"},
            "risk_levels": {"$push": "$risk_level"}
        }}
    ]
    dept_stats = await db.nr1_responses.aggregate(pipeline_dept).to_list(100)
    
    # Estatísticas por turno
    pipeline_shift = [
        {"$match": {"campaign_id": campaign_id}},
        {"$group": {
            "_id": "$shift_id",
            "count": {"$sum": 1},
            "avg_score": {"$avg": "$score_percentage"}
        }}
    ]
    shift_stats = await db.nr1_responses.aggregate(pipeline_shift).to_list(100)
    
    # Risco geral
    all_responses = await db.nr1_responses.find({"campaign_id": campaign_id}, {"risk_level": 1, "score_percentage": 1, "_id": 0}).to_list(1000)
    risk_dist = {"low": 0, "medium": 0, "high": 0}
    total_score = 0
    for r in all_responses:
        if r["risk_level"] in risk_dist:
            risk_dist[r["risk_level"]] += 1
        total_score += r.get("score_percentage", 0)
    
    avg_score_geral = total_score / total_responses if total_responses > 0 else 0
    
    # Calcular risco geral
    if total_responses >= n_min:
        high_pct = risk_dist["high"] / total_responses
        medium_pct = risk_dist["medium"] / total_responses
        if high_pct > 0.3:
            overall_risk = "ALTO"
            overall_risk_color = colors.HexColor("#dc2626")
        elif medium_pct > 0.3 or high_pct > 0.1:
            overall_risk = "MÉDIO"
            overall_risk_color = colors.HexColor("#f59e0b")
        else:
            overall_risk = "BAIXO"
            overall_risk_color = colors.HexColor("#16a34a")
    else:
        overall_risk = "INSUFICIENTE"
        overall_risk_color = colors.HexColor("#6b7280")
    
    # Identificar recortes ocultados
    oculted_depts = [dept_map.get(d["_id"], "Desconhecido") for d in dept_stats if d["count"] < n_min]
    oculted_shifts = [shift_map.get(s["_id"], "Desconhecido") for s in shift_stats if s["count"] < n_min]
    
    # Gerar PDF
    buffer = io.BytesIO()
    
    # Custom page template for header/footer
    def add_page_number(canvas_obj, doc):
        canvas_obj.saveState()
        # Rodapé
        canvas_obj.setFont('Helvetica', 8)
        canvas_obj.setFillColor(colors.HexColor("#64748b"))
        page_text = f"Página {doc.page}"
        canvas_obj.drawString(2*cm, 1.2*cm, page_text)
        canvas_obj.drawRightString(A4[0] - 2*cm, 1.2*cm, "NR-1 SOCIAL - Plataforma de Conformidade")
        canvas_obj.drawCentredString(A4[0]/2, 1.2*cm, f"ID: {report_id} | Hash: {report_hash}")
        canvas_obj.restoreState()
    
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=2*cm, leftMargin=2*cm, topMargin=2*cm, bottomMargin=2.5*cm)
    
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='Title2', fontSize=18, spaceAfter=10, alignment=1, textColor=colors.HexColor("#0d9488"), fontName='Helvetica-Bold'))
    styles.add(ParagraphStyle(name='Subtitle', fontSize=11, spaceAfter=6, alignment=1, textColor=colors.HexColor("#64748b")))
    styles.add(ParagraphStyle(name='SectionTitle', fontSize=13, spaceAfter=8, spaceBefore=16, textColor=colors.HexColor("#1e293b"), fontName='Helvetica-Bold'))
    styles.add(ParagraphStyle(name='BodyText2', fontSize=9, spaceAfter=4, textColor=colors.HexColor("#475569")))
    styles.add(ParagraphStyle(name='HeaderInfo', fontSize=8, spaceAfter=2, textColor=colors.HexColor("#64748b")))
    styles.add(ParagraphStyle(name='PrivacyNote', fontSize=8, spaceAfter=4, textColor=colors.HexColor("#9333ea"), fontName='Helvetica-Oblique'))
    
    elements = []
    
    # ============== CABEÇALHO COMPLETO ==============
    elements.append(Paragraph("RELATÓRIO DE AVALIAÇÃO NR-1 PSICOSSOCIAL", styles['Title2']))
    elements.append(Paragraph(f"{company.get('name', 'Empresa')}", styles['Subtitle']))
    elements.append(Spacer(1, 8))
    
    # Tabela de metadados do relatório
    generation_time = datetime.now(timezone.utc)
    meta_data = [
        ["Competência:", competencia, "ID do Relatório:", report_id],
        ["Período de Coleta:", f"{start_date or 'N/D'} a {end_date or 'N/D'}", "Hash:", report_hash],
        ["Data/Hora Geração:", f"{generation_time.strftime('%d/%m/%Y %H:%M:%S')} UTC", "Versão Questionário:", questionnaire_version],
    ]
    
    meta_table = Table(meta_data, colWidths=[3.5*cm, 5*cm, 3.5*cm, 4*cm])
    meta_table.setStyle(TableStyle([
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('TEXTCOLOR', (0, 0), (0, -1), colors.HexColor("#64748b")),
        ('TEXTCOLOR', (2, 0), (2, -1), colors.HexColor("#64748b")),
        ('TEXTCOLOR', (1, 0), (1, -1), colors.HexColor("#1e293b")),
        ('TEXTCOLOR', (3, 0), (3, -1), colors.HexColor("#1e293b")),
        ('FONTNAME', (1, 0), (1, -1), 'Helvetica-Bold'),
        ('FONTNAME', (3, 0), (3, -1), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 6))
    
    # Regra de privacidade
    privacy_text = f"Regra de privacidade: Recortes com menos de {n_min} respostas foram ocultados para preservar o anonimato."
    if microenterprise_mode:
        privacy_text = "Modo Microempresa ativo: Apenas resultados agregados são exibidos."
    elements.append(Paragraph(f"⚠ {privacy_text}", styles['PrivacyNote']))
    elements.append(Spacer(1, 12))
    
    # ============== RESUMO EXECUTIVO ==============
    elements.append(Paragraph("1. RESUMO EXECUTIVO", styles['SectionTitle']))
    
    participation_rate = round(total_responses / max(total_employees, 1) * 100, 1)
    
    resumo_data = [
        ["N Respostas Válidas", str(total_responses)],
        ["Total de Colaboradores", str(total_employees)],
        ["Taxa de Adesão", f"{participation_rate}%"],
        ["Score Médio Geral", f"{round(avg_score_geral, 1)}%"],
        ["Nível de Risco Geral", overall_risk],
    ]
    
    resumo_table = Table(resumo_data, colWidths=[5*cm, 10*cm])
    resumo_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor("#1e293b")),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
    ]))
    elements.append(resumo_table)
    elements.append(Spacer(1, 12))
    
    # ============== DISTRIBUIÇÃO DE RISCO ==============
    elements.append(Paragraph("2. DISTRIBUIÇÃO DE RISCO", styles['SectionTitle']))
    
    if total_responses >= n_min and not microenterprise_mode:
        dist_data = [
            ["Nível", "Quantidade", "Percentual"],
            ["Baixo", str(risk_dist["low"]), f"{round(risk_dist['low']/max(total_responses,1)*100, 1)}%"],
            ["Médio", str(risk_dist["medium"]), f"{round(risk_dist['medium']/max(total_responses,1)*100, 1)}%"],
            ["Alto", str(risk_dist["high"]), f"{round(risk_dist['high']/max(total_responses,1)*100, 1)}%"],
        ]
        
        dist_table = Table(dist_data, colWidths=[5*cm, 5*cm, 5*cm])
        dist_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0d9488")),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('BACKGROUND', (0, 1), (-1, 1), colors.HexColor("#dcfce7")),
            ('BACKGROUND', (0, 2), (-1, 2), colors.HexColor("#fef3c7")),
            ('BACKGROUND', (0, 3), (-1, 3), colors.HexColor("#fee2e2")),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ]))
        elements.append(dist_table)
    else:
        elements.append(Paragraph("Distribuição detalhada ocultada para preservar anonimato.", styles['PrivacyNote']))
    elements.append(Spacer(1, 12))
    
    # ============== RESULTADOS POR SETOR ==============
    if not microenterprise_mode:
        elements.append(Paragraph("3. RESULTADOS POR SETOR", styles['SectionTitle']))
        
        setor_data = [["Setor", "Respostas", "Score Médio", "Nível de Risco"]]
        setores_exibidos = 0
        setores_ocultos = 0
        
        for d in dept_stats:
            dept_name = dept_map.get(d["_id"], "Desconhecido")
            count = d["count"]
            
            if count >= n_min:
                avg_score = round(d["avg_score"], 1) if d["avg_score"] else 0
                risk_counts = {"low": 0, "medium": 0, "high": 0}
                for rl in d.get("risk_levels", []):
                    if rl in risk_counts:
                        risk_counts[rl] += 1
                
                if risk_counts["high"] / count > 0.3:
                    setor_risk = "ALTO"
                elif risk_counts["medium"] / count > 0.3:
                    setor_risk = "MÉDIO"
                else:
                    setor_risk = "BAIXO"
                
                setor_data.append([dept_name, str(count), f"{avg_score}%", setor_risk])
                setores_exibidos += 1
            else:
                setores_ocultos += 1
        
        if setores_exibidos > 0:
            setor_table = Table(setor_data, colWidths=[5*cm, 3*cm, 4*cm, 4*cm])
            setor_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0d9488")),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
                ('TOPPADDING', (0, 0), (-1, -1), 5),
                ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ]))
            elements.append(setor_table)
        
        if setores_ocultos > 0:
            elements.append(Spacer(1, 4))
            elements.append(Paragraph(f"⚠ {setores_ocultos} setor(es) ocultado(s) por ter menos de {n_min} respostas.", styles['PrivacyNote']))
        
        elements.append(Spacer(1, 12))
        
        # ============== RESULTADOS POR TURNO ==============
        elements.append(Paragraph("4. RESULTADOS POR TURNO", styles['SectionTitle']))
        
        turno_data = [["Turno", "Respostas", "Score Médio"]]
        turnos_exibidos = 0
        turnos_ocultos = 0
        
        for s in shift_stats:
            shift_name = shift_map.get(s["_id"], "Desconhecido")
            count = s["count"]
            
            if count >= n_min:
                avg_score = round(s["avg_score"], 1) if s["avg_score"] else 0
                turno_data.append([shift_name, str(count), f"{avg_score}%"])
                turnos_exibidos += 1
            else:
                turnos_ocultos += 1
        
        if turnos_exibidos > 0:
            turno_table = Table(turno_data, colWidths=[6*cm, 4*cm, 5*cm])
            turno_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0d9488")),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
                ('TOPPADDING', (0, 0), (-1, -1), 5),
                ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ]))
            elements.append(turno_table)
        
        if turnos_ocultos > 0:
            elements.append(Spacer(1, 4))
            elements.append(Paragraph(f"⚠ {turnos_ocultos} turno(s) ocultado(s) por ter menos de {n_min} respostas.", styles['PrivacyNote']))
        
        elements.append(Spacer(1, 12))
    else:
        elements.append(Paragraph("3. DETALHAMENTO POR SETOR/TURNO", styles['SectionTitle']))
        elements.append(Paragraph("Modo Microempresa ativo: detalhamento ocultado para preservar anonimato em empresas pequenas.", styles['PrivacyNote']))
        elements.append(Spacer(1, 12))
    
    # ============== RECOMENDAÇÕES ==============
    section_num = 5 if not microenterprise_mode else 4
    elements.append(Paragraph(f"{section_num}. RECOMENDAÇÕES", styles['SectionTitle']))
    
    recomendacoes = []
    if overall_risk == "ALTO":
        recomendacoes = [
            "• Implementar programa de apoio psicológico imediato",
            "• Realizar reuniões individuais com colaboradores de setores críticos",
            "• Revisar cargas de trabalho e prazos nos setores afetados",
            "• Capacitar lideranças em gestão de estresse e conflitos",
            "• Estabelecer canal de escuta ativa e ouvidoria",
        ]
    elif overall_risk == "MÉDIO":
        recomendacoes = [
            "• Monitorar setores com score abaixo da média",
            "• Implementar pausas programadas durante a jornada",
            "• Promover atividades de integração e bem-estar",
            "• Revisar processos que geram sobrecarga",
            "• Realizar nova avaliação em 6 meses",
        ]
    else:
        recomendacoes = [
            "• Manter práticas atuais de gestão de pessoas",
            "• Implementar ações preventivas para manter o nível baixo",
            "• Reconhecer boas práticas de liderança",
            "• Realizar nova avaliação em 12 meses",
        ]
    
    for rec in recomendacoes:
        elements.append(Paragraph(rec, styles['BodyText2']))
    
    elements.append(Spacer(1, 12))
    
    # ============== PLANO DE AÇÃO ==============
    section_num += 1
    elements.append(Paragraph(f"{section_num}. PLANO DE AÇÃO SUGERIDO", styles['SectionTitle']))
    
    plano_data = [
        ["Ação", "Responsável", "Prazo"],
        ["Análise detalhada dos resultados por setor", "RH / SST", "7 dias"],
        ["Reunião com gestores dos setores críticos", "Diretoria / RH", "15 dias"],
        ["Definição de intervenções específicas", "RH / SST", "30 dias"],
        ["Implementação das ações corretivas", "Todos", "60 dias"],
        ["Avaliação de efetividade das ações", "RH / SST", "90 dias"],
    ]
    
    plano_table = Table(plano_data, colWidths=[8*cm, 4*cm, 3*cm])
    plano_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1e40af")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    elements.append(plano_table)
    elements.append(Spacer(1, 20))
    
    # ============== NOTA DE PRIVACIDADE ==============
    section_num += 1
    elements.append(Paragraph(f"{section_num}. NOTA DE TRANSPARÊNCIA", styles['SectionTitle']))
    
    transparency_text = f"""
    Este relatório foi gerado respeitando as regras de k-anonimato configuradas para esta empresa.
    Recortes com menos de {n_min} respostas foram automaticamente ocultados para preservar a
    privacidade individual dos respondentes. {'Modo Microempresa ativo: apenas resultados agregados são exibidos.' if microenterprise_mode else ''}
    """
    elements.append(Paragraph(transparency_text.strip(), styles['BodyText2']))
    
    if oculted_depts or oculted_shifts:
        elements.append(Spacer(1, 6))
        if oculted_depts:
            elements.append(Paragraph(f"Setores ocultados: {', '.join(oculted_depts)}", styles['PrivacyNote']))
        if oculted_shifts:
            elements.append(Paragraph(f"Turnos ocultados: {', '.join(oculted_shifts)}", styles['PrivacyNote']))
    
    doc.build(elements, onFirstPage=add_page_number, onLaterPages=add_page_number)
    buffer.seek(0)
    
    # Salvar como evidência
    evidence_id = str(uuid.uuid4())
    await db.evidencias.insert_one({
        "id": evidence_id,
        "company_id": campaign["company_id"],
        "campaign_id": campaign_id,
        "type": "relatorio_nr1",
        "name": f"Relatório NR-1 - {campaign['name']}",
        "report_id": report_id,
        "report_hash": report_hash,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "generated_by": current_user["id"],
        "privacy_n_min": n_min,
        "microenterprise_mode": microenterprise_mode
    })
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=relatorio_nr1_{report_id}.pdf"}
    )

# --- Kiosk/Survey Public Endpoints (No Auth Required) ---

@api_router.get("/nr1/kiosk/{company_id}/{campaign_id}")
async def get_kiosk_data(company_id: str, campaign_id: str):
    """Dados para o modo Kiosk (sem autenticação)"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id, "company_id": company_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campaign["status"] != "open":
        raise HTTPException(status_code=400, detail="Campanha não está aberta para respostas")
    
    company = await db.empresas.find_one({"id": company_id}, {"_id": 0, "name": 1, "id": 1})
    departments = await db.nr1_departments.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    shifts = await db.nr1_shifts.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    roles = await db.nr1_roles.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    units = await db.nr1_units.find({"company_id": company_id, "is_active": True}, {"_id": 0}).to_list(100)
    
    return {
        "company": company,
        "campaign": campaign,
        "departments": departments,
        "shifts": shifts,
        "roles": roles,
        "units": units,
        "questions": NR1_QUESTIONS,
        "options": ANSWER_OPTIONS
    }

@api_router.post("/nr1/kiosk/{company_id}/{campaign_id}/submit")
async def submit_kiosk_response(company_id: str, campaign_id: str, data: SurveySubmission):
    """Submeter resposta via Kiosk (sem autenticação, sem dados pessoais)"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id, "company_id": company_id}, {"_id": 0})
    if not campaign or campaign["status"] != "open":
        raise HTTPException(status_code=400, detail="Campanha não está aberta")
    
    # Calculate score
    score_total, score_percentage, risk_level = calculate_score(data.answers)
    
    response = SurveyResponse(
        company_id=company_id,
        campaign_id=campaign_id,
        department_id=data.department_id,
        shift_id=data.shift_id,
        role_id=data.role_id,
        unit_id=data.unit_id,
        answers=data.answers,
        score_total=score_total,
        score_percentage=score_percentage,
        risk_level=risk_level
    )
    
    await db.nr1_responses.insert_one(response.model_dump())
    
    return {"message": "Resposta registrada com sucesso", "id": response.id}

# --- Reports & Aggregates ---

@api_router.get("/nr1/campaigns/{campaign_id}/results")
async def get_campaign_results(campaign_id: str, current_user: dict = Depends(get_current_user)):
    """Relatório agregado da campanha"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    company_id = campaign["company_id"]
    
    # Get all responses
    responses = await db.nr1_responses.find({"campaign_id": campaign_id}, {"_id": 0}).to_list(10000)
    
    # Company-wide aggregate
    company_aggregate = calculate_group_aggregate(responses)
    
    # Get structure for names
    departments = {d["id"]: d["name"] for d in await db.nr1_departments.find({"company_id": company_id}, {"_id": 0}).to_list(100)}
    shifts = {s["id"]: s["name"] for s in await db.nr1_shifts.find({"company_id": company_id}, {"_id": 0}).to_list(100)}
    roles = {r["id"]: r["name"] for r in await db.nr1_roles.find({"company_id": company_id}, {"_id": 0}).to_list(100)}
    
    # Aggregate by department
    dept_aggregates = []
    dept_groups = {}
    for r in responses:
        dept_id = r.get("department_id")
        if dept_id not in dept_groups:
            dept_groups[dept_id] = []
        dept_groups[dept_id].append(r)
    
    for dept_id, dept_responses in dept_groups.items():
        agg = calculate_group_aggregate(dept_responses)
        agg["department_id"] = dept_id
        agg["department_name"] = departments.get(dept_id, "Desconhecido")
        dept_aggregates.append(agg)
    
    # Aggregate by shift
    shift_aggregates = []
    shift_groups = {}
    for r in responses:
        shift_id = r.get("shift_id")
        if shift_id not in shift_groups:
            shift_groups[shift_id] = []
        shift_groups[shift_id].append(r)
    
    for shift_id, shift_responses in shift_groups.items():
        agg = calculate_group_aggregate(shift_responses)
        agg["shift_id"] = shift_id
        agg["shift_name"] = shifts.get(shift_id, "Desconhecido")
        shift_aggregates.append(agg)
    
    # Aggregate by department + shift combination
    combo_aggregates = []
    combo_groups = {}
    for r in responses:
        key = f"{r.get('department_id')}_{r.get('shift_id')}"
        if key not in combo_groups:
            combo_groups[key] = {"dept_id": r.get("department_id"), "shift_id": r.get("shift_id"), "responses": []}
        combo_groups[key]["responses"].append(r)
    
    for key, group_data in combo_groups.items():
        agg = calculate_group_aggregate(group_data["responses"])
        agg["department_id"] = group_data["dept_id"]
        agg["department_name"] = departments.get(group_data["dept_id"], "Desconhecido")
        agg["shift_id"] = group_data["shift_id"]
        agg["shift_name"] = shifts.get(group_data["shift_id"], "Desconhecido")
        combo_aggregates.append(agg)
    
    # Sort by risk (high first) for ranking
    def risk_sort_key(x):
        if not x.get("sufficient"):
            return 999
        risk_order = {"high": 0, "medium": 1, "low": 2}
        return risk_order.get(x.get("risk_level", "low"), 3)
    
    dept_aggregates.sort(key=risk_sort_key)
    shift_aggregates.sort(key=risk_sort_key)
    combo_aggregates.sort(key=risk_sort_key)
    
    # Get action plan based on company risk level
    action_plan = None
    if company_aggregate.get("sufficient"):
        action_plan = ACTION_PLANS.get(company_aggregate["risk_level"])
    
    return {
        "campaign": campaign,
        "total_responses": len(responses),
        "company_aggregate": company_aggregate,
        "by_department": dept_aggregates,
        "by_shift": shift_aggregates,
        "by_department_shift": combo_aggregates,
        "action_plan": action_plan
    }

@api_router.get("/nr1/campaigns/{campaign_id}/action-plan/{group_type}/{group_id}")
async def get_group_action_plan(campaign_id: str, group_type: str, group_id: str, current_user: dict = Depends(get_current_user)):
    """Obter plano de ação para um grupo específico"""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Build query based on group type
    query = {"campaign_id": campaign_id}
    if group_type == "department":
        query["department_id"] = group_id
    elif group_type == "shift":
        query["shift_id"] = group_id
    else:
        raise HTTPException(status_code=400, detail="Tipo de grupo inválido")
    
    responses = await db.nr1_responses.find(query, {"_id": 0}).to_list(10000)
    aggregate = calculate_group_aggregate(responses)
    
    if not aggregate.get("sufficient"):
        return {"aggregate": aggregate, "action_plan": None}
    
    action_plan = ACTION_PLANS.get(aggregate["risk_level"])
    
    # Get group name
    group_name = "Grupo"
    if group_type == "department":
        dept = await db.nr1_departments.find_one({"id": group_id}, {"_id": 0})
        group_name = dept["name"] if dept else "Setor"
    elif group_type == "shift":
        shift = await db.nr1_shifts.find_one({"id": group_id}, {"_id": 0})
        group_name = shift["name"] if shift else "Turno"
    
    return {
        "group_type": group_type,
        "group_id": group_id,
        "group_name": group_name,
        "aggregate": aggregate,
        "action_plan": action_plan
    }

@api_router.get("/nr1/action-plans")
async def get_all_action_plans():
    """Retorna todos os planos de ação disponíveis"""
    return ACTION_PLANS

# ============ BIBLIOTECA DE AÇÕES CUSTOMIZADAS ============

class CustomActionCreate(BaseModel):
    action: str
    description: Optional[str] = None
    responsible: str
    deadline: str
    evidence: Optional[str] = None
    category: str = "organizacional"
    risk_level: str = "medium"
    tips: Optional[str] = None

@api_router.get("/action-library/custom")
async def list_custom_actions(current_user: dict = Depends(get_current_user)):
    """Lista ações customizadas da empresa"""
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    actions = await db.action_library.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return actions

@api_router.post("/action-library/custom")
async def create_custom_action(action_data: CustomActionCreate, current_user: dict = Depends(get_current_user)):
    """Cria uma nova ação customizada na biblioteca"""
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    action = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "action": action_data.action,
        "description": action_data.description,
        "responsible": action_data.responsible,
        "deadline": action_data.deadline,
        "evidence": action_data.evidence,
        "category": action_data.category,
        "risk_level": action_data.risk_level,
        "tips": action_data.tips,
        "is_active": True,
        "created_by": current_user.get("email"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.action_library.insert_one(action.copy())
    
    return {"message": "Ação adicionada à biblioteca", "action": action}

@api_router.put("/action-library/custom/{action_id}")
async def update_custom_action(action_id: str, action_data: CustomActionCreate, current_user: dict = Depends(get_current_user)):
    """Atualiza uma ação customizada"""
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    result = await db.action_library.update_one(
        {"id": action_id, "company_id": company_id},
        {"$set": {
            "action": action_data.action,
            "description": action_data.description,
            "responsible": action_data.responsible,
            "deadline": action_data.deadline,
            "evidence": action_data.evidence,
            "category": action_data.category,
            "risk_level": action_data.risk_level,
            "tips": action_data.tips,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    return {"message": "Ação atualizada"}

@api_router.delete("/action-library/custom/{action_id}")
async def delete_custom_action(action_id: str, current_user: dict = Depends(get_current_user)):
    """Remove uma ação customizada (soft delete)"""
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    result = await db.action_library.update_one(
        {"id": action_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    return {"message": "Ação removida"}

# ============ EVIDÊNCIAS (TAREFA 7) ============

# Biblioteca de Evidências (Knowledge Base)
class CustomEvidenceCreate(BaseModel):
    name: str
    description: str
    category: str = "documentos"
    requirements: Optional[List[str]] = None
    format: Optional[str] = None
    retention: Optional[str] = None
    mandatory: bool = False
    tips: Optional[str] = None

@api_router.get("/evidence-library/custom")
async def list_custom_evidences(current_user: dict = Depends(get_current_user)):
    """Lista evidências customizadas da empresa"""
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    evidences = await db.evidence_library.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return evidences

@api_router.post("/evidence-library/custom")
async def create_custom_evidence(evidence_data: CustomEvidenceCreate, current_user: dict = Depends(get_current_user)):
    """Cria uma nova evidência customizada na biblioteca"""
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    evidence = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": evidence_data.name,
        "description": evidence_data.description,
        "category": evidence_data.category,
        "requirements": evidence_data.requirements or [],
        "format": evidence_data.format,
        "retention": evidence_data.retention,
        "mandatory": evidence_data.mandatory,
        "tips": evidence_data.tips,
        "is_active": True,
        "created_by": current_user.get("email"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.evidence_library.insert_one(evidence.copy())
    
    return {"message": "Evidência adicionada à biblioteca", "evidence": evidence}

@api_router.put("/evidence-library/custom/{evidence_id}")
async def update_custom_evidence(evidence_id: str, evidence_data: CustomEvidenceCreate, current_user: dict = Depends(get_current_user)):
    """Atualiza uma evidência customizada"""
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    result = await db.evidence_library.update_one(
        {"id": evidence_id, "company_id": company_id},
        {"$set": {
            "name": evidence_data.name,
            "description": evidence_data.description,
            "category": evidence_data.category,
            "requirements": evidence_data.requirements or [],
            "format": evidence_data.format,
            "retention": evidence_data.retention,
            "mandatory": evidence_data.mandatory,
            "tips": evidence_data.tips,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Evidência não encontrada")
    
    return {"message": "Evidência atualizada"}

@api_router.delete("/evidence-library/custom/{evidence_id}")
async def delete_custom_evidence(evidence_id: str, current_user: dict = Depends(get_current_user)):
    """Remove uma evidência customizada (soft delete)"""
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    result = await db.evidence_library.update_one(
        {"id": evidence_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Evidência não encontrada")
    
    return {"message": "Evidência removida"}

# Evidências geradas (PDFs)
@api_router.get("/nr1/company/{company_id}/evidencias")
async def list_company_evidencias(company_id: str, current_user: dict = Depends(get_current_user)):
    """Lista todas as evidências (PDFs gerados) de uma empresa"""
    # Multi-tenant validation
    await require_company_access(company_id, current_user)
    
    evidencias = await db.evidencias.find(
        {"company_id": company_id},
        {"_id": 0}
    ).sort("generated_at", -1).to_list(100)
    
    # Enriquecer com nome da campanha
    for e in evidencias:
        if e.get("campaign_id"):
            campaign = await db.nr1_campaigns.find_one({"id": e["campaign_id"]}, {"_id": 0, "name": 1})
            e["campaign_name"] = campaign["name"] if campaign else "Campanha removida"
    
    return evidencias

@api_router.get("/nr1/company/{company_id}/evidencias/{evidence_id}/download")
async def download_evidencia(company_id: str, evidence_id: str, current_user: dict = Depends(get_current_user)):
    """Regenera e baixa o PDF de uma evidência"""
    # Multi-tenant validation
    await require_company_access(company_id, current_user)
    
    evidencia = await db.evidencias.find_one({"id": evidence_id, "company_id": company_id}, {"_id": 0})
    if not evidencia:
        raise HTTPException(status_code=404, detail="Evidência não encontrada")
    
    # Se for relatório de campanha, regenerar o PDF
    if evidencia.get("type") == "relatorio_nr1" and evidencia.get("campaign_id"):
        # Redirecionar para o endpoint de geração de PDF
        from fastapi.responses import RedirectResponse
        return RedirectResponse(url=f"/api/nr1/campaigns/{evidencia['campaign_id']}/report/pdf")
    
    raise HTTPException(status_code=400, detail="Tipo de evidência não suportado para download")

# ============ AUTH ENDPOINTS ============

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserRegister, background_tasks: BackgroundTasks):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user_data.model_dump(exclude={"password"})
    user_dict["id"] = str(uuid.uuid4())
    user_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    user_dict["password_hash"] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    user = User(**{k: v for k, v in user_dict.items() if k != "password_hash"})
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    # TAREFA 16: Enviar email de boas-vindas com kit de marketing
    if user.role in ["contabilidade", "representante", "empresa"]:
        background_tasks.add_task(
            send_welcome_kit_email,
            db,
            user.email,
            user.name,
            user.role
        )
    
    return TokenResponse(access_token=token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email.lower()}, {"_id": 0})
    if not user_doc or not verify_password(credentials.password, user_doc.get("password_hash") or user_doc.get("password")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check if user is active
    if user_doc.get("is_active") == False:
        raise HTTPException(status_code=401, detail="Conta desativada. Contate o administrador.")
    
    # RBAC: Validate panel access if panel is specified
    if credentials.panel:
        user_role = user_doc.get("role", "").lower()
        allowed_panel = user_doc.get("allowed_panel", "")
        
        # Define which roles can access which panels
        panel_role_mapping = {
            "empresa": ["empresa", "rh", "admin_empresa", "colaborador"],
            "parceiro": ["contabilidade", "parceiro"],
            "representante": ["representante"],
            "ouvidoria": ["ouvidoria"],
            "admin": ["admin", "superadmin"]
        }
        
        # Check if user has explicit allowed_panel
        if allowed_panel and allowed_panel != credentials.panel:
            panel_names = {
                "empresa": "Painel Empresa",
                "parceiro": "Painel Parceiro",
                "representante": "Painel Representante",
                "ouvidoria": "Painel Ouvidoria",
                "admin": "Painel NR-1 SOCIAL"
            }
            raise HTTPException(
                status_code=403, 
                detail=f"Usuário não tem permissão para {panel_names.get(credentials.panel, 'este painel')}. Tente {panel_names.get(allowed_panel, 'outro painel')}."
            )
        
        # If no explicit allowed_panel, check by role
        if not allowed_panel:
            allowed_roles = panel_role_mapping.get(credentials.panel, [])
            if user_role not in allowed_roles:
                raise HTTPException(
                    status_code=403, 
                    detail=f"Usuário com role '{user_role}' não pode acessar este painel"
                )
    
    # Calculate trial days left if in trial mode
    trial_days_left = None
    is_trial = user_doc.get("is_trial", False)
    trial_expires_at = user_doc.get("trial_expires_at")
    
    if is_trial and trial_expires_at:
        # Ensure trial_expires_at is timezone-aware
        if isinstance(trial_expires_at, str):
            trial_expires_at = datetime.fromisoformat(trial_expires_at.replace('Z', '+00:00'))
        elif isinstance(trial_expires_at, datetime) and trial_expires_at.tzinfo is None:
            trial_expires_at = trial_expires_at.replace(tzinfo=timezone.utc)
        
        now = datetime.now(timezone.utc)
        if trial_expires_at > now:
            trial_days_left = (trial_expires_at - now).days
        else:
            trial_days_left = 0
            # Mark user as blocked if trial expired
            await db.users.update_one(
                {"id": user_doc["id"]},
                {"$set": {"is_trial": False, "is_blocked": True}}
            )
    
    # Prepare user data
    user_data = {k: v for k, v in user_doc.items() if k not in ["password_hash", "password"]}
    user_data["trial_days_left"] = trial_days_left
    user_data["is_trial"] = is_trial
    user_data["trial_expires_at"] = trial_expires_at.isoformat() if isinstance(trial_expires_at, datetime) else trial_expires_at
    
    user = User(**user_data)
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    return TokenResponse(access_token=token, token_type="bearer", user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    # Calculate trial days left
    trial_days_left = None
    is_trial = current_user.get("is_trial", False)
    trial_expires_at = current_user.get("trial_expires_at")
    
    if is_trial and trial_expires_at:
        # Ensure trial_expires_at is timezone-aware
        if isinstance(trial_expires_at, str):
            trial_expires_at = datetime.fromisoformat(trial_expires_at.replace('Z', '+00:00'))
        elif isinstance(trial_expires_at, datetime) and trial_expires_at.tzinfo is None:
            trial_expires_at = trial_expires_at.replace(tzinfo=timezone.utc)
        
        now = datetime.now(timezone.utc)
        if trial_expires_at > now:
            trial_days_left = (trial_expires_at - now).days
        else:
            trial_days_left = 0
    
    user_data = {**current_user}
    user_data["trial_days_left"] = trial_days_left
    
    return User(**user_data)

# =============================================================================
# COMPANY USER MANAGEMENT (RBAC)
# =============================================================================

class CompanyUserCreate(BaseModel):
    """Create user for company (admin can create rh, ouvidoria, admin_empresa)"""
    email: EmailStr
    password: str
    name: str
    role: str  # rh, ouvidoria, admin_empresa
    phone: Optional[str] = None

class CompanyUserUpdate(BaseModel):
    """Update user"""
    name: Optional[str] = None
    phone: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None

@api_router.get("/empresa/{empresa_id}/users")
async def list_company_users(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """List all users of a company (admin only)"""
    await require_company_access(empresa_id, current_user)
    
    # Only admin or empresa role can list users
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Apenas administradores podem listar usuários")
    
    users = await db.users.find(
        {"empresa_id": empresa_id},
        {"_id": 0, "password_hash": 0, "password": 0}
    ).to_list(100)
    
    return users

@api_router.post("/empresa/{empresa_id}/users")
async def create_company_user(empresa_id: str, data: CompanyUserCreate, current_user: dict = Depends(get_current_user)):
    """Create a new user for the company (admin can create rh, ouvidoria, admin_empresa)"""
    await require_company_access(empresa_id, current_user)
    
    # Only admin or empresa role can create users
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Apenas administradores podem criar usuários")
    
    # Validate role - only these roles can be created by company admin
    allowed_roles = ["rh", "ouvidoria", "admin_empresa"]
    if data.role not in allowed_roles:
        raise HTTPException(
            status_code=400, 
            detail=f"Role inválido. Apenas: {', '.join(allowed_roles)}"
        )
    
    # Check if email already exists
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    # Map role to allowed panel
    role_panel_map = {
        "rh": "empresa",
        "admin_empresa": "empresa",
        "ouvidoria": "ouvidoria"
    }
    
    # Create user
    user = User(
        email=data.email.lower(),
        name=data.name,
        role=data.role,
        empresa_id=empresa_id,
        tenant_id=empresa_id,
        phone=data.phone,
        allowed_panel=role_panel_map.get(data.role, "empresa"),
        created_by=current_user["id"]
    )
    
    user_dict = user.model_dump()
    user_dict["password_hash"] = hash_password(data.password)
    
    await db.users.insert_one(user_dict)
    
    # Remove password and _id from response
    response_dict = {k: v for k, v in user_dict.items() if k not in ["password_hash", "_id"]}
    
    return {"message": f"Usuário {data.role.upper()} criado com sucesso", "user": response_dict}

@api_router.put("/empresa/{empresa_id}/users/{user_id}")
async def update_company_user(empresa_id: str, user_id: str, data: CompanyUserUpdate, current_user: dict = Depends(get_current_user)):
    """Update a company user"""
    await require_company_access(empresa_id, current_user)
    
    # Only admin or empresa role can update users
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Apenas administradores podem atualizar usuários")
    
    # Check if user exists and belongs to company
    user = await db.users.find_one({"id": user_id, "empresa_id": empresa_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    # Build update dict
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    
    if update_data:
        update_data["updated_at"] = datetime.now(timezone.utc)
        await db.users.update_one(
            {"id": user_id},
            {"$set": update_data}
        )
    
    updated = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0, "password": 0})
    return {"message": "Usuário atualizado", "user": updated}

@api_router.delete("/empresa/{empresa_id}/users/{user_id}")
async def delete_company_user(empresa_id: str, user_id: str, current_user: dict = Depends(get_current_user)):
    """Delete (deactivate) a company user"""
    await require_company_access(empresa_id, current_user)
    
    # Only admin or empresa role can delete users
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Apenas administradores podem remover usuários")
    
    # Cannot delete yourself
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Não é possível remover sua própria conta")
    
    # Check if user exists and belongs to company
    user = await db.users.find_one({"id": user_id, "empresa_id": empresa_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    # Soft delete - just deactivate
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "Usuário removido"}

@api_router.post("/empresa/{empresa_id}/users/{user_id}/reset-password")
async def reset_company_user_password(empresa_id: str, user_id: str, current_user: dict = Depends(get_current_user)):
    """Reset password for a company user (admin only) - returns temporary password"""
    await require_company_access(empresa_id, current_user)
    
    # Only admin or empresa role can reset passwords
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Apenas administradores podem redefinir senhas")
    
    # Check if user exists and belongs to company
    user = await db.users.find_one({"id": user_id, "empresa_id": empresa_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    # Generate temporary password
    import random
    import string
    temp_password = ''.join(random.choices(string.ascii_letters + string.digits, k=12))
    
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"password_hash": hash_password(temp_password), "must_change_password": True}}
    )
    
    return {
        "message": "Senha redefinida",
        "temporary_password": temp_password,
        "note": "O usuário deverá alterar a senha no próximo login"
    }

class CompanyUserInvite(BaseModel):
    """Invite user to company (sends email with setup link)"""
    email: EmailStr
    name: str
    role: str  # rh, ouvidoria, admin_empresa
    phone: Optional[str] = None

@api_router.post("/empresa/{empresa_id}/users/invite")
async def invite_company_user(empresa_id: str, data: CompanyUserInvite, current_user: dict = Depends(get_current_user)):
    """Invite a new user to the company via email"""
    await require_company_access(empresa_id, current_user)
    
    # Only admin or empresa role can invite users
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Apenas administradores podem convidar usuários")
    
    # Validate role
    allowed_roles = ["rh", "ouvidoria", "admin_empresa"]
    if data.role not in allowed_roles:
        raise HTTPException(status_code=400, detail=f"Role inválido. Apenas: {', '.join(allowed_roles)}")
    
    # Check if email already exists
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    # Generate invite token
    invite_token = str(uuid.uuid4())
    
    # Map role to allowed panel
    role_panel_map = {
        "rh": "empresa",
        "admin_empresa": "empresa",
        "ouvidoria": "ouvidoria"
    }
    
    # Store pending invite
    invite_data = {
        "token": invite_token,
        "email": data.email.lower(),
        "name": data.name,
        "role": data.role,
        "phone": data.phone,
        "empresa_id": empresa_id,
        "allowed_panel": role_panel_map.get(data.role, "empresa"),
        "invited_by": current_user["id"],
        "invited_by_name": current_user.get("name", ""),
        "created_at": datetime.now(timezone.utc),
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "used": False
    }
    
    await db.user_invites.insert_one(invite_data)
    
    # Get company name
    company = await db.empresas.find_one({"tenant_id": empresa_id}, {"_id": 0})
    company_name = company.get("name", "Empresa") if company else "Empresa"
    
    # TODO: Send email via integration
    invite_link = f"https://portal-refactor-2.preview.emergentagent.com/aceitar-convite?token={invite_token}"
    print(f"[MOCK EMAIL] Invite for {data.email}: {invite_link}")
    print(f"  Company: {company_name}")
    print(f"  Role: {data.role}")
    print(f"  Invited by: {current_user.get('name')}")
    
    return {
        "success": True,
        "message": f"Convite enviado para {data.email}",
        "invite_token": invite_token,  # For testing/demo purposes
        "invite_link": invite_link  # For testing/demo purposes
    }

@api_router.get("/auth/invite/{token}")
async def get_invite_details(token: str):
    """Get invite details for accept page"""
    invite = await db.user_invites.find_one({"token": token, "used": False}, {"_id": 0})
    
    if not invite:
        raise HTTPException(status_code=404, detail="Convite não encontrado ou já utilizado")
    
    # Check expiration
    expires_at = invite.get("expires_at")
    if expires_at:
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
        elif expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > expires_at:
            raise HTTPException(status_code=400, detail="Convite expirado")
    
    # Get company name
    company = await db.empresas.find_one({"tenant_id": invite.get("empresa_id")}, {"_id": 0})
    company_name = company.get("name", "Empresa") if company else "Empresa"
    
    return {
        "email": invite.get("email"),
        "name": invite.get("name"),
        "role": invite.get("role"),
        "company_name": company_name,
        "invited_by": invite.get("invited_by_name")
    }

class AcceptInvite(BaseModel):
    token: str
    password: str

@api_router.post("/auth/accept-invite")
async def accept_invite(data: AcceptInvite):
    """Accept invite and create user account"""
    invite = await db.user_invites.find_one({"token": data.token, "used": False})
    
    if not invite:
        raise HTTPException(status_code=404, detail="Convite não encontrado ou já utilizado")
    
    # Check expiration
    expires_at = invite.get("expires_at")
    if expires_at:
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
        elif expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > expires_at:
            raise HTTPException(status_code=400, detail="Convite expirado")
    
    # Validate password
    password = data.password
    if len(password) < 6:
        raise HTTPException(status_code=400, detail="Senha deve ter no mínimo 6 caracteres")
    if not any(c.isupper() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos uma letra maiúscula")
    if not any(c.islower() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos uma letra minúscula")
    if not any(c.isdigit() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos um número")
    
    # Create user
    user = User(
        email=invite.get("email"),
        name=invite.get("name"),
        role=invite.get("role"),
        empresa_id=invite.get("empresa_id"),
        tenant_id=invite.get("empresa_id"),
        phone=invite.get("phone"),
        allowed_panel=invite.get("allowed_panel"),
        created_by=invite.get("invited_by")
    )
    
    user_dict = user.model_dump()
    user_dict["password_hash"] = hash_password(password)
    
    await db.users.insert_one(user_dict)
    
    # Mark invite as used
    await db.user_invites.update_one(
        {"token": data.token},
        {"$set": {"used": True, "used_at": datetime.now(timezone.utc), "user_id": user.id}}
    )
    
    # Remove _id from response
    response_dict = {k: v for k, v in user_dict.items() if k not in ["password_hash", "_id"]}
    
    # Create token for auto-login
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    return {
        "success": True,
        "message": "Conta criada com sucesso!",
        "access_token": token,
        "user": response_dict
    }

# =============================================================================
# PASSWORD RECOVERY ENDPOINTS
# =============================================================================

class ForgotPasswordInit(BaseModel):
    email: str

class ForgotPasswordVerifyPhone(BaseModel):
    email: str
    phone_last_4: str

class ForgotPasswordVerifyCode(BaseModel):
    email: str
    reset_token: str
    code: str

class ForgotPasswordResend(BaseModel):
    email: str
    reset_token: str

@api_router.post("/auth/forgot-password/init")
async def forgot_password_init(data: ForgotPasswordInit):
    """Step 1: Verify email exists and return phone hint"""
    user = await db.users.find_one({"email": data.email.lower()}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Email não encontrado")
    
    phone = user.get("phone") or user.get("whatsapp") or ""
    if len(phone) < 4:
        raise HTTPException(status_code=400, detail="Celular não cadastrado. Contate o suporte.")
    
    # Return last 2 digits as hint
    clean_phone = ''.join(filter(str.isdigit, phone))
    return {
        "phone_last_2": clean_phone[-2:] if len(clean_phone) >= 2 else "**"
    }

@api_router.post("/auth/forgot-password/verify-phone")
async def forgot_password_verify_phone(data: ForgotPasswordVerifyPhone):
    """Step 2: Verify phone last 4 digits and send SMS code"""
    import random
    
    user = await db.users.find_one({"email": data.email.lower()}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Email não encontrado")
    
    phone = user.get("phone") or user.get("whatsapp") or ""
    clean_phone = ''.join(filter(str.isdigit, phone))
    
    if len(clean_phone) < 4:
        raise HTTPException(status_code=400, detail="Celular não cadastrado")
    
    # Verify last 4 digits
    if clean_phone[-4:] != data.phone_last_4:
        raise HTTPException(status_code=400, detail="Dígitos incorretos")
    
    # Generate 4-digit code
    code = ''.join([str(random.randint(0, 9)) for _ in range(4)])
    
    # Generate reset token
    reset_token = str(uuid.uuid4())
    
    # Store reset request
    await db.password_resets.update_one(
        {"email": data.email.lower()},
        {
            "$set": {
                "email": data.email.lower(),
                "code": code,
                "reset_token": reset_token,
                "attempts": 0,
                "created_at": datetime.now(timezone.utc),
                "expires_at": datetime.now(timezone.utc) + timedelta(minutes=10)
            }
        },
        upsert=True
    )
    
    # TODO: Send SMS via Twilio/integration
    # For now, log the code (in production, this would send SMS)
    print(f"[MOCK SMS] Code for {data.email}: {code} (sent to {clean_phone})")
    
    return {
        "reset_token": reset_token,
        "message": "Código enviado por SMS"
    }

@api_router.post("/auth/forgot-password/verify-code")
async def forgot_password_verify_code(data: ForgotPasswordVerifyCode):
    """Step 3: Verify SMS code and send password reset email"""
    reset_doc = await db.password_resets.find_one({
        "email": data.email.lower(),
        "reset_token": data.reset_token
    })
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Solicitação inválida ou expirada")
    
    # Check expiration
    expires_at = reset_doc.get("expires_at")
    if expires_at:
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
        elif expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Código expirado. Solicite um novo.")
    
    # Check attempts
    attempts = reset_doc.get("attempts", 0)
    if attempts >= 5:
        raise HTTPException(status_code=400, detail="Muitas tentativas. Solicite um novo código.")
    
    # Verify code
    if reset_doc.get("code") != data.code:
        await db.password_resets.update_one(
            {"email": data.email.lower()},
            {"$inc": {"attempts": 1}}
        )
        raise HTTPException(status_code=400, detail="Código inválido")
    
    # Generate email reset token
    email_token = str(uuid.uuid4())
    
    # Store email token
    await db.password_resets.update_one(
        {"email": data.email.lower()},
        {
            "$set": {
                "email_token": email_token,
                "email_sent_at": datetime.now(timezone.utc),
                "email_expires_at": datetime.now(timezone.utc) + timedelta(hours=1)
            }
        }
    )
    
    # TODO: Send email with reset link
    # For now, log it
    reset_link = f"https://portal-refactor-2.preview.emergentagent.com/redefinir-senha?token={email_token}"
    print(f"[MOCK EMAIL] Password reset link for {data.email}: {reset_link}")
    
    return {
        "success": True,
        "message": "Email de recuperação enviado",
        "email_sent": True
    }

@api_router.post("/auth/forgot-password/resend-code")
async def forgot_password_resend_code(data: ForgotPasswordResend):
    """Resend SMS code"""
    import random
    
    reset_doc = await db.password_resets.find_one({
        "email": data.email.lower(),
        "reset_token": data.reset_token
    })
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Solicitação inválida")
    
    user = await db.users.find_one({"email": data.email.lower()}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    phone = user.get("phone") or user.get("whatsapp") or ""
    clean_phone = ''.join(filter(str.isdigit, phone))
    
    # Generate new code
    code = ''.join([str(random.randint(0, 9)) for _ in range(4)])
    new_token = str(uuid.uuid4())
    
    await db.password_resets.update_one(
        {"email": data.email.lower()},
        {
            "$set": {
                "code": code,
                "reset_token": new_token,
                "attempts": 0,
                "created_at": datetime.now(timezone.utc),
                "expires_at": datetime.now(timezone.utc) + timedelta(minutes=10)
            }
        }
    )
    
    # TODO: Send SMS
    print(f"[MOCK SMS] New code for {data.email}: {code}")
    
    return {
        "reset_token": new_token,
        "message": "Novo código enviado"
    }

@api_router.post("/auth/forgot-password/resend-email")
async def forgot_password_resend_email(data: ForgotPasswordResend):
    """Resend password reset email"""
    reset_doc = await db.password_resets.find_one({
        "email": data.email.lower(),
        "reset_token": data.reset_token
    })
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Solicitação inválida")
    
    email_token = reset_doc.get("email_token") or str(uuid.uuid4())
    
    await db.password_resets.update_one(
        {"email": data.email.lower()},
        {
            "$set": {
                "email_token": email_token,
                "email_sent_at": datetime.now(timezone.utc),
                "email_expires_at": datetime.now(timezone.utc) + timedelta(hours=1)
            }
        }
    )
    
    # TODO: Send email
    reset_link = f"https://portal-refactor-2.preview.emergentagent.com/redefinir-senha?token={email_token}"
    print(f"[MOCK EMAIL] Password reset link resent for {data.email}: {reset_link}")
    
    return {"message": "Email reenviado"}

class ForgotPasswordSendLink(BaseModel):
    email: str
    reset_token: str

@api_router.post("/auth/forgot-password/send-link")
async def forgot_password_send_link(data: ForgotPasswordSendLink):
    """Send password reset email after SMS verification"""
    reset_doc = await db.password_resets.find_one({
        "email": data.email.lower(),
        "reset_token": data.reset_token
    })
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Solicitação inválida")
    
    # Generate email token if not exists
    email_token = reset_doc.get("email_token") or str(uuid.uuid4())
    
    await db.password_resets.update_one(
        {"email": data.email.lower()},
        {
            "$set": {
                "email_token": email_token,
                "email_sent_at": datetime.now(timezone.utc),
                "email_expires_at": datetime.now(timezone.utc) + timedelta(hours=1)
            }
        }
    )
    
    # TODO: Send email via integration
    reset_link = f"https://portal-refactor-2.preview.emergentagent.com/redefinir-senha?token={email_token}"
    print(f"[MOCK EMAIL] Password reset link for {data.email}: {reset_link}")
    
    return {"success": True, "message": "Email enviado"}

@api_router.post("/auth/forgot-password/resend")
async def forgot_password_resend(data: ForgotPasswordResend):
    """Resend SMS code - alias for resend-code"""
    return await forgot_password_resend_code(data)


# Simplified password reset endpoints for new frontend
class SimplePasswordResetRequest(BaseModel):
    email: str


class SimplePasswordReset(BaseModel):
    token: str
    new_password: str


@api_router.post("/auth/forgot-password")
async def simple_forgot_password(data: SimplePasswordResetRequest):
    """Simple forgot password - sends email with reset link"""
    email = data.email.lower().strip()
    
    # Check if user exists
    user = await db.users.find_one({"email": email}, {"_id": 0})
    
    # Always return success for security (don't reveal if email exists)
    if not user:
        return {"success": True, "message": "Se o email estiver cadastrado, você receberá o link"}
    
    # Generate reset token
    reset_token = str(uuid.uuid4())
    expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
    
    # Store reset request
    await db.password_resets.update_one(
        {"email": email},
        {
            "$set": {
                "email": email,
                "reset_token": reset_token,
                "expires_at": expires_at,
                "created_at": datetime.now(timezone.utc),
                "used": False
            }
        },
        upsert=True
    )
    
    # Build reset link
    base_url = os.environ.get("FRONTEND_URL", "https://nr1social.br")
    reset_link = f"{base_url}/redefinir-senha?token={reset_token}"
    
    # Mask email for log
    masked = email[0] + "***" + email[email.index("@")-1:] if "@" in email else email
    
    logger.info(f"[Password Reset] Token generated for {masked}")
    print(f"[EMAIL] Reset link for {email}: {reset_link}")
    
    # TODO: Send actual email via SendGrid
    # For now, log it
    
    return {"success": True, "message": "Email de recuperação enviado"}


@api_router.post("/auth/reset-password")
async def simple_reset_password(data: SimplePasswordReset):
    """Reset password using token"""
    # Find reset request by email_token OR reset_token
    reset_doc = await db.password_resets.find_one({
        "$or": [
            {"email_token": data.token, "used": {"$ne": True}},
            {"reset_token": data.token, "used": {"$ne": True}}
        ]
    })
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Token inválido ou expirado")
    
    # Check expiration (email_expires_at or expires_at)
    expires_at = reset_doc.get("email_expires_at") or reset_doc.get("expires_at")
    if expires_at:
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
        elif expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > expires_at:
            raise HTTPException(status_code=400, detail="Token expirado. Solicite um novo link.")
    
    email = reset_doc.get("email")
    
    # Validate password strength
    password = data.new_password
    if len(password) < 6:
        raise HTTPException(status_code=400, detail="Senha deve ter no mínimo 6 caracteres")
    if not any(c.isupper() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos uma letra maiúscula")
    if not any(c.islower() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos uma letra minúscula")
    if not any(c.isdigit() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos um número")
    
    # Hash new password
    hashed_password = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    
    # Update user password
    result = await db.users.update_one(
        {"email": email},
        {"$set": {"password_hash": hashed_password, "password": hashed_password, "updated_at": datetime.now(timezone.utc)}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    # Mark token as used
    await db.password_resets.update_one(
        {"email": email},
        {"$set": {"used": True, "used_at": datetime.now(timezone.utc)}}
    )
    
    logger.info(f"[Password Reset] Password changed successfully for {email}")
    
    return {"success": True, "message": "Senha alterada com sucesso"}


@api_router.post("/auth/create-test-accounts")
async def create_test_accounts():
    """
    Creates test accounts for all user roles.
    These accounts have full access (no trial restrictions).
    Password for all: teste123
    """
    # Test tenant ID for test accounts - use a fixed ID so we can find it later
    TEST_TENANT_ID = "test-tenant-plataforma"
    
    # Create test empresa for empresa/ouvidoria/colaborador accounts
    test_empresa = {
        "id": TEST_TENANT_ID,
        "name": "Empresa Teste Plataforma",
        "cnpj": "00.000.000/0001-99",
        "city": "São Paulo",
        "state": "SP",
        "employees_count": "100-300",
        "is_active": True,
        "is_test_account": True,
        "created_at": datetime.now(timezone.utc)
    }
    
    # Check if test accounts already exist
    existing_admin = await db.users.find_one({"email": "admin@teste.com"})
    if existing_admin:
        return {
            "status": "already_exists",
            "message": "Contas de teste já existem",
            "accounts": [
                {"email": "admin@teste.com", "role": "admin"},
                {"email": "empresa@teste.com", "role": "empresa"},
                {"email": "contabilidade@teste.com", "role": "contabilidade"},
                {"email": "representante@teste.com", "role": "representante"},
                {"email": "ouvidoria@teste.com", "role": "ouvidoria"},
                {"email": "colaborador@teste.com", "role": "colaborador"},
            ]
        }
    
    # Create test empresa
    await db.empresas.update_one(
        {"id": TEST_TENANT_ID},
        {"$set": test_empresa},
        upsert=True
    )
    
    # Create subscription for test empresa (active, no restrictions)
    test_subscription = {
        "id": str(uuid.uuid4()),
        "empresa_id": TEST_TENANT_ID,
        "plan_name": "Enterprise (Teste)",
        "amount": 0,
        "status": "active",
        "is_test_account": True,
        "created_at": datetime.now(timezone.utc)
    }
    await db.subscriptions.update_one(
        {"empresa_id": TEST_TENANT_ID},
        {"$set": test_subscription},
        upsert=True
    )
    
    hashed_password = hash_password("teste123")
    
    test_users = [
        {
            "id": str(uuid.uuid4()),
            "email": "admin@teste.com",
            "name": "Admin Teste",
            "password": hashed_password,
            "role": "admin",
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "empresa@teste.com",
            "name": "RH Empresa Teste",
            "password": hashed_password,
            "role": "empresa",
            "empresa_id": TEST_TENANT_ID,
            "tenant_id": TEST_TENANT_ID,
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "contabilidade@teste.com",
            "name": "Contabilidade Teste",
            "password": hashed_password,
            "role": "contabilidade",
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "contract_signed": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "representante@teste.com",
            "name": "Representante Teste",
            "password": hashed_password,
            "role": "representante",
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "contract_signed": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "ouvidoria@teste.com",
            "name": "Ouvidor Teste",
            "password": hashed_password,
            "role": "ouvidoria",
            "empresa_id": TEST_TENANT_ID,
            "tenant_id": TEST_TENANT_ID,
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "colaborador@teste.com",
            "name": "Colaborador Teste",
            "password": hashed_password,
            "role": "colaborador",
            "empresa_id": TEST_TENANT_ID,
            "tenant_id": TEST_TENANT_ID,
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "created_at": datetime.now(timezone.utc)
        },
    ]
    
    created_accounts = []
    for user in test_users:
        await db.users.update_one(
            {"email": user["email"]},
            {"$set": user},
            upsert=True
        )
        created_accounts.append({
            "email": user["email"],
            "role": user["role"],
            "name": user["name"]
        })
    
    # Create test collaborator record
    test_collaborator = {
        "id": str(uuid.uuid4()),
        "empresa_id": TEST_TENANT_ID,
        "tenant_id": TEST_TENANT_ID,
        "name": "Colaborador Teste",
        "email": "colaborador@teste.com",
        "cpf": "000.000.000-00",
        "sector": "Administrativo",
        "is_active": True,
        "is_test_account": True,
        "created_at": datetime.now(timezone.utc)
    }
    await db.colaboradores.update_one(
        {"email": "colaborador@teste.com"},
        {"$set": test_collaborator},
        upsert=True
    )
    
    return {
        "status": "created",
        "message": "Contas de teste criadas com sucesso!",
        "tenant_id": TEST_TENANT_ID,
        "password": "teste123",
        "accounts": created_accounts
    }


# =============================================================================
# END PASSWORD RECOVERY
# =============================================================================

@api_router.get("/dashboard/admin")
async def get_admin_dashboard(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    total_reps = await db.representantes.count_documents({})
    total_conts = await db.contabilidades.count_documents({})
    total_empresas = await db.empresas.count_documents({})
    active_empresas = await db.empresas.count_documents({"is_active": True})
    
    top_reps = await db.empresas.aggregate([
        {"$match": {"rep_id": {"$ne": None}}},
        {"$group": {"_id": "$rep_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]).to_list(5)
    
    top_conts = await db.empresas.aggregate([
        {"$match": {"cont_id": {"$ne": None}}},
        {"$group": {"_id": "$cont_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]).to_list(5)
    
    return {
        "total_representantes": total_reps,
        "total_contabilidades": total_conts,
        "total_empresas": total_empresas,
        "active_empresas": active_empresas,
        "top_representantes": top_reps,
        "top_contabilidades": top_conts
    }

@api_router.get("/admin/metrics")
async def get_admin_metrics(current_user: dict = Depends(get_current_user)):
    """Métricas avançadas para o painel administrativo"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    this_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    last_month_start = (this_month_start - timedelta(days=1)).replace(day=1)
    
    # === CONTAGENS GERAIS ===
    total_reps = await db.representantes.count_documents({})
    total_conts = await db.contabilidades.count_documents({})
    total_empresas = await db.empresas.count_documents({})
    
    # Empresas por status de assinatura
    active_subs = await db.subscriptions.count_documents({"status": "active"})
    pending_subs = await db.subscriptions.count_documents({"status": "pending"})
    overdue_subs = await db.subscriptions.count_documents({"status": "overdue"})
    blocked_subs = await db.subscriptions.count_documents({"status": "blocked"})
    
    # === CADASTROS POR PERÍODO ===
    empresas_hoje = await db.empresas.count_documents({
        "created_at": {"$gte": today.isoformat()}
    })
    empresas_mes = await db.empresas.count_documents({
        "created_at": {"$gte": this_month_start.isoformat()}
    })
    empresas_mes_anterior = await db.empresas.count_documents({
        "created_at": {"$gte": last_month_start.isoformat(), "$lt": this_month_start.isoformat()}
    })
    
    # Cadastros por dia nos últimos 30 dias
    cadastros_diarios = []
    for i in range(30):
        dia = today - timedelta(days=i)
        dia_fim = dia + timedelta(days=1)
        count = await db.empresas.count_documents({
            "created_at": {"$gte": dia.isoformat(), "$lt": dia_fim.isoformat()}
        })
        cadastros_diarios.append({
            "date": dia.strftime("%d/%m"),
            "count": count
        })
    cadastros_diarios.reverse()
    
    # === NOTIFICAÇÕES ===
    total_notifications = await db.notifications.count_documents({})
    notifications_hoje = await db.notifications.count_documents({
        "created_at": {"$gte": today.isoformat()}
    })
    notifications_mes = await db.notifications.count_documents({
        "created_at": {"$gte": this_month_start.isoformat()}
    })
    notifications_by_type = await db.notifications.aggregate([
        {"$group": {"_id": "$type", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]).to_list(10)
    
    # === RANKING DE REPRESENTANTES (com detalhes) ===
    reps_pipeline = [
        {"$lookup": {
            "from": "contabilidades",
            "localField": "id",
            "foreignField": "rep_id",
            "as": "contabilidades"
        }},
        {"$lookup": {
            "from": "empresas",
            "localField": "id",
            "foreignField": "rep_id",
            "as": "empresas_diretas"
        }},
        {"$project": {
            "_id": 0,
            "id": 1,
            "name": 1,
            "email": 1,
            "created_at": 1,
            "total_contabilidades": {"$size": "$contabilidades"},
            "total_empresas_diretas": {"$size": "$empresas_diretas"}
        }},
        {"$sort": {"total_contabilidades": -1}},
        {"$limit": 10}
    ]
    top_representantes = await db.representantes.aggregate(reps_pipeline).to_list(10)
    
    # Enriquecer ranking com empresas via contabilidades
    for rep in top_representantes:
        cont_ids = [c["id"] for c in await db.contabilidades.find({"rep_id": rep["id"]}, {"id": 1}).to_list(100)]
        empresas_via_cont = await db.empresas.count_documents({"cont_id": {"$in": cont_ids}}) if cont_ids else 0
        rep["total_empresas_rede"] = rep["total_empresas_diretas"] + empresas_via_cont
        
        # Calcular receita estimada (empresas ativas * ticket médio)
        empresas_ativas = await db.empresas.count_documents({
            "$or": [{"rep_id": rep["id"]}, {"cont_id": {"$in": cont_ids}}]
        })
        rep["empresas_ativas"] = empresas_ativas
        rep["receita_estimada"] = empresas_ativas * 299  # Ticket médio estimado
    
    # Re-ordenar por receita estimada
    top_representantes.sort(key=lambda x: x.get("receita_estimada", 0), reverse=True)
    
    # === RANKING DE CONTABILIDADES ===
    conts_pipeline = [
        {"$lookup": {
            "from": "empresas",
            "localField": "id",
            "foreignField": "cont_id",
            "as": "empresas"
        }},
        {"$project": {
            "_id": 0,
            "id": 1,
            "name": 1,
            "email": 1,
            "city": 1,
            "state": 1,
            "created_at": 1,
            "total_empresas": {"$size": "$empresas"}
        }},
        {"$sort": {"total_empresas": -1}},
        {"$limit": 10}
    ]
    top_contabilidades = await db.contabilidades.aggregate(conts_pipeline).to_list(10)
    
    # Enriquecer com receita
    for cont in top_contabilidades:
        empresas_ativas = await db.empresas.count_documents({
            "cont_id": cont["id"]
        })
        cont["empresas_ativas"] = empresas_ativas
        cont["receita_estimada"] = empresas_ativas * 299
    
    # === RECEITA E COMISSÕES ===
    # Total de pagamentos do mês
    pagamentos_mes = await db.payment_records.aggregate([
        {"$match": {"created_at": {"$gte": this_month_start.isoformat()}, "status": "paid"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]).to_list(1)
    receita_mes = pagamentos_mes[0]["total"] if pagamentos_mes else 0
    
    # Comissões a pagar
    comissoes_pendentes = await db.commission_records.aggregate([
        {"$match": {"status": "pending"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]).to_list(1)
    total_comissoes_pendentes = comissoes_pendentes[0]["total"] if comissoes_pendentes else 0
    
    # === LEADS E CONVERSÃO ===
    leads_empresa = await db.leads_empresa.count_documents({})
    leads_contabilidade = await db.leads_contabilidade.count_documents({})
    leads_representante = await db.leads_representante.count_documents({})
    
    # === ÚLTIMOS EVENTOS ===
    ultimos_eventos = await db.billing_events.find(
        {},
        {"_id": 0}
    ).sort("created_at", -1).limit(20).to_list(20)
    
    return {
        "overview": {
            "total_representantes": total_reps,
            "total_contabilidades": total_conts,
            "total_empresas": total_empresas,
            "empresas_ativas": active_subs,
            "empresas_pendentes": pending_subs,
            "empresas_inadimplentes": overdue_subs,
            "empresas_bloqueadas": blocked_subs
        },
        "cadastros": {
            "hoje": empresas_hoje,
            "mes_atual": empresas_mes,
            "mes_anterior": empresas_mes_anterior,
            "variacao_percentual": round(((empresas_mes - empresas_mes_anterior) / max(empresas_mes_anterior, 1)) * 100, 1),
            "historico_diario": cadastros_diarios
        },
        "notificacoes": {
            "total": total_notifications,
            "hoje": notifications_hoje,
            "mes": notifications_mes,
            "por_tipo": notifications_by_type
        },
        "ranking_representantes": top_representantes,
        "ranking_contabilidades": top_contabilidades,
        "financeiro": {
            "receita_mes": receita_mes,
            "comissoes_pendentes": total_comissoes_pendentes
        },
        "leads": {
            "empresas": leads_empresa,
            "contabilidades": leads_contabilidade,
            "representantes": leads_representante,
            "total": leads_empresa + leads_contabilidade + leads_representante
        },
        "ultimos_eventos": ultimos_eventos
    }

@api_router.get("/dashboard/representante")
async def get_rep_dashboard(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "representante":
        raise HTTPException(status_code=403, detail="Representante only")
    
    rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    if not rep:
        raise HTTPException(status_code=404, detail="Representante not found")
    
    contabilidades = await db.contabilidades.find({"rep_id": rep["id"]}, {"_id": 0}).to_list(100)
    total_empresas = await db.empresas.count_documents({"rep_id": rep["id"]})
    active_empresas = await db.empresas.count_documents({"rep_id": rep["id"], "is_active": True})
    
    commission = active_empresas * 100 * rep.get("commission_rate", 0.10)
    
    funil = [
        {"status": "pre_lead", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "pre_lead"})},
        {"status": "confirmado", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "confirmado"})},
        {"status": "reuniao", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "reuniao"})},
        {"status": "proposta", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "proposta"})},
        {"status": "ativa", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "ativa"})},
        {"status": "perdida", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "perdida"})}
    ]
    
    return {
        "contabilidades": contabilidades,
        "total_empresas": total_empresas,
        "active_empresas": active_empresas,
        "commission_prevista": commission,
        "funil": funil
    }

@api_router.get("/dashboard/contabilidade")
async def get_cont_dashboard(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "contabilidade":
        raise HTTPException(status_code=403, detail="Contabilidade only")
    
    cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    if not cont:
        raise HTTPException(status_code=404, detail="Contabilidade not found")
    
    empresas = await db.empresas.find({"cont_id": cont["id"]}, {"_id": 0}).to_list(1000)
    active_empresas = sum(1 for e in empresas if e.get("is_active"))
    
    commission = active_empresas * 150 * cont.get("commission_rate", 0.15)
    
    return {
        "empresas": empresas,
        "active_empresas": active_empresas,
        "commission_prevista": commission
    }

@api_router.post("/representantes", response_model=Representante)
async def create_representante(rep: Representante, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    rep_dict = rep.model_dump()
    rep_dict["created_at"] = rep_dict["created_at"].isoformat()
    await db.representantes.insert_one(rep_dict)
    return rep

@api_router.get("/representantes", response_model=List[Representante])
async def list_representantes(current_user: dict = Depends(get_current_user)):
    reps = await db.representantes.find({}, {"_id": 0}).to_list(1000)
    return reps

@api_router.post("/contabilidades", response_model=Contabilidade)
async def create_contabilidade(cont: Contabilidade, current_user: dict = Depends(get_current_user)):
    cont_dict = cont.model_dump()
    cont_dict["created_at"] = cont_dict["created_at"].isoformat()
    await db.contabilidades.insert_one(cont_dict)
    return cont

@api_router.get("/contabilidades", response_model=List[Contabilidade])
async def list_contabilidades(current_user: dict = Depends(get_current_user)):
    conts = await db.contabilidades.find({}, {"_id": 0}).to_list(1000)
    return conts

@api_router.put("/contabilidades/{cont_id}", response_model=Contabilidade)
async def update_contabilidade(cont_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    await db.contabilidades.update_one({"id": cont_id}, {"$set": updates})
    cont = await db.contabilidades.find_one({"id": cont_id}, {"_id": 0})
    return Contabilidade(**cont)

@api_router.post("/empresas", response_model=Empresa)
async def create_empresa(empresa: Empresa, current_user: dict = Depends(get_current_user)):
    emp_dict = empresa.model_dump()
    emp_dict["created_at"] = emp_dict["created_at"].isoformat()
    await db.empresas.insert_one(emp_dict)
    return empresa

@api_router.get("/empresas", response_model=List[Empresa])
async def list_empresas(current_user: dict = Depends(get_current_user)):
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(1000)
    return empresas

@api_router.get("/empresas/{empresa_id}", response_model=Empresa)
async def get_empresa(empresa_id: str, current_user: dict = Depends(get_current_user)):
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa not found")
    return Empresa(**empresa)

@api_router.post("/avaliacoes", response_model=Avaliacao)
async def create_avaliacao(avaliacao: Avaliacao, current_user: dict = Depends(get_current_user)):
    aval_dict = avaliacao.model_dump()
    aval_dict["created_at"] = aval_dict["created_at"].isoformat()
    await db.avaliacoes.insert_one(aval_dict)
    return avaliacao

@api_router.get("/avaliacoes/{empresa_id}", response_model=List[Avaliacao])
async def list_avaliacoes(empresa_id: str, current_user: dict = Depends(get_current_user)):
    avaliacoes = await db.avaliacoes.find({"empresa_id": empresa_id}, {"_id": 0}).to_list(100)
    return avaliacoes

@api_router.get("/avaliacoes/{avaliacao_id}/pdf")
async def generate_pdf(avaliacao_id: str, current_user: dict = Depends(get_current_user)):
    avaliacao = await db.avaliacoes.find_one({"id": avaliacao_id}, {"_id": 0})
    if not avaliacao:
        raise HTTPException(status_code=404, detail="Avaliação not found")
    
    empresa = await db.empresas.find_one({"id": avaliacao["empresa_id"]}, {"_id": 0})
    
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    
    p.setFont("Helvetica-Bold", 18)
    p.drawString(1*inch, height - 1*inch, "CONTABILIDADE OFICIAL NR-1")
    
    p.setFont("Helvetica-Bold", 14)
    p.drawString(1*inch, height - 1.5*inch, "Relatório de Avaliação NR-1 Psicossocial")
    
    p.setFont("Helvetica", 12)
    p.drawString(1*inch, height - 2*inch, f"Empresa: {empresa.get('name', 'N/A')}")
    p.drawString(1*inch, height - 2.3*inch, f"CNPJ: {empresa.get('cnpj', 'N/A')}")
    p.drawString(1*inch, height - 2.6*inch, f"Avaliação: {avaliacao.get('title', 'N/A')}")
    p.drawString(1*inch, height - 2.9*inch, f"Status: {avaliacao.get('status', 'N/A')}")
    p.drawString(1*inch, height - 3.2*inch, f"Data: {avaliacao.get('created_at', 'N/A')[:10]}")
    
    p.setFont("Helvetica", 10)
    p.drawString(1*inch, 1*inch, "Documento gerado automaticamente pela plataforma CONTABILIDADE OFICIAL NR-1")
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    return StreamingResponse(buffer, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=avaliacao_{avaliacao_id}.pdf"})

# ===== MÓDULO DE NOTIFICAÇÕES (CRM) =====

class NotificationCreate(BaseModel):
    """Modelo para criar notificação"""
    title: str
    message: str
    type: str  # 'nova_empresa', 'pagamento', 'comissao', 'sistema'
    related_entity_id: Optional[str] = None
    related_entity_type: Optional[str] = None  # 'empresa', 'pagamento', etc

@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    """Lista notificações do usuário logado"""
    user_id = current_user["id"]
    role = current_user["role"]
    
    # Buscar notificações para este usuário
    notifications = await db.notifications.find(
        {"recipient_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    
    return notifications

@api_router.get("/notifications/unread-count")
async def get_unread_count(current_user: dict = Depends(get_current_user)):
    """Retorna contagem de notificações não lidas"""
    user_id = current_user["id"]
    count = await db.notifications.count_documents({
        "recipient_id": user_id,
        "read": False
    })
    return {"count": count}

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    """Marca notificação como lida"""
    user_id = current_user["id"]
    result = await db.notifications.update_one(
        {"id": notification_id, "recipient_id": user_id},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    return {"message": "Notificação marcada como lida"}

@api_router.put("/notifications/mark-all-read")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    """Marca todas as notificações como lidas"""
    user_id = current_user["id"]
    await db.notifications.update_many(
        {"recipient_id": user_id, "read": False},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"message": "Todas as notificações marcadas como lidas"}

async def create_notification(
    recipient_id: str,
    title: str,
    message: str,
    notification_type: str,
    related_entity_id: Optional[str] = None,
    related_entity_type: Optional[str] = None
):
    """Função helper para criar notificações"""
    notification = {
        "id": str(uuid.uuid4()),
        "recipient_id": recipient_id,
        "title": title,
        "message": message,
        "type": notification_type,
        "related_entity_id": related_entity_id,
        "related_entity_type": related_entity_type,
        "read": False,
        "read_at": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notification)
    return notification

# Endpoint para a carteira de clientes do parceiro
@api_router.get("/carteira/contabilidade")
async def get_carteira_contabilidade(current_user: dict = Depends(get_current_user)):
    """Retorna a carteira de clientes (empresas) da contabilidade logada
    TAREFA 5: Filtra por accounting_owner_id e inclui status de ownership
    """
    if current_user["role"] != "contabilidade":
        raise HTTPException(status_code=403, detail="Apenas contabilidades podem acessar")
    
    # Buscar contabilidade
    cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    if not cont:
        raise HTTPException(status_code=404, detail="Contabilidade não encontrada")
    
    cont_id = cont["id"]
    
    # TAREFA 5: Buscar empresas onde contabilidade é owner (accounting_owner_id)
    # Inclui também cont_id para compatibilidade com dados antigos
    empresas = await db.empresas.find(
        {"$or": [
            {"accounting_owner_id": cont_id},
            {"cont_id": cont_id, "accounting_owner_id": {"$exists": False}}
        ]},
        {"_id": 0}
    ).to_list(1000)
    
    now = datetime.now(timezone.utc)
    
    # Enriquecer com dados de assinatura e ownership
    for emp in empresas:
        sub = await db.subscriptions.find_one({"company_id": emp["id"]}, {"_id": 0})
        emp["subscription"] = sub
        
        # TAREFA 5: Calcular status de ownership
        ownership_status = emp.get("ownership_status", "pending")
        expires_at = emp.get("ownership_expires_at")
        
        if ownership_status == "active" and expires_at:
            expires_dt = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
            if now > expires_dt:
                emp["ownership_display_status"] = "expired"
                emp["days_remaining"] = 0
            else:
                emp["ownership_display_status"] = "active"
                emp["days_remaining"] = max(0, (expires_dt - now).days)
        elif ownership_status == "converted":
            emp["ownership_display_status"] = "converted"
            emp["days_remaining"] = None  # Permanente
        else:
            emp["ownership_display_status"] = ownership_status
            emp["days_remaining"] = None
        
        # Buscar último pagamento
        last_payment = await db.payment_records.find_one(
            {"company_id": emp["id"]},
            {"_id": 0},
            sort=[("created_at", -1)]
        )
        emp["last_payment"] = last_payment
    
    # Estatísticas incluindo ownership
    stats = {
        "total": len(empresas),
        "ativas": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "active"]),
        "pendentes": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "pending"]),
        "inadimplentes": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "overdue"]),
        "bloqueadas": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "blocked"]),
        # TAREFA 5: Stats de ownership
        "ownership_active": len([e for e in empresas if e.get("ownership_display_status") == "active"]),
        "ownership_expired": len([e for e in empresas if e.get("ownership_display_status") == "expired"]),
        "ownership_converted": len([e for e in empresas if e.get("ownership_display_status") == "converted"]),
        "ownership_pending": len([e for e in empresas if e.get("ownership_display_status") == "pending"]),
        "expiring_soon": len([e for e in empresas if e.get("days_remaining") is not None and e.get("days_remaining", 999) <= 7])
    }
    
    return {
        "contabilidade": {"id": cont_id, "name": cont["name"]},
        "empresas": empresas,
        "stats": stats
    }

@api_router.get("/carteira/representante")
async def get_carteira_representante(current_user: dict = Depends(get_current_user)):
    """Retorna a carteira de contabilidades e empresas do representante logado
    TAREFA 5: Filtra por rep_owner_id e inclui status de ownership
    """
    if current_user["role"] != "representante":
        raise HTTPException(status_code=403, detail="Apenas representantes podem acessar")
    
    # Buscar representante
    rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    if not rep:
        raise HTTPException(status_code=404, detail="Representante não encontrado")
    
    rep_id = rep["id"]
    
    # Buscar contabilidades vinculadas ao representante
    contabilidades = await db.contabilidades.find({"rep_id": rep_id}, {"_id": 0}).to_list(1000)
    
    # TAREFA 5: Buscar empresas onde representante é owner (rep_owner_id)
    # Inclui também rep_id para compatibilidade com dados antigos
    cont_ids = [c["id"] for c in contabilidades]
    empresas = await db.empresas.find(
        {"$or": [
            {"rep_owner_id": rep_id},
            {"rep_id": rep_id, "rep_owner_id": {"$exists": False}},
            {"accounting_owner_id": {"$in": cont_ids}},
            {"cont_id": {"$in": cont_ids}, "accounting_owner_id": {"$exists": False}}
        ]},
        {"_id": 0}
    ).to_list(1000)
    
    now = datetime.now(timezone.utc)
    
    # Enriquecer empresas com status e ownership
    for emp in empresas:
        sub = await db.subscriptions.find_one({"company_id": emp["id"]}, {"_id": 0})
        emp["subscription"] = sub
        
        # TAREFA 5: Calcular status de ownership
        ownership_status = emp.get("ownership_status", "pending")
        expires_at = emp.get("ownership_expires_at")
        
        if ownership_status == "active" and expires_at:
            expires_dt = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
            if now > expires_dt:
                emp["ownership_display_status"] = "expired"
                emp["days_remaining"] = 0
            else:
                emp["ownership_display_status"] = "active"
                emp["days_remaining"] = max(0, (expires_dt - now).days)
        elif ownership_status == "converted":
            emp["ownership_display_status"] = "converted"
            emp["days_remaining"] = None  # Permanente
        else:
            emp["ownership_display_status"] = ownership_status
            emp["days_remaining"] = None
    
    # Estatísticas
    stats = {
        "total_contabilidades": len(contabilidades),
        "total_empresas": len(empresas),
        "empresas_ativas": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "active"]),
        "empresas_pendentes": len([e for e in empresas if (e.get("subscription") or {}).get("status") == "pending"]),
        # TAREFA 5: Stats de ownership
        "ownership_active": len([e for e in empresas if e.get("ownership_display_status") == "active"]),
        "ownership_expired": len([e for e in empresas if e.get("ownership_display_status") == "expired"]),
        "ownership_converted": len([e for e in empresas if e.get("ownership_display_status") == "converted"]),
        "expiring_soon": len([e for e in empresas if e.get("days_remaining") is not None and e.get("days_remaining", 999) <= 7])
    }
    
    return {
        "representante": {"id": rep_id, "name": rep["name"]},
        "contabilidades": contabilidades,
        "empresas": empresas,
        "stats": stats
    }

# ===== MÓDULO CRM - PIPELINE, TASKS E FOLLOW-UP =====

# Estágios do pipeline
CRM_STAGES = [
    {"id": "novo", "label": "Novo", "color": "blue", "order": 1},
    {"id": "qualificado", "label": "Qualificado", "color": "cyan", "order": 2},
    {"id": "reuniao", "label": "Reunião", "color": "purple", "order": 3},
    {"id": "proposta", "label": "Proposta", "color": "orange", "order": 4},
    {"id": "negociacao", "label": "Negociação", "color": "yellow", "order": 5},
    {"id": "ganho", "label": "Ganho", "color": "green", "order": 6},
    {"id": "perdido", "label": "Perdido", "color": "red", "order": 7}
]

class CRMLeadUpdate(BaseModel):
    """Modelo para atualizar lead no CRM"""
    stage: Optional[str] = None
    responsavel_id: Optional[str] = None
    notas: Optional[str] = None
    temperatura: Optional[str] = None  # frio, morno, quente
    valor_estimado: Optional[float] = None
    motivo_perda: Optional[str] = None

class CRMTaskCreate(BaseModel):
    """Modelo para criar tarefa"""
    lead_id: str
    lead_type: str  # empresa, contabilidade, representante
    title: str
    description: Optional[str] = None
    due_date: str  # ISO date
    due_time: Optional[str] = "09:00"
    priority: Optional[str] = "media"  # baixa, media, alta
    task_type: Optional[str] = "follow_up"  # primeiro_contato, follow_up, reuniao, proposta

class CRMTaskUpdate(BaseModel):
    """Modelo para atualizar tarefa"""
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[str] = None
    due_time: Optional[str] = None
    status: Optional[str] = None  # pendente, concluida, cancelada
    priority: Optional[str] = None
    completed_at: Optional[str] = None
    notes: Optional[str] = None

@api_router.get("/crm/stages")
async def get_crm_stages():
    """Retorna os estágios do pipeline CRM"""
    return CRM_STAGES

@api_router.get("/crm/leads")
async def get_crm_leads(
    lead_type: Optional[str] = None,
    stage: Optional[str] = None,
    responsavel_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista leads do CRM com filtros"""
    
    # Determinar quais leads o usuário pode ver
    user_role = current_user["role"]
    user_id = current_user["id"]
    
    # Construir query base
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
    # Admin vê todos
    
    if lead_type:
        query["tipo"] = lead_type
    if stage:
        query["stage"] = stage
    if responsavel_id and user_role == "admin":
        query["responsavel_id"] = responsavel_id
    
    # Buscar leads das três collections
    leads = []
    
    # Leads de empresas
    if not lead_type or lead_type == "empresa":
        emp_query = {**query}
        if "tipo" in emp_query:
            del emp_query["tipo"]
        empresas = await db.leads_empresa.find(emp_query, {"_id": 0}).sort("created_at", -1).to_list(500)
        for e in empresas:
            e["tipo"] = "empresa"
            e["stage"] = e.get("stage", "novo")
        leads.extend(empresas)
    
    # Leads de contabilidades
    if not lead_type or lead_type == "contabilidade":
        cont_query = {**query}
        if "tipo" in cont_query:
            del cont_query["tipo"]
        contabilidades = await db.leads_contabilidade.find(cont_query, {"_id": 0}).sort("created_at", -1).to_list(500)
        for c in contabilidades:
            c["tipo"] = "contabilidade"
            c["stage"] = c.get("stage", "novo")
        leads.extend(contabilidades)
    
    # Leads de representantes
    if not lead_type or lead_type == "representante":
        rep_query = {**query}
        if "tipo" in rep_query:
            del rep_query["tipo"]
        representantes = await db.leads_representante.find(rep_query, {"_id": 0}).sort("created_at", -1).to_list(500)
        for r in representantes:
            r["tipo"] = "representante"
            r["stage"] = r.get("stage", "novo")
        leads.extend(representantes)
    
    # Ordenar por data de criação
    leads.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    return leads

@api_router.get("/crm/leads/{lead_type}/{lead_id}")
async def get_crm_lead_detail(
    lead_type: str,
    lead_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Retorna detalhes de um lead específico"""
    
    # Determinar collection
    collection_map = {
        "empresa": db.leads_empresa,
        "contabilidade": db.leads_contabilidade,
        "representante": db.leads_representante
    }
    
    collection = collection_map.get(lead_type)
    if collection is None:
        raise HTTPException(status_code=400, detail="Tipo de lead inválido")
    
    lead = await collection.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    lead["tipo"] = lead_type
    
    # Buscar tasks do lead
    tasks = await db.crm_tasks.find(
        {"lead_id": lead_id, "lead_type": lead_type},
        {"_id": 0}
    ).sort("due_date", 1).to_list(50)
    lead["tasks"] = tasks
    
    # Buscar histórico de emails
    emails = await db.email_logs.find(
        {"metadata.lead_id": lead_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    lead["email_history"] = emails
    
    # Buscar responsável
    if lead.get("responsavel_id"):
        responsavel = await db.users.find_one({"id": lead["responsavel_id"]}, {"_id": 0, "name": 1, "email": 1, "role": 1})
        lead["responsavel_info"] = responsavel
    
    return lead

@api_router.put("/crm/leads/{lead_type}/{lead_id}")
async def update_crm_lead(
    lead_type: str,
    lead_id: str,
    update_data: CRMLeadUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Atualiza um lead no CRM (stage, responsável, notas, etc)"""
    
    collection_map = {
        "empresa": db.leads_empresa,
        "contabilidade": db.leads_contabilidade,
        "representante": db.leads_representante
    }
    
    collection = collection_map.get(lead_type)
    if collection is None:
        raise HTTPException(status_code=400, detail="Tipo de lead inválido")
    
    # Verificar se lead existe
    lead = await collection.find_one({"id": lead_id})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    # Preparar dados de atualização
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
    update_dict["updated_by"] = current_user["id"]
    
    # Se mudou de stage, registrar no histórico
    old_stage = lead.get("stage", "novo")
    new_stage = update_dict.get("stage")
    if new_stage and new_stage != old_stage:
        history_entry = {
            "from_stage": old_stage,
            "to_stage": new_stage,
            "changed_by": current_user["id"],
            "changed_at": datetime.now(timezone.utc).isoformat()
        }
        await collection.update_one(
            {"id": lead_id},
            {"$push": {"stage_history": history_entry}}
        )
    
    # Atualizar lead
    await collection.update_one({"id": lead_id}, {"$set": update_dict})
    
    return {"message": "Lead atualizado com sucesso"}

@api_router.get("/crm/pipeline")
async def get_crm_pipeline(
    lead_type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Retorna leads agrupados por estágio para visualização Kanban"""
    
    # Buscar todos os leads
    leads = await get_crm_leads(lead_type=lead_type, current_user=current_user)
    
    # Agrupar por estágio
    pipeline = {stage["id"]: [] for stage in CRM_STAGES}
    
    for lead in leads:
        stage = lead.get("stage", "novo")
        if stage in pipeline:
            pipeline[stage].append(lead)
    
    # Retornar com contagens
    result = []
    for stage in CRM_STAGES:
        result.append({
            **stage,
            "leads": pipeline[stage["id"]],
            "count": len(pipeline[stage["id"]])
        })
    
    return result

# ===== TASKS CRM =====

@api_router.post("/crm/tasks")
async def create_crm_task(
    task: CRMTaskCreate,
    current_user: dict = Depends(get_current_user)
):
    """Cria uma nova tarefa para um lead"""
    
    task_dict = task.model_dump()
    task_dict["id"] = str(uuid.uuid4())
    task_dict["status"] = "pendente"
    task_dict["created_by"] = current_user["id"]
    task_dict["assigned_to"] = current_user["id"]  # Por padrão, atribui a quem criou
    task_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.crm_tasks.insert_one(task_dict)
    
    return {"message": "Tarefa criada com sucesso", "id": task_dict["id"]}

@api_router.get("/crm/tasks")
async def get_crm_tasks(
    status: Optional[str] = None,
    lead_id: Optional[str] = None,
    due_today: Optional[bool] = None,
    overdue: Optional[bool] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista tarefas do CRM"""
    
    user_role = current_user["role"]
    user_id = current_user["id"]
    
    query = {}
    
    # Filtrar por usuário se não for admin
    if user_role != "admin":
        query["$or"] = [
            {"assigned_to": user_id},
            {"created_by": user_id}
        ]
    
    if status:
        query["status"] = status
    if lead_id:
        query["lead_id"] = lead_id
    
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if due_today:
        query["due_date"] = today
    if overdue:
        query["due_date"] = {"$lt": today}
        query["status"] = "pendente"
    
    tasks = await db.crm_tasks.find(query, {"_id": 0}).sort("due_date", 1).to_list(200)
    
    # Enriquecer com dados do lead
    for task in tasks:
        lead_type = task.get("lead_type")
        if lead_type and task.get("lead_id"):
            if lead_type == "empresa":
                lead = await db.leads_empresa.find_one({"id": task["lead_id"]}, {"_id": 0, "responsavel": 1, "nome": 1, "empresa": 1, "email": 1})
            elif lead_type == "contabilidade":
                lead = await db.leads_contabilidade.find_one({"id": task["lead_id"]}, {"_id": 0, "responsavel": 1, "nome": 1, "empresa": 1, "email": 1})
            elif lead_type == "representante":
                lead = await db.leads_representante.find_one({"id": task["lead_id"]}, {"_id": 0, "responsavel": 1, "nome": 1, "empresa": 1, "email": 1})
            else:
                lead = None
            task["lead_info"] = lead
    
    return tasks

@api_router.put("/crm/tasks/{task_id}")
async def update_crm_task(
    task_id: str,
    update_data: CRMTaskUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Atualiza uma tarefa"""
    
    task = await db.crm_tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    # Se marcou como concluída, registrar data
    if update_dict.get("status") == "concluida" and not task.get("completed_at"):
        update_dict["completed_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.crm_tasks.update_one({"id": task_id}, {"$set": update_dict})
    
    return {"message": "Tarefa atualizada"}

@api_router.delete("/crm/tasks/{task_id}")
async def delete_crm_task(task_id: str, current_user: dict = Depends(get_current_user)):
    """Remove uma tarefa"""
    result = await db.crm_tasks.delete_one({"id": task_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    return {"message": "Tarefa removida"}

# ===== FOLLOW-UP E EMAILS CRM =====

class FollowUpEmail(BaseModel):
    """Modelo para enviar email de follow-up"""
    lead_id: str
    lead_type: str
    subject: Optional[str] = None
    message: Optional[str] = None
    schedule_task: bool = True
    task_days: int = 3  # Agendar tarefa para X dias

@api_router.post("/crm/follow-up")
async def send_follow_up_email(
    data: FollowUpEmail,
    current_user: dict = Depends(get_current_user)
):
    """Envia email de follow-up e agenda tarefa automaticamente"""
    
    collection_map = {
        "empresa": db.leads_empresa,
        "contabilidade": db.leads_contabilidade,
        "representante": db.leads_representante
    }
    
    collection = collection_map.get(data.lead_type)
    if collection is None:
        raise HTTPException(status_code=400, detail="Tipo de lead inválido")
    
    lead = await collection.find_one({"id": data.lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    # Determinar nome e email do lead
    lead_name = lead.get("responsavel") or lead.get("nome") or "Cliente"
    lead_email = lead.get("email")
    
    if not lead_email:
        raise HTTPException(status_code=400, detail="Lead não possui email")
    
    # Preparar mensagem
    subject = data.subject or "Continuando nossa conversa - NR-1 SOCIAL"
    message = data.message or f"""Olá {lead_name},

Espero que esteja bem! Estou entrando em contato para dar continuidade à nossa conversa sobre as soluções de compliance NR-1 e saúde ocupacional.

Gostaria de saber se você teve a oportunidade de avaliar nossa proposta e se há alguma dúvida que eu possa esclarecer.

Estou à disposição para agendar uma conversa rápida no horário que for melhor para você.

Aguardo seu retorno!

Atenciosamente,
Equipe NR-1 SOCIAL"""
    
    # Enviar email se SMTP configurado
    email_sent = False
    if is_email_configured():
        from email_module import get_base_template
        
        html_content = get_base_template(f"""
            <h2 style="color:#1e40af;">Olá {lead_name}!</h2>
            <p style="white-space:pre-line;">{message}</p>
            <p style="margin-top:24px;">
                <a href="{get_email_config()['app_url']}/quero-contato" 
                   style="background:#2563eb;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;">
                    Falar Conosco
                </a>
            </p>
        """, "Follow-up NR-1 SOCIAL")
        
        result = await send_email(
            to_email=lead_email,
            to_name=lead_name,
            subject=subject,
            html_content=html_content,
            text_content=message,
            template_type="follow_up",
            metadata={"lead_id": data.lead_id, "lead_type": data.lead_type, "sent_by": current_user["id"]},
            db=db
        )
        email_sent = result.get("success", False)
    else:
        # Registrar que email seria enviado
        await db.email_logs.insert_one({
            "id": str(uuid.uuid4()),
            "to_email": lead_email,
            "to_name": lead_name,
            "subject": subject,
            "template_type": "follow_up",
            "status": "simulated",
            "metadata": {"lead_id": data.lead_id, "lead_type": data.lead_type, "sent_by": current_user["id"]},
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        email_sent = True  # Simulado
    
    # Criar tarefa de follow-up se solicitado
    task_id = None
    if data.schedule_task:
        due_date = (datetime.now(timezone.utc) + timedelta(days=data.task_days)).strftime("%Y-%m-%d")
        task = {
            "id": str(uuid.uuid4()),
            "lead_id": data.lead_id,
            "lead_type": data.lead_type,
            "title": f"Retornar contato: {lead_name}",
            "description": f"Follow-up automático após email enviado em {datetime.now(timezone.utc).strftime('%d/%m/%Y')}",
            "due_date": due_date,
            "due_time": "10:00",
            "priority": "media",
            "task_type": "follow_up",
            "status": "pendente",
            "created_by": current_user["id"],
            "assigned_to": current_user["id"],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.crm_tasks.insert_one(task)
        task_id = task["id"]
    
    # Atualizar lead com data do último contato
    await collection.update_one(
        {"id": data.lead_id},
        {"$set": {
            "last_contact_at": datetime.now(timezone.utc).isoformat(),
            "last_contact_by": current_user["id"]
        }}
    )
    
    return {
        "message": "Follow-up enviado com sucesso",
        "email_sent": email_sent,
        "task_created": task_id is not None,
        "task_id": task_id
    }

@api_router.get("/crm/email-history/{lead_type}/{lead_id}")
async def get_lead_email_history(
    lead_type: str,
    lead_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Retorna histórico de emails enviados para um lead"""
    
    emails = await db.email_logs.find(
        {"metadata.lead_id": lead_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return emails

# ===== ACEITE LGPD VIA TOKEN =====

@api_router.get("/acceptance/validate/{token_type}/{token}")
async def validate_acceptance_token(token_type: str, token: str):
    """Valida se um token de aceite é válido"""
    
    token_doc = await db.acceptance_tokens.find_one({"token": token, "token_type": token_type})
    if not token_doc:
        return {"valid": False, "reason": "Token não encontrado"}
    
    if token_doc.get("used"):
        raise HTTPException(status_code=400, detail="Token já utilizado")
    
    # Verificar expiração
    expires_at = datetime.fromisoformat(token_doc["expires_at"].replace("Z", "+00:00"))
    if datetime.now(timezone.utc) > expires_at:
        return {"valid": False, "reason": "Token expirado"}
    
    return {"valid": True, "entity_type": token_doc.get("entity_type"), "entity_id": token_doc["entity_id"]}

@api_router.post("/crm/accept-lgpd/{token}")
async def accept_lgpd_consent(
    token: str,
    request: Request
):
    """Processa aceite de LGPD via token e cria task de primeiro contato"""
    
    # Buscar token
    token_doc = await db.acceptance_tokens.find_one({"token": token, "token_type": "lgpd_consent"})
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token não encontrado ou inválido")
    
    if token_doc.get("used"):
        raise HTTPException(status_code=400, detail="Token já utilizado")
    
    # Verificar expiração
    expires_at = datetime.fromisoformat(token_doc["expires_at"].replace("Z", "+00:00"))
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Token expirado")
    
    # Marcar token como usado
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
    
    # Atualizar lead como CONSENTIDO
    entity_type = token_doc.get("entity_type", "lead")
    entity_id = token_doc["entity_id"]
    
    if entity_type == "lead":
        # Determinar qual collection
        lead = await db.leads_empresa.find_one({"id": entity_id})
        collection_name = "leads_empresa"
        if not lead:
            lead = await db.leads_contabilidade.find_one({"id": entity_id})
            collection_name = "leads_contabilidade"
        if not lead:
            lead = await db.leads_representante.find_one({"id": entity_id})
            collection_name = "leads_representante"
        
        if lead:
            # Pegar a collection correta
            collection = getattr(db, collection_name)
            
            # === TAREFA 5: Calcular ownership_expires_at (30 dias a partir de agora) ===
            ownership_expires_at = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
            
            await collection.update_one(
                {"id": entity_id},
                {"$set": {
                    "lgpd_consent": True,
                    "lgpd_consent_at": datetime.now(timezone.utc).isoformat(),
                    "lgpd_consent_ip": client_ip,
                    "stage": "qualificado",  # Avançar para qualificado após aceite
                    # === OWNERSHIP FIELDS ===
                    "ownership_status": "active",
                    "ownership_expires_at": ownership_expires_at
                }}
            )
            
            # Criar task de primeiro contato para o Admin
            admin_user = await db.users.find_one({"role": "admin"}, {"_id": 0, "id": 1})
            if admin_user:
                lead_type_name = collection_name.replace("leads_", "")  # empresa, contabilidade, representante
                task = {
                    "id": str(uuid.uuid4()),
                    "lead_id": entity_id,
                    "lead_type": lead_type_name,
                    "title": f"Primeiro contato: {lead.get('responsavel') or lead.get('nome')}",
                    "description": f"Lead aceitou LGPD em {datetime.now(timezone.utc).strftime('%d/%m/%Y %H:%M')}. Ownership ativo até {(datetime.now(timezone.utc) + timedelta(days=30)).strftime('%d/%m/%Y')}. Fazer primeiro contato.",
                    "due_date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                    "due_time": "09:00",
                    "priority": "alta",
                    "task_type": "primeiro_contato",
                    "status": "pendente",
                    "created_by": "system",
                    "assigned_to": admin_user["id"],
                    "created_at": datetime.now(timezone.utc).isoformat()
                }
                await db.crm_tasks.insert_one(task)
                
                # Notificar admin
                await create_notification(
                    recipient_id=admin_user["id"],
                    title="✅ Lead aceitou LGPD",
                    message=f"{lead.get('responsavel') or lead.get('nome')} ({lead.get('empresa', 'N/A')}) aceitou o consentimento LGPD. Ownership de 30 dias iniciado. Task de primeiro contato criada.",
                    notification_type="lgpd_aceito",
                    related_entity_id=entity_id,
                    related_entity_type="lead"
                )
    
    # Registrar log de aceite
    await db.acceptance_logs.insert_one({
        "id": str(uuid.uuid4()),
        "token_id": token_doc["id"],
        "token_type": "lgpd_consent",
        "entity_id": entity_id,
        "ip_address": client_ip,
        "user_agent": user_agent,
        "accepted_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {"message": "Consentimento LGPD registrado com sucesso", "entity_id": entity_id}

@api_router.get("/crm/stats")
async def get_crm_stats(current_user: dict = Depends(get_current_user)):
    """Retorna estatísticas do CRM"""
    
    # Contagens por estágio
    stage_stats = {}
    for stage in CRM_STAGES:
        count = 0
        count += await db.leads_empresa.count_documents({"stage": stage["id"]})
        count += await db.leads_contabilidade.count_documents({"stage": stage["id"]})
        count += await db.leads_representante.count_documents({"stage": stage["id"]})
        stage_stats[stage["id"]] = count
    
    # Leads sem estágio (novos)
    novos = await db.leads_empresa.count_documents({"stage": {"$exists": False}})
    novos += await db.leads_contabilidade.count_documents({"stage": {"$exists": False}})
    novos += await db.leads_representante.count_documents({"stage": {"$exists": False}})
    stage_stats["novo"] = stage_stats.get("novo", 0) + novos
    
    # Tasks pendentes
    tasks_pendentes = await db.crm_tasks.count_documents({"status": "pendente"})
    tasks_hoje = await db.crm_tasks.count_documents({
        "status": "pendente",
        "due_date": datetime.now(timezone.utc).strftime("%Y-%m-%d")
    })
    tasks_atrasadas = await db.crm_tasks.count_documents({
        "status": "pendente",
        "due_date": {"$lt": datetime.now(timezone.utc).strftime("%Y-%m-%d")}
    })
    
    # Leads com LGPD aceito
    lgpd_aceitos = await db.leads_empresa.count_documents({"lgpd_consent": True})
    lgpd_aceitos += await db.leads_contabilidade.count_documents({"lgpd_consent": True})
    lgpd_aceitos += await db.leads_representante.count_documents({"lgpd_consent": True})
    
    return {
        "stages": stage_stats,
        "tasks": {
            "pendentes": tasks_pendentes,
            "hoje": tasks_hoje,
            "atrasadas": tasks_atrasadas
        },
        "lgpd_aceitos": lgpd_aceitos,
        "total_leads": sum(stage_stats.values())
    }

# ===== AUTOMAÇÃO DE FOLLOW-UP SEQUENCIAL =====

def generate_coupon_code():
    """Gera um código de cupom único"""
    import random
    import string
    prefix = "NR1"
    code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"{prefix}{code}"

async def send_followup_email_3_days(lead, lead_type, collection):
    """Envia email de follow-up após 3 dias sem resposta"""
    lead_name = lead.get("responsavel") or lead.get("nome") or "Cliente"
    lead_email = lead.get("email")
    
    if not lead_email:
        return False
    
    subject = "Ainda podemos ajudar sua empresa - NR-1 SOCIAL"
    message = f"""Olá {lead_name},

Passamos para verificar se você teve a oportunidade de analisar as informações que enviamos sobre nossa solução de gestão de riscos psicossociais (NR-1).

Sabemos que a rotina empresarial é corrida, por isso queremos facilitar ao máximo sua decisão:

✅ Adequação completa à NR-1 do Ministério do Trabalho
✅ Avaliações psicossociais para colaboradores
✅ Relatórios automatizados para fiscalização
✅ Treinamentos obrigatórios inclusos
✅ Telemedicina opcional para seus colaboradores

Que tal agendarmos uma conversa rápida de 15 minutos para mostrar como podemos ajudar?

Estamos à disposição!

Atenciosamente,
Equipe NR-1 SOCIAL"""

    # Registrar email (simulado se SMTP não configurado)
    email_log = {
        "id": str(uuid.uuid4()),
        "to_email": lead_email,
        "to_name": lead_name,
        "subject": subject,
        "template_type": "followup_3_days",
        "status": "simulated" if not is_email_configured() else "pending",
        "metadata": {"lead_id": lead["id"], "lead_type": lead_type, "automation": "3_days"},
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    if is_email_configured():
        from email_module import get_base_template, send_email
        html_content = get_base_template(f"""
            <h2 style="color:#1e40af;">Olá {lead_name}!</h2>
            <p style="white-space:pre-line;">{message}</p>
            <p style="margin-top:24px;">
                <a href="{get_email_config()['app_url']}/quero-contato" 
                   style="background:#2563eb;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;">
                    Agendar Conversa
                </a>
            </p>
        """, "Follow-up - 3 dias")
        
        result = await send_email(
            to_email=lead_email,
            to_name=lead_name,
            subject=subject,
            html_content=html_content,
            text_content=message,
            template_type="followup_3_days",
            metadata=email_log["metadata"],
            db=db
        )
        email_log["status"] = "sent" if result.get("success") else "failed"
    
    await db.email_logs.insert_one(email_log)
    
    # Atualizar lead com data do follow-up
    await collection.update_one(
        {"id": lead["id"]},
        {"$set": {
            "followup_3_days_sent_at": datetime.now(timezone.utc).isoformat(),
            "last_automation_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return True

async def send_followup_email_7_days_discount(lead, lead_type, collection):
    """Envia email com desconto de 15% após 7 dias sem resposta"""
    lead_name = lead.get("responsavel") or lead.get("nome") or "Cliente"
    lead_email = lead.get("email")
    
    if not lead_email:
        return False
    
    # Gerar cupom único
    coupon_code = generate_coupon_code()
    coupon_expiry = (datetime.now(timezone.utc) + timedelta(days=5)).strftime("%d/%m/%Y")
    discount_percent = 15
    
    # Salvar cupom no banco
    coupon_doc = {
        "id": str(uuid.uuid4()),
        "code": coupon_code,
        "discount_percent": discount_percent,
        "lead_id": lead["id"],
        "lead_type": lead_type,
        "lead_email": lead_email,
        "valid_until": (datetime.now(timezone.utc) + timedelta(days=5)).isoformat(),
        "used": False,
        "used_at": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.discount_coupons.insert_one(coupon_doc)
    
    subject = "🎁 Oferta Especial: 15% de desconto para você - NR-1 SOCIAL"
    message = f"""Olá {lead_name},

Queremos muito ter sua empresa conosco! Por isso, preparamos uma oferta especial exclusiva para você:

🎁 CUPOM DE DESCONTO: {coupon_code}
💰 DESCONTO: {discount_percent}% em qualquer plano
📅 VALIDADE: {coupon_expiry} (5 dias)

Por que escolher a NR-1 SOCIAL?

✅ Adequação completa à NR-1 - evite multas de até R$ 50.000
✅ Avaliações psicossociais automatizadas
✅ Relatórios prontos para fiscalização
✅ Treinamentos obrigatórios inclusos
✅ Suporte especializado

Para usar seu desconto, basta informar o código {coupon_code} ao contratar.

Não perca essa oportunidade! O cupom expira em {coupon_expiry}.

Atenciosamente,
Equipe NR-1 SOCIAL

PS: Esse cupom é pessoal e intransferível."""

    # Registrar email
    email_log = {
        "id": str(uuid.uuid4()),
        "to_email": lead_email,
        "to_name": lead_name,
        "subject": subject,
        "template_type": "followup_7_days_discount",
        "status": "simulated" if not is_email_configured() else "pending",
        "metadata": {
            "lead_id": lead["id"], 
            "lead_type": lead_type, 
            "automation": "7_days_discount",
            "coupon_code": coupon_code,
            "discount_percent": discount_percent,
            "coupon_expiry": coupon_expiry
        },
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    if is_email_configured():
        from email_module import get_base_template, send_email
        html_content = get_base_template(f"""
            <h2 style="color:#1e40af;">Olá {lead_name}! 🎁</h2>
            <p>Queremos muito ter sua empresa conosco! Por isso, preparamos uma <strong>oferta especial exclusiva</strong> para você:</p>
            
            <div style="background:#fef3c7;border:2px dashed #f59e0b;border-radius:12px;padding:24px;margin:24px 0;text-align:center;">
                <p style="margin:0;font-size:14px;color:#92400e;">CUPOM DE DESCONTO</p>
                <p style="margin:8px 0;font-size:32px;font-weight:bold;color:#d97706;letter-spacing:4px;">{coupon_code}</p>
                <p style="margin:0;font-size:24px;color:#92400e;">💰 {discount_percent}% OFF</p>
                <p style="margin:8px 0 0;font-size:14px;color:#92400e;">Válido até: {coupon_expiry}</p>
            </div>
            
            <p><strong>Por que escolher a NR-1 SOCIAL?</strong></p>
            <ul style="color:#374151;">
                <li>✅ Adequação completa à NR-1 - evite multas de até R$ 50.000</li>
                <li>✅ Avaliações psicossociais automatizadas</li>
                <li>✅ Relatórios prontos para fiscalização</li>
                <li>✅ Treinamentos obrigatórios inclusos</li>
            </ul>
            
            <p style="margin-top:24px;">
                <a href="{get_email_config()['app_url']}/empresa/cadastro" 
                   style="background:#16a34a;color:white;padding:16px 32px;text-decoration:none;border-radius:8px;display:inline-block;font-size:18px;font-weight:bold;">
                    USAR MEU CUPOM AGORA
                </a>
            </p>
            
            <p style="margin-top:24px;color:#6b7280;font-size:14px;">
                ⚠️ Cupom válido por apenas 5 dias. Não perca!
            </p>
        """, "Oferta Especial - 15% OFF")
        
        result = await send_email(
            to_email=lead_email,
            to_name=lead_name,
            subject=subject,
            html_content=html_content,
            text_content=message,
            template_type="followup_7_days_discount",
            metadata=email_log["metadata"],
            db=db
        )
        email_log["status"] = "sent" if result.get("success") else "failed"
    
    await db.email_logs.insert_one(email_log)
    
    # Atualizar lead com data do follow-up e cupom
    await collection.update_one(
        {"id": lead["id"]},
        {"$set": {
            "followup_7_days_sent_at": datetime.now(timezone.utc).isoformat(),
            "discount_coupon_code": coupon_code,
            "discount_coupon_expiry": coupon_expiry,
            "last_automation_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return True

@api_router.post("/automation/run-followups")
async def run_followup_automation(current_user: dict = Depends(get_current_user)):
    """Executa automação de follow-up sequencial (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    three_days_ago = (now - timedelta(days=3)).isoformat()
    seven_days_ago = (now - timedelta(days=7)).isoformat()
    
    results = {
        "followup_3_days": {"sent": 0, "skipped": 0},
        "followup_7_days_discount": {"sent": 0, "skipped": 0},
        "leads_processed": 0
    }
    
    # Processar leads de empresa (principais)
    collections = [
        ("empresa", db.leads_empresa),
        ("contabilidade", db.leads_contabilidade),
        ("representante", db.leads_representante)
    ]
    
    for lead_type, collection in collections:
        # Buscar leads que precisam de follow-up de 3 dias
        leads_3_days = await collection.find({
            "created_at": {"$lte": three_days_ago},
            "followup_3_days_sent_at": {"$exists": False},
            "stage": {"$in": ["novo", None]},  # Apenas leads que ainda não avançaram
            "lgpd_consent": {"$ne": True}  # Não enviar para quem já aceitou LGPD
        }, {"_id": 0}).to_list(100)
        
        for lead in leads_3_days:
            results["leads_processed"] += 1
            try:
                sent = await send_followup_email_3_days(lead, lead_type, collection)
                if sent:
                    results["followup_3_days"]["sent"] += 1
                else:
                    results["followup_3_days"]["skipped"] += 1
            except Exception as e:
                print(f"Error sending 3-day followup to {lead.get('email')}: {e}")
                results["followup_3_days"]["skipped"] += 1
        
        # Buscar leads que precisam de follow-up de 7 dias com desconto
        leads_7_days = await collection.find({
            "created_at": {"$lte": seven_days_ago},
            "followup_3_days_sent_at": {"$exists": True},  # Já recebeu o primeiro follow-up
            "followup_7_days_sent_at": {"$exists": False},  # Ainda não recebeu o desconto
            "stage": {"$in": ["novo", None]},  # Ainda não converteu
            "lgpd_consent": {"$ne": True}
        }, {"_id": 0}).to_list(100)
        
        for lead in leads_7_days:
            results["leads_processed"] += 1
            try:
                sent = await send_followup_email_7_days_discount(lead, lead_type, collection)
                if sent:
                    results["followup_7_days_discount"]["sent"] += 1
                else:
                    results["followup_7_days_discount"]["skipped"] += 1
            except Exception as e:
                print(f"Error sending 7-day discount to {lead.get('email')}: {e}")
                results["followup_7_days_discount"]["skipped"] += 1
    
    # Registrar execução
    await db.automation_logs.insert_one({
        "id": str(uuid.uuid4()),
        "type": "followup_sequence",
        "results": results,
        "executed_by": current_user["id"],
        "executed_at": now.isoformat()
    })
    
    return {
        "message": "Automação de follow-up executada",
        "results": results
    }

@api_router.get("/automation/status")
async def get_automation_status(current_user: dict = Depends(get_current_user)):
    """Retorna status da automação de follow-up"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    three_days_ago = (now - timedelta(days=3)).isoformat()
    seven_days_ago = (now - timedelta(days=7)).isoformat()
    
    # Contar leads pendentes de follow-up
    pending_3_days = 0
    pending_7_days = 0
    
    for collection in [db.leads_empresa, db.leads_contabilidade, db.leads_representante]:
        pending_3_days += await collection.count_documents({
            "created_at": {"$lte": three_days_ago},
            "followup_3_days_sent_at": {"$exists": False},
            "stage": {"$in": ["novo", None]},
            "lgpd_consent": {"$ne": True}
        })
        
        pending_7_days += await collection.count_documents({
            "created_at": {"$lte": seven_days_ago},
            "followup_3_days_sent_at": {"$exists": True},
            "followup_7_days_sent_at": {"$exists": False},
            "stage": {"$in": ["novo", None]},
            "lgpd_consent": {"$ne": True}
        })
    
    # Última execução
    last_run = await db.automation_logs.find_one(
        {"type": "followup_sequence"},
        {"_id": 0},
        sort=[("executed_at", -1)]
    )
    
    # Cupons ativos
    active_coupons = await db.discount_coupons.count_documents({
        "used": False,
        "valid_until": {"$gte": now.isoformat()}
    })
    
    # Cupons utilizados
    used_coupons = await db.discount_coupons.count_documents({"used": True})
    
    return {
        "pending_followups": {
            "3_days": pending_3_days,
            "7_days_discount": pending_7_days
        },
        "last_execution": last_run,
        "coupons": {
            "active": active_coupons,
            "used": used_coupons
        }
    }

@api_router.get("/coupons")
async def list_coupons(
    used: Optional[bool] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista cupons de desconto"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if used is not None:
        query["used"] = used
    
    coupons = await db.discount_coupons.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    
    # Enriquecer com dados do lead
    for coupon in coupons:
        lead_type = coupon.get("lead_type")
        lead_id = coupon.get("lead_id")
        if lead_type == "empresa":
            lead = await db.leads_empresa.find_one({"id": lead_id}, {"_id": 0, "responsavel": 1, "empresa": 1})
        elif lead_type == "contabilidade":
            lead = await db.leads_contabilidade.find_one({"id": lead_id}, {"_id": 0, "responsavel": 1, "nome": 1})
        elif lead_type == "representante":
            lead = await db.leads_representante.find_one({"id": lead_id}, {"_id": 0, "nome": 1})
        else:
            lead = None
        coupon["lead_info"] = lead
    
    return coupons

@api_router.post("/coupons/validate")
async def validate_coupon(code: str):
    """Valida um cupom de desconto"""
    coupon = await db.discount_coupons.find_one({"code": code.upper()}, {"_id": 0})
    
    if not coupon:
        return {"valid": False, "reason": "Cupom não encontrado"}
    
    if coupon.get("used"):
        return {"valid": False, "reason": "Cupom já utilizado"}
    
    expiry = datetime.fromisoformat(coupon["valid_until"].replace("Z", "+00:00"))
    if datetime.now(timezone.utc) > expiry:
        return {"valid": False, "reason": "Cupom expirado"}
    
    return {
        "valid": True,
        "discount_percent": coupon["discount_percent"],
        "valid_until": coupon["valid_until"]
    }

@api_router.post("/coupons/{code}/use")
async def use_coupon(code: str, company_id: Optional[str] = None):
    """Marca um cupom como utilizado"""
    result = await db.discount_coupons.update_one(
        {"code": code.upper(), "used": False},
        {"$set": {
            "used": True,
            "used_at": datetime.now(timezone.utc).isoformat(),
            "used_by_company_id": company_id
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=400, detail="Cupom inválido ou já utilizado")
    
    return {"message": "Cupom utilizado com sucesso"}

# ===== MÓDULO COLABORADORES (TELEMEDICINA) =====

@api_router.get("/empresa/{empresa_id}/colaboradores")
async def list_colaboradores(empresa_id: str, search: Optional[str] = None, status: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    """Listar colaboradores da empresa com busca e filtros"""
    await require_company_access(empresa_id, current_user)
    
    query = {"company_id": empresa_id, "is_active": True}
    
    if status:
        query["telemedicina_status"] = status
    
    colaboradores = await db.colaboradores.find(query, {"_id": 0}).sort("nome_completo", 1).to_list(1000)
    
    # Aplicar busca se fornecido
    if search:
        search_lower = search.lower()
        colaboradores = [c for c in colaboradores if 
                        search_lower in c.get("nome_completo", "").lower() or
                        search_lower in c.get("cpf", "") or
                        search_lower in c.get("email", "").lower()]
    
    return colaboradores

@api_router.post("/empresa/{empresa_id}/colaboradores")
async def create_colaborador(empresa_id: str, data: ColaboradorCreate, current_user: dict = Depends(get_current_user)):
    """Criar novo colaborador"""
    await require_company_access(empresa_id, current_user)
    
    # Validar campos obrigatórios baseado em com_telemedicina
    if data.com_telemedicina:
        # Com telemedicina: todos os campos são obrigatórios
        if not all([data.telefone, data.cidade, data.cep, data.email, data.sexo]):
            raise HTTPException(
                status_code=400, 
                detail="Para colaboradores COM telemedicina, os campos telefone, cidade, CEP, email e sexo são obrigatórios"
            )
    
    # Verificar CPF duplicado
    existing = await db.colaboradores.find_one({"company_id": empresa_id, "cpf": data.cpf, "is_active": True})
    if existing:
        raise HTTPException(status_code=400, detail="CPF já cadastrado para esta empresa")
    
    colaborador = Colaborador(
        company_id=empresa_id,
        **data.model_dump()
    )
    await db.colaboradores.insert_one(colaborador.model_dump())
    
    # Audit log
    audit_entry = create_audit_entry(
        tenant_id=empresa_id,
        user_id=current_user["id"],
        user_email=current_user.get("email", ""),
        action_type=AuditActionType.USER_CREATED,
        entity="colaborador",
        entity_id=colaborador.id,
        metadata={"nome": data.nome_completo, "cpf": data.cpf, "com_telemedicina": data.com_telemedicina}
    )
    await db.audit_logs.insert_one(audit_entry)
    
    return {"message": "Colaborador cadastrado", "colaborador": colaborador.model_dump()}

@api_router.put("/empresa/{empresa_id}/colaboradores/{colaborador_id}")
async def update_colaborador(empresa_id: str, colaborador_id: str, data: ColaboradorUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar colaborador"""
    await require_company_access(empresa_id, current_user)
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.colaboradores.update_one(
        {"id": colaborador_id, "company_id": empresa_id},
        {"$set": update_data}
    )
    
    colaborador = await db.colaboradores.find_one({"id": colaborador_id}, {"_id": 0})
    return {"message": "Colaborador atualizado", "colaborador": colaborador}

@api_router.delete("/empresa/{empresa_id}/colaboradores/{colaborador_id}")
async def delete_colaborador(empresa_id: str, colaborador_id: str, current_user: dict = Depends(get_current_user)):
    """Desativar colaborador (soft delete)"""
    await require_company_access(empresa_id, current_user)
    
    await db.colaboradores.update_one(
        {"id": colaborador_id, "company_id": empresa_id},
        {"$set": {"is_active": False, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "Colaborador removido"}

@api_router.post("/empresa/{empresa_id}/colaboradores/import")
async def import_colaboradores_csv(empresa_id: str, file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Importar colaboradores via CSV"""
    await require_company_access(empresa_id, current_user)
    
    import csv
    import io
    
    content = await file.read()
    try:
        decoded = content.decode('utf-8-sig')
    except:
        decoded = content.decode('latin-1')
    
    reader = csv.DictReader(io.StringIO(decoded), delimiter=';')
    
    imported = 0
    errors = []
    warnings = []
    
    for idx, row in enumerate(reader, start=2):
        try:
            # Campos obrigatórios
            nome = row.get('nome_completo') or row.get('nome') or row.get('Nome')
            cpf = row.get('cpf') or row.get('CPF')
            telefone = row.get('telefone') or row.get('Telefone') or ''
            cidade = row.get('cidade') or row.get('Cidade') or ''
            cep = row.get('cep') or row.get('CEP') or ''
            endereco = row.get('endereco') or row.get('Endereco') or ''
            email = row.get('email') or row.get('Email') or ''
            sexo = (row.get('sexo') or row.get('Sexo') or 'M').upper()[:1]
            setor = row.get('setor') or row.get('Setor') or ''
            turno = row.get('turno') or row.get('Turno') or ''
            
            # Processar campo com_telemedicina
            com_telemedicina_raw = (row.get('com_telemedicina') or row.get('Com_Telemedicina') or 'sim').lower().strip()
            com_telemedicina = com_telemedicina_raw in ['sim', 's', 'yes', 'y', 'true', '1', 'x']
            
            if not nome or not cpf:
                errors.append(f"Linha {idx}: Nome e CPF são obrigatórios")
                continue
            
            nome = nome.strip()
            cpf = cpf.strip().replace('.', '').replace('-', '')
            
            # Validar campos obrigatórios para telemedicina
            if com_telemedicina and not all([telefone, cidade, cep, email]):
                warnings.append(f"Linha {idx}: {nome} - Campos incompletos para telemedicina, importando como SEM telemedicina")
                com_telemedicina = False
            
            # Verificar duplicado
            existing = await db.colaboradores.find_one({"company_id": empresa_id, "cpf": cpf, "is_active": True})
            if existing:
                warnings.append(f"Linha {idx}: CPF {cpf} já cadastrado, ignorado")
                continue
            
            colaborador = Colaborador(
                company_id=empresa_id,
                nome_completo=nome,
                cpf=cpf,
                telefone=telefone.strip() if telefone else None,
                cidade=cidade.strip() if cidade else None,
                cep=cep.strip() if cep else None,
                endereco=endereco.strip() if endereco else None,
                email=email.strip() if email else None,
                sexo=sexo if sexo in ['M', 'F'] else None,
                setor=setor.strip() if setor else None,
                turno=turno.strip() if turno else None,
                com_telemedicina=com_telemedicina
            )
            await db.colaboradores.insert_one(colaborador.model_dump())
            imported += 1
            
        except Exception as e:
            errors.append(f"Linha {idx}: Erro - {str(e)}")
    
    return {
        "success": len(errors) == 0,
        "imported_count": imported,
        "errors": errors,
        "warnings": warnings
    }

@api_router.get("/empresa/{empresa_id}/colaboradores/template")
async def get_colaboradores_template(empresa_id: str):
    """Baixar template CSV para importação de colaboradores"""
    import io
    
    template = "nome_completo;cpf;telefone;cidade;cep;endereco;email;sexo;setor;turno;com_telemedicina\n"
    template += "João da Silva;123.456.789-00;11999998888;São Paulo;01310-100;Av Paulista 1000;joao@email.com;M;Produção;Manhã;sim\n"
    template += "Maria Santos;987.654.321-00;11988887777;São Paulo;01311-200;Rua Augusta 500;maria@email.com;F;Administrativo;Tarde;sim\n"
    template += "Pedro Oliveira;111.222.333-44;;;;;;;;Operacional;Noite;nao"
    
    return StreamingResponse(
        io.BytesIO(template.encode('utf-8-sig')),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=template_colaboradores.csv"}
    )

@api_router.get("/empresa/{empresa_id}/colaboradores/export-telemedicina")
async def export_colaboradores_telemedicina(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Exportar colaboradores COM telemedicina para CSV (plataforma médica)"""
    import io
    await require_company_access(empresa_id, current_user)
    
    # Buscar colaboradores com telemedicina
    colaboradores = await db.colaboradores.find({
        "company_id": empresa_id,
        "is_active": True,
        "com_telemedicina": True
    }, {"_id": 0}).sort("nome_completo", 1).to_list(10000)
    
    # Gerar CSV
    csv_lines = ["nome_completo;cpf;telefone;cidade;cep;endereco;email;sexo;setor;turno"]
    
    for c in colaboradores:
        line = ";".join([
            c.get("nome_completo", ""),
            c.get("cpf", ""),
            c.get("telefone", ""),
            c.get("cidade", ""),
            c.get("cep", ""),
            c.get("endereco", ""),
            c.get("email", ""),
            c.get("sexo", ""),
            c.get("setor", ""),
            c.get("turno", "")
        ])
        csv_lines.append(line)
    
    csv_content = "\n".join(csv_lines)
    
    # Audit log
    audit_entry = create_audit_entry(
        tenant_id=empresa_id,
        user_id=current_user["id"],
        user_email=current_user.get("email", ""),
        action_type=AuditActionType.REPORT_EXPORTED,
        entity="colaboradores_telemedicina",
        entity_id=empresa_id,
        metadata={"count": len(colaboradores)}
    )
    await db.audit_logs.insert_one(audit_entry)
    
    return StreamingResponse(
        io.BytesIO(csv_content.encode('utf-8-sig')),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=colaboradores_telemedicina_{empresa_id}.csv"}
    )

@api_router.post("/empresa/{empresa_id}/colaboradores/{colaborador_id}/enviar-telemedicina")
async def enviar_para_telemedicina(empresa_id: str, colaborador_id: str, current_user: dict = Depends(get_current_user)):
    """Enviar colaborador para a telemedicina"""
    await require_company_access(empresa_id, current_user)
    
    colaborador = await db.colaboradores.find_one({"id": colaborador_id, "company_id": empresa_id}, {"_id": 0})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    if colaborador.get("telemedicina_status") == "ativo":
        raise HTTPException(status_code=400, detail="Colaborador já está ativo na telemedicina")
    
    # Atualizar status para pendente
    await db.colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": {
            "telemedicina_status": "pendente",
            "telemedicina_enviado_em": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    # MOCK: Simular envio para API de telemedicina
    # Em produção, isso seria uma chamada real para a API da telemedicina
    
    # Gerar senha temporária
    import secrets
    senha_temp = secrets.token_urlsafe(8)
    
    # Atualizar para enviado
    await db.colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": {
            "telemedicina_status": "enviado",
            "telemedicina_senha_temp": senha_temp
        }}
    )
    
    # Preparar email (MOCKADO)
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0, "name": 1})
    empresa_nome = empresa.get("name", "Sua Empresa") if empresa else "Sua Empresa"
    
    email_html = f"""
    <h2>Bem-vindo à NR-1 SOCIAL!</h2>
    <p>Olá {colaborador['nome_completo']},</p>
    <p>A empresa <strong>{empresa_nome}</strong> ativou seu acesso à telemedicina 24h.</p>
    <p><strong>Seus dados de acesso:</strong></p>
    <ul>
        <li>Login: {colaborador['email']}</li>
        <li>Senha temporária: {senha_temp}</li>
    </ul>
    <p>Acesse em: <a href="https://telemedicina.drline.com.br">telemedicina.drline.com.br</a></p>
    <p>Você poderá alterar sua senha no primeiro acesso.</p>
    """
    
    # Registrar email enviado (MOCKADO)
    email_log = {
        "id": str(uuid.uuid4()),
        "to_email": colaborador["email"],
        "to_name": colaborador["nome_completo"],
        "subject": "Acesso à NR-1 SOCIAL ativado!",
        "template_type": "telemedicina_acesso",
        "status": "mocked",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "metadata": {"colaborador_id": colaborador_id, "empresa_id": empresa_id}
    }
    await db.email_logs.insert_one(email_log)
    
    # Audit log
    audit_entry = create_audit_entry(
        tenant_id=empresa_id,
        user_id=current_user["id"],
        user_email=current_user.get("email", ""),
        action_type=AuditActionType.USER_UPDATED,
        entity="colaborador_telemedicina",
        entity_id=colaborador_id,
        metadata={"action": "enviar_telemedicina", "status": "enviado"}
    )
    await db.audit_logs.insert_one(audit_entry)
    
    return {
        "message": "Colaborador enviado para telemedicina (MOCKADO)",
        "email_enviado": True,
        "status": "enviado",
        "aviso": "Em produção, o colaborador receberá email real com instruções de acesso"
    }

@api_router.post("/empresa/{empresa_id}/colaboradores/enviar-lote")
async def enviar_lote_telemedicina(empresa_id: str, colaborador_ids: List[str], current_user: dict = Depends(get_current_user)):
    """Enviar múltiplos colaboradores para telemedicina"""
    await require_company_access(empresa_id, current_user)
    
    enviados = 0
    erros = []
    
    for cid in colaborador_ids:
        try:
            colaborador = await db.colaboradores.find_one({"id": cid, "company_id": empresa_id}, {"_id": 0})
            if not colaborador:
                erros.append(f"ID {cid}: não encontrado")
                continue
            
            if colaborador.get("telemedicina_status") == "ativo":
                erros.append(f"{colaborador['nome_completo']}: já ativo")
                continue
            
            # Atualizar status
            import secrets
            senha_temp = secrets.token_urlsafe(8)
            
            await db.colaboradores.update_one(
                {"id": cid},
                {"$set": {
                    "telemedicina_status": "enviado",
                    "telemedicina_enviado_em": datetime.now(timezone.utc).isoformat(),
                    "telemedicina_senha_temp": senha_temp,
                    "updated_at": datetime.now(timezone.utc)
                }}
            )
            enviados += 1
            
        except Exception as e:
            erros.append(f"ID {cid}: {str(e)}")
    
    return {
        "enviados": enviados,
        "total_solicitado": len(colaborador_ids),
        "erros": erros,
        "message": f"{enviados} colaboradores enviados para telemedicina (MOCKADO)"
    }

@api_router.get("/empresa/{empresa_id}/colaboradores/stats")
async def get_colaboradores_stats(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Estatísticas de colaboradores e telemedicina"""
    await require_company_access(empresa_id, current_user)
    
    total = await db.colaboradores.count_documents({"company_id": empresa_id, "is_active": True})
    nao_enviado = await db.colaboradores.count_documents({"company_id": empresa_id, "is_active": True, "telemedicina_status": "nao_enviado"})
    pendente = await db.colaboradores.count_documents({"company_id": empresa_id, "is_active": True, "telemedicina_status": "pendente"})
    enviado = await db.colaboradores.count_documents({"company_id": empresa_id, "is_active": True, "telemedicina_status": "enviado"})
    ativo = await db.colaboradores.count_documents({"company_id": empresa_id, "is_active": True, "telemedicina_status": "ativo"})
    erro = await db.colaboradores.count_documents({"company_id": empresa_id, "is_active": True, "telemedicina_status": "erro"})
    
    # Contagem por tipo de telemedicina
    com_telemedicina = await db.colaboradores.count_documents({"company_id": empresa_id, "is_active": True, "com_telemedicina": True})
    sem_telemedicina = await db.colaboradores.count_documents({"company_id": empresa_id, "is_active": True, "com_telemedicina": False})
    
    return {
        "total": total,
        "por_status": {
            "nao_enviado": nao_enviado,
            "pendente": pendente,
            "enviado": enviado,
            "ativo": ativo,
            "erro": erro
        },
        "por_tipo": {
            "com_telemedicina": com_telemedicina,
            "sem_telemedicina": sem_telemedicina
        }
    }

# ===== FAMILIARES TELEMEDICINA =====

@api_router.get("/empresa/{empresa_id}/familiares")
async def list_familiares(empresa_id: str, status: Optional[str] = None, competencia: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    """Listar solicitações de familiares"""
    await require_company_access(empresa_id, current_user)
    
    query = {"company_id": empresa_id}
    if status:
        query["status"] = status
    if competencia:
        query["competencia_inicio"] = competencia
    
    familiares = await db.familiares_solicitacoes.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    
    # Enriquecer com nome do colaborador
    for f in familiares:
        colaborador = await db.colaboradores.find_one({"id": f["colaborador_id"]}, {"_id": 0, "nome_completo": 1})
        f["colaborador_nome"] = colaborador.get("nome_completo") if colaborador else "N/A"
    
    return familiares

@api_router.post("/empresa/{empresa_id}/familiares")
async def criar_solicitacao_familiar(empresa_id: str, data: FamiliarSolicitacaoCreate, current_user: dict = Depends(get_current_user)):
    """Criar solicitação de familiar (feito pelo colaborador)"""
    await require_company_access(empresa_id, current_user)
    
    # Verificar se colaborador existe
    colaborador = await db.colaboradores.find_one({"id": data.colaborador_id, "company_id": empresa_id})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Verificar se familiar já não foi solicitado
    existing = await db.familiares_solicitacoes.find_one({
        "company_id": empresa_id,
        "colaborador_id": data.colaborador_id,
        "familiar_cpf": data.familiar_cpf,
        "status": {"$in": ["pendente", "aprovado"]}
    })
    if existing:
        raise HTTPException(status_code=400, detail="Familiar já possui solicitação pendente ou aprovada")
    
    solicitacao = FamiliarSolicitacao(
        company_id=empresa_id,
        **data.model_dump()
    )
    await db.familiares_solicitacoes.insert_one(solicitacao.model_dump())
    
    return {"message": "Solicitação criada", "solicitacao": solicitacao.model_dump()}

@api_router.put("/empresa/{empresa_id}/familiares/{solicitacao_id}/aprovar")
async def aprovar_familiar(empresa_id: str, solicitacao_id: str, competencia: str, current_user: dict = Depends(get_current_user)):
    """Aprovar solicitação de familiar (RH)"""
    await require_company_access(empresa_id, current_user)
    
    await db.familiares_solicitacoes.update_one(
        {"id": solicitacao_id, "company_id": empresa_id},
        {"$set": {
            "status": "aprovado",
            "aprovado_por": current_user["id"],
            "aprovado_em": datetime.now(timezone.utc).isoformat(),
            "competencia_inicio": competencia
        }}
    )
    
    return {"message": "Familiar aprovado", "competencia_inicio": competencia}

@api_router.put("/empresa/{empresa_id}/familiares/{solicitacao_id}/reprovar")
async def reprovar_familiar(empresa_id: str, solicitacao_id: str, motivo: str, current_user: dict = Depends(get_current_user)):
    """Reprovar solicitação de familiar (RH)"""
    await require_company_access(empresa_id, current_user)
    
    await db.familiares_solicitacoes.update_one(
        {"id": solicitacao_id, "company_id": empresa_id},
        {"$set": {
            "status": "reprovado",
            "reprovado_em": datetime.now(timezone.utc).isoformat(),
            "motivo_reprovacao": motivo
        }}
    )
    
    return {"message": "Familiar reprovado"}

@api_router.get("/empresa/{empresa_id}/familiares/export")
async def export_familiares_folha(empresa_id: str, competencia: str, current_user: dict = Depends(get_current_user)):
    """Exportar familiares aprovados para folha de pagamento"""
    await require_company_access(empresa_id, current_user)
    
    import io
    import csv
    
    # Buscar aprovados na competência
    familiares = await db.familiares_solicitacoes.find({
        "company_id": empresa_id,
        "status": "aprovado",
        "competencia_inicio": {"$lte": competencia}
    }, {"_id": 0}).to_list(500)
    
    # Gerar CSV
    output = io.StringIO()
    writer = csv.writer(output, delimiter=';')
    
    # Header
    writer.writerow(["colaborador_nome", "colaborador_cpf", "familiar_nome", "familiar_cpf", "parentesco", "valor", "competencia_inicio"])
    
    for f in familiares:
        colaborador = await db.colaboradores.find_one({"id": f["colaborador_id"]}, {"_id": 0})
        writer.writerow([
            colaborador.get("nome_completo", "N/A") if colaborador else "N/A",
            colaborador.get("cpf", "N/A") if colaborador else "N/A",
            f["familiar_nome"],
            f["familiar_cpf"],
            f["familiar_parentesco"],
            f["valor_mensal"],
            f["competencia_inicio"]
        ])
    
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode('utf-8-sig')),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=familiares_folha_{competencia.replace('/', '_')}.csv"}
    )

# ===== MÓDULO DE TREINAMENTOS =====

class TreinamentoCreate(BaseModel):
    title: str
    description: Optional[str] = None
    video_url: str
    tipo: str  # 'gestores' ou 'colaboradores'
    order: int = 1
    duration_minutes: Optional[int] = None

class TreinamentoUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    video_url: Optional[str] = None
    tipo: Optional[str] = None
    order: Optional[int] = None
    duration_minutes: Optional[int] = None
    is_active: Optional[bool] = None

@api_router.post("/treinamentos")
async def create_treinamento(treino: TreinamentoCreate, current_user: dict = Depends(get_current_user)):
    """Criar treinamento (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    treino_data = Treinamento(
        title=treino.title,
        description=treino.description,
        video_url=treino.video_url,
        tipo=treino.tipo,
        order=treino.order,
        duration_minutes=treino.duration_minutes
    )
    treino_dict = treino_data.model_dump()
    treino_dict["created_at"] = treino_dict["created_at"].isoformat()
    await db.treinamentos.insert_one(treino_dict)
    
    # Retornar sem _id
    result = await db.treinamentos.find_one({"id": treino_dict["id"]}, {"_id": 0})
    return result

@api_router.get("/treinamentos")
async def list_treinamentos(tipo: Optional[str] = None):
    """Listar treinamentos (público para listagem, mas vídeos só para autenticados)"""
    query = {"is_active": True}
    if tipo:
        query["tipo"] = tipo
    treinos = await db.treinamentos.find(query, {"_id": 0}).sort("order", 1).to_list(100)
    return treinos

@api_router.get("/treinamentos/admin")
async def list_treinamentos_admin(current_user: dict = Depends(get_current_user)):
    """Listar todos os treinamentos incluindo inativos (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    treinos = await db.treinamentos.find({}, {"_id": 0}).sort([("tipo", 1), ("order", 1)]).to_list(100)
    return treinos

@api_router.get("/treinamentos/{treino_id}")
async def get_treinamento(treino_id: str, current_user: dict = Depends(get_current_user)):
    """Buscar treinamento específico"""
    treino = await db.treinamentos.find_one({"id": treino_id, "is_active": True}, {"_id": 0})
    if not treino:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    return treino

@api_router.put("/treinamentos/{treino_id}")
async def update_treinamento(treino_id: str, updates: TreinamentoUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar treinamento (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Nenhum campo para atualizar")
    
    await db.treinamentos.update_one({"id": treino_id}, {"$set": update_data})
    treino = await db.treinamentos.find_one({"id": treino_id}, {"_id": 0})
    return treino

@api_router.delete("/treinamentos/{treino_id}")
async def delete_treinamento(treino_id: str, current_user: dict = Depends(get_current_user)):
    """Excluir treinamento (Admin only) - soft delete"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    await db.treinamentos.update_one({"id": treino_id}, {"$set": {"is_active": False}})
    return {"message": "Treinamento excluído"}

@api_router.get("/treinamentos/empresa/{empresa_id}/access")
async def check_treinamento_access(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Verificar se empresa tem acesso aos treinamentos (assinatura ativa)"""
    # Multi-tenant validation
    await require_company_access(empresa_id, current_user)
    
    subscription = await db.subscriptions.find_one({"company_id": empresa_id}, {"_id": 0})
    
    if not subscription:
        return {
            "has_access": False,
            "reason": "no_subscription",
            "message": "Empresa não possui assinatura ativa"
        }
    
    if subscription["status"] == "blocked":
        return {
            "has_access": False,
            "reason": "blocked",
            "message": "Assinatura bloqueada por falta de pagamento"
        }
    
    if subscription["status"] == "overdue":
        return {
            "has_access": True,
            "reason": "overdue_warning",
            "message": "Assinatura em atraso - regularize para não perder acesso"
        }
    
    # pending ou active = tem acesso
    return {
        "has_access": True,
        "reason": "active",
        "message": "Assinatura ativa"
    }

@api_router.post("/treinamentos/progress")
async def update_progress(progress: TreinamentoProgress, current_user: dict = Depends(get_current_user)):
    """Atualizar progresso de treinamento"""
    # Multi-tenant validation
    await require_company_access(progress.empresa_id, current_user)
    
    existing = await db.treinamento_progress.find_one({
        "empresa_id": progress.empresa_id,
        "treinamento_id": progress.treinamento_id,
        "user_id": current_user.get("id")
    })
    
    if existing:
        await db.treinamento_progress.update_one(
            {"id": existing["id"]},
            {"$set": {
                "completed": progress.completed, 
                "completed_at": datetime.now(timezone.utc).isoformat() if progress.completed else None
            }}
        )
    else:
        prog_dict = progress.model_dump()
        prog_dict["user_id"] = current_user.get("id")
        prog_dict["completed_at"] = datetime.now(timezone.utc).isoformat() if progress.completed else None
        await db.treinamento_progress.insert_one(prog_dict)
    
    return {"message": "Progress updated"}

@api_router.get("/treinamentos/progress/{empresa_id}")
async def get_progress(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Buscar progresso de treinamentos da empresa"""
    # Multi-tenant validation
    await require_company_access(empresa_id, current_user)
    
    # Se for usuário de empresa, filtrar pelo user_id
    query = {"empresa_id": empresa_id}
    if current_user.get("role") == "empresa":
        query["user_id"] = current_user.get("id")
    
    progress = await db.treinamento_progress.find(query, {"_id": 0}).to_list(100)
    return progress

@api_router.get("/treinamentos/stats/{empresa_id}")
async def get_treinamento_stats(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Estatísticas de treinamentos da empresa"""
    # Multi-tenant validation
    await require_company_access(empresa_id, current_user)
    total_treinos = await db.treinamentos.count_documents({"is_active": True})
    total_gestores = await db.treinamentos.count_documents({"is_active": True, "tipo": "gestores"})
    total_colaboradores = await db.treinamentos.count_documents({"is_active": True, "tipo": "colaboradores"})
    
    # Progresso da empresa
    progress = await db.treinamento_progress.find(
        {"empresa_id": empresa_id, "completed": True}, 
        {"_id": 0}
    ).to_list(100)
    
    completed_ids = [p["treinamento_id"] for p in progress]
    completed_gestores = await db.treinamentos.count_documents({"id": {"$in": completed_ids}, "tipo": "gestores"})
    completed_colaboradores = await db.treinamentos.count_documents({"id": {"$in": completed_ids}, "tipo": "colaboradores"})
    
    return {
        "total": total_treinos,
        "completed": len(completed_ids),
        "gestores": {
            "total": total_gestores,
            "completed": completed_gestores,
            "percentage": round((completed_gestores / total_gestores * 100) if total_gestores > 0 else 0, 1)
        },
        "colaboradores": {
            "total": total_colaboradores,
            "completed": completed_colaboradores,
            "percentage": round((completed_colaboradores / total_colaboradores * 100) if total_colaboradores > 0 else 0, 1)
        }
    }


# ===== TRILHA DE TREINAMENTOS COM PROGRESSO (V2) =====

class TrainingVideoProgress(BaseModel):
    module_id: str
    video_id: str

class TrainingQuizSubmission(BaseModel):
    module_id: str
    answers: dict
    score: int
    passed: bool

@api_router.get("/training/modules")
async def get_training_modules(current_user: dict = Depends(get_current_user)):
    """Listar módulos de treinamento da trilha"""
    modules = await db.training_modules.find({"is_active": True}, {"_id": 0}).sort("order", 1).to_list(100)
    return modules

@api_router.get("/training/progress/{tenant_id}")
async def get_training_progress(tenant_id: str, current_user: dict = Depends(get_current_user)):
    """Obter progresso do usuário na trilha de treinamentos"""
    user_id = current_user.get("id")
    
    progress_list = await db.training_progress.find(
        {"tenant_id": tenant_id, "user_id": user_id},
        {"_id": 0}
    ).to_list(100)
    
    # Convert to dict keyed by module_id
    progress_dict = {}
    for p in progress_list:
        progress_dict[p["module_id"]] = p
    
    return progress_dict

@api_router.get("/training/certificates/{tenant_id}")
async def get_training_certificates(tenant_id: str, current_user: dict = Depends(get_current_user)):
    """Listar certificados do usuário"""
    user_id = current_user.get("id")
    
    certificates = await db.training_certificates.find(
        {"tenant_id": tenant_id, "user_id": user_id},
        {"_id": 0}
    ).to_list(100)
    
    return certificates

@api_router.post("/training/progress/video")
async def mark_video_completed(data: TrainingVideoProgress, current_user: dict = Depends(get_current_user)):
    """Marcar vídeo como assistido"""
    user_id = current_user.get("id")
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    # Get or create progress record
    progress = await db.training_progress.find_one({
        "tenant_id": tenant_id,
        "user_id": user_id,
        "module_id": data.module_id
    })
    
    if not progress:
        progress = {
            "id": str(uuid.uuid4()),
            "tenant_id": tenant_id,
            "user_id": user_id,
            "user_name": current_user.get("name", ""),
            "module_id": data.module_id,
            "videos_completed": [],
            "quiz_attempts": [],
            "quiz_passed": False,
            "completed": False,
            "started_at": datetime.utcnow().isoformat(),
            "updated_at": datetime.utcnow().isoformat()
        }
        await db.training_progress.insert_one(progress)
    
    # Add video to completed list
    if data.video_id not in progress.get("videos_completed", []):
        await db.training_progress.update_one(
            {"id": progress["id"]},
            {
                "$addToSet": {"videos_completed": data.video_id},
                "$set": {"updated_at": datetime.utcnow().isoformat()}
            }
        )
    
    return {"message": "Vídeo marcado como concluído", "video_id": data.video_id}

@api_router.post("/training/progress/quiz")
async def submit_quiz(data: TrainingQuizSubmission, current_user: dict = Depends(get_current_user)):
    """Submeter respostas do quiz"""
    user_id = current_user.get("id")
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    # Get progress record
    progress = await db.training_progress.find_one({
        "tenant_id": tenant_id,
        "user_id": user_id,
        "module_id": data.module_id
    })
    
    if not progress:
        raise HTTPException(status_code=404, detail="Progresso não encontrado")
    
    # Add quiz attempt
    attempt = {
        "attempted_at": datetime.utcnow().isoformat(),
        "score": data.score,
        "passed": data.passed,
        "answers": data.answers
    }
    
    update_data = {
        "$push": {"quiz_attempts": attempt},
        "$set": {"updated_at": datetime.utcnow().isoformat()}
    }
    
    certificate = None
    
    if data.passed:
        update_data["$set"]["quiz_passed"] = True
        update_data["$set"]["completed"] = True
        update_data["$set"]["completed_at"] = datetime.utcnow().isoformat()
        
        # Generate certificate
        cert_number = f"CERT-{datetime.utcnow().year}-{str(uuid.uuid4())[:8].upper()}"
        certificate = {
            "id": cert_number,
            "tenant_id": tenant_id,
            "user_id": user_id,
            "user_name": current_user.get("name", ""),
            "module_id": data.module_id,
            "issued_at": datetime.utcnow().isoformat(),
            "score": data.score,
            "valid": True
        }
        await db.training_certificates.insert_one(certificate)
        if "_id" in certificate:
            del certificate["_id"]
    
    await db.training_progress.update_one({"id": progress["id"]}, update_data)
    
    return {
        "message": "Quiz submetido",
        "passed": data.passed,
        "score": data.score,
        "certificate": certificate
    }


# ===== CADASTRO PÚBLICO DE EMPRESAS COM RASTREIO =====

class CadastroEmpresaPublico(BaseModel):
    company_name: str
    cnpj: str
    city: str
    state: str
    employees_count: str
    finance_email: Optional[str] = None
    responsible_name: str
    responsible_email: EmailStr
    responsible_phone: Optional[str] = None
    password: str
    rep_id: Optional[str] = None
    cont_id: Optional[str] = None

@api_router.get("/origem-info")
async def get_origem_info(
    rep_id: Optional[str] = None, 
    cont_id: Optional[str] = None,
    rep_ref: Optional[str] = None,
    cont_ref: Optional[str] = None
):
    """Busca informações de origem (representante e/ou contabilidade) para exibir no cadastro.
    Suporta tanto IDs diretos quanto ref_codes curtos."""
    result = {"rep": None, "cont": None}
    
    # Resolver ref_code para contabilidade
    if cont_ref and not cont_id:
        cont = await db.contabilidades.find_one({"ref_code": cont_ref}, {"_id": 0, "name": 1, "id": 1})
        if not cont:
            # Tentar buscar pelo início do ID (fallback)
            cont = await db.contabilidades.find_one(
                {"id": {"$regex": f"^{cont_ref}"}}, 
                {"_id": 0, "name": 1, "id": 1}
            )
        if cont:
            result["cont"] = {"id": cont["id"], "name": cont["name"]}
    
    # Resolver ref_code para representante
    if rep_ref and not rep_id:
        rep = await db.representantes.find_one({"ref_code": rep_ref}, {"_id": 0, "name": 1, "id": 1})
        if not rep:
            # Tentar buscar pelo início do ID (fallback)
            rep = await db.representantes.find_one(
                {"id": {"$regex": f"^{rep_ref}"}}, 
                {"_id": 0, "name": 1, "id": 1}
            )
        if rep:
            result["rep"] = {"id": rep["id"], "name": rep["name"]}
    
    # Buscar por IDs diretos (se não já resolvidos pelos ref_codes)
    if rep_id and not result["rep"]:
        rep = await db.users.find_one({"id": rep_id, "role": "representante"}, {"_id": 0, "name": 1, "id": 1})
        if rep:
            result["rep"] = {"id": rep["id"], "name": rep["name"]}
    
    if cont_id and not result["cont"]:
        # Buscar na collection de contabilidades
        cont = await db.contabilidades.find_one({"id": cont_id}, {"_id": 0, "name": 1, "id": 1})
        if cont:
            result["cont"] = {"id": cont["id"], "name": cont["name"]}
        else:
            # Tentar buscar como usuário
            cont_user = await db.users.find_one({"id": cont_id, "role": "contabilidade"}, {"_id": 0, "name": 1, "id": 1})
            if cont_user:
                result["cont"] = {"id": cont_user["id"], "name": cont_user["name"]}
    
    return result

@api_router.post("/empresas/cadastro-publico")
async def cadastro_empresa_publico(dados: CadastroEmpresaPublico):
    """Endpoint público para cadastro de empresas com rastreio de origem"""
    
    # Verificar se email já existe
    existing_user = await db.users.find_one({"email": dados.responsible_email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Este email já está cadastrado")
    
    # Verificar se CNPJ já existe
    existing_empresa = await db.empresas.find_one({"cnpj": dados.cnpj})
    if existing_empresa:
        raise HTTPException(status_code=400, detail="Este CNPJ já está cadastrado")
    
    # Validar rep_id e cont_id se fornecidos
    valid_rep_id = None
    valid_cont_id = None
    
    if dados.rep_id:
        rep = await db.users.find_one({"id": dados.rep_id, "role": "representante"})
        if rep:
            valid_rep_id = dados.rep_id
    
    if dados.cont_id:
        cont = await db.contabilidades.find_one({"id": dados.cont_id})
        if cont:
            valid_cont_id = dados.cont_id
            # Se a contabilidade tem rep_id e não veio rep_id no link, usar o da contabilidade
            if not valid_rep_id and cont.get("rep_id"):
                valid_rep_id = cont["rep_id"]
        else:
            # Tentar como usuário contabilidade
            cont_user = await db.users.find_one({"id": dados.cont_id, "role": "contabilidade"})
            if cont_user:
                valid_cont_id = dados.cont_id
    
    # Determinar plano baseado no número de colaboradores
    plano_map = {
        '1-30': {'name': 'Start', 'amount': 199.00},
        '31-150': {'name': 'Pro', 'amount': 399.00},
        '151-500': {'name': 'Premium', 'amount': 799.00},
        '500+': {'name': 'Enterprise', 'amount': 0.00}  # Sob consulta
    }
    plano_info = plano_map.get(dados.employees_count, {'name': 'Start', 'amount': 199.00})
    
    # Criar empresa
    empresa_id = str(uuid.uuid4())
    empresa = {
        "id": empresa_id,
        "name": dados.company_name,
        "cnpj": dados.cnpj,
        "city": dados.city,
        "state": dados.state,
        "employees_count": dados.employees_count,
        "sectors": [],
        "shifts": [],
        "cont_id": valid_cont_id,
        "rep_id": valid_rep_id,
        # === OWNERSHIP FIELDS (TAREFA 5) ===
        "rep_owner_id": valid_rep_id,  # Ownership inicial para representante
        "accounting_owner_id": valid_cont_id,  # Ownership inicial para contabilidade
        "ownership_expires_at": None,  # Será definido quando LGPD for aceito
        "ownership_status": "pending",  # Aguardando LGPD para ativar ownership
        # ===================================
        "is_active": True,
        "has_portal": True,
        "has_telemedicina": False,
        "finance_email": dados.finance_email or dados.responsible_email,
        "asaas_customer_id": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.empresas.insert_one(empresa)
    
    # Criar usuário para o responsável
    user_id = str(uuid.uuid4())
    hashed_password = bcrypt.hashpw(dados.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    user = {
        "id": user_id,
        "email": dados.responsible_email,
        "password_hash": hashed_password,
        "name": dados.responsible_name,
        "phone": dados.responsible_phone,
        "role": "empresa",  # Novo role para empresas
        "empresa_id": empresa_id,  # Vincula o usuário à empresa
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)
    
    # Criar assinatura inicial (pendente de pagamento)
    if plano_info['amount'] > 0:
        subscription_id = str(uuid.uuid4())
        today = datetime.now(timezone.utc)
        next_due = today.replace(day=10) if today.day <= 10 else (today.replace(day=1) + timedelta(days=32)).replace(day=10)
        
        subscription = {
            "id": subscription_id,
            "company_id": empresa_id,
            "plan_name": plano_info['name'],
            "amount": plano_info['amount'],
            "status": "pending",  # Aguardando primeiro pagamento
            "due_day": 10,
            "grace_days": 5,
            "next_due_date": next_due.isoformat(),
            "block_date": None,
            "created_at": today.isoformat(),
            "updated_at": today.isoformat()
        }
        await db.subscriptions.insert_one(subscription)
    
    # ====== NOTIFICAÇÕES PARA PARCEIROS ======
    # Notificar contabilidade parceira sobre nova empresa
    if valid_cont_id:
        # Buscar user_id da contabilidade para enviar notificação
        cont_user = await db.users.find_one({"role": "contabilidade"}, {"_id": 0})
        # Buscar contabilidade na collection
        cont_data = await db.contabilidades.find_one({"id": valid_cont_id}, {"_id": 0})
        if cont_data:
            # Buscar usuário correspondente pelo email
            cont_user = await db.users.find_one({"email": cont_data.get("email")}, {"_id": 0})
            if cont_user:
                await create_notification(
                    recipient_id=cont_user["id"],
                    title="🎉 Nova Empresa Cadastrada!",
                    message=f"A empresa {dados.company_name} ({dados.city}/{dados.state}) se cadastrou pelo seu link de indicação. Plano: {plano_info['name']} - R$ {plano_info['amount']:.2f}/mês",
                    notification_type="nova_empresa",
                    related_entity_id=empresa_id,
                    related_entity_type="empresa"
                )
    
    # Notificar representante sobre nova empresa (se aplicável)
    if valid_rep_id:
        rep_user = await db.users.find_one({"id": valid_rep_id}, {"_id": 0})
        if not rep_user:
            # Buscar representante na collection
            rep_data = await db.representantes.find_one({"id": valid_rep_id}, {"_id": 0})
            if rep_data:
                rep_user = await db.users.find_one({"email": rep_data.get("email")}, {"_id": 0})
        
        if rep_user:
            origem_msg = ""
            if valid_cont_id and cont_data:
                origem_msg = f" via {cont_data.get('name', 'contabilidade parceira')}"
            await create_notification(
                recipient_id=rep_user["id"],
                title="🎉 Nova Empresa na sua Rede!",
                message=f"A empresa {dados.company_name} ({dados.city}/{dados.state}) entrou na sua rede{origem_msg}. Plano: {plano_info['name']}",
                notification_type="nova_empresa",
                related_entity_id=empresa_id,
                related_entity_type="empresa"
            )
    
    # Log de evento
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "company_id": empresa_id,
        "type": "empresa_cadastrada",
        "message": f"Empresa cadastrada via link público. Rep: {valid_rep_id or 'N/A'}, Cont: {valid_cont_id or 'N/A'}",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "message": "Empresa cadastrada com sucesso",
        "empresa_id": empresa_id,
        "user_id": user_id,
        "plano": plano_info['name'],
        "origem": {
            "rep_id": valid_rep_id,
            "cont_id": valid_cont_id
        }
    }

@api_router.post("/contact")
async def submit_contact(form: ContactForm):
    contact_dict = form.model_dump()
    contact_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    contact_dict["id"] = str(uuid.uuid4())
    await db.contacts.insert_one(contact_dict)
    return {"message": "Contact form submitted successfully"}

# ===== MÓDULO NR-1 PSICOSSOCIAL COMPLETO =====

class AvaliacaoNR1Completa(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    tipo: str  # "colaborador_anonima" ou "gestor"
    nome_gestor: Optional[str] = None
    setor: Optional[str] = None
    turno: Optional[str] = None
    respostas: List[int] = []  # 15 respostas de 0 a 3
    pontuacao_total: int = 0
    classificacao: str = ""  # "baixo", "medio", "alto"
    plano_acao: str = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AvaliacaoNR1Create(BaseModel):
    empresa_id: str
    tipo: str
    nome_gestor: Optional[str] = None
    setor: Optional[str] = None
    turno: Optional[str] = None
    respostas: List[int]

PERGUNTAS_NR1 = [
    "Minha carga de trabalho está acima do que consigo cumprir no horário normal.",
    "Sinto pressão constante por metas e prazos.",
    "Tenho pouca autonomia para decidir como fazer meu trabalho.",
    "Falta clareza sobre minhas responsabilidades e prioridades.",
    "Recebo cobranças conflitantes de diferentes pessoas.",
    "Sinto que não tenho apoio suficiente do meu gestor.",
    "Sinto falta de apoio e cooperação da equipe.",
    "Sofro ou presencio conflitos interpessoais com frequência.",
    "Já me senti desrespeitado(a), humilhado(a) ou tratado(a) com injustiça.",
    "Tenho medo de punição ao relatar problemas ou dificuldades.",
    "Sinto insegurança quanto ao meu emprego ou estabilidade.",
    "Tenho dificuldade de desligar do trabalho fora do expediente.",
    "Sinto exaustão mental ou emocional após o trabalho.",
    "Sinto que meu trabalho afeta negativamente minha saúde física ou emocional.",
    "O ambiente de trabalho tem ruídos, condições ou organização que aumentam meu estresse."
]

def calcular_classificacao(pontuacao: int) -> str:
    if pontuacao <= 15:
        return "baixo"
    elif pontuacao <= 30:
        return "medio"
    else:
        return "alto"

def gerar_plano_acao(classificacao: str) -> str:
    planos = {
        "baixo": """• Manter comunicação ativa e check-ins mensais
• Reforçar boas práticas de clima organizacional
• Incentivar pausas e organização de rotina
• Treinar lideranças em prevenção de estresse
• Aplicar nova avaliação em 90 dias""",
        "medio": """• Realizar reunião com gestores para revisar rotinas e carga
• Criar plano de ajuste de demandas e prazos
• Implementar canal de escuta interna
• Treinar gestores para prevenção de assédio e conflitos
• Aplicar nova avaliação em 45 dias com acompanhamento""",
        "alto": """• Abrir plano emergencial de intervenção interna
• Revisar imediatamente carga de trabalho e conflitos
• Ação de suporte psicológico e acolhimento estruturado
• Treinamento obrigatório de liderança e compliance
• Aplicar nova avaliação em 15 dias e registrar evidências
• Registrar "Plano de Mitigação" com responsáveis e prazos"""
    }
    return planos.get(classificacao, "")

@api_router.post("/avaliacoes-nr1/publica", response_model=AvaliacaoNR1Completa)
async def criar_avaliacao_publica(avaliacao: AvaliacaoNR1Create):
    """Endpoint público para avaliações anônimas de colaboradores"""
    pontuacao_total = sum(avaliacao.respostas[:15])
    classificacao = calcular_classificacao(pontuacao_total)
    plano_acao = gerar_plano_acao(classificacao)
    
    aval_dict = avaliacao.model_dump()
    aval_dict["id"] = str(uuid.uuid4())
    aval_dict["pontuacao_total"] = pontuacao_total
    aval_dict["classificacao"] = classificacao
    aval_dict["plano_acao"] = plano_acao
    aval_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.avaliacoes_nr1.insert_one(aval_dict)
    
    return AvaliacaoNR1Completa(**aval_dict)

@api_router.post("/avaliacoes-nr1/gestor", response_model=AvaliacaoNR1Completa)
async def criar_avaliacao_gestor(avaliacao: AvaliacaoNR1Create, current_user: dict = Depends(get_current_user)):
    """Endpoint para avaliações de gestores (requer autenticação)"""
    pontuacao_total = sum(avaliacao.respostas[:15])
    classificacao = calcular_classificacao(pontuacao_total)
    plano_acao = gerar_plano_acao(classificacao)
    
    aval_dict = avaliacao.model_dump()
    aval_dict["id"] = str(uuid.uuid4())
    aval_dict["pontuacao_total"] = pontuacao_total
    aval_dict["classificacao"] = classificacao
    aval_dict["plano_acao"] = plano_acao
    aval_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.avaliacoes_nr1.insert_one(aval_dict)
    
    return AvaliacaoNR1Completa(**aval_dict)

@api_router.get("/avaliacoes-nr1/empresa/{empresa_id}/historico")
async def get_historico_avaliacoes(
    empresa_id: str,
    mes: Optional[str] = None,
    setor: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Histórico de avaliações com filtros"""
    query = {"empresa_id": empresa_id}
    
    if setor:
        query["setor"] = setor
    
    avaliacoes = await db.avaliacoes_nr1.find(query, {"_id": 0}).to_list(1000)
    
    # Filtrar por mês se especificado
    if mes:
        avaliacoes = [a for a in avaliacoes if a["created_at"][:7] == mes]
    
    # Estatísticas
    total = len(avaliacoes)
    baixo = len([a for a in avaliacoes if a["classificacao"] == "baixo"])
    medio = len([a for a in avaliacoes if a["classificacao"] == "medio"])
    alto = len([a for a in avaliacoes if a["classificacao"] == "alto"])
    
    return {
        "avaliacoes": avaliacoes,
        "estatisticas": {
            "total": total,
            "baixo_risco": baixo,
            "medio_risco": medio,
            "alto_risco": alto
        }
    }

@api_router.get("/avaliacoes-nr1/empresa/{empresa_id}/link")
async def gerar_link_avaliacao(
    empresa_id: str,
    setor: Optional[str] = None,
    turno: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Gera link público para avaliação anônima"""
    base_url = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
    params = []
    if setor:
        params.append(f"setor={setor}")
    if turno:
        params.append(f"turno={turno}")
    
    query_string = "&".join(params)
    link = f"{base_url}/avaliacao/{empresa_id}"
    if query_string:
        link += f"?{query_string}"
    
    return {"link": link}

@api_router.get("/avaliacoes-nr1/{avaliacao_id}/pdf")
async def gerar_pdf_nr1(avaliacao_id: str):
    """Gera PDF completo da avaliação NR-1"""
    avaliacao = await db.avaliacoes_nr1.find_one({"id": avaliacao_id}, {"_id": 0})
    if not avaliacao:
        raise HTTPException(status_code=404, detail="Avaliação não encontrada")
    
    empresa = await db.empresas.find_one({"id": avaliacao["empresa_id"]}, {"_id": 0})
    
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    y_position = height - 1*inch
    
    # Cabeçalho
    p.setFont("Helvetica-Bold", 20)
    p.drawString(1*inch, y_position, "CONTABILIDADE OFICIAL NR-1")
    y_position -= 0.5*inch
    
    p.setFont("Helvetica-Bold", 16)
    p.drawString(1*inch, y_position, "Relatório de Avaliação NR-1 Psicossocial")
    y_position -= 0.7*inch
    
    # Dados da empresa
    p.setFont("Helvetica-Bold", 12)
    p.drawString(1*inch, y_position, "DADOS DA EMPRESA")
    y_position -= 0.3*inch
    
    p.setFont("Helvetica", 10)
    p.drawString(1*inch, y_position, f"Empresa: {empresa.get('name', 'N/A')}")
    y_position -= 0.25*inch
    p.drawString(1*inch, y_position, f"CNPJ: {empresa.get('cnpj', 'N/A')}")
    y_position -= 0.25*inch
    p.drawString(1*inch, y_position, f"Cidade/UF: {empresa.get('city', 'N/A')}/{empresa.get('state', 'N/A')}")
    y_position -= 0.5*inch
    
    # Dados da avaliação
    p.setFont("Helvetica-Bold", 12)
    p.drawString(1*inch, y_position, "DADOS DA AVALIAÇÃO")
    y_position -= 0.3*inch
    
    p.setFont("Helvetica", 10)
    tipo_texto = "Colaborador (Anônima)" if avaliacao["tipo"] == "colaborador_anonima" else "Gestor"
    p.drawString(1*inch, y_position, f"Tipo: {tipo_texto}")
    y_position -= 0.25*inch
    
    if avaliacao.get("nome_gestor"):
        p.drawString(1*inch, y_position, f"Nome do Gestor: {avaliacao['nome_gestor']}")
        y_position -= 0.25*inch
    
    if avaliacao.get("setor"):
        p.drawString(1*inch, y_position, f"Setor: {avaliacao['setor']}")
        y_position -= 0.25*inch
    
    if avaliacao.get("turno"):
        p.drawString(1*inch, y_position, f"Turno: {avaliacao['turno']}")
        y_position -= 0.25*inch
    
    p.drawString(1*inch, y_position, f"Data: {avaliacao['created_at'][:19].replace('T', ' ')}")
    y_position -= 0.5*inch
    
    # Pontuação
    p.setFont("Helvetica-Bold", 12)
    p.drawString(1*inch, y_position, f"PONTUAÇÃO TOTAL: {avaliacao['pontuacao_total']}/45")
    y_position -= 0.25*inch
    
    classificacao_upper = avaliacao['classificacao'].upper()
    p.drawString(1*inch, y_position, f"CLASSIFICAÇÃO: {classificacao_upper} RISCO")
    y_position -= 0.5*inch
    
    # Nova página para perguntas
    p.showPage()
    y_position = height - 1*inch
    
    p.setFont("Helvetica-Bold", 12)
    p.drawString(1*inch, y_position, "RESPOSTAS DO QUESTIONÁRIO")
    y_position -= 0.3*inch
    
    p.setFont("Helvetica", 9)
    p.drawString(1*inch, y_position, "Escala: 0=Nunca | 1=Raramente | 2=Frequentemente | 3=Sempre")
    y_position -= 0.4*inch
    
    # Perguntas e respostas
    for i, (pergunta, resposta) in enumerate(zip(PERGUNTAS_NR1, avaliacao['respostas'][:15]), 1):
        if y_position < 2*inch:
            p.showPage()
            y_position = height - 1*inch
        
        p.setFont("Helvetica-Bold", 9)
        p.drawString(1*inch, y_position, f"{i}. {pergunta[:80]}")
        y_position -= 0.2*inch
        
        if len(pergunta) > 80:
            p.setFont("Helvetica-Bold", 9)
            p.drawString(1.2*inch, y_position, pergunta[80:])
            y_position -= 0.2*inch
        
        p.setFont("Helvetica", 9)
        p.drawString(1.2*inch, y_position, f"Resposta: {resposta}")
        y_position -= 0.35*inch
    
    # Nova página para plano de ação
    p.showPage()
    y_position = height - 1*inch
    
    p.setFont("Helvetica-Bold", 14)
    p.drawString(1*inch, y_position, "PLANO DE AÇÃO AUTOMÁTICO")
    y_position -= 0.5*inch
    
    p.setFont("Helvetica", 10)
    for linha in avaliacao['plano_acao'].split('\n'):
        if y_position < 1.5*inch:
            p.showPage()
            y_position = height - 1*inch
        p.drawString(1*inch, y_position, linha)
        y_position -= 0.25*inch
    
    # Rodapé
    p.setFont("Helvetica-Oblique", 8)
    p.drawString(1*inch, 1*inch, "Relatório gerado automaticamente para evidência de conformidade e histórico interno.")
    p.drawString(1*inch, 0.8*inch, "Assinatura digital: Sistema CONTABILIDADE OFICIAL NR-1")
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=nr1_avaliacao_{avaliacao_id}.pdf"}
    )

@api_router.get("/avaliacoes-nr1/admin/stats")
async def get_admin_stats(current_user: dict = Depends(get_current_user)):
    """Estatísticas gerais para o Admin Master"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    avaliacoes = await db.avaliacoes_nr1.find({}, {"_id": 0}).to_list(10000)
    
    # Total por classificação
    total = len(avaliacoes)
    baixo = len([a for a in avaliacoes if a["classificacao"] == "baixo"])
    medio = len([a for a in avaliacoes if a["classificacao"] == "medio"])
    alto = len([a for a in avaliacoes if a["classificacao"] == "alto"])
    
    # Por estado
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(1000)
    empresas_dict = {e["id"]: e for e in empresas}
    
    por_estado = {}
    for aval in avaliacoes:
        empresa = empresas_dict.get(aval["empresa_id"])
        if empresa:
            estado = empresa.get("state", "N/A")
            por_estado[estado] = por_estado.get(estado, 0) + 1
    
    # Por empresa (ranking)
    por_empresa = {}
    for aval in avaliacoes:
        eid = aval["empresa_id"]
        por_empresa[eid] = por_empresa.get(eid, 0) + 1
    
    ranking = sorted(por_empresa.items(), key=lambda x: x[1], reverse=True)[:10]
    ranking_final = []
    for eid, count in ranking:
        empresa = empresas_dict.get(eid)
        if empresa:
            ranking_final.append({
                "empresa_id": eid,
                "empresa_nome": empresa.get("name", "N/A"),
                "total_avaliacoes": count
            })
    
    return {
        "total_avaliacoes": total,
        "distribuicao_risco": {
            "baixo": baixo,
            "medio": medio,
            "alto": alto
        },
        "por_estado": por_estado,
        "ranking_empresas": ranking_final
    }

# ===== MÓDULO FINANCEIRO =====

class CompanySubscription(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    plan_name: str = "Portal NR-1 + Treinamentos"
    billing_cycle: str = "mensal"
    amount: float = 299.00
    due_day: int = 10
    status: str = "active"  # active, overdue, blocked
    start_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    next_due_date: Optional[datetime] = None
    grace_days: int = 5
    block_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PaymentRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    reference_month: str  # YYYY-MM
    due_date: datetime
    amount: float
    paid_at: Optional[datetime] = None
    payment_method: Optional[str] = None  # manual_pix, manual_boleto, manual_transfer
    status: str = "pending"  # pending, paid, overdue
    notes: Optional[str] = None
    external_provider: Optional[str] = None  # asaas
    external_charge_id: Optional[str] = None
    invoice_url: Optional[str] = None
    pix_qr_code: Optional[str] = None
    boleto_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BillingEventLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    type: str  # invoice_created, overdue_warning, blocked, unblocked, payment_confirmed
    message: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_by_user_id: Optional[str] = None

class SubscriptionCreate(BaseModel):
    company_id: str
    plan_name: str = "Portal NR-1 + Treinamentos"
    amount: float = 299.00
    due_day: int = 10

class PaymentCreate(BaseModel):
    company_id: str
    reference_month: str
    payment_method: str
    notes: Optional[str] = None

def calculate_next_due_date(start_date: datetime, due_day: int) -> datetime:
    """Calcula próxima data de vencimento"""
    now = datetime.now(timezone.utc)
    next_month = now.replace(day=1) + timedelta(days=32)
    next_month = next_month.replace(day=1)
    
    try:
        due_date = next_month.replace(day=due_day)
    except ValueError:
        # Se dia não existe no mês, usa último dia
        due_date = next_month.replace(day=28)
    
    return due_date

async def create_billing_event(company_id: str, event_type: str, message: str, user_id: Optional[str] = None):
    """Cria log de evento de cobrança"""
    event = BillingEventLog(
        company_id=company_id,
        type=event_type,
        message=message,
        created_by_user_id=user_id
    )
    event_dict = event.model_dump()
    event_dict["created_at"] = event_dict["created_at"].isoformat()
    await db.billing_events.insert_one(event_dict)

@api_router.post("/subscriptions", response_model=CompanySubscription)
async def create_subscription(sub: SubscriptionCreate, current_user: dict = Depends(get_current_user)):
    """Criar assinatura para empresa"""
    if current_user["role"] not in ["admin", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    # Verificar se já existe assinatura
    existing = await db.subscriptions.find_one({"company_id": sub.company_id}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Subscription already exists")
    
    subscription = CompanySubscription(**sub.model_dump())
    subscription.next_due_date = calculate_next_due_date(subscription.start_date, subscription.due_day)
    subscription.block_date = subscription.next_due_date + timedelta(days=subscription.grace_days)
    
    sub_dict = subscription.model_dump()
    sub_dict["start_date"] = sub_dict["start_date"].isoformat()
    sub_dict["next_due_date"] = sub_dict["next_due_date"].isoformat()
    sub_dict["block_date"] = sub_dict["block_date"].isoformat()
    sub_dict["created_at"] = sub_dict["created_at"].isoformat()
    
    await db.subscriptions.insert_one(sub_dict)
    
    # Criar primeiro PaymentRecord
    payment = PaymentRecord(
        company_id=subscription.company_id,
        reference_month=subscription.next_due_date.strftime("%Y-%m"),
        due_date=subscription.next_due_date,
        amount=subscription.amount
    )
    payment_dict = payment.model_dump()
    payment_dict["due_date"] = payment_dict["due_date"].isoformat()
    payment_dict["created_at"] = payment_dict["created_at"].isoformat()
    await db.payment_records.insert_one(payment_dict)
    
    await create_billing_event(
        subscription.company_id,
        "invoice_created",
        f"Assinatura criada: {subscription.plan_name} - R$ {subscription.amount:.2f}/mês",
        current_user["id"]
    )
    
    return subscription

@api_router.get("/subscriptions/empresa/{company_id}")
async def get_subscription(company_id: str, current_user: dict = Depends(get_current_user)):
    """Buscar assinatura da empresa"""
    subscription = await db.subscriptions.find_one({"company_id": company_id}, {"_id": 0})
    if not subscription:
        return None
    return subscription

@api_router.get("/payments/empresa/{company_id}")
async def get_payments(company_id: str, current_user: dict = Depends(get_current_user)):
    """Histórico de pagamentos da empresa"""
    payments = await db.payment_records.find({"company_id": company_id}, {"_id": 0}).sort("due_date", -1).to_list(100)
    return payments

@api_router.put("/payments/{payment_id}/mark-paid")
async def mark_payment_paid(payment_id: str, payment_data: PaymentCreate, current_user: dict = Depends(get_current_user)):
    """Registrar pagamento manual"""
    if current_user["role"] not in ["admin", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    payment = await db.payment_records.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    # Atualizar pagamento
    update_data = {
        "status": "paid",
        "paid_at": datetime.now(timezone.utc).isoformat(),
        "payment_method": payment_data.payment_method,
        "notes": payment_data.notes
    }
    await db.payment_records.update_one({"id": payment_id}, {"$set": update_data})
    
    # Atualizar status da assinatura para active
    await db.subscriptions.update_one(
        {"company_id": payment["company_id"]},
        {"$set": {"status": "active"}}
    )
    
    await create_billing_event(
        payment["company_id"],
        "payment_confirmed",
        f"Pagamento confirmado: {payment_data.reference_month} - {payment_data.payment_method}",
        current_user["id"]
    )
    
    # GERAR COMISSÕES
    await generate_commissions_for_payment(payment_id, payment["company_id"])
    
    return {"message": "Payment confirmed"}

@api_router.post("/billing/check-status")
async def check_billing_status(current_user: dict = Depends(get_current_user)):
    """Verificar status de todas assinaturas e atualizar (cron job simulado)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    subscriptions = await db.subscriptions.find({}, {"_id": 0}).to_list(1000)
    
    updates = {
        "overdue": 0,
        "blocked": 0,
        "checked": len(subscriptions)
    }
    
    for sub in subscriptions:
        if sub["status"] == "blocked":
            continue
        
        # Buscar último pagamento pendente
        last_payment = await db.payment_records.find_one(
            {"company_id": sub["company_id"], "status": "pending"},
            {"_id": 0}
        )
        
        if last_payment:
            due_date = datetime.fromisoformat(last_payment["due_date"])
            
            # Verificar se está atrasado
            if now > due_date and sub["status"] != "overdue":
                await db.subscriptions.update_one(
                    {"id": sub["id"]},
                    {"$set": {"status": "overdue"}}
                )
                await db.payment_records.update_one(
                    {"id": last_payment["id"]},
                    {"$set": {"status": "overdue"}}
                )
                await create_billing_event(
                    sub["company_id"],
                    "overdue_warning",
                    f"Pagamento em atraso desde {due_date.strftime('%d/%m/%Y')}"
                )
                updates["overdue"] += 1
            
            # Verificar se deve bloquear
            block_date = datetime.fromisoformat(sub["block_date"])
            if now > block_date and sub["status"] != "blocked":
                await db.subscriptions.update_one(
                    {"id": sub["id"]},
                    {"$set": {"status": "blocked"}}
                )
                await create_billing_event(
                    sub["company_id"],
                    "blocked",
                    f"Acesso bloqueado por inadimplência a partir de {block_date.strftime('%d/%m/%Y')}"
                )
                updates["blocked"] += 1
    
    return updates

@api_router.get("/billing/overdue")
async def get_overdue_companies(current_user: dict = Depends(get_current_user)):
    """Lista de empresas inadimplentes (Admin)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    subscriptions = await db.subscriptions.find(
        {"status": {"$in": ["overdue", "blocked"]}},
        {"_id": 0}
    ).to_list(1000)
    
    result = []
    for sub in subscriptions:
        empresa = await db.empresas.find_one({"id": sub["company_id"]}, {"_id": 0})
        if empresa:
            # Calcular dias de atraso
            next_due = datetime.fromisoformat(sub["next_due_date"])
            days_overdue = (datetime.now(timezone.utc) - next_due).days
            
            result.append({
                "empresa": empresa,
                "subscription": sub,
                "days_overdue": max(0, days_overdue)
            })
    
    return result

@api_router.get("/billing/events/{company_id}")
async def get_billing_events(company_id: str, current_user: dict = Depends(get_current_user)):
    """Histórico de eventos de cobrança"""
    events = await db.billing_events.find(
        {"company_id": company_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return events

# ===== MÓDULO DE COMISSÕES =====

class CommissionRule(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str  # representante, contabilidade
    basis: str = "subscription_payment"
    percentage: float = 0.20  # 20% (REGRA OFICIAL PADRONIZADA)
    fixed_amount: Optional[float] = None
    bonus_primeira_ativacao: float = 400.00  # R$ 400 para representante na 1ª empresa da contabilidade
    active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CommissionLedger(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    payment_record_id: str
    rep_id: Optional[str] = None
    cont_id: Optional[str] = None
    role: str  # representante, contabilidade
    amount: float
    status: str = "pending"  # pending, available, paid, blocked
    available_at: datetime
    paid_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PayoutRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    requester_type: str  # representante, contabilidade
    requester_id: str
    requester_name: str
    requester_email: str
    amount_requested: float
    status: str = "requested"  # requested, approved, rejected, paid
    accepted_terms: bool = False
    terms_pdf_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    processed_at: Optional[datetime] = None
    processed_by_user_id: Optional[str] = None
    notes: Optional[str] = None

class PayoutRequestCreate(BaseModel):
    amount_requested: float
    accepted_terms: bool

async def generate_commissions_for_payment(payment_id: str, company_id: str):
    """Gera comissões quando pagamento é confirmado
    REGRAS OFICIAIS PADRONIZADAS:
    - Contabilidade: 20% do valor recorrente mensal
    - Representante: 20% do valor recorrente mensal
    - Bônus Representante: R$ 400 na 1ª ativação da 1ª empresa de cada contabilidade
    """
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": company_id}, {"_id": 0})
    if not empresa:
        return
    
    # Verificar se empresa está bloqueada
    subscription = await db.subscriptions.find_one({"company_id": company_id}, {"_id": 0})
    if subscription and subscription.get("status") == "blocked":
        return  # Não gera comissão para empresa bloqueada
    
    # Buscar payment
    payment = await db.payment_records.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        return
    
    # === Verificar ownership ativo ===
    ownership_status = empresa.get("ownership_status", "pending")
    ownership_expires_at = empresa.get("ownership_expires_at")
    
    # Verificar se ownership está ativo
    ownership_active = False
    if ownership_status == "converted":
        # Cliente convertido - ownership permanente
        ownership_active = True
    elif ownership_status == "active" and ownership_expires_at:
        # Verificar se ainda está no prazo de 30 dias
        expires_dt = datetime.fromisoformat(ownership_expires_at.replace("Z", "+00:00"))
        if datetime.now(timezone.utc) <= expires_dt:
            ownership_active = True
    
    # Se ownership não está ativo, não gera comissão
    if not ownership_active:
        await db.billing_events.insert_one({
            "id": str(uuid.uuid4()),
            "company_id": company_id,
            "payment_id": payment_id,
            "type": "commission_blocked_ownership",
            "message": f"Comissão não gerada: ownership expirado ou não ativo. Status: {ownership_status}",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        return
    
    # Flag para verificar se é a primeira ativação (para bônus)
    is_first_activation = ownership_status != "converted"
    
    # Se é o primeiro pagamento, marcar como converted (ownership permanente)
    if is_first_activation:
        await db.empresas.update_one(
            {"id": company_id},
            {"$set": {
                "ownership_status": "converted",
                "converted_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        await db.billing_events.insert_one({
            "id": str(uuid.uuid4()),
            "company_id": company_id,
            "type": "ownership_converted",
            "message": "Empresa convertida em cliente pagante. Ownership agora é permanente.",
            "rep_owner_id": empresa.get("rep_owner_id"),
            "accounting_owner_id": empresa.get("accounting_owner_id"),
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # REGRAS OFICIAIS: 20% para ambos
    PERC_CONTABILIDADE = 0.20
    PERC_REPRESENTANTE = 0.20
    BONUS_PRIMEIRA_ATIVACAO = 400.00
    
    days_until_available = 0  # Pode ser configurado
    available_at = datetime.now(timezone.utc) + timedelta(days=days_until_available)
    
    # Comissão para representante (20% recorrente)
    rep_owner_id = empresa.get("rep_owner_id") or empresa.get("rep_id")
    if rep_owner_id:
        rep_amount = payment["amount"] * PERC_REPRESENTANTE
        rep_commission = CommissionLedger(
            company_id=company_id,
            payment_record_id=payment_id,
            rep_id=rep_owner_id,
            role="representante",
            amount=rep_amount,
            status="available" if days_until_available == 0 else "pending",
            available_at=available_at
        )
        comm_dict = rep_commission.model_dump()
        comm_dict["available_at"] = comm_dict["available_at"].isoformat()
        comm_dict["created_at"] = comm_dict["created_at"].isoformat()
        comm_dict["description"] = f"Comissão 20% - Empresa {empresa.get('name', company_id)}"
        await db.commission_ledger.insert_one(comm_dict)
        
        # === BÔNUS DE PRIMEIRA ATIVAÇÃO ===
        # Verifica se é a 1ª empresa ativada desta contabilidade para este representante
        if is_first_activation and empresa.get("accounting_owner_id"):
            cont_id = empresa.get("accounting_owner_id")
            
            # Buscar contabilidade
            contabilidade = await db.contabilidades.find_one({"id": cont_id}, {"_id": 0})
            
            # Verificar se contabilidade está vinculada ao representante e se bônus já foi pago
            if contabilidade and contabilidade.get("rep_id") == rep_owner_id:
                bonus_paid = contabilidade.get("first_activation_bonus_paid", False)
                
                if not bonus_paid:
                    # Criar lançamento do bônus
                    bonus_commission = {
                        "id": str(uuid.uuid4()),
                        "company_id": company_id,
                        "payment_record_id": payment_id,
                        "rep_id": rep_owner_id,
                        "cont_id": cont_id,
                        "role": "representante",
                        "type": "bonus_primeira_ativacao",
                        "amount": BONUS_PRIMEIRA_ATIVACAO,
                        "status": "available",
                        "available_at": available_at.isoformat(),
                        "created_at": datetime.now(timezone.utc).isoformat(),
                        "description": f"Bônus primeira ativação - Contabilidade {contabilidade.get('name', cont_id)}"
                    }
                    await db.commission_ledger.insert_one(bonus_commission)
                    
                    # Marcar bônus como pago para esta contabilidade
                    await db.contabilidades.update_one(
                        {"id": cont_id},
                        {"$set": {"first_activation_bonus_paid": True, "bonus_paid_at": datetime.now(timezone.utc).isoformat()}}
                    )
                    
                    # Log do evento
                    await db.billing_events.insert_one({
                        "id": str(uuid.uuid4()),
                        "company_id": company_id,
                        "type": "bonus_primeira_ativacao",
                        "message": f"Bônus R$ {BONUS_PRIMEIRA_ATIVACAO} pago ao representante pela 1ª ativação da contabilidade {contabilidade.get('name', cont_id)}",
                        "rep_id": rep_owner_id,
                        "cont_id": cont_id,
                        "amount": BONUS_PRIMEIRA_ATIVACAO,
                        "created_at": datetime.now(timezone.utc).isoformat()
                    })
    
    # Comissão para contabilidade (20% recorrente)
    accounting_owner_id = empresa.get("accounting_owner_id") or empresa.get("cont_id")
    if accounting_owner_id:
        cont_amount = payment["amount"] * PERC_CONTABILIDADE
        cont_commission = CommissionLedger(
            company_id=company_id,
            payment_record_id=payment_id,
            cont_id=accounting_owner_id,
            role="contabilidade",
            amount=cont_amount,
            status="available" if days_until_available == 0 else "pending",
            available_at=available_at
        )
        comm_dict = cont_commission.model_dump()
        comm_dict["available_at"] = comm_dict["available_at"].isoformat()
        comm_dict["created_at"] = comm_dict["created_at"].isoformat()
        comm_dict["description"] = f"Comissão 20% - Empresa {empresa.get('name', company_id)}"
        await db.commission_ledger.insert_one(comm_dict)

@api_router.post("/commission-rules", response_model=CommissionRule)
async def create_commission_rule(rule: CommissionRule, current_user: dict = Depends(get_current_user)):
    """Criar regra de comissão (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    rule_dict = rule.model_dump()
    rule_dict["created_at"] = rule_dict["created_at"].isoformat()
    await db.commission_rules.insert_one(rule_dict)
    return rule

@api_router.get("/commission-rules")
async def list_commission_rules(current_user: dict = Depends(get_current_user)):
    """Listar regras de comissão"""
    rules = await db.commission_rules.find({}, {"_id": 0}).to_list(100)
    return rules

@api_router.get("/commissions/representante/{rep_id}")
async def get_rep_commissions(rep_id: str, current_user: dict = Depends(get_current_user)):
    """Buscar comissões do representante"""
    commissions = await db.commission_ledger.find({"rep_id": rep_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    # Calcular totais
    total_available = sum(c["amount"] for c in commissions if c["status"] == "available")
    total_paid = sum(c["amount"] for c in commissions if c["status"] == "paid")
    total_pending = sum(c["amount"] for c in commissions if c["status"] == "pending")
    
    return {
        "commissions": commissions,
        "summary": {
            "total_available": total_available,
            "total_paid": total_paid,
            "total_pending": total_pending
        }
    }

@api_router.get("/commissions/contabilidade/{cont_id}")
async def get_cont_commissions(cont_id: str, current_user: dict = Depends(get_current_user)):
    """Buscar comissões da contabilidade"""
    commissions = await db.commission_ledger.find({"cont_id": cont_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    # Calcular totais
    total_available = sum(c["amount"] for c in commissions if c["status"] == "available")
    total_paid = sum(c["amount"] for c in commissions if c["status"] == "paid")
    total_pending = sum(c["amount"] for c in commissions if c["status"] == "pending")
    
    return {
        "commissions": commissions,
        "summary": {
            "total_available": total_available,
            "total_paid": total_paid,
            "total_pending": total_pending
        }
    }

@api_router.post("/payouts/request", response_model=PayoutRequest)
async def request_payout(payout_data: PayoutRequestCreate, current_user: dict = Depends(get_current_user)):
    """Solicitar resgate de comissão"""
    if current_user["role"] not in ["representante", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    # Buscar ID do representante/contabilidade
    requester_id = None
    if current_user["role"] == "representante":
        rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
        if rep:
            requester_id = rep["id"]
    else:
        cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
        if cont:
            requester_id = cont["id"]
    
    if not requester_id:
        raise HTTPException(status_code=404, detail="Requester not found")
    
    # Verificar saldo disponível
    if current_user["role"] == "representante":
        commissions = await db.commission_ledger.find(
            {"rep_id": requester_id, "status": "available"},
            {"_id": 0}
        ).to_list(1000)
    else:
        commissions = await db.commission_ledger.find(
            {"cont_id": requester_id, "status": "available"},
            {"_id": 0}
        ).to_list(1000)
    
    available_balance = sum(c["amount"] for c in commissions)
    
    if payout_data.amount_requested > available_balance:
        raise HTTPException(status_code=400, detail=f"Insufficient balance. Available: R$ {available_balance:.2f}")
    
    if not payout_data.accepted_terms:
        raise HTTPException(status_code=400, detail="Terms must be accepted")
    
    # Criar solicitação
    payout = PayoutRequest(
        requester_type=current_user["role"],
        requester_id=requester_id,
        requester_name=current_user["name"],
        requester_email=current_user["email"],
        amount_requested=payout_data.amount_requested,
        accepted_terms=payout_data.accepted_terms
    )
    
    # Gerar PDF do termo (simulado)
    payout.terms_pdf_url = f"/terms/payout_{payout.id}.pdf"
    
    payout_dict = payout.model_dump()
    payout_dict["created_at"] = payout_dict["created_at"].isoformat()
    await db.payout_requests.insert_one(payout_dict)
    
    # Marcar comissões como "requested"
    amount_remaining = payout_data.amount_requested
    for comm in commissions:
        if amount_remaining <= 0:
            break
        if comm["amount"] <= amount_remaining:
            await db.commission_ledger.update_one(
                {"id": comm["id"]},
                {"$set": {"status": "requested"}}
            )
            amount_remaining -= comm["amount"]
    
    return payout

@api_router.get("/payouts/my-requests")
async def get_my_payout_requests(current_user: dict = Depends(get_current_user)):
    """Listar minhas solicitações de resgate"""
    payouts = await db.payout_requests.find(
        {"requester_email": current_user["email"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return payouts

@api_router.get("/payouts/admin/all")
async def get_all_payout_requests(current_user: dict = Depends(get_current_user)):
    """Listar todas solicitações (Admin)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    payouts = await db.payout_requests.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return payouts

@api_router.put("/payouts/{payout_id}/approve")
async def approve_payout(payout_id: str, current_user: dict = Depends(get_current_user)):
    """Aprovar resgate (Admin)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    await db.payout_requests.update_one(
        {"id": payout_id},
        {"$set": {
            "status": "approved",
            "processed_at": datetime.now(timezone.utc).isoformat(),
            "processed_by_user_id": current_user["id"]
        }}
    )
    return {"message": "Payout approved"}

@api_router.put("/payouts/{payout_id}/reject")
async def reject_payout(payout_id: str, notes: str, current_user: dict = Depends(get_current_user)):
    """Rejeitar resgate (Admin)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    payout = await db.payout_requests.find_one({"id": payout_id}, {"_id": 0})
    if not payout:
        raise HTTPException(status_code=404, detail="Payout not found")
    
    await db.payout_requests.update_one(
        {"id": payout_id},
        {"$set": {
            "status": "rejected",
            "processed_at": datetime.now(timezone.utc).isoformat(),
            "processed_by_user_id": current_user["id"],
            "notes": notes
        }}
    )
    
    # Reverter comissões para "available"
    if payout["requester_type"] == "representante":
        await db.commission_ledger.update_many(
            {"rep_id": payout["requester_id"], "status": "requested"},
            {"$set": {"status": "available"}}
        )
    else:
        await db.commission_ledger.update_many(
            {"cont_id": payout["requester_id"], "status": "requested"},
            {"$set": {"status": "available"}}
        )
    
    return {"message": "Payout rejected"}

@api_router.put("/payouts/{payout_id}/mark-paid")
async def mark_payout_paid(payout_id: str, current_user: dict = Depends(get_current_user)):
    """Marcar resgate como pago (Admin)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    payout = await db.payout_requests.find_one({"id": payout_id}, {"_id": 0})
    if not payout:
        raise HTTPException(status_code=404, detail="Payout not found")
    
    await db.payout_requests.update_one(
        {"id": payout_id},
        {"$set": {
            "status": "paid",
            "processed_at": datetime.now(timezone.utc).isoformat(),
            "processed_by_user_id": current_user["id"]
        }}
    )
    
    # Marcar comissões como "paid"
    if payout["requester_type"] == "representante":
        commissions = await db.commission_ledger.find(
            {"rep_id": payout["requester_id"], "status": "requested"},
            {"_id": 0}
        ).to_list(1000)
    else:
        commissions = await db.commission_ledger.find(
            {"cont_id": payout["requester_id"], "status": "requested"},
            {"_id": 0}
        ).to_list(1000)
    
    amount_remaining = payout["amount_requested"]
    for comm in commissions:
        if amount_remaining <= 0:
            break
        if comm["amount"] <= amount_remaining:
            await db.commission_ledger.update_one(
                {"id": comm["id"]},
                {"$set": {"status": "paid", "paid_at": datetime.now(timezone.utc).isoformat()}}
            )
            amount_remaining -= comm["amount"]
    
    return {"message": "Payout marked as paid"}

# ===== DADOS BANCÁRIOS E PAINEL DE COMISSÕES =====

class BankDataUpdate(BaseModel):
    bank_name: str
    agency: str
    account: str
    account_type: str  # corrente ou poupanca
    pix_key: Optional[str] = None
    pix_type: Optional[str] = None  # cpf, cnpj, email, phone, random

@api_router.put("/users/bank-data")
async def update_bank_data(data: BankDataUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar dados bancários do usuário"""
    if current_user["role"] not in ["representante", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    bank_data = {
        "bank_name": data.bank_name,
        "agency": data.agency,
        "account": data.account,
        "account_type": data.account_type,
        "pix_key": data.pix_key,
        "pix_type": data.pix_type,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Atualizar no representante ou contabilidade
    if current_user["role"] == "representante":
        await db.representantes.update_one(
            {"email": current_user["email"]},
            {"$set": {"bank_data": bank_data}}
        )
    else:
        await db.contabilidades.update_one(
            {"email": current_user["email"]},
            {"$set": {"bank_data": bank_data}}
        )
    
    return {"message": "Dados bancários atualizados"}

@api_router.get("/users/bank-data")
async def get_bank_data(current_user: dict = Depends(get_current_user)):
    """Buscar dados bancários do usuário"""
    if current_user["role"] == "representante":
        entity = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    elif current_user["role"] == "contabilidade":
        entity = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    else:
        return {"bank_data": None}
    
    return {"bank_data": entity.get("bank_data") if entity else None}

@api_router.get("/commissions/panel/representante")
async def get_rep_commission_panel(current_user: dict = Depends(get_current_user)):
    """Painel completo de comissões do representante"""
    if current_user["role"] != "representante":
        raise HTTPException(status_code=403, detail="Representante only")
    
    # Buscar representante
    rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    if not rep:
        raise HTTPException(status_code=404, detail="Representante não encontrado")
    
    rep_id = rep["id"]
    
    # Buscar empresas vinculadas
    empresas = await db.empresas.find({"rep_id": rep_id}, {"_id": 0}).to_list(1000)
    empresa_ids = [e["id"] for e in empresas]
    
    # Buscar assinaturas das empresas
    subscriptions = await db.subscriptions.find(
        {"company_id": {"$in": empresa_ids}},
        {"_id": 0}
    ).to_list(1000)
    sub_map = {s["company_id"]: s for s in subscriptions}
    
    # Enriquecer empresas com status
    for emp in empresas:
        sub = sub_map.get(emp["id"])
        emp["subscription_status"] = sub["status"] if sub else "no_subscription"
        emp["plan_amount"] = sub["amount"] if sub else 0
        emp["has_telemedicina"] = emp.get("has_telemedicina", False)
    
    # Contar status
    status_counts = {
        "active": len([e for e in empresas if e["subscription_status"] == "active"]),
        "overdue": len([e for e in empresas if e["subscription_status"] == "overdue"]),
        "blocked": len([e for e in empresas if e["subscription_status"] == "blocked"]),
        "pending": len([e for e in empresas if e["subscription_status"] == "pending"]),
        "no_subscription": len([e for e in empresas if e["subscription_status"] == "no_subscription"])
    }
    
    # Buscar pagamentos do mês atual
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    payments = await db.payment_records.find({
        "company_id": {"$in": empresa_ids}
    }, {"_id": 0}).to_list(10000)
    
    # Pagamentos do mês
    payments_month = [p for p in payments if p.get("created_at", "")[:7] == now.strftime("%Y-%m")]
    total_paid_month = sum(p["amount"] for p in payments_month if p["status"] == "paid")
    total_pending_month = sum(p["amount"] for p in payments_month if p["status"] in ["pending", "overdue"])
    
    # Comissões
    commissions = await db.commission_ledger.find({"rep_id": rep_id}, {"_id": 0}).to_list(10000)
    
    total_available = sum(c["amount"] for c in commissions if c["status"] == "available")
    total_paid = sum(c["amount"] for c in commissions if c["status"] == "paid")
    total_requested = sum(c["amount"] for c in commissions if c["status"] == "requested")
    total_pending = sum(c["amount"] for c in commissions if c["status"] == "pending")
    
    # Comissões do mês
    commissions_month = [c for c in commissions if c.get("created_at", "")[:7] == now.strftime("%Y-%m")]
    total_commission_month = sum(c["amount"] for c in commissions_month)
    
    # Calcular comissão de telemedicina
    telemedicina_empresas = [e for e in empresas if e.get("has_telemedicina") and e["subscription_status"] == "active"]
    # Assumindo 100 vidas por empresa como placeholder
    telemedicina_commission = len(telemedicina_empresas) * 100 * 5 * 0.05  # 5% de R$5/vida
    
    # Histórico por competência (últimos 6 meses)
    monthly_history = []
    for i in range(6):
        month_date = now - timedelta(days=30*i)
        month_str = month_date.strftime("%Y-%m")
        month_label = month_date.strftime("%b/%Y")
        
        month_comms = [c for c in commissions if c.get("created_at", "")[:7] == month_str]
        month_pays = [p for p in payments if p.get("created_at", "")[:7] == month_str and p["status"] == "paid"]
        
        monthly_history.append({
            "month": month_str,
            "label": month_label,
            "empresas_ativas": status_counts["active"],  # Simplificado
            "receita": sum(p["amount"] for p in month_pays),
            "comissao": sum(c["amount"] for c in month_comms)
        })
    
    return {
        "representante": {"id": rep_id, "name": rep["name"], "email": rep["email"], "ref_code": rep.get("ref_code") or rep_id[:8]},
        "empresas": empresas,
        "status_counts": status_counts,
        "payments": {
            "total_paid_month": total_paid_month,
            "total_pending_month": total_pending_month
        },
        "commissions": {
            "total_available": total_available,
            "total_paid": total_paid,
            "total_requested": total_requested,
            "total_pending": total_pending,
            "month_total": total_commission_month,
            "telemedicina_bonus": telemedicina_commission
        },
        "monthly_history": monthly_history,
        "indicator_link": f"/r/{rep.get('ref_code') or rep_id[:8]}",
        "bank_data": rep.get("bank_data")
    }

@api_router.get("/commissions/panel/contabilidade")
async def get_cont_commission_panel(current_user: dict = Depends(get_current_user)):
    """Painel completo de comissões da contabilidade"""
    if current_user["role"] != "contabilidade":
        raise HTTPException(status_code=403, detail="Contabilidade only")
    
    # Buscar contabilidade
    cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    if not cont:
        raise HTTPException(status_code=404, detail="Contabilidade não encontrada")
    
    cont_id = cont["id"]
    
    # Buscar empresas vinculadas
    empresas = await db.empresas.find({"cont_id": cont_id}, {"_id": 0}).to_list(1000)
    empresa_ids = [e["id"] for e in empresas]
    
    # Buscar assinaturas das empresas
    subscriptions = await db.subscriptions.find(
        {"company_id": {"$in": empresa_ids}},
        {"_id": 0}
    ).to_list(1000)
    sub_map = {s["company_id"]: s for s in subscriptions}
    
    # Enriquecer empresas com status
    for emp in empresas:
        sub = sub_map.get(emp["id"])
        emp["subscription_status"] = sub["status"] if sub else "no_subscription"
        emp["plan_amount"] = sub["amount"] if sub else 0
        emp["has_telemedicina"] = emp.get("has_telemedicina", False)
    
    # Contar status
    status_counts = {
        "active": len([e for e in empresas if e["subscription_status"] == "active"]),
        "overdue": len([e for e in empresas if e["subscription_status"] == "overdue"]),
        "blocked": len([e for e in empresas if e["subscription_status"] == "blocked"]),
        "pending": len([e for e in empresas if e["subscription_status"] == "pending"]),
        "no_subscription": len([e for e in empresas if e["subscription_status"] == "no_subscription"])
    }
    
    # Buscar pagamentos do mês atual
    now = datetime.now(timezone.utc)
    
    payments = await db.payment_records.find({
        "company_id": {"$in": empresa_ids}
    }, {"_id": 0}).to_list(10000)
    
    # Pagamentos do mês
    payments_month = [p for p in payments if p.get("created_at", "")[:7] == now.strftime("%Y-%m")]
    total_paid_month = sum(p["amount"] for p in payments_month if p["status"] == "paid")
    total_pending_month = sum(p["amount"] for p in payments_month if p["status"] in ["pending", "overdue"])
    
    # Comissões
    commissions = await db.commission_ledger.find({"cont_id": cont_id}, {"_id": 0}).to_list(10000)
    
    total_available = sum(c["amount"] for c in commissions if c["status"] == "available")
    total_paid = sum(c["amount"] for c in commissions if c["status"] == "paid")
    total_requested = sum(c["amount"] for c in commissions if c["status"] == "requested")
    total_pending = sum(c["amount"] for c in commissions if c["status"] == "pending")
    
    # Comissões do mês
    commissions_month = [c for c in commissions if c.get("created_at", "")[:7] == now.strftime("%Y-%m")]
    total_commission_month = sum(c["amount"] for c in commissions_month)
    
    # Calcular comissão de telemedicina (10% por vida ativa)
    telemedicina_empresas = [e for e in empresas if e.get("has_telemedicina") and e["subscription_status"] == "active"]
    telemedicina_commission = len(telemedicina_empresas) * 100 * 5 * 0.10  # 10% de R$5/vida
    
    # Histórico por competência (últimos 6 meses)
    monthly_history = []
    for i in range(6):
        month_date = now - timedelta(days=30*i)
        month_str = month_date.strftime("%Y-%m")
        month_label = month_date.strftime("%b/%Y")
        
        month_comms = [c for c in commissions if c.get("created_at", "")[:7] == month_str]
        month_pays = [p for p in payments if p.get("created_at", "")[:7] == month_str and p["status"] == "paid"]
        
        monthly_history.append({
            "month": month_str,
            "label": month_label,
            "empresas_ativas": status_counts["active"],
            "receita": sum(p["amount"] for p in month_pays),
            "comissao": sum(c["amount"] for c in month_comms)
        })
    
    # Link de indicação usando ref_code único
    ref_code = cont.get("ref_code") or cont_id[:8]
    indicator_link = f"/c/{ref_code}"
    
    return {
        "contabilidade": {"id": cont_id, "name": cont["name"], "email": cont["email"], "ref_code": ref_code},
        "empresas": empresas,
        "status_counts": status_counts,
        "payments": {
            "total_paid_month": total_paid_month,
            "total_pending_month": total_pending_month
        },
        "commissions": {
            "total_available": total_available,
            "total_paid": total_paid,
            "total_requested": total_requested,
            "total_pending": total_pending,
            "month_total": total_commission_month,
            "telemedicina_bonus": telemedicina_commission
        },
        "monthly_history": monthly_history,
        "indicator_link": indicator_link,
        "bank_data": cont.get("bank_data")
    }

# ===== MÓDULO DE RELATÓRIOS MASTER =====

@api_router.get("/reports/representantes-por-estado")
async def get_representantes_por_estado(current_user: dict = Depends(get_current_user)):
    """Relatório de representantes por estado"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(10000)
    representantes = await db.representantes.find({}, {"_id": 0}).to_list(1000)
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    commissions = await db.commission_ledger.find({"role": "representante"}, {"_id": 0}).to_list(10000)
    
    # Agrupar por estado
    por_estado = {}
    for emp in empresas:
        estado = emp.get("state", "N/A")
        if estado not in por_estado:
            por_estado[estado] = {"ativas": 0, "inativas": 0}
        
        if emp.get("is_active"):
            por_estado[estado]["ativas"] += 1
        else:
            por_estado[estado]["inativas"] += 1
    
    # Calcular receita e comissões por rep
    rep_stats = {}
    for rep in representantes:
        rep_empresas = [e for e in empresas if e.get("rep_id") == rep["id"]]
        rep_payments = [p for p in payments if any(e["id"] == p["company_id"] for e in rep_empresas)]
        rep_commissions = [c for c in commissions if c.get("rep_id") == rep["id"]]
        
        rep_stats[rep["id"]] = {
            "name": rep["name"],
            "email": rep["email"],
            "total_empresas": len(rep_empresas),
            "empresas_ativas": len([e for e in rep_empresas if e.get("is_active")]),
            "receita_confirmada": sum(p["amount"] for p in rep_payments),
            "comissoes_geradas": sum(c["amount"] for c in rep_commissions)
        }
    
    # Ranking
    ranking_por_empresas = sorted(rep_stats.items(), key=lambda x: x[1]["empresas_ativas"], reverse=True)[:10]
    ranking_por_receita = sorted(rep_stats.items(), key=lambda x: x[1]["receita_confirmada"], reverse=True)[:10]
    
    return {
        "por_estado": por_estado,
        "representantes": rep_stats,
        "ranking_por_empresas": [{"rep_id": r[0], **r[1]} for r in ranking_por_empresas],
        "ranking_por_receita": [{"rep_id": r[0], **r[1]} for r in ranking_por_receita]
    }

@api_router.get("/reports/contabilidades-por-estado")
async def get_contabilidades_por_estado(current_user: dict = Depends(get_current_user)):
    """Relatório de contabilidades por estado"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(10000)
    contabilidades = await db.contabilidades.find({}, {"_id": 0}).to_list(1000)
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    commissions = await db.commission_ledger.find({"role": "contabilidade"}, {"_id": 0}).to_list(10000)
    
    # Agrupar por estado
    por_estado = {}
    for emp in empresas:
        estado = emp.get("state", "N/A")
        if estado not in por_estado:
            por_estado[estado] = {"ativas": 0, "inativas": 0}
        
        if emp.get("is_active"):
            por_estado[estado]["ativas"] += 1
        else:
            por_estado[estado]["inativas"] += 1
    
    # Calcular receita e comissões por cont
    cont_stats = {}
    for cont in contabilidades:
        cont_empresas = [e for e in empresas if e.get("cont_id") == cont["id"]]
        cont_payments = [p for p in payments if any(e["id"] == p["company_id"] for e in cont_empresas)]
        cont_commissions = [c for c in commissions if c.get("cont_id") == cont["id"]]
        
        cont_stats[cont["id"]] = {
            "name": cont["name"],
            "email": cont["email"],
            "total_empresas": len(cont_empresas),
            "empresas_ativas": len([e for e in cont_empresas if e.get("is_active")]),
            "receita_confirmada": sum(p["amount"] for p in cont_payments),
            "comissoes_geradas": sum(c["amount"] for c in cont_commissions)
        }
    
    # Ranking
    ranking_por_empresas = sorted(cont_stats.items(), key=lambda x: x[1]["empresas_ativas"], reverse=True)[:10]
    ranking_por_receita = sorted(cont_stats.items(), key=lambda x: x[1]["receita_confirmada"], reverse=True)[:10]
    
    return {
        "por_estado": por_estado,
        "contabilidades": cont_stats,
        "ranking_por_empresas": [{"cont_id": c[0], **c[1]} for c in ranking_por_empresas],
        "ranking_por_receita": [{"cont_id": c[0], **c[1]} for c in ranking_por_receita]
    }

@api_router.get("/reports/ranking-mensal")
async def get_ranking_mensal(mes: str, current_user: dict = Depends(get_current_user)):
    """Ranking mensal de fechamento (YYYY-MM)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Buscar dados do mês
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(10000)
    empresas_mes = [e for e in empresas if e["created_at"][:7] == mes]
    
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    payments_mes = [p for p in payments if p.get("paid_at", "")[:7] == mes]
    
    subscriptions = await db.subscriptions.find({}, {"_id": 0}).to_list(10000)
    
    representantes = await db.representantes.find({}, {"_id": 0}).to_list(1000)
    contabilidades = await db.contabilidades.find({}, {"_id": 0}).to_list(1000)
    
    # Stats por representante
    rep_stats = {}
    for rep in representantes:
        rep_empresas_mes = [e for e in empresas_mes if e.get("rep_id") == rep["id"]]
        rep_empresas_total = [e for e in empresas if e.get("rep_id") == rep["id"]]
        rep_payments_mes = [p for p in payments_mes if any(e["id"] == p["company_id"] for e in rep_empresas_total)]
        
        # Taxa inadimplência
        rep_subs = [s for s in subscriptions if any(e["id"] == s["company_id"] and e.get("rep_id") == rep["id"] for e in empresas)]
        total_subs = len(rep_subs)
        inadimplentes = len([s for s in rep_subs if s["status"] in ["overdue", "blocked"]])
        taxa_inadimplencia = (inadimplentes / total_subs * 100) if total_subs > 0 else 0
        
        rep_stats[rep["id"]] = {
            "name": rep["name"],
            "novos_cadastros": len(rep_empresas_mes),
            "pagamentos_confirmados": len(rep_payments_mes),
            "taxa_inadimplencia": round(taxa_inadimplencia, 2)
        }
    
    # Stats por contabilidade
    cont_stats = {}
    for cont in contabilidades:
        cont_empresas_mes = [e for e in empresas_mes if e.get("cont_id") == cont["id"]]
        cont_empresas_total = [e for e in empresas if e.get("cont_id") == cont["id"]]
        cont_payments_mes = [p for p in payments_mes if any(e["id"] == p["company_id"] for e in cont_empresas_total)]
        
        # Taxa inadimplência
        cont_subs = [s for s in subscriptions if any(e["id"] == s["company_id"] and e.get("cont_id") == cont["id"] for e in empresas)]
        total_subs = len(cont_subs)
        inadimplentes = len([s for s in cont_subs if s["status"] in ["overdue", "blocked"]])
        taxa_inadimplencia = (inadimplentes / total_subs * 100) if total_subs > 0 else 0
        
        cont_stats[cont["id"]] = {
            "name": cont["name"],
            "novos_cadastros": len(cont_empresas_mes),
            "pagamentos_confirmados": len(cont_payments_mes),
            "taxa_inadimplencia": round(taxa_inadimplencia, 2)
        }
    
    return {
        "mes": mes,
        "representantes": sorted(rep_stats.items(), key=lambda x: x[1]["novos_cadastros"], reverse=True),
        "contabilidades": sorted(cont_stats.items(), key=lambda x: x[1]["novos_cadastros"], reverse=True)
    }

@api_router.get("/reports/alertas-performance")
async def get_alertas_performance(current_user: dict = Depends(get_current_user)):
    """Alertas de performance para decisão de rescisão"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(10000)
    subscriptions = await db.subscriptions.find({}, {"_id": 0}).to_list(10000)
    representantes = await db.representantes.find({}, {"_id": 0}).to_list(1000)
    contabilidades = await db.contabilidades.find({}, {"_id": 0}).to_list(1000)
    
    # Calcular meses de análise (últimos 3 meses)
    hoje = datetime.now(timezone.utc)
    meses = [(hoje - timedelta(days=30*i)).strftime("%Y-%m") for i in range(3)]
    
    alertas_rep = []
    for rep in representantes:
        rep_empresas = [e for e in empresas if e.get("rep_id") == rep["id"]]
        
        # Verificar fechamentos por mês
        fechamentos_por_mes = {}
        for mes in meses:
            empresas_mes = [e for e in rep_empresas if e["created_at"][:7] == mes]
            fechamentos_por_mes[mes] = len(empresas_mes)
        
        # Sequência de meses sem fechamento
        meses_sem_fechamento = sum(1 for v in fechamentos_por_mes.values() if v == 0)
        
        # Empresas bloqueadas/atrasadas
        rep_subs = [s for s in subscriptions if any(e["id"] == s["company_id"] and e.get("rep_id") == rep["id"] for e in empresas)]
        empresas_problema = len([s for s in rep_subs if s["status"] in ["overdue", "blocked"]])
        
        alerta = meses_sem_fechamento >= 2 or empresas_problema >= 3
        
        if alerta or meses_sem_fechamento > 0:
            alertas_rep.append({
                "id": rep["id"],
                "name": rep["name"],
                "email": rep["email"],
                "meses_sem_fechamento": meses_sem_fechamento,
                "empresas_problema": empresas_problema,
                "nivel_alerta": "CRÍTICO" if meses_sem_fechamento >= 2 else "ATENÇÃO",
                "fechamentos_por_mes": fechamentos_por_mes
            })
    
    alertas_cont = []
    for cont in contabilidades:
        cont_empresas = [e for e in empresas if e.get("cont_id") == cont["id"]]
        
        # Verificar fechamentos por mês
        fechamentos_por_mes = {}
        for mes in meses:
            empresas_mes = [e for e in cont_empresas if e["created_at"][:7] == mes]
            fechamentos_por_mes[mes] = len(empresas_mes)
        
        # Sequência de meses sem fechamento
        meses_sem_fechamento = sum(1 for v in fechamentos_por_mes.values() if v == 0)
        
        # Empresas bloqueadas/atrasadas
        cont_subs = [s for s in subscriptions if any(e["id"] == s["company_id"] and e.get("cont_id") == cont["id"] for e in empresas)]
        empresas_problema = len([s for s in cont_subs if s["status"] in ["overdue", "blocked"]])
        
        alerta = meses_sem_fechamento >= 2 or empresas_problema >= 3
        
        if alerta or meses_sem_fechamento > 0:
            alertas_cont.append({
                "id": cont["id"],
                "name": cont["name"],
                "email": cont["email"],
                "meses_sem_fechamento": meses_sem_fechamento,
                "empresas_problema": empresas_problema,
                "nivel_alerta": "CRÍTICO" if meses_sem_fechamento >= 2 else "ATENÇÃO",
                "fechamentos_por_mes": fechamentos_por_mes
            })
    
    return {
        "representantes": sorted(alertas_rep, key=lambda x: x["meses_sem_fechamento"], reverse=True),
        "contabilidades": sorted(alertas_cont, key=lambda x: x["meses_sem_fechamento"], reverse=True)
    }

@api_router.get("/reports/portal-vs-telemedicina")
async def get_portal_vs_telemedicina(current_user: dict = Depends(get_current_user)):
    """Relatório de receita portal vs telemedicina"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(10000)
    payments = await db.payment_records.find({"status": "paid"}, {"_id": 0}).to_list(10000)
    
    # Empresas com portal
    empresas_portal = [e for e in empresas if e.get("has_portal", False)]
    payments_portal = [p for p in payments if any(e["id"] == p["company_id"] and e.get("has_portal") for e in empresas)]
    
    # Empresas com telemedicina
    empresas_telemedicina = [e for e in empresas if e.get("has_telemedicina", False)]
    payments_telemedicina = [p for p in payments if any(e["id"] == p["company_id"] and e.get("has_telemedicina") for e in empresas)]
    
    return {
        "portal": {
            "total_empresas": len(empresas_portal),
            "empresas_ativas": len([e for e in empresas_portal if e.get("is_active")]),
            "receita_total": sum(p["amount"] for p in payments_portal)
        },
        "telemedicina": {
            "total_empresas": len(empresas_telemedicina),
            "empresas_ativas": len([e for e in empresas_telemedicina if e.get("is_active")]),
            "receita_total": sum(p["amount"] for p in payments_telemedicina)
        }
    }

# ===== MÓDULO KIOSK NR-1 =====

class AvaliacaoToken(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    token: str = Field(default_factory=lambda: str(uuid.uuid4())[:8])
    empresa_id: str
    setor: Optional[str] = None
    turno: Optional[str] = None
    expires_at: datetime
    is_active: bool = True
    response_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_by_user_id: Optional[str] = None

class AvaliacaoTokenCreate(BaseModel):
    empresa_id: str
    setor: Optional[str] = None
    turno: Optional[str] = None
    expires_in_days: int = 30

@api_router.post("/avaliacoes-nr1/tokens", response_model=AvaliacaoToken)
async def create_avaliacao_token(token_data: AvaliacaoTokenCreate, current_user: dict = Depends(get_current_user)):
    """Criar token para link de avaliação"""
    expires_at = datetime.now(timezone.utc) + timedelta(days=token_data.expires_in_days)
    
    token = AvaliacaoToken(
        empresa_id=token_data.empresa_id,
        setor=token_data.setor,
        turno=token_data.turno,
        expires_at=expires_at,
        created_by_user_id=current_user["id"]
    )
    
    token_dict = token.model_dump()
    token_dict["expires_at"] = token_dict["expires_at"].isoformat()
    token_dict["created_at"] = token_dict["created_at"].isoformat()
    
    await db.avaliacao_tokens.insert_one(token_dict)
    return token

@api_router.get("/avaliacoes-nr1/tokens/empresa/{empresa_id}")
async def get_empresa_tokens(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Listar tokens ativos da empresa"""
    tokens = await db.avaliacao_tokens.find(
        {"empresa_id": empresa_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return tokens

@api_router.get("/avaliacoes-nr1/tokens/{token}/validate")
async def validate_token(token: str):
    """Validar token público (sem auth)"""
    token_doc = await db.avaliacao_tokens.find_one({"token": token}, {"_id": 0})
    
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token not found")
    
    if not token_doc["is_active"]:
        raise HTTPException(status_code=403, detail="Token is inactive")
    
    expires_at = datetime.fromisoformat(token_doc["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=403, detail="Token expired")
    
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": token_doc["empresa_id"]}, {"_id": 0})
    
    return {
        "valid": True,
        "empresa": empresa,
        "setor": token_doc.get("setor"),
        "turno": token_doc.get("turno")
    }

@api_router.post("/avaliacoes-nr1/kiosk/{token}")
async def submit_kiosk_avaliacao(token: str, avaliacao: AvaliacaoNR1Create):
    """Submeter avaliação via kiosk (sem auth, totalmente anônima)"""
    # Validar token
    token_doc = await db.avaliacao_tokens.find_one({"token": token}, {"_id": 0})
    
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token not found")
    
    if not token_doc["is_active"]:
        raise HTTPException(status_code=403, detail="Token is inactive")
    
    expires_at = datetime.fromisoformat(token_doc["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=403, detail="Token expired")
    
    # Garantir que empresa_id vem do token
    avaliacao.empresa_id = token_doc["empresa_id"]
    avaliacao.tipo = "colaborador_anonima"
    
    # Se setor/turno não informados, usar do token
    if not avaliacao.setor and token_doc.get("setor"):
        avaliacao.setor = token_doc["setor"]
    if not avaliacao.turno and token_doc.get("turno"):
        avaliacao.turno = token_doc["turno"]
    
    # Calcular pontuação
    pontuacao_total = sum(avaliacao.respostas[:15])
    classificacao = calcular_classificacao(pontuacao_total)
    plano_acao = gerar_plano_acao(classificacao)
    
    # GARANTIR ANONIMATO: remover qualquer informação pessoal
    aval_dict = avaliacao.model_dump()
    aval_dict["id"] = str(uuid.uuid4())
    aval_dict["pontuacao_total"] = pontuacao_total
    aval_dict["classificacao"] = classificacao
    aval_dict["plano_acao"] = plano_acao
    aval_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    # Remover campos que possam identificar (se existirem)
    aval_dict.pop("nome_gestor", None)
    aval_dict.pop("email", None)
    aval_dict.pop("cpf", None)
    aval_dict.pop("telefone", None)
    
    await db.avaliacoes_nr1.insert_one(aval_dict)
    
    # Incrementar contador do token
    await db.avaliacao_tokens.update_one(
        {"token": token},
        {"$inc": {"response_count": 1}}
    )
    
    return AvaliacaoNR1Completa(**aval_dict)

@api_router.put("/avaliacoes-nr1/tokens/{token_id}/deactivate")
async def deactivate_token(token_id: str, current_user: dict = Depends(get_current_user)):
    """Desativar token"""
    await db.avaliacao_tokens.update_one(
        {"id": token_id},
        {"$set": {"is_active": False}}
    )
    return {"message": "Token deactivated"}


# =============================================================================
# SELF-SERVICE REGISTRATION MODULE
# =============================================================================

class SelfRegistrationCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    cnpj: str
    razao_social: str
    nome_fantasia: Optional[str] = None
    email: str
    telefone: Optional[str] = None
    whatsapp: str
    cep: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    endereco: Optional[str] = None
    responsavel_nome: str
    responsavel_cargo: Optional[str] = None
    num_colaboradores: int
    apenas_nr1: bool = False
    monthly_value: float
    setup_fee: float

class SelfRegistrationWithContract(BaseModel):
    """New registration model with contract acceptance and password"""
    model_config = ConfigDict(extra="ignore")
    cnpj: str
    razao_social: str
    nome_fantasia: Optional[str] = None
    email: str
    whatsapp: str
    cidade: str
    uf: str
    responsavel_nome: str
    responsavel_cargo: Optional[str] = None
    responsavel_cpf: str
    num_colaboradores: int
    senha: str
    monthly_value: float
    setup_fee: float
    contract_accepted: bool
    contract_accepted_at: str

class SelfRegistration(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    cnpj: str
    razao_social: str
    nome_fantasia: Optional[str] = None
    email: str
    telefone: Optional[str] = None
    whatsapp: str
    cep: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    endereco: Optional[str] = None
    responsavel_nome: str
    responsavel_cargo: Optional[str] = None
    responsavel_cpf: Optional[str] = None
    num_colaboradores: int
    apenas_nr1: bool = False
    monthly_value: float
    setup_fee: float
    # Password (hashed)
    password_hash: Optional[str] = None
    # Contract
    contract_accepted: bool = False
    contract_accepted_at: Optional[datetime] = None
    contract_html: Optional[str] = None
    # Status tracking
    status: str = "pending_payment"  # pending_payment, trial_active, payment_received, training_scheduled, registering_employees, pending_activation, active, blocked, cancelled
    trial_expires_at: Optional[datetime] = None  # 7 days trial
    payment_id: Optional[str] = None
    payment_status: Optional[str] = None
    payment_due_date: Optional[datetime] = None
    payment_received_at: Optional[datetime] = None
    # Monthly billing
    monthly_payment_id: Optional[str] = None
    monthly_payment_due_date: Optional[datetime] = None
    # Timeline
    training_contact_date: Optional[datetime] = None
    employees_deadline: Optional[datetime] = None
    employees_finalized_at: Optional[datetime] = None
    txt_generated_at: Optional[datetime] = None
    activation_date: Optional[datetime] = None
    first_billing_date: Optional[datetime] = None
    # User account
    tenant_id: Optional[str] = None
    user_id: Optional[str] = None
    # Timestamps
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

@api_router.post("/self-registration/create")
async def create_self_registration(data: SelfRegistrationCreate):
    """Create a new self-service company registration"""
    
    # Check if CNPJ already exists
    existing = await db.self_registrations.find_one({"cnpj": data.cnpj, "status": {"$nin": ["cancelled"]}})
    if existing:
        raise HTTPException(status_code=400, detail="CNPJ já cadastrado no sistema")
    
    # Check if email already exists as user
    existing_user = await db.users.find_one({"email": data.email.lower()})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email já cadastrado. Faça login ou use outro email.")
    
    # Validate minimum employees
    if data.num_colaboradores < 5:
        raise HTTPException(status_code=400, detail="Mínimo de 5 colaboradores")
    
    # Create registration record
    registration = SelfRegistration(
        cnpj=data.cnpj,
        razao_social=data.razao_social,
        nome_fantasia=data.nome_fantasia,
        email=data.email.lower(),
        telefone=data.telefone,
        whatsapp=data.whatsapp,
        cep=data.cep,
        cidade=data.cidade,
        uf=data.uf,
        endereco=data.endereco,
        responsavel_nome=data.responsavel_nome,
        responsavel_cargo=data.responsavel_cargo,
        num_colaboradores=data.num_colaboradores,
        apenas_nr1=data.apenas_nr1,
        monthly_value=data.monthly_value,
        setup_fee=data.setup_fee,
        payment_due_date=datetime.now(timezone.utc) + timedelta(days=7)
    )
    
    # Try to create Asaas payment
    pix_code = None
    boleto_url = None
    
    try:
        asaas_config = await db.asaas_config.find_one({"is_active": True})
        
        if asaas_config is not None:
            # Create customer in Asaas
            customer_id = await create_asaas_customer({
                "name": data.razao_social,
                "email": data.email,
                "cpfCnpj": data.cnpj,
                "phone": data.whatsapp.replace("(", "").replace(")", "").replace("-", "").replace(" ", "")
            }, asaas_config)
            
            if customer_id:
                # Create charge for setup fee
                charge_data = {
                    "customer": customer_id,
                    "billingType": "UNDEFINED",  # Allow PIX and Boleto
                    "value": data.setup_fee,
                    "dueDate": (datetime.now(timezone.utc) + timedelta(days=7)).strftime("%Y-%m-%d"),
                    "description": f"Setup + Treinamento - {data.razao_social}",
                    "externalReference": registration.id
                }
                
                charge_result = await create_asaas_charge(charge_data, customer_id, asaas_config)
                
                if charge_result:
                    registration.payment_id = charge_result.get("id")
                    registration.payment_status = charge_result.get("status")
                    pix_code = charge_result.get("pixQrCode") or charge_result.get("pix", {}).get("payload")
                    boleto_url = charge_result.get("bankSlipUrl")
                    
                    # Try to get PIX code if not in initial response
                    if not pix_code and registration.payment_id:
                        try:
                            base_url = "https://sandbox.asaas.com/api/v3" if asaas_config["environment"] == "sandbox" else "https://api.asaas.com/v3"
                            headers = {"access_token": asaas_config["api_key"]}
                            pix_response = requests.get(f"{base_url}/payments/{registration.payment_id}/pixQrCode", headers=headers, timeout=10)
                            if pix_response.status_code == 200:
                                pix_data = pix_response.json()
                                pix_code = pix_data.get("payload")
                        except Exception as pix_err:
                            logger.warning(f"Could not fetch PIX code: {pix_err}")
    except Exception as e:
        logger.error(f"Asaas integration error: {str(e)}")
        # Continue without payment - will need manual follow-up
    
    # Save registration
    reg_dict = registration.model_dump()
    await db.self_registrations.insert_one(reg_dict)
    
    # Create notification for admin
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "new_registration",
        "title": "Nova Empresa Self-Service",
        "message": f"{data.razao_social} ({data.num_colaboradores} colaboradores) iniciou cadastro. Aguardando pagamento de R$ {data.setup_fee:.2f}",
        "data": {"registration_id": registration.id},
        "read": False,
        "created_at": datetime.now(timezone.utc)
    })
    
    return {
        "registration_id": registration.id,
        "status": registration.status,
        "setup_fee": data.setup_fee,
        "monthly_value": data.monthly_value,
        "payment_due_date": registration.payment_due_date.isoformat() if registration.payment_due_date else None,
        "pix_code": pix_code,
        "boleto_url": boleto_url,
        "message": "Cadastro criado! Efetue o pagamento para ativar sua conta."
    }

@api_router.post("/self-registration/create-with-contract")
async def create_self_registration_with_contract(data: SelfRegistrationWithContract):
    """Create a new self-service company registration with contract acceptance and password"""
    
    # Check if CNPJ already exists
    existing = await db.self_registrations.find_one({"cnpj": data.cnpj, "status": {"$nin": ["cancelled"]}})
    if existing:
        raise HTTPException(status_code=400, detail="CNPJ já cadastrado no sistema")
    
    # Check if email already exists as user
    existing_user = await db.users.find_one({"email": data.email.lower()})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email já cadastrado. Faça login ou use outro email.")
    
    # Validate minimum employees
    if data.num_colaboradores < 5:
        raise HTTPException(status_code=400, detail="Mínimo de 5 colaboradores")
    
    # Validate contract acceptance
    if not data.contract_accepted:
        raise HTTPException(status_code=400, detail="É necessário aceitar o contrato")
    
    # Hash password
    hashed_pw = hash_password(data.senha)
    
    # Calculate dates
    now = datetime.now(timezone.utc)
    trial_expires = now + timedelta(days=7)
    setup_due_date = now + timedelta(days=7)
    monthly_due_date = now + timedelta(days=40)
    
    # Generate contract HTML
    contract_html = generate_contract_html(data, now)
    
    # Create registration record
    registration = SelfRegistration(
        cnpj=data.cnpj,
        razao_social=data.razao_social,
        nome_fantasia=data.nome_fantasia,
        email=data.email.lower(),
        whatsapp=data.whatsapp,
        cidade=data.cidade,
        uf=data.uf,
        responsavel_nome=data.responsavel_nome,
        responsavel_cargo=data.responsavel_cargo,
        responsavel_cpf=data.responsavel_cpf,
        num_colaboradores=data.num_colaboradores,
        monthly_value=data.monthly_value,
        setup_fee=data.setup_fee,
        password_hash=hashed_pw,
        contract_accepted=True,
        contract_accepted_at=now,
        contract_html=contract_html,
        status="trial_active",
        trial_expires_at=trial_expires,
        payment_due_date=setup_due_date,
        monthly_payment_due_date=monthly_due_date
    )
    
    # Create tenant immediately (for trial access)
    tenant_id = str(uuid.uuid4())
    user_id = str(uuid.uuid4())
    
    await db.tenants.insert_one({
        "id": tenant_id,
        "name": data.razao_social,
        "cnpj": data.cnpj,
        "cidade": data.cidade,
        "uf": data.uf,
        "is_active": True,
        "is_trial": True,
        "trial_expires_at": trial_expires,
        "created_at": now,
        "updated_at": now
    })
    
    # Create RH user (with trial/read-only mode)
    await db.users.insert_one({
        "id": user_id,
        "email": data.email.lower(),
        "password": hashed_pw,
        "name": data.responsavel_nome,
        "role": "rh",
        "tenant_id": tenant_id,
        "cpf": data.responsavel_cpf,
        "cargo": data.responsavel_cargo,
        "is_active": True,
        "is_trial": True,
        "trial_expires_at": trial_expires,
        "created_at": now,
        "updated_at": now
    })
    
    registration.tenant_id = tenant_id
    registration.user_id = user_id
    
    # Try to create Asaas payment for setup
    pix_code = None
    boleto_url = None
    
    try:
        asaas_config = await db.asaas_config.find_one({"is_active": True})
        
        if asaas_config is not None:
            # Create customer in Asaas
            customer_id = await create_asaas_customer({
                "name": data.razao_social,
                "email": data.email,
                "cpfCnpj": data.cnpj,
                "phone": data.whatsapp.replace("(", "").replace(")", "").replace("-", "").replace(" ", "")
            }, asaas_config)
            
            if customer_id:
                # Create charge for setup fee (7 days)
                charge_data = {
                    "customer": customer_id,
                    "billingType": "UNDEFINED",
                    "value": data.setup_fee,
                    "dueDate": setup_due_date.strftime("%Y-%m-%d"),
                    "description": f"Setup + Treinamento - {data.razao_social}",
                    "externalReference": registration.id
                }
                
                charge_result = await create_asaas_charge(charge_data, customer_id, asaas_config)
                
                if charge_result:
                    registration.payment_id = charge_result.get("id")
                    registration.payment_status = charge_result.get("status")
                    pix_code = charge_result.get("pixQrCode") or charge_result.get("pix", {}).get("payload")
                    boleto_url = charge_result.get("bankSlipUrl")
                    
                    # Try to get PIX code if not in initial response
                    if not pix_code and registration.payment_id:
                        try:
                            base_url = "https://sandbox.asaas.com/api/v3" if asaas_config["environment"] == "sandbox" else "https://api.asaas.com/v3"
                            headers = {"access_token": asaas_config["api_key"]}
                            pix_response = requests.get(f"{base_url}/payments/{registration.payment_id}/pixQrCode", headers=headers, timeout=10)
                            if pix_response.status_code == 200:
                                pix_data = pix_response.json()
                                pix_code = pix_data.get("payload")
                        except Exception as pix_err:
                            logger.warning(f"Could not fetch PIX code: {pix_err}")
    except Exception as e:
        logger.error(f"Asaas integration error: {str(e)}")
    
    # Save registration
    reg_dict = registration.model_dump()
    await db.self_registrations.insert_one(reg_dict)
    
    # Store contract in contracts collection
    await db.contracts.insert_one({
        "id": str(uuid.uuid4()),
        "type": "service_contract",
        "registration_id": registration.id,
        "tenant_id": tenant_id,
        "client_cnpj": data.cnpj,
        "client_razao_social": data.razao_social,
        "client_responsavel": data.responsavel_nome,
        "client_cpf": data.responsavel_cpf,
        "num_colaboradores": data.num_colaboradores,
        "monthly_value": data.monthly_value,
        "setup_fee": data.setup_fee,
        "contract_html": contract_html,
        "accepted_at": now,
        "signed_by_ip": None,
        "status": "active",
        "created_at": now
    })
    
    # Create notification for admin
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "new_registration_with_contract",
        "title": "Nova Empresa Cadastrada (Com Contrato)",
        "message": f"{data.razao_social} ({data.num_colaboradores} colaboradores) aceitou contrato. Valor mensal: R$ {data.monthly_value:.2f}. Aguardando pagamento setup R$ {data.setup_fee:.2f}",
        "data": {"registration_id": registration.id, "tenant_id": tenant_id},
        "read": False,
        "created_at": now
    })
    
    return {
        "registration_id": registration.id,
        "tenant_id": tenant_id,
        "user_id": user_id,
        "status": registration.status,
        "setup_fee": data.setup_fee,
        "monthly_value": data.monthly_value,
        "trial_expires_at": trial_expires.isoformat(),
        "payment_due_date": setup_due_date.isoformat(),
        "monthly_payment_due_date": monthly_due_date.isoformat(),
        "pix_code": pix_code,
        "boleto_url": boleto_url,
        "message": "Cadastro realizado! Você tem 7 dias para efetuar o pagamento do setup."
    }

@api_router.get("/self-registration/by-tenant/{tenant_id}")
async def get_registration_by_tenant(tenant_id: str):
    """Get self-registration info by tenant_id"""
    reg = await db.self_registrations.find_one({"tenant_id": tenant_id}, {"_id": 0})
    if not reg:
        raise HTTPException(status_code=404, detail="Cadastro não encontrado")
    
    # Calculate days left
    trial_expires = reg.get("trial_expires_at")
    days_left = None
    if trial_expires:
        if isinstance(trial_expires, str):
            trial_expires = datetime.fromisoformat(trial_expires.replace('Z', '+00:00'))
        now = datetime.now(timezone.utc)
        if trial_expires > now:
            days_left = (trial_expires - now).days
        else:
            days_left = 0
    
    return {
        "id": reg.get("id"),
        "razao_social": reg.get("razao_social"),
        "cnpj": reg.get("cnpj"),
        "status": reg.get("status"),
        "setup_fee": reg.get("setup_fee"),
        "monthly_value": reg.get("monthly_value"),
        "num_colaboradores": reg.get("num_colaboradores"),
        "trial_expires_at": reg.get("trial_expires_at"),
        "trial_days_left": days_left,
        "payment_due_date": reg.get("payment_due_date"),
        "pix_code": None,  # Would need to re-fetch from Asaas if needed
        "boleto_url": None
    }

def generate_contract_html(data: SelfRegistrationWithContract, contract_date: datetime) -> str:
    """Generate HTML contract content"""
    formatted_date = contract_date.strftime("%d de %B de %Y")
    
    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px;">
        <h1 style="text-align: center;">CONTRATO DE PRESTAÇÃO DE SERVIÇOS</h1>
        <h2 style="text-align: center; color: #666;">TELEMEDICINA E CONFORMIDADE NR-1</h2>
        <p style="text-align: center;">Vigência: 12 meses</p>
        
        <h3>CONTRATADA:</h3>
        <p>DR LINE TELEMEDICINA LTDA, pessoa jurídica de direito privado, inscrita no CNPJ sob nº 63.836.511/0001-68, 
        com sede em Rua Pedro Américo, 640, APT 237, Bloco B, Capão Raso, Curitiba/PR, CEP 81110-010, 
        neste ato representada por seus administradores Henderson Bazotti e Evandro Rogerio Roman.</p>
        
        <h3>CONTRATANTE:</h3>
        <p>{data.razao_social}, pessoa jurídica de direito privado, inscrita no CNPJ sob nº {data.cnpj}, 
        com sede em {data.cidade}/{data.uf}, neste ato representada por {data.responsavel_nome}, 
        CPF {data.responsavel_cpf}{', ocupando o cargo de ' + data.responsavel_cargo if data.responsavel_cargo else ''}.</p>
        
        <h3>CLÁUSULA PRIMEIRA - DO OBJETO</h3>
        <p>Prestação de serviços de telemedicina empresarial e plataforma de conformidade NR-1.</p>
        
        <h3>CLÁUSULA SEGUNDA - DO VALOR</h3>
        <p>Taxa de Setup: R$ {data.setup_fee:.2f} (pagamento único)</p>
        <p>Valor Mensal: R$ {data.monthly_value:.2f} ({data.num_colaboradores} colaboradores × R$ 39,90)</p>
        
        <h3>CLÁUSULA TERCEIRA - DO PRAZO</h3>
        <p>Vigência de 12 meses com renovação automática.</p>
        
        <p style="text-align: center; margin-top: 40px;">{data.cidade}, {formatted_date}</p>
        
        <div style="display: flex; justify-content: space-between; margin-top: 60px;">
            <div style="text-align: center; width: 45%;">
                <div style="border-top: 1px solid #000; padding-top: 10px;">DR LINE TELEMEDICINA LTDA</div>
                <p style="font-size: 12px; color: #666;">CONTRATADA</p>
            </div>
            <div style="text-align: center; width: 45%;">
                <div style="border-top: 1px solid #000; padding-top: 10px;">{data.razao_social}</div>
                <p style="font-size: 12px; color: #666;">CONTRATANTE</p>
            </div>
        </div>
        
        <p style="font-size: 10px; color: #999; text-align: center; margin-top: 40px;">
            Contrato aceito digitalmente em {contract_date.strftime("%d/%m/%Y às %H:%M")} UTC
        </p>
    </div>
    """
async def get_registration_status(registration_id: str):
    """Get status of a self-service registration"""
    reg = await db.self_registrations.find_one({"id": registration_id}, {"_id": 0})
    if not reg:
        raise HTTPException(status_code=404, detail="Cadastro não encontrado")
    
    return {
        "status": reg.get("status"),
        "payment_status": reg.get("payment_status"),
        "payment_due_date": reg.get("payment_due_date"),
        "employees_deadline": reg.get("employees_deadline"),
        "activation_date": reg.get("activation_date")
    }

@api_router.get("/admin/self-registrations")
async def list_self_registrations(
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """List all self-service registrations (Admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    query = {}
    if status:
        query["status"] = status
    
    registrations = await db.self_registrations.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return registrations

@api_router.post("/admin/self-registrations/{registration_id}/confirm-payment")
async def confirm_registration_payment(registration_id: str, current_user: dict = Depends(get_current_user)):
    """Manually confirm payment for a registration (Admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    reg = await db.self_registrations.find_one({"id": registration_id})
    if not reg:
        raise HTTPException(status_code=404, detail="Cadastro não encontrado")
    
    # Calculate deadlines
    now = datetime.now(timezone.utc)
    training_contact = now + timedelta(days=5)
    employees_deadline = now + timedelta(days=15)
    
    # Update registration
    await db.self_registrations.update_one(
        {"id": registration_id},
        {
            "$set": {
                "status": "payment_received",
                "payment_status": "CONFIRMED",
                "payment_received_at": now,
                "training_contact_date": training_contact,
                "employees_deadline": employees_deadline,
                "updated_at": now
            }
        }
    )
    
    # Create tenant and user account
    tenant_id = str(uuid.uuid4())
    user_id = str(uuid.uuid4())
    
    # Generate temporary password
    temp_password = generate_temp_password()
    hashed_pw = hash_password(temp_password)
    
    # Create tenant
    await db.tenants.insert_one({
        "id": tenant_id,
        "name": reg.get("razao_social"),
        "cnpj": reg.get("cnpj"),
        "email": reg.get("email"),
        "phone": reg.get("whatsapp"),
        "status": "pending_employees",
        "plan": "nr1_telemedicina" if not reg.get("apenas_nr1") else "nr1_only",
        "num_colaboradores": reg.get("num_colaboradores"),
        "monthly_value": reg.get("monthly_value"),
        "registration_id": registration_id,
        "created_at": now
    })
    
    # Create RH admin user
    await db.users.insert_one({
        "id": user_id,
        "email": reg.get("email"),
        "password": hashed_pw,
        "name": reg.get("responsavel_nome"),
        "role": "rh_admin",
        "tenant_id": tenant_id,
        "status": "active",
        "must_change_password": True,
        "created_at": now
    })
    
    # Update registration with tenant/user
    await db.self_registrations.update_one(
        {"id": registration_id},
        {"$set": {"tenant_id": tenant_id, "user_id": user_id}}
    )
    
    # Create notification
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "payment_confirmed",
        "title": "Pagamento Confirmado",
        "message": f"Pagamento de {reg.get('razao_social')} confirmado. Credenciais criadas.",
        "data": {"registration_id": registration_id, "tenant_id": tenant_id},
        "read": False,
        "created_at": now
    })
    
    # TODO: Send email with credentials
    logger.info(f"[MOCK EMAIL] Credentials for {reg.get('email')}: password={temp_password}")
    
    return {
        "message": "Pagamento confirmado! Conta criada.",
        "tenant_id": tenant_id,
        "temp_password": temp_password,  # In production, this would only be sent via email
        "training_contact_date": training_contact.isoformat(),
        "employees_deadline": employees_deadline.isoformat()
    }

@api_router.post("/admin/self-registrations/{registration_id}/block")
async def block_registration(registration_id: str, current_user: dict = Depends(get_current_user)):
    """Block a registration for non-payment"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    await db.self_registrations.update_one(
        {"id": registration_id},
        {"$set": {"status": "blocked", "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "Cadastro bloqueado"}

@api_router.post("/admin/self-registrations/{registration_id}/cancel")
async def cancel_registration(registration_id: str, current_user: dict = Depends(get_current_user)):
    """Cancel a registration"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    await db.self_registrations.update_one(
        {"id": registration_id},
        {"$set": {"status": "cancelled", "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "Cadastro cancelado"}

@api_router.get("/admin/notifications")
async def get_admin_notifications(current_user: dict = Depends(get_current_user)):
    """Get admin notifications"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    notifications = await db.notifications.find({}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return notifications

@api_router.post("/admin/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    """Mark notification as read"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    await db.notifications.update_one(
        {"id": notification_id},
        {"$set": {"read": True}}
    )
    
    return {"message": "Notificação marcada como lida"}

@api_router.post("/empresa/finalize-employees")
async def finalize_employee_registration(current_user: dict = Depends(get_current_user)):
    """RH finalizes employee registration, generates TXT file para NR-1 SOCIAL"""
    tenant_id = current_user.get("tenant_id")
    if not tenant_id:
        raise HTTPException(status_code=400, detail="Usuário não vinculado a empresa")
    
    # Get tenant
    tenant = await db.tenants.find_one({"id": tenant_id}, {"_id": 0})
    if not tenant:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Get all employees
    employees = await db.employees.find({"tenant_id": tenant_id, "status": "active"}, {"_id": 0}).to_list(10000)
    
    if len(employees) < 5:
        raise HTTPException(status_code=400, detail="Mínimo de 5 colaboradores necessários")
    
    # Generate TXT content
    txt_lines = [
        f"EMPRESA: {tenant.get('name')}",
        f"CNPJ: {tenant.get('cnpj')}",
        f"DATA GERACAO: {datetime.now(timezone.utc).strftime('%d/%m/%Y %H:%M')}",
        f"TOTAL COLABORADORES: {len(employees)}",
        "",
        "=" * 80,
        ""
    ]
    
    for i, emp in enumerate(employees, 1):
        txt_lines.append(f"COLABORADOR #{i}")
        txt_lines.append(f"Nome Completo: {emp.get('name', 'N/A')}")
        txt_lines.append(f"CPF: {emp.get('cpf', 'N/A')}")
        txt_lines.append(f"Telefone: {emp.get('phone', 'N/A')}")
        txt_lines.append(f"Email: {emp.get('email', 'N/A')}")
        txt_lines.append(f"CEP: {emp.get('cep', 'N/A')}")
        txt_lines.append(f"Cidade/Estado: {emp.get('city', 'N/A')} / {emp.get('state', 'N/A')}")
        txt_lines.append(f"Data Nascimento: {emp.get('birth_date', 'N/A')}")
        txt_lines.append("-" * 40)
        txt_lines.append("")
    
    txt_content = "\n".join(txt_lines)
    
    # Store TXT file info
    file_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    await db.employee_exports.insert_one({
        "id": file_id,
        "tenant_id": tenant_id,
        "filename": f"colaboradores_{tenant.get('cnpj')}_{now.strftime('%Y%m%d_%H%M%S')}.txt",
        "content": txt_content,
        "employee_count": len(employees),
        "created_at": now
    })
    
    # Update tenant status
    await db.tenants.update_one(
        {"id": tenant_id},
        {
            "$set": {
                "status": "pending_activation",
                "employees_finalized_at": now
            }
        }
    )
    
    # Update self registration if exists
    reg = await db.self_registrations.find_one({"tenant_id": tenant_id})
    if reg:
        await db.self_registrations.update_one(
            {"tenant_id": tenant_id},
            {
                "$set": {
                    "status": "pending_activation",
                    "employees_finalized_at": now,
                    "txt_generated_at": now,
                    "updated_at": now
                }
            }
        )
    
    # Create notification for admin
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "employees_finalized",
        "title": "Colaboradores Finalizados",
        "message": f"{tenant.get('name')} finalizou cadastro de {len(employees)} colaboradores. Liberar acesso em 10 dias úteis.",
        "data": {"tenant_id": tenant_id, "employee_count": len(employees), "file_id": file_id},
        "read": False,
        "created_at": now
    })
    
    return {
        "message": "Cadastro de colaboradores finalizado! Aguarde até 10 dias úteis para liberação do acesso médico.",
        "employee_count": len(employees),
        "file_id": file_id
    }

@api_router.get("/admin/employee-exports")
async def list_employee_exports(current_user: dict = Depends(get_current_user)):
    """List all employee export files (Admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    exports = await db.employee_exports.find({}, {"_id": 0, "content": 0}).sort("created_at", -1).to_list(100)
    
    # Add tenant info
    for exp in exports:
        tenant = await db.tenants.find_one({"id": exp.get("tenant_id")}, {"_id": 0, "name": 1, "cnpj": 1})
        if tenant:
            exp["tenant_name"] = tenant.get("name")
            exp["tenant_cnpj"] = tenant.get("cnpj")
    
    return exports

@api_router.get("/admin/employee-exports/{file_id}/download")
async def download_employee_export(file_id: str, current_user: dict = Depends(get_current_user)):
    """Download employee export TXT file"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    export = await db.employee_exports.find_one({"id": file_id}, {"_id": 0})
    if not export:
        raise HTTPException(status_code=404, detail="Arquivo não encontrado")
    
    from fastapi.responses import PlainTextResponse
    return PlainTextResponse(
        content=export.get("content", ""),
        media_type="text/plain",
        headers={"Content-Disposition": f'attachment; filename="{export.get("filename", "colaboradores.txt")}"'}
    )

@api_router.post("/admin/tenants/{tenant_id}/activate")
async def activate_tenant(tenant_id: str, current_user: dict = Depends(get_current_user)):
    """Activate tenant after NR-1 SOCIAL ativa medical access (Admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    tenant = await db.tenants.find_one({"id": tenant_id})
    if not tenant:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    now = datetime.now(timezone.utc)
    first_billing = now + timedelta(days=30)
    
    # Update tenant
    await db.tenants.update_one(
        {"id": tenant_id},
        {
            "$set": {
                "status": "active",
                "activation_date": now,
                "first_billing_date": first_billing
            }
        }
    )
    
    # Update self registration if exists
    await db.self_registrations.update_one(
        {"tenant_id": tenant_id},
        {
            "$set": {
                "status": "active",
                "activation_date": now,
                "first_billing_date": first_billing,
                "updated_at": now
            }
        }
    )
    
    # Create notification
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "tenant_activated",
        "title": "Empresa Ativada",
        "message": f"{tenant.get('name')} foi ativada. Primeira cobrança em {first_billing.strftime('%d/%m/%Y')}.",
        "data": {"tenant_id": tenant_id},
        "read": False,
        "created_at": now
    })
    
    return {
        "message": "Empresa ativada com sucesso!",
        "activation_date": now.isoformat(),
        "first_billing_date": first_billing.isoformat()
    }


# =============================================================================
# PORTAL DO COLABORADOR - FAMILY MEMBERS
# =============================================================================

class FamilyMemberRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    nome_completo: str
    cpf: str
    data_nascimento: str
    parentesco: str
    telefone: Optional[str] = None
    email: Optional[str] = None

@api_router.get("/colaborador/me")
async def get_colaborador_profile(current_user: dict = Depends(get_current_user)):
    """Get current employee profile"""
    # For employees, their user account IS their profile
    return {
        "id": current_user.get("id"),
        "name": current_user.get("name"),
        "email": current_user.get("email"),
        "role": current_user.get("role"),
        "tenant_id": current_user.get("tenant_id")
    }

@api_router.get("/colaborador/family-members")
async def get_family_members(current_user: dict = Depends(get_current_user)):
    """Get approved family members for current employee"""
    user_id = current_user.get("id")
    
    members = await db.family_members.find({
        "employee_user_id": user_id,
        "status": "active"
    }, {"_id": 0}).to_list(50)
    
    return members

@api_router.get("/colaborador/family-requests")
async def get_family_requests(current_user: dict = Depends(get_current_user)):
    """Get pending family member requests"""
    user_id = current_user.get("id")
    
    requests = await db.family_requests.find({
        "employee_user_id": user_id,
        "status": "pending"
    }, {"_id": 0}).to_list(50)
    
    return requests

@api_router.post("/colaborador/family-request")
async def create_family_request(data: FamilyMemberRequest, current_user: dict = Depends(get_current_user)):
    """Request to add a family member to the plan"""
    user_id = current_user.get("id")
    tenant_id = current_user.get("tenant_id")
    
    # Check if CPF already exists
    existing = await db.family_members.find_one({"cpf": data.cpf})
    if existing:
        raise HTTPException(status_code=400, detail="CPF já cadastrado no sistema")
    
    existing_request = await db.family_requests.find_one({
        "cpf": data.cpf,
        "status": "pending"
    })
    if existing_request:
        raise HTTPException(status_code=400, detail="Já existe uma solicitação pendente para este CPF")
    
    request_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    request_doc = {
        "id": request_id,
        "employee_user_id": user_id,
        "tenant_id": tenant_id,
        "nome_completo": data.nome_completo,
        "cpf": data.cpf,
        "data_nascimento": data.data_nascimento,
        "parentesco": data.parentesco,
        "telefone": data.telefone,
        "email": data.email,
        "status": "pending",
        "monthly_cost": 29.90,
        "created_at": now
    }
    
    await db.family_requests.insert_one(request_doc)
    
    # Notify RH
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "family_request",
        "title": "Nova Solicitação de Familiar",
        "message": f"{current_user.get('name')} solicitou inclusão de {data.nome_completo} ({data.parentesco}) no plano.",
        "data": {"request_id": request_id, "tenant_id": tenant_id},
        "tenant_id": tenant_id,
        "read": False,
        "created_at": now
    })
    
    return {"message": "Solicitação enviada com sucesso", "request_id": request_id}

@api_router.delete("/colaborador/family-request/{request_id}")
async def cancel_family_request(request_id: str, current_user: dict = Depends(get_current_user)):
    """Cancel a pending family member request"""
    user_id = current_user.get("id")
    
    result = await db.family_requests.delete_one({
        "id": request_id,
        "employee_user_id": user_id,
        "status": "pending"
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    return {"message": "Solicitação cancelada"}

@api_router.get("/rh/family-requests")
async def list_family_requests_rh(current_user: dict = Depends(get_current_user)):
    """List all pending family requests for RH approval"""
    if current_user.get("role") not in ["rh_admin", "company_admin", "admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    tenant_id = current_user.get("tenant_id")
    
    query = {"status": "pending"}
    if tenant_id:
        query["tenant_id"] = tenant_id
    
    requests = await db.family_requests.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Add employee info
    for req in requests:
        user = await db.users.find_one({"id": req.get("employee_user_id")}, {"_id": 0, "name": 1, "email": 1})
        if user:
            req["employee_name"] = user.get("name")
            req["employee_email"] = user.get("email")
    
    return requests

@api_router.post("/rh/family-requests/{request_id}/approve")
async def approve_family_request(request_id: str, current_user: dict = Depends(get_current_user)):
    """Approve a family member request"""
    if current_user.get("role") not in ["rh_admin", "company_admin", "admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    request = await db.family_requests.find_one({"id": request_id}, {"_id": 0})
    if not request:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if request.get("status") != "pending":
        raise HTTPException(status_code=400, detail="Solicitação já processada")
    
    now = datetime.now(timezone.utc)
    
    # Create family member
    member_id = str(uuid.uuid4())
    member_doc = {
        "id": member_id,
        "employee_user_id": request.get("employee_user_id"),
        "tenant_id": request.get("tenant_id"),
        "nome_completo": request.get("nome_completo"),
        "cpf": request.get("cpf"),
        "data_nascimento": request.get("data_nascimento"),
        "parentesco": request.get("parentesco"),
        "telefone": request.get("telefone"),
        "email": request.get("email"),
        "status": "active",
        "monthly_cost": request.get("monthly_cost", 29.90),
        "approved_by": current_user.get("id"),
        "approved_at": now,
        "created_at": now
    }
    
    await db.family_members.insert_one(member_doc)
    
    # Update request status
    await db.family_requests.update_one(
        {"id": request_id},
        {"$set": {"status": "approved", "processed_at": now, "processed_by": current_user.get("id")}}
    )
    
    return {"message": "Familiar aprovado com sucesso", "member_id": member_id}

@api_router.post("/rh/family-requests/{request_id}/reject")
async def reject_family_request(request_id: str, current_user: dict = Depends(get_current_user)):
    """Reject a family member request"""
    if current_user.get("role") not in ["rh_admin", "company_admin", "admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    result = await db.family_requests.update_one(
        {"id": request_id, "status": "pending"},
        {"$set": {"status": "rejected", "processed_at": datetime.now(timezone.utc), "processed_by": current_user.get("id")}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    return {"message": "Solicitação rejeitada"}


# ===== MÓDULO ASAAS - INTEGRAÇÃO DE PAGAMENTOS =====

class AsaasConfig(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    api_key: str
    environment: str = "sandbox"  # sandbox ou production
    webhook_token: str = Field(default_factory=lambda: str(uuid.uuid4()))
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AsaasConfigCreate(BaseModel):
    api_key: str
    environment: str = "sandbox"

class AsaasConfigResponse(BaseModel):
    id: str
    environment: str
    webhook_token: str
    is_active: bool
    has_api_key: bool
    created_at: str
    updated_at: str

async def get_asaas_config():
    """Busca configuração do Asaas"""
    config = await db.asaas_config.find_one({"is_active": True}, {"_id": 0})
    return config

async def create_asaas_customer(empresa: dict, config: dict) -> Optional[str]:
    """Cria cliente no Asaas"""
    import httpx
    
    if not config or not config.get("api_key"):
        return None
    
    base_url = "https://sandbox.asaas.com/api/v3" if config["environment"] == "sandbox" else "https://api.asaas.com/v3"
    
    # Preparar dados do cliente
    customer_data = {
        "name": empresa.get("name"),
        "cpfCnpj": empresa.get("cnpj", "").replace(".", "").replace("/", "").replace("-", ""),
        "email": empresa.get("finance_email") or f"financeiro@{empresa.get('name', 'empresa').lower().replace(' ', '')}.com",
        "externalReference": empresa.get("id")
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{base_url}/customers",
                json=customer_data,
                headers={
                    "access_token": config["api_key"],
                    "Content-Type": "application/json"
                },
                timeout=30.0
            )
            
            if response.status_code in [200, 201]:
                result = response.json()
                return result.get("id")
            else:
                logger.error(f"Asaas customer creation failed: {response.status_code} - {response.text}")
                return None
    except Exception as e:
        logger.error(f"Asaas customer creation error: {str(e)}")
        return None

async def create_asaas_charge(payment: dict, customer_id: str, config: dict) -> Optional[dict]:
    """Cria cobrança no Asaas"""
    import httpx
    
    if not config or not config.get("api_key") or not customer_id:
        return None
    
    base_url = "https://sandbox.asaas.com/api/v3" if config["environment"] == "sandbox" else "https://api.asaas.com/v3"
    
    # Preparar dados da cobrança
    due_date = payment.get("due_date", "")
    if isinstance(due_date, str):
        due_date_str = due_date[:10]
    else:
        due_date_str = due_date.strftime("%Y-%m-%d")
    
    charge_data = {
        "customer": customer_id,
        "billingType": "UNDEFINED",  # Permite PIX, boleto e cartão
        "value": payment.get("amount", 299.00),
        "dueDate": due_date_str,
        "description": f"Assinatura NR-1 - {payment.get('reference_month', '')}",
        "externalReference": payment.get("id")
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{base_url}/payments",
                json=charge_data,
                headers={
                    "access_token": config["api_key"],
                    "Content-Type": "application/json"
                },
                timeout=30.0
            )
            
            if response.status_code in [200, 201]:
                result = response.json()
                
                # Buscar QR Code PIX se disponível
                pix_qr = None
                if result.get("id"):
                    try:
                        pix_response = await client.get(
                            f"{base_url}/payments/{result['id']}/pixQrCode",
                            headers={"access_token": config["api_key"]},
                            timeout=30.0
                        )
                        if pix_response.status_code == 200:
                            pix_data = pix_response.json()
                            pix_qr = pix_data.get("encodedImage")
                    except:
                        pass
                
                return {
                    "charge_id": result.get("id"),
                    "invoice_url": result.get("invoiceUrl"),
                    "bank_slip_url": result.get("bankSlipUrl"),
                    "pix_qr_code": pix_qr,
                    "status": result.get("status")
                }
            else:
                logger.error(f"Asaas charge creation failed: {response.status_code} - {response.text}")
                return None
    except Exception as e:
        logger.error(f"Asaas charge creation error: {str(e)}")
        return None

@api_router.get("/asaas/config")
async def get_asaas_config_endpoint(current_user: dict = Depends(get_current_user)):
    """Buscar configuração do Asaas (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    config = await db.asaas_config.find_one({"is_active": True}, {"_id": 0})
    
    if not config:
        return {"configured": False}
    
    return {
        "configured": True,
        "id": config.get("id"),
        "environment": config.get("environment"),
        "webhook_token": config.get("webhook_token"),
        "is_active": config.get("is_active"),
        "has_api_key": bool(config.get("api_key")),
        "created_at": config.get("created_at"),
        "updated_at": config.get("updated_at")
    }

@api_router.post("/asaas/config")
async def save_asaas_config(config_data: AsaasConfigCreate, current_user: dict = Depends(get_current_user)):
    """Salvar configuração do Asaas (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Desativar configuração anterior
    await db.asaas_config.update_many({}, {"$set": {"is_active": False}})
    
    # Criar nova configuração
    config = AsaasConfig(
        api_key=config_data.api_key,
        environment=config_data.environment
    )
    
    config_dict = config.model_dump()
    config_dict["created_at"] = config_dict["created_at"].isoformat()
    config_dict["updated_at"] = config_dict["updated_at"].isoformat()
    
    await db.asaas_config.insert_one(config_dict)
    
    return {
        "message": "Configuração salva com sucesso",
        "webhook_token": config.webhook_token,
        "environment": config.environment
    }

@api_router.delete("/asaas/config")
async def delete_asaas_config(current_user: dict = Depends(get_current_user)):
    """Desativar integração Asaas (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    await db.asaas_config.update_many({}, {"$set": {"is_active": False}})
    
    return {"message": "Integração Asaas desativada"}

@api_router.post("/asaas/generate-charge/{payment_id}")
async def generate_asaas_charge(payment_id: str, current_user: dict = Depends(get_current_user)):
    """Gerar cobrança no Asaas para um pagamento existente"""
    if current_user["role"] not in ["admin", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    # Verificar configuração Asaas
    config = await get_asaas_config()
    if not config:
        raise HTTPException(status_code=400, detail="Asaas não configurado. Configure nas opções do sistema.")
    
    # Buscar pagamento
    payment = await db.payment_records.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Pagamento não encontrado")
    
    if payment.get("external_charge_id"):
        raise HTTPException(status_code=400, detail="Cobrança já gerada para este pagamento")
    
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": payment["company_id"]}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Verificar/criar cliente Asaas
    customer_id = empresa.get("asaas_customer_id")
    if not customer_id:
        customer_id = await create_asaas_customer(empresa, config)
        if customer_id:
            await db.empresas.update_one(
                {"id": empresa["id"]},
                {"$set": {"asaas_customer_id": customer_id}}
            )
        else:
            raise HTTPException(status_code=500, detail="Erro ao criar cliente no Asaas")
    
    # Criar cobrança
    charge_result = await create_asaas_charge(payment, customer_id, config)
    if not charge_result:
        raise HTTPException(status_code=500, detail="Erro ao criar cobrança no Asaas")
    
    # Atualizar pagamento com dados do Asaas
    update_data = {
        "external_provider": "asaas",
        "external_charge_id": charge_result["charge_id"],
        "invoice_url": charge_result["invoice_url"],
        "boleto_url": charge_result["bank_slip_url"],
        "pix_qr_code": charge_result["pix_qr_code"]
    }
    await db.payment_records.update_one({"id": payment_id}, {"$set": update_data})
    
    # Log evento
    await create_billing_event(
        payment["company_id"],
        "asaas_charge_created",
        f"Cobrança Asaas gerada: {charge_result['charge_id']}",
        current_user["id"]
    )
    
    return {
        "message": "Cobrança gerada com sucesso",
        "charge_id": charge_result["charge_id"],
        "invoice_url": charge_result["invoice_url"],
        "boleto_url": charge_result["bank_slip_url"],
        "has_pix": bool(charge_result["pix_qr_code"])
    }

@api_router.post("/webhooks/asaas/{webhook_token}")
async def asaas_webhook(webhook_token: str, payload: dict):
    """Webhook para receber notificações do Asaas"""
    # Validar token
    config = await db.asaas_config.find_one({"webhook_token": webhook_token, "is_active": True}, {"_id": 0})
    if not config:
        raise HTTPException(status_code=403, detail="Invalid webhook token")
    
    event_type = payload.get("event")
    payment_data = payload.get("payment", {})
    
    logger.info(f"Asaas webhook received: {event_type}")
    
    if event_type == "PAYMENT_CONFIRMED" or event_type == "PAYMENT_RECEIVED":
        external_id = payment_data.get("externalReference")
        asaas_payment_id = payment_data.get("id")
        
        # Check if this is a self-registration payment
        self_reg = None
        if external_id:
            self_reg = await db.self_registrations.find_one({"id": external_id}, {"_id": 0})
        
        if self_reg and self_reg.get("status") == "pending_payment":
            # Process self-registration payment confirmation
            now = datetime.now(timezone.utc)
            training_contact = now + timedelta(days=5)
            employees_deadline = now + timedelta(days=15)
            
            # Generate temp password and create account
            tenant_id = str(uuid.uuid4())
            user_id = str(uuid.uuid4())
            temp_password = generate_temp_password()
            hashed_pw = hash_password(temp_password)
            
            # Create tenant
            await db.tenants.insert_one({
                "id": tenant_id,
                "name": self_reg.get("razao_social"),
                "cnpj": self_reg.get("cnpj"),
                "email": self_reg.get("email"),
                "phone": self_reg.get("whatsapp"),
                "status": "pending_employees",
                "plan": "nr1_telemedicina" if not self_reg.get("apenas_nr1") else "nr1_only",
                "num_colaboradores": self_reg.get("num_colaboradores"),
                "monthly_value": self_reg.get("monthly_value"),
                "registration_id": external_id,
                "created_at": now
            })
            
            # Create RH admin user
            await db.users.insert_one({
                "id": user_id,
                "email": self_reg.get("email"),
                "password": hashed_pw,
                "name": self_reg.get("responsavel_nome"),
                "role": "rh_admin",
                "tenant_id": tenant_id,
                "status": "active",
                "must_change_password": True,
                "created_at": now
            })
            
            # Update self registration
            await db.self_registrations.update_one(
                {"id": external_id},
                {
                    "$set": {
                        "status": "payment_received",
                        "payment_status": "CONFIRMED",
                        "payment_received_at": now,
                        "training_contact_date": training_contact,
                        "employees_deadline": employees_deadline,
                        "tenant_id": tenant_id,
                        "user_id": user_id,
                        "updated_at": now
                    }
                }
            )
            
            # Create notification
            await db.notifications.insert_one({
                "id": str(uuid.uuid4()),
                "type": "payment_confirmed_auto",
                "title": "Pagamento Confirmado (Automático)",
                "message": f"{self_reg.get('razao_social')} - Pagamento setup confirmado via Asaas. Conta criada automaticamente.",
                "data": {"registration_id": external_id, "tenant_id": tenant_id, "temp_password": temp_password},
                "read": False,
                "created_at": now
            })
            
            logger.info(f"Self-registration {external_id} payment confirmed via webhook. Tenant created: {tenant_id}")
            return {"status": "received", "action": "self_registration_activated"}
        
        # Existing payment_records logic
        payment = None
        if external_id:
            payment = await db.payment_records.find_one({"id": external_id}, {"_id": 0})
        if not payment and asaas_payment_id:
            payment = await db.payment_records.find_one({"external_charge_id": asaas_payment_id}, {"_id": 0})
        
        if payment and payment["status"] != "paid":
            # Marcar como pago
            update_data = {
                "status": "paid",
                "paid_at": datetime.now(timezone.utc).isoformat(),
                "payment_method": f"asaas_{payment_data.get('billingType', 'unknown').lower()}"
            }
            await db.payment_records.update_one({"id": payment["id"]}, {"$set": update_data})
            
            # Atualizar status da assinatura
            await db.subscriptions.update_one(
                {"company_id": payment["company_id"]},
                {"$set": {"status": "active"}}
            )
            
            # Criar evento
            await create_billing_event(
                payment["company_id"],
                "payment_confirmed",
                f"Pagamento confirmado via Asaas ({payment_data.get('billingType', 'N/A')})"
            )
            
            # Gerar comissões
            await generate_commissions_for_payment(payment["id"], payment["company_id"])
            
            logger.info(f"Payment {payment['id']} confirmed via Asaas webhook")
    
    elif event_type == "PAYMENT_OVERDUE":
        external_id = payment_data.get("externalReference")
        asaas_payment_id = payment_data.get("id")
        
        payment = None
        if external_id:
            payment = await db.payment_records.find_one({"id": external_id}, {"_id": 0})
        if not payment and asaas_payment_id:
            payment = await db.payment_records.find_one({"external_charge_id": asaas_payment_id}, {"_id": 0})
        
        if payment:
            await db.payment_records.update_one({"id": payment["id"]}, {"$set": {"status": "overdue"}})
            await db.subscriptions.update_one(
                {"company_id": payment["company_id"]},
                {"$set": {"status": "overdue"}}
            )
            await create_billing_event(
                payment["company_id"],
                "overdue_warning",
                "Pagamento em atraso (notificação Asaas)"
            )
    
    return {"status": "received"}

@api_router.get("/asaas/payment-details/{payment_id}")
async def get_asaas_payment_details(payment_id: str, current_user: dict = Depends(get_current_user)):
    """Buscar detalhes de pagamento Asaas"""
    payment = await db.payment_records.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Pagamento não encontrado")
    
    return {
        "has_asaas": bool(payment.get("external_charge_id")),
        "invoice_url": payment.get("invoice_url"),
        "boleto_url": payment.get("boleto_url"),
        "pix_qr_code": payment.get("pix_qr_code"),
        "external_provider": payment.get("external_provider"),
        "external_charge_id": payment.get("external_charge_id")
    }

# ===== ENDPOINT PARA PDF DE EXEMPLO DA DEMO =====

@api_router.get("/demo/pdf-exemplo")
async def gerar_pdf_exemplo_demo():
    """Gera um PDF de exemplo para download na demo publica"""
    from reportlab.lib.colors import HexColor
    
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    y = height - 0.75*inch
    
    # ===== PAGINA 1: CAPA E RESUMO =====
    
    # Header com fundo
    p.setFillColor(HexColor('#1e293b'))
    p.rect(0, height - 1.5*inch, width, 1.5*inch, fill=True, stroke=False)
    
    p.setFillColor(HexColor('#ffffff'))
    p.setFont("Helvetica-Bold", 22)
    p.drawString(0.75*inch, height - 0.9*inch, "RELATORIO DE AVALIACAO NR-1 PSICOSSOCIAL")
    
    p.setFont("Helvetica", 11)
    p.setFillColor(HexColor('#94a3b8'))
    p.drawString(0.75*inch, height - 1.2*inch, "Documento de evidencia gerado automaticamente pela plataforma")
    
    y = height - 2*inch
    
    # Dados da empresa
    p.setFillColor(HexColor('#1e293b'))
    p.setFont("Helvetica-Bold", 14)
    p.drawString(0.75*inch, y, "DADOS DA EMPRESA")
    y -= 0.35*inch
    
    p.setFont("Helvetica", 11)
    p.setFillColor(HexColor('#475569'))
    dados_empresa = [
        ("Razao Social:", "Empresa Demonstracao Ltda"),
        ("CNPJ:", "00.000.000/0001-00"),
        ("Cidade/UF:", "Sao Paulo / SP"),
        ("Colaboradores:", "127 funcionarios"),
        ("Periodo da Avaliacao:", "01/01/2025 a 20/01/2025"),
        ("Responsavel RH:", "Maria Silva")
    ]
    for label, valor in dados_empresa:
        p.drawString(0.75*inch, y, f"{label} {valor}")
        y -= 0.25*inch
    
    y -= 0.3*inch
    
    # Box de resultado
    p.setFillColor(HexColor('#fef3c7'))
    p.roundRect(0.5*inch, y - 1.2*inch, width - 1*inch, 1.3*inch, 10, fill=True, stroke=False)
    
    p.setFillColor(HexColor('#92400e'))
    p.setFont("Helvetica-Bold", 14)
    p.drawString(0.75*inch, y - 0.35*inch, "RESULTADO CONSOLIDADO DA AVALIACAO")
    
    p.setFont("Helvetica-Bold", 28)
    p.drawString(0.75*inch, y - 0.85*inch, "RISCO MEDIO")
    
    p.setFont("Helvetica", 11)
    p.setFillColor(HexColor('#78350f'))
    p.drawString(3.5*inch, y - 0.6*inch, "Score Medio: 42%")
    p.drawString(3.5*inch, y - 0.85*inch, "Respostas Validas: 89 (70.1% de adesao)")
    
    y -= 1.7*inch
    
    # Resultado por setor
    p.setFillColor(HexColor('#1e293b'))
    p.setFont("Helvetica-Bold", 14)
    p.drawString(0.75*inch, y, "RESULTADO POR SETOR")
    y -= 0.35*inch
    
    # Cabecalho da tabela
    p.setFont("Helvetica-Bold", 10)
    p.setFillColor(HexColor('#64748b'))
    p.drawString(0.75*inch, y, "Setor")
    p.drawString(3*inch, y, "Respostas")
    p.drawString(4.2*inch, y, "Score")
    p.drawString(5.2*inch, y, "Classificacao")
    y -= 0.15*inch
    p.setStrokeColor(HexColor('#e2e8f0'))
    p.line(0.75*inch, y, width - 0.75*inch, y)
    y -= 0.3*inch
    
    p.setFont("Helvetica", 10)
    setores = [
        ("Operacional", "41/65", "58%", "ALTO", HexColor('#dc2626')),
        ("Comercial", "20/30", "45%", "MEDIO", HexColor('#ca8a04')),
        ("Administrativo", "28/32", "28%", "BAIXO", HexColor('#16a34a'))
    ]
    for setor, resp, score, classif, cor in setores:
        p.setFillColor(HexColor('#334155'))
        p.drawString(0.75*inch, y, setor)
        p.drawString(3*inch, y, resp)
        p.drawString(4.2*inch, y, score)
        p.setFillColor(cor)
        p.setFont("Helvetica-Bold", 10)
        p.drawString(5.2*inch, y, classif)
        p.setFont("Helvetica", 10)
        y -= 0.3*inch
    
    y -= 0.3*inch
    
    # Resultado por cargo
    p.setFillColor(HexColor('#1e293b'))
    p.setFont("Helvetica-Bold", 14)
    p.drawString(0.75*inch, y, "RESULTADO POR CARGO")
    y -= 0.35*inch
    
    p.setFont("Helvetica-Bold", 10)
    p.setFillColor(HexColor('#64748b'))
    p.drawString(0.75*inch, y, "Cargo")
    p.drawString(3*inch, y, "Respostas")
    p.drawString(4.2*inch, y, "Score")
    p.drawString(5.2*inch, y, "Classificacao")
    y -= 0.15*inch
    p.line(0.75*inch, y, width - 0.75*inch, y)
    y -= 0.3*inch
    
    p.setFont("Helvetica", 10)
    cargos = [
        ("Operador", "31/52", "61%", "ALTO", HexColor('#dc2626')),
        ("Supervisor", "20/30", "44%", "MEDIO", HexColor('#ca8a04')),
        ("Analista", "38/45", "25%", "BAIXO", HexColor('#16a34a'))
    ]
    for cargo, resp, score, classif, cor in cargos:
        p.setFillColor(HexColor('#334155'))
        p.drawString(0.75*inch, y, cargo)
        p.drawString(3*inch, y, resp)
        p.drawString(4.2*inch, y, score)
        p.setFillColor(cor)
        p.setFont("Helvetica-Bold", 10)
        p.drawString(5.2*inch, y, classif)
        p.setFont("Helvetica", 10)
        y -= 0.3*inch
    
    # Rodape pagina 1
    p.setFillColor(HexColor('#94a3b8'))
    p.setFont("Helvetica-Oblique", 8)
    p.drawString(0.75*inch, 0.5*inch, "Pagina 1 de 2 - Documento gerado em 15/01/2025 14:32 - CONTABILIDADE OFICIAL NR-1")
    
    # ===== PAGINA 2: PLANO DE ACAO =====
    p.showPage()
    y = height - 0.75*inch
    
    # Header
    p.setFillColor(HexColor('#1e293b'))
    p.rect(0, height - 1*inch, width, 1*inch, fill=True, stroke=False)
    
    p.setFillColor(HexColor('#ffffff'))
    p.setFont("Helvetica-Bold", 18)
    p.drawString(0.75*inch, height - 0.65*inch, "PLANO DE ACAO RECOMENDADO")
    
    y = height - 1.5*inch
    
    # Plano geral
    p.setFillColor(HexColor('#fef3c7'))
    p.roundRect(0.5*inch, y - 2.5*inch, width - 1*inch, 2.6*inch, 10, fill=True, stroke=False)
    
    p.setFillColor(HexColor('#92400e'))
    p.setFont("Helvetica-Bold", 12)
    p.drawString(0.75*inch, y - 0.35*inch, "ACOES PARA RISCO MEDIO (Empresa Geral)")
    
    p.setFont("Helvetica", 10)
    p.setFillColor(HexColor('#78350f'))
    acoes_medio = [
        "1. Revisar distribuicao de carga de trabalho e prazos",
        "2. Implementar programa de feedback estruturado",
        "3. Avaliar necessidade de flexibilizacao de horarios",
        "4. Criar espacos de escuta ativa com a lideranca",
        "5. Realizar treinamento sobre gestao de estresse para gestores",
        "6. Estabelecer politica clara de horas extras"
    ]
    y_acao = y - 0.65*inch
    for acao in acoes_medio:
        p.drawString(0.85*inch, y_acao, acao)
        y_acao -= 0.28*inch
    
    y = y - 3*inch
    
    # Plano para setor critico
    p.setFillColor(HexColor('#fef2f2'))
    p.roundRect(0.5*inch, y - 2.8*inch, width - 1*inch, 2.9*inch, 10, fill=True, stroke=False)
    
    p.setFillColor(HexColor('#991b1b'))
    p.setFont("Helvetica-Bold", 12)
    p.drawString(0.75*inch, y - 0.35*inch, "ACOES URGENTES - SETOR OPERACIONAL (Risco Alto)")
    
    p.setFont("Helvetica", 10)
    p.setFillColor(HexColor('#7f1d1d'))
    acoes_alto = [
        "1. Realizar diagnostico aprofundado com especialista em saude ocupacional",
        "2. Implementar programa de apoio psicologico aos colaboradores",
        "3. Revisar urgentemente estrutura de trabalho e metas",
        "4. Treinar lideranca em gestao humanizada e saude mental",
        "5. Criar comite de saude mental com reunioes quinzenais",
        "6. Contratar consultoria especializada em clima organizacional",
        "7. Prazo para nova avaliacao: 30 dias"
    ]
    y_acao = y - 0.65*inch
    for acao in acoes_alto:
        p.drawString(0.85*inch, y_acao, acao)
        y_acao -= 0.28*inch
    
    y = y - 3.3*inch
    
    # Informacoes de conformidade
    p.setFillColor(HexColor('#f0fdf4'))
    p.roundRect(0.5*inch, y - 1.2*inch, width - 1*inch, 1.3*inch, 10, fill=True, stroke=False)
    
    p.setFillColor(HexColor('#166534'))
    p.setFont("Helvetica-Bold", 11)
    p.drawString(0.75*inch, y - 0.35*inch, "CONFORMIDADE E VALIDADE")
    
    p.setFont("Helvetica", 9)
    p.setFillColor(HexColor('#15803d'))
    p.drawString(0.75*inch, y - 0.6*inch, "Este documento atende aos requisitos da NR-1 atualizada para gestao de riscos psicossociais.")
    p.drawString(0.75*inch, y - 0.8*inch, "Dados coletados de forma anonima em conformidade com a LGPD.")
    p.drawString(0.75*inch, y - 1*inch, "Recomenda-se nova avaliacao em 90 dias ou conforme plano de acao.")
    
    # Rodape pagina 2
    p.setFillColor(HexColor('#94a3b8'))
    p.setFont("Helvetica-Oblique", 8)
    p.drawString(0.75*inch, 0.5*inch, "Pagina 2 de 2 - Documento gerado em 15/01/2025 14:32 - CONTABILIDADE OFICIAL NR-1")
    p.drawString(0.75*inch, 0.3*inch, "Este e um documento de exemplo para demonstracao da plataforma.")
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=Relatorio_NR1_Exemplo.pdf"}
    )

# ============ TAREFA 5: OWNERSHIP, 30 DIAS, BLOQUEIOS, COMISSÃO ============
# >>> ENDPOINTS MOVIDOS PARA /app/backend/routes/ownership.py <<<
# Os endpoints abaixo foram migrados para o router modular.
# Mantidos aqui apenas como backup (com prefixo _legacy).

# === OWNERSHIP STATUS VALUES ===
# pending  - Lead cadastrado mas LGPD não aceito (ownership não iniciado)
# active   - LGPD aceito, ownership ativo dentro dos 30 dias
# expired  - 30 dias passaram sem conversão, ownership perdido
# converted - Lead converteu em cliente pagante (ownership permanente)

class OwnershipReassignRequest(BaseModel):
    """Modelo para reatribuição de ownership"""
    new_rep_owner_id: Optional[str] = None
    new_accounting_owner_id: Optional[str] = None
    reason: str  # Motivo da reatribuição (obrigatório para auditoria)

@api_router.get("/ownership_legacy/check/{entity_type}/{entity_id}")
async def check_ownership_status_legacy(
    entity_type: str, 
    entity_id: str, 
    current_user: dict = Depends(get_current_user)
):
    """Verifica status de ownership de um lead/empresa"""
    now = datetime.now(timezone.utc)
    
    # Buscar entidade
    if entity_type == "empresa":
        entity = await db.empresas.find_one({"id": entity_id}, {"_id": 0})
    elif entity_type == "lead_empresa":
        entity = await db.leads_empresa.find_one({"id": entity_id}, {"_id": 0})
    elif entity_type == "lead_contabilidade":
        entity = await db.leads_contabilidade.find_one({"id": entity_id}, {"_id": 0})
    elif entity_type == "lead_representante":
        entity = await db.leads_representante.find_one({"id": entity_id}, {"_id": 0})
    else:
        raise HTTPException(status_code=400, detail="Tipo de entidade inválido")
    
    if not entity:
        raise HTTPException(status_code=404, detail="Entidade não encontrada")
    
    # Calcular status de ownership
    ownership_status = entity.get("ownership_status", "pending")
    expires_at = entity.get("ownership_expires_at")
    
    is_expired = False
    days_remaining = None
    
    if expires_at:
        expires_datetime = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
        if now > expires_datetime and ownership_status == "active":
            is_expired = True
            days_remaining = 0
        else:
            days_remaining = max(0, (expires_datetime - now).days)
    
    return {
        "entity_id": entity_id,
        "entity_type": entity_type,
        "ownership_status": "expired" if is_expired else ownership_status,
        "rep_owner_id": entity.get("rep_owner_id"),
        "accounting_owner_id": entity.get("accounting_owner_id"),
        "ownership_expires_at": expires_at,
        "days_remaining": days_remaining,
        "is_expired": is_expired,
        "lgpd_consent": entity.get("lgpd_consent", False),
        "lgpd_consent_at": entity.get("lgpd_consent_at")
    }

@api_router.post("/ownership_legacy/expire-check")
async def run_ownership_expiration_check(current_user: dict = Depends(get_current_user)):
    """Executa verificação de expiração de ownership (Admin only)
    - Marca leads com ownership expirado
    - Pode ser executado manualmente ou via cron job simulado
    """
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    now_str = now.isoformat()
    
    results = {
        "leads_empresa_expired": 0,
        "leads_contabilidade_expired": 0,
        "leads_representante_expired": 0,
        "empresas_expired": 0,
        "total_expired": 0
    }
    
    # Query para leads/empresas com ownership ativo mas expirado
    expiration_query = {
        "ownership_status": "active",
        "ownership_expires_at": {"$lt": now_str}
    }
    
    # Atualizar leads_empresa
    result = await db.leads_empresa.update_many(
        expiration_query,
        {"$set": {"ownership_status": "expired"}}
    )
    results["leads_empresa_expired"] = result.modified_count
    
    # Atualizar leads_contabilidade
    result = await db.leads_contabilidade.update_many(
        expiration_query,
        {"$set": {"ownership_status": "expired"}}
    )
    results["leads_contabilidade_expired"] = result.modified_count
    
    # Atualizar leads_representante
    result = await db.leads_representante.update_many(
        expiration_query,
        {"$set": {"ownership_status": "expired"}}
    )
    results["leads_representante_expired"] = result.modified_count
    
    # Atualizar empresas (sem assinatura ativa)
    # Não expiramos empresas que já são clientes pagantes (converted)
    result = await db.empresas.update_many(
        expiration_query,
        {"$set": {"ownership_status": "expired"}}
    )
    results["empresas_expired"] = result.modified_count
    
    results["total_expired"] = (
        results["leads_empresa_expired"] + 
        results["leads_contabilidade_expired"] + 
        results["leads_representante_expired"] + 
        results["empresas_expired"]
    )
    
    # Log de evento
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "ownership_expiration_check",
        "message": f"Verificação de expiração executada. {results['total_expired']} registros expirados.",
        "details": results,
        "created_at": now.isoformat()
    })
    
    return {
        "message": "Verificação de expiração concluída",
        "results": results,
        "executed_at": now.isoformat()
    }

@api_router.get("/ownership_legacy/expiring-soon")
async def get_expiring_ownership(
    days: int = 7,
    current_user: dict = Depends(get_current_user)
):
    """Lista leads/empresas com ownership expirando em X dias (Admin/Parceiros)"""
    now = datetime.now(timezone.utc)
    future_date = (now + timedelta(days=days)).isoformat()
    now_str = now.isoformat()
    
    # Filtrar baseado no role do usuário
    user_id = current_user["id"]
    role = current_user["role"]
    
    expiring_query = {
        "ownership_status": "active",
        "ownership_expires_at": {"$gte": now_str, "$lte": future_date}
    }
    
    # Se não for admin, filtrar apenas leads do próprio usuário
    if role == "contabilidade":
        cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
        if cont:
            expiring_query["accounting_owner_id"] = cont["id"]
    elif role == "representante":
        rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
        if rep:
            expiring_query["rep_owner_id"] = rep["id"]
    elif role != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    results = []
    
    # Buscar em todas as collections
    leads_empresa = await db.leads_empresa.find(expiring_query, {"_id": 0}).to_list(1000)
    for lead in leads_empresa:
        lead["entity_type"] = "lead_empresa"
        results.append(lead)
    
    leads_contabilidade = await db.leads_contabilidade.find(expiring_query, {"_id": 0}).to_list(1000)
    for lead in leads_contabilidade:
        lead["entity_type"] = "lead_contabilidade"
        results.append(lead)
    
    leads_representante = await db.leads_representante.find(expiring_query, {"_id": 0}).to_list(1000)
    for lead in leads_representante:
        lead["entity_type"] = "lead_representante"
        results.append(lead)
    
    empresas = await db.empresas.find(expiring_query, {"_id": 0}).to_list(1000)
    for emp in empresas:
        emp["entity_type"] = "empresa"
        results.append(emp)
    
    # Calcular dias restantes para cada item
    for item in results:
        expires = item.get("ownership_expires_at")
        if expires:
            expires_dt = datetime.fromisoformat(expires.replace("Z", "+00:00"))
            item["days_remaining"] = max(0, (expires_dt - now).days)
    
    # Ordenar por dias restantes (mais urgentes primeiro)
    results.sort(key=lambda x: x.get("days_remaining", 999))
    
    return {
        "expiring_within_days": days,
        "count": len(results),
        "items": results
    }

@api_router.post("/ownership_legacy/reassign/{entity_type}/{entity_id}")
async def reassign_ownership(
    entity_type: str,
    entity_id: str,
    request: OwnershipReassignRequest,
    current_user: dict = Depends(get_current_user)
):
    """Reatribui ownership de um lead/empresa (Admin only)
    - Apenas admin pode reatribuir
    - Não pode reatribuir leads que já são clientes pagantes (status = converted)
    - Log de auditoria é criado
    """
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas admin pode reatribuir ownership")
    
    # Buscar entidade
    if entity_type == "empresa":
        collection = db.empresas
    elif entity_type == "lead_empresa":
        collection = db.leads_empresa
    elif entity_type == "lead_contabilidade":
        collection = db.leads_contabilidade
    elif entity_type == "lead_representante":
        collection = db.leads_representante
    else:
        raise HTTPException(status_code=400, detail="Tipo de entidade inválido")
    
    entity = await collection.find_one({"id": entity_id}, {"_id": 0})
    if not entity:
        raise HTTPException(status_code=404, detail="Entidade não encontrada")
    
    # Verificar se é cliente pagante (não pode reatribuir)
    if entity_type == "empresa":
        subscription = await db.subscriptions.find_one(
            {"company_id": entity_id, "status": "active"}, 
            {"_id": 0}
        )
        if subscription:
            raise HTTPException(
                status_code=400, 
                detail="Não é possível reatribuir ownership de empresas que já são clientes pagantes"
            )
    
    if entity.get("ownership_status") == "converted":
        raise HTTPException(
            status_code=400, 
            detail="Não é possível reatribuir ownership de leads/empresas já convertidos em clientes"
        )
    
    # Guardar valores antigos para log
    old_rep_owner = entity.get("rep_owner_id")
    old_accounting_owner = entity.get("accounting_owner_id")
    
    # Preparar atualização
    update_fields = {}
    
    if request.new_rep_owner_id is not None:
        # Validar se o novo owner existe
        if request.new_rep_owner_id:
            rep_exists = await db.representantes.find_one({"id": request.new_rep_owner_id})
            if not rep_exists:
                rep_exists = await db.users.find_one({"id": request.new_rep_owner_id, "role": "representante"})
            if not rep_exists:
                raise HTTPException(status_code=400, detail="Representante não encontrado")
        update_fields["rep_owner_id"] = request.new_rep_owner_id
    
    if request.new_accounting_owner_id is not None:
        # Validar se o novo owner existe
        if request.new_accounting_owner_id:
            cont_exists = await db.contabilidades.find_one({"id": request.new_accounting_owner_id})
            if not cont_exists:
                cont_exists = await db.users.find_one({"id": request.new_accounting_owner_id, "role": "contabilidade"})
            if not cont_exists:
                raise HTTPException(status_code=400, detail="Contabilidade não encontrada")
        update_fields["accounting_owner_id"] = request.new_accounting_owner_id
    
    if not update_fields:
        raise HTTPException(status_code=400, detail="Nenhum campo para atualizar")
    
    # Se está reatribuindo, resetar o timer de 30 dias (opcional - depende da regra de negócio)
    # Aqui vamos manter o timer original - se quiser resetar, descomente:
    # update_fields["ownership_expires_at"] = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
    # update_fields["ownership_status"] = "active"
    
    # Aplicar atualização
    await collection.update_one(
        {"id": entity_id},
        {"$set": update_fields}
    )
    
    # Criar log de auditoria
    audit_log = {
        "id": str(uuid.uuid4()),
        "type": "ownership_reassignment",
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity.get("name") or entity.get("empresa") or entity.get("responsavel") or entity.get("nome"),
        "old_rep_owner_id": old_rep_owner,
        "new_rep_owner_id": update_fields.get("rep_owner_id", old_rep_owner),
        "old_accounting_owner_id": old_accounting_owner,
        "new_accounting_owner_id": update_fields.get("accounting_owner_id", old_accounting_owner),
        "reason": request.reason,
        "performed_by": current_user["id"],
        "performed_by_email": current_user["email"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.ownership_audit_logs.insert_one(audit_log)
    
    # Log de evento
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "ownership_reassigned",
        "entity_type": entity_type,
        "entity_id": entity_id,
        "message": f"Ownership reatribuído por {current_user['email']}. Motivo: {request.reason}",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "message": "Ownership reatribuído com sucesso",
        "entity_id": entity_id,
        "entity_type": entity_type,
        "old_rep_owner_id": old_rep_owner,
        "new_rep_owner_id": update_fields.get("rep_owner_id", old_rep_owner),
        "old_accounting_owner_id": old_accounting_owner,
        "new_accounting_owner_id": update_fields.get("accounting_owner_id", old_accounting_owner),
        "audit_log_id": audit_log["id"]
    }

@api_router.get("/ownership_legacy/audit-logs")
async def get_ownership_audit_logs(
    limit: int = 50,
    entity_type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista logs de auditoria de reatribuição de ownership (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if entity_type:
        query["entity_type"] = entity_type
    
    logs = await db.ownership_audit_logs.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    
    # Enriquecer com nomes dos owners
    for log in logs:
        # Buscar nome do rep antigo
        if log.get("old_rep_owner_id"):
            rep = await db.representantes.find_one({"id": log["old_rep_owner_id"]}, {"name": 1})
            log["old_rep_owner_name"] = rep.get("name") if rep else "N/A"
        
        # Buscar nome do rep novo
        if log.get("new_rep_owner_id"):
            rep = await db.representantes.find_one({"id": log["new_rep_owner_id"]}, {"name": 1})
            log["new_rep_owner_name"] = rep.get("name") if rep else "N/A"
        
        # Buscar nome da contabilidade antiga
        if log.get("old_accounting_owner_id"):
            cont = await db.contabilidades.find_one({"id": log["old_accounting_owner_id"]}, {"name": 1})
            log["old_accounting_owner_name"] = cont.get("name") if cont else "N/A"
        
        # Buscar nome da contabilidade nova
        if log.get("new_accounting_owner_id"):
            cont = await db.contabilidades.find_one({"id": log["new_accounting_owner_id"]}, {"name": 1})
            log["new_accounting_owner_name"] = cont.get("name") if cont else "N/A"
    
    return logs

@api_router.get("/ownership_legacy/stats")
async def get_ownership_stats(current_user: dict = Depends(get_current_user)):
    """Estatísticas de ownership (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    now_str = now.isoformat()
    seven_days = (now + timedelta(days=7)).isoformat()
    
    stats = {
        "leads_empresa": {
            "pending": await db.leads_empresa.count_documents({"ownership_status": "pending"}),
            "active": await db.leads_empresa.count_documents({"ownership_status": "active"}),
            "expired": await db.leads_empresa.count_documents({"ownership_status": "expired"}),
            "converted": await db.leads_empresa.count_documents({"ownership_status": "converted"}),
            "expiring_7_days": await db.leads_empresa.count_documents({
                "ownership_status": "active",
                "ownership_expires_at": {"$gte": now_str, "$lte": seven_days}
            })
        },
        "leads_contabilidade": {
            "pending": await db.leads_contabilidade.count_documents({"ownership_status": "pending"}),
            "active": await db.leads_contabilidade.count_documents({"ownership_status": "active"}),
            "expired": await db.leads_contabilidade.count_documents({"ownership_status": "expired"}),
            "converted": await db.leads_contabilidade.count_documents({"ownership_status": "converted"}),
            "expiring_7_days": await db.leads_contabilidade.count_documents({
                "ownership_status": "active",
                "ownership_expires_at": {"$gte": now_str, "$lte": seven_days}
            })
        },
        "leads_representante": {
            "pending": await db.leads_representante.count_documents({"ownership_status": "pending"}),
            "active": await db.leads_representante.count_documents({"ownership_status": "active"}),
            "expired": await db.leads_representante.count_documents({"ownership_status": "expired"}),
            "converted": await db.leads_representante.count_documents({"ownership_status": "converted"}),
            "expiring_7_days": await db.leads_representante.count_documents({
                "ownership_status": "active",
                "ownership_expires_at": {"$gte": now_str, "$lte": seven_days}
            })
        },
        "empresas": {
            "pending": await db.empresas.count_documents({"ownership_status": "pending"}),
            "active": await db.empresas.count_documents({"ownership_status": "active"}),
            "expired": await db.empresas.count_documents({"ownership_status": "expired"}),
            "converted": await db.empresas.count_documents({"ownership_status": "converted"}),
            "expiring_7_days": await db.empresas.count_documents({
                "ownership_status": "active",
                "ownership_expires_at": {"$gte": now_str, "$lte": seven_days}
            })
        }
    }
    
    # Totais
    stats["totals"] = {
        "pending": sum([stats[k]["pending"] for k in stats if k != "totals"]),
        "active": sum([stats[k]["active"] for k in stats if k != "totals"]),
        "expired": sum([stats[k]["expired"] for k in stats if k != "totals"]),
        "converted": sum([stats[k]["converted"] for k in stats if k != "totals"]),
        "expiring_7_days": sum([stats[k]["expiring_7_days"] for k in stats if k != "totals"])
    }
    
    # Logs de auditoria recentes
    recent_reassignments = await db.ownership_audit_logs.count_documents({
        "created_at": {"$gte": (now - timedelta(days=30)).isoformat()}
    })
    stats["recent_reassignments_30_days"] = recent_reassignments
    
    return stats

@api_router.post("/ownership_legacy/convert-to-customer/{entity_type}/{entity_id}")
async def convert_lead_to_customer(
    entity_type: str,
    entity_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Marca lead/empresa como convertido (ownership permanente)
    Chamado automaticamente quando primeiro pagamento é confirmado
    """
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Buscar collection
    if entity_type == "empresa":
        collection = db.empresas
    elif entity_type == "lead_empresa":
        collection = db.leads_empresa
    else:
        raise HTTPException(status_code=400, detail="Apenas empresas podem ser convertidas")
    
    entity = await collection.find_one({"id": entity_id}, {"_id": 0})
    if not entity:
        raise HTTPException(status_code=404, detail="Entidade não encontrada")
    
    # Atualizar status para converted
    await collection.update_one(
        {"id": entity_id},
        {"$set": {
            "ownership_status": "converted",
            "converted_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Log de evento
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "lead_converted",
        "entity_type": entity_type,
        "entity_id": entity_id,
        "message": "Lead/Empresa convertido em cliente. Ownership agora é permanente.",
        "rep_owner_id": entity.get("rep_owner_id"),
        "accounting_owner_id": entity.get("accounting_owner_id"),
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "message": "Lead convertido em cliente. Ownership agora é permanente.",
        "entity_id": entity_id,
        "ownership_status": "converted"
    }

# === Helper function para verificar ownership ativo ===
async def check_active_ownership(entity: dict) -> bool:
    """Verifica se o ownership está ativo (não expirado)"""
    if not entity:
        return False
    
    status = entity.get("ownership_status", "pending")
    
    # Converted é sempre ativo
    if status == "converted":
        return True
    
    # Pending nunca teve ownership ativo
    if status == "pending":
        return False
    
    # Expired já perdeu ownership
    if status == "expired":
        return False
    
    # Active - verificar se ainda está dentro do prazo
    if status == "active":
        expires_at = entity.get("ownership_expires_at")
        if expires_at:
            expires_dt = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
            if datetime.now(timezone.utc) > expires_dt:
                return False
        return True
    
    return False

# ============ TAREFA 6: KITS E CONTRATOS DIGITAIS ============

import os
import shutil
from fastapi import UploadFile, File, Form

# Diretório para upload de materiais
MATERIALS_UPLOAD_DIR = "/app/backend/uploads/materials"
os.makedirs(MATERIALS_UPLOAD_DIR, exist_ok=True)

# === MATERIAIS / BIBLIOTECA ===

@api_router.post("/materials_legacy/upload")
async def upload_material(
    file: UploadFile = File(...),
    title: str = Form(""),
    description: str = Form(""),
    category: str = Form("geral"),
    tags: str = Form(""),
    current_user: dict = Depends(get_current_user)
):
    """Upload de material para biblioteca (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Validar tipo de arquivo
    allowed_types = [".pdf", ".doc", ".docx", ".xlsx", ".xls", ".pptx", ".ppt", ".txt", ".jpg", ".png"]
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in allowed_types:
        raise HTTPException(status_code=400, detail=f"Tipo de arquivo não permitido. Permitidos: {', '.join(allowed_types)}")
    
    # Gerar nome único para o arquivo
    file_id = str(uuid.uuid4())
    safe_filename = f"{file_id}{file_ext}"
    file_path = os.path.join(MATERIALS_UPLOAD_DIR, safe_filename)
    
    # Salvar arquivo
    try:
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
            file_size = len(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao salvar arquivo: {str(e)}")
    
    # Criar registro no banco
    material = {
        "id": file_id,
        "title": title or file.filename,
        "description": description,
        "file_name": safe_filename,
        "original_name": file.filename,
        "file_type": file_ext.replace(".", ""),
        "file_size": file_size,
        "category": category,
        "tags": [t.strip() for t in tags.split(",") if t.strip()],
        "is_active": True,
        "download_count": 0,
        "uploaded_by": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.materials.insert_one(material)
    
    return {
        "message": "Material enviado com sucesso",
        "material": {k: v for k, v in material.items() if k != "_id"}
    }

@api_router.get("/materials_legacy")
async def list_materials(
    category: Optional[str] = None,
    tag: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista materiais da biblioteca"""
    query = {"is_active": True}
    
    # Filtrar por categoria baseado no role
    if current_user["role"] == "contabilidade":
        query["category"] = {"$in": ["kit_contabilidade", "geral"]}
    elif current_user["role"] == "representante":
        query["category"] = {"$in": ["kit_representante", "geral"]}
    elif current_user["role"] == "empresa":
        query["category"] = {"$in": ["kit_empresa", "geral"]}
    elif current_user["role"] == "admin":
        if category:
            query["category"] = category
    else:
        query["category"] = "geral"
    
    if tag:
        query["tags"] = tag
    
    materials = await db.materials.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return materials

@api_router.get("/materials_legacy/admin")
async def list_all_materials(current_user: dict = Depends(get_current_user)):
    """Lista todos os materiais (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    materials = await db.materials.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    # Estatísticas
    stats = {
        "total": len(materials),
        "by_category": {},
        "total_downloads": sum(m.get("download_count", 0) for m in materials)
    }
    for m in materials:
        cat = m.get("category", "geral")
        stats["by_category"][cat] = stats["by_category"].get(cat, 0) + 1
    
    return {"materials": materials, "stats": stats}

@api_router.get("/materials_legacy/download/{material_id}")
async def download_material(material_id: str, current_user: dict = Depends(get_current_user)):
    """Download de material"""
    material = await db.materials.find_one({"id": material_id}, {"_id": 0})
    if not material:
        raise HTTPException(status_code=404, detail="Material não encontrado")
    
    # Verificar permissão
    user_role = current_user["role"]
    mat_category = material.get("category", "geral")
    
    if user_role != "admin":
        allowed_categories = {
            "contabilidade": ["kit_contabilidade", "geral"],
            "representante": ["kit_representante", "geral"],
            "empresa": ["kit_empresa", "geral"]
        }
        if mat_category not in allowed_categories.get(user_role, ["geral"]):
            raise HTTPException(status_code=403, detail="Você não tem permissão para baixar este material")
    
    file_path = os.path.join(MATERIALS_UPLOAD_DIR, material["file_name"])
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Arquivo não encontrado no servidor")
    
    # Incrementar contador de downloads
    await db.materials.update_one(
        {"id": material_id},
        {"$inc": {"download_count": 1}}
    )
    
    from fastapi.responses import FileResponse
    return FileResponse(
        file_path,
        filename=material.get("original_name", material["file_name"]),
        media_type="application/octet-stream"
    )

@api_router.put("/materials_legacy/{material_id}")
async def update_material(
    material_id: str,
    title: Optional[str] = None,
    description: Optional[str] = None,
    category: Optional[str] = None,
    tags: Optional[str] = None,
    is_active: Optional[bool] = None,
    current_user: dict = Depends(get_current_user)
):
    """Atualiza material (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    material = await db.materials.find_one({"id": material_id})
    if not material:
        raise HTTPException(status_code=404, detail="Material não encontrado")
    
    update_fields = {}
    if title is not None:
        update_fields["title"] = title
    if description is not None:
        update_fields["description"] = description
    if category is not None:
        update_fields["category"] = category
    if tags is not None:
        update_fields["tags"] = [t.strip() for t in tags.split(",") if t.strip()]
    if is_active is not None:
        update_fields["is_active"] = is_active
    
    if update_fields:
        await db.materials.update_one({"id": material_id}, {"$set": update_fields})
    
    return {"message": "Material atualizado", "updated_fields": list(update_fields.keys())}

@api_router.delete("/materials_legacy/{material_id}")
async def delete_material(material_id: str, current_user: dict = Depends(get_current_user)):
    """Remove material (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    material = await db.materials.find_one({"id": material_id})
    if not material:
        raise HTTPException(status_code=404, detail="Material não encontrado")
    
    # Remover arquivo físico
    file_path = os.path.join(MATERIALS_UPLOAD_DIR, material["file_name"])
    if os.path.exists(file_path):
        os.remove(file_path)
    
    # Remover do banco
    await db.materials.delete_one({"id": material_id})
    
    return {"message": "Material removido com sucesso"}

# === KITS PARA PARCEIROS ===

@api_router.get("/kit_legacy/contabilidade")
async def get_kit_contabilidade(current_user: dict = Depends(get_current_user)):
    """Retorna kit da contabilidade com materiais e link de indicação"""
    if current_user["role"] not in ["contabilidade", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Buscar materiais do kit
    materials = await db.materials.find(
        {"category": "kit_contabilidade", "is_active": True},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Buscar dados da contabilidade para link de indicação
    cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    user = await db.users.find_one({"email": current_user["email"]}, {"_id": 0})
    
    ref_code = None
    indicator_link = None
    contract_signed = False
    
    if cont:
        ref_code = cont.get("ref_code") or cont["id"][:8]
        app_url = os.environ.get("APP_URL", "https://nr1psicossocial.com.br")
        indicator_link = f"{app_url}/c/{ref_code}"
        contract_signed = cont.get("contract_accepted", False)
    
    if user:
        contract_signed = user.get("contract_signed", False) or contract_signed
    
    return {
        "materials": materials,
        "indicator_link": indicator_link,
        "ref_code": ref_code,
        "contract_signed": contract_signed,
        "kit_info": {
            "title": "Kit do Parceiro Contabilidade",
            "description": "Materiais exclusivos para você apresentar a solução NR-1 aos seus clientes",
            "items": [
                {"label": "Proposta Comercial", "tag": "proposta"},
                {"label": "Pitch de Vendas", "tag": "pitch"},
                {"label": "Roteiro de Apresentação", "tag": "roteiro"},
                {"label": "FAQ - Perguntas Frequentes", "tag": "faq"},
                {"label": "Contrato de Parceria", "tag": "contrato"},
                {"label": "Exemplos e Cases", "tag": "exemplos"}
            ]
        }
    }

@api_router.get("/kit_legacy/representante")
async def get_kit_representante(current_user: dict = Depends(get_current_user)):
    """Retorna kit do representante com materiais e link de indicação"""
    if current_user["role"] not in ["representante", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Buscar materiais do kit
    materials = await db.materials.find(
        {"category": "kit_representante", "is_active": True},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Buscar dados do representante para link de indicação
    rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    user = await db.users.find_one({"email": current_user["email"]}, {"_id": 0})
    
    ref_code = None
    indicator_link = None
    contract_signed = False
    
    if rep:
        ref_code = rep.get("ref_code") or rep["id"][:8]
        app_url = os.environ.get("APP_URL", "https://nr1psicossocial.com.br")
        indicator_link = f"{app_url}/r/{ref_code}"
        contract_signed = rep.get("contract_accepted", False)
    
    if user:
        contract_signed = user.get("contract_signed", False) or contract_signed
    
    return {
        "materials": materials,
        "indicator_link": indicator_link,
        "ref_code": ref_code,
        "contract_signed": contract_signed,
        "kit_info": {
            "title": "Kit do Representante Comercial",
            "description": "Materiais para prospectar e converter contabilidades parceiras",
            "items": [
                {"label": "Scripts de Abordagem", "tag": "script"},
                {"label": "Contrato de Representação", "tag": "contrato"},
                {"label": "Regras do Programa", "tag": "regras"},
                {"label": "Proposta para Contabilidades", "tag": "proposta"}
            ]
        }
    }

@api_router.get("/kit_legacy/empresa")
async def get_kit_empresa(current_user: dict = Depends(get_current_user)):
    """Retorna kit da empresa com materiais"""
    if current_user["role"] not in ["empresa", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Buscar materiais do kit
    materials = await db.materials.find(
        {"category": "kit_empresa", "is_active": True},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Verificar contrato assinado
    user = await db.users.find_one({"email": current_user["email"]}, {"_id": 0})
    contract_signed = user.get("contract_signed", False) if user else False
    
    return {
        "materials": materials,
        "contract_signed": contract_signed,
        "kit_info": {
            "title": "Kit da Empresa",
            "description": "Materiais de apoio para implementação da NR-1 Psicossocial",
            "items": [
                {"label": "Manual de Implementação", "tag": "manual"},
                {"label": "Guia de Aplicação", "tag": "guia"},
                {"label": "Templates de Comunicação", "tag": "templates"}
            ]
        }
    }

# === CONTRATOS DIGITAIS ===

# Diretório dos kits gerados
KITS_DIR = "/app/backend/generated_kits"

# Mapeamento de kits disponíveis
KITS_DISPONIVEIS = {
    "kit_contabilidade": {
        "filename": "kit_contabilidade_v1.pdf",
        "title": "Kit Parceira Contábil",
        "description": "Material completo para contabilidades parceiras",
        "roles_allowed": ["contabilidade", "admin"]
    },
    "kit_representante": {
        "filename": "kit_representante_v1.pdf",
        "title": "Kit Representante Comercial",
        "description": "Playbook e materiais para representantes",
        "roles_allowed": ["representante", "admin"]
    },
    "kit_empresa": {
        "filename": "kit_empresa_v1.pdf",
        "title": "Kit Empresa - NR-1 Psicossocial",
        "description": "Apresentação e informações para empresas",
        "roles_allowed": ["empresa", "admin", "contabilidade", "representante"]
    },
    "kit_telemedicina_empresa": {
        "filename": "kit_telemedicina_empresa_v1.pdf",
        "title": "Kit Telemedicina - Para Empresas",
        "description": "Informações sobre telemedicina corporativa",
        "roles_allowed": ["empresa", "admin", "contabilidade", "representante"]
    },
    "kit_telemedicina_contabilidade": {
        "filename": "kit_telemedicina_contabilidade_v1.pdf",
        "title": "Kit Telemedicina - Para Contabilidades",
        "description": "Cross-sell de telemedicina para contabilidades",
        "roles_allowed": ["contabilidade", "admin"]
    },
    "kit_telemedicina_representante": {
        "filename": "kit_telemedicina_representante_v1.pdf",
        "title": "Kit Telemedicina - Para Representantes",
        "description": "Cross-sell de telemedicina para representantes",
        "roles_allowed": ["representante", "admin"]
    }
}

@api_router.get("/kits_legacy/list")
async def list_available_kits(current_user: dict = Depends(get_current_user)):
    """Lista kits disponíveis para o usuário baseado no role"""
    user_role = current_user["role"]
    
    available = []
    for kit_id, kit_info in KITS_DISPONIVEIS.items():
        if user_role in kit_info["roles_allowed"]:
            available.append({
                "id": kit_id,
                "title": kit_info["title"],
                "description": kit_info["description"],
                "download_url": f"/api/kits/download/{kit_id}"
            })
    
    return {"kits": available, "user_role": user_role}

@api_router.get("/kits_legacy/download/{kit_id}")
async def download_kit_pdf(kit_id: str, current_user: dict = Depends(get_current_user)):
    """Download de kit PDF"""
    if kit_id not in KITS_DISPONIVEIS:
        raise HTTPException(status_code=404, detail="Kit não encontrado")
    
    kit_info = KITS_DISPONIVEIS[kit_id]
    user_role = current_user["role"]
    
    # Verificar permissão
    if user_role not in kit_info["roles_allowed"]:
        raise HTTPException(status_code=403, detail="Você não tem permissão para baixar este kit")
    
    # Verificar se contrato foi assinado (exceto admin)
    if user_role != "admin":
        user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
        if user and not user.get("contract_signed", False):
            # Verificar também nas collections específicas
            if user_role == "contabilidade":
                entity = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
                if not (entity and entity.get("contract_accepted", False)):
                    raise HTTPException(status_code=403, detail="Assine o contrato para baixar os kits")
            elif user_role == "representante":
                entity = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
                if not (entity and entity.get("contract_accepted", False)):
                    raise HTTPException(status_code=403, detail="Assine o contrato para baixar os kits")
    
    file_path = os.path.join(KITS_DIR, kit_info["filename"])
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Arquivo do kit não encontrado")
    
    # Log de download
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "kit_download",
        "user_id": current_user["id"],
        "kit_id": kit_id,
        "message": f"Kit {kit_info['title']} baixado por {current_user['email']}",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    from fastapi.responses import FileResponse
    return FileResponse(
        file_path,
        filename=kit_info["filename"],
        media_type="application/pdf"
    )

@api_router.post("/kits_legacy/regenerate")
async def regenerate_kits(current_user: dict = Depends(get_current_user)):
    """Regenera todos os PDFs dos kits (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    try:
        from kit_pdf_generator import gerar_todos_os_kits
        generated = gerar_todos_os_kits(KITS_DIR)
        return {
            "message": "Kits regenerados com sucesso",
            "generated": generated
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao regenerar kits: {str(e)}")

# Textos dos contratos (fixos no código)
CONTRACT_TEXTS = {
    "contrato_contabilidade": {
        "title": "CONTRATO DE PARCERIA COMERCIAL POR INDICAÇÃO — CONTABILIDADE",
        "version": "2.0",
        "content": """
<h2>CONTRATO DE PARCERIA COMERCIAL POR INDICAÇÃO — CONTABILIDADE</h2>

<h3>PARTES</h3>
<p>De um lado, <strong>CONTABILIDADE OFICIAL NR-1</strong>, pessoa jurídica de direito privado, doravante denominada <strong>"CONTRATADA"</strong>.</p>
<p>E, de outro lado, a pessoa física ou jurídica qualificada no aceite eletrônico, doravante denominada <strong>"PARCEIRA"</strong> ou <strong>"CONTABILIDADE"</strong>.</p>
<p>As partes resolvem celebrar o presente Contrato de Parceria Comercial por Indicação, que se regerá pelas cláusulas e condições a seguir.</p>

<h3>1. OBJETO</h3>
<p>1.1. O presente contrato tem por objeto a parceria comercial por indicação, pela qual a PARCEIRA indicará empresas interessadas no serviço "CONTABILIDADE OFICIAL NR-1 — NR-1 Psicossocial, Dashboard, Relatório e Evidências para PGR" e, quando aplicável, serviços complementares de telemedicina corporativa, recebendo comissão recorrente conforme as regras aqui previstas.</p>
<p>1.2. A indicação poderá ocorrer por link rastreável exclusivo, formulário de cadastro, ou encaminhamento formal, desde que a origem fique registrada no sistema da CONTRATADA.</p>

<h3>2. NATUREZA DA RELAÇÃO — AUSÊNCIA DE VÍNCULO</h3>
<p>2.1. Este contrato não gera sociedade, associação, franquia, vínculo empregatício, exclusividade, solidariedade ou representação entre as partes.</p>
<p>2.2. A PARCEIRA atua de forma autônoma, por sua conta e risco, respondendo por suas obrigações fiscais, trabalhistas e operacionais.</p>

<h3>3. CADASTRO, RASTREAMENTO E CONSENTIMENTO (LGPD)</h3>
<p>3.1. A PARCEIRA terá acesso a um painel e a um link de indicação exclusivo.</p>
<p>3.2. Para que um lead/empresa seja considerado válido, deverá haver:</p>
<p>(a) registro de origem no sistema (link/código/registro atribuído à PARCEIRA); e</p>
<p>(b) consentimento do responsável da empresa indicada para contato ("Aceite de Contato"), registrado por token, data/hora e logs.</p>
<p>3.3. A PARCEIRA compromete-se a coletar e tratar dados pessoais de forma lícita, transparente e limitada ao necessário, observando a LGPD, devendo orientar que a empresa indicada confirme o aceite no fluxo oficial da CONTRATADA.</p>

<h3>4. DEFINIÇÕES IMPORTANTES (LEADS, ATIVAÇÃO, OWNERSHIP)</h3>
<p>4.1. <strong>"LEAD"</strong>: empresa cadastrada na plataforma ainda sem contratação/ativação.</p>
<p>4.2. <strong>"ATIVAÇÃO"</strong>: contratação efetiva com criação de conta "Empresa-RH" ativa e liberação do uso do sistema.</p>
<p>4.3. <strong>"OWNERSHIP"</strong>: vínculo comercial do lead/empresa a uma PARCEIRA e, quando aplicável, a um REPRESENTANTE (quando a contabilidade tiver sido cadastrada por representante).</p>
<p>4.4. Atribuição padrão:</p>
<p>(a) empresa cadastrada via painel/link da PARCEIRA recebe "accounting_owner_id = PARCEIRA".</p>
<p>(b) se a PARCEIRA for vinculada a um REPRESENTANTE (por ter sido cadastrada por ele), então a empresa também recebe "rep_owner_id = representante vinculado".</p>

<h3>5. JANELA DE ATIVAÇÃO (30 DIAS) E EXPIRAÇÃO</h3>
<p>5.1. Toda empresa LEAD vinculada à PARCEIRA terá prazo de 30 (trinta) dias corridos, contados do cadastro, para realizar a ATIVAÇÃO.</p>
<p>5.2. Caso não haja ATIVAÇÃO dentro do prazo, o LEAD será marcado como "EXPIRADO" e deixará de aparecer no painel da PARCEIRA.</p>
<p>5.3. Regra de comissão após expiração:</p>
<p>(a) Se o LEAD expirou e for ativado posteriormente por outra origem/canal, a PARCEIRA original NÃO terá direito a comissão.</p>
<p>(b) Se a empresa nunca esteve vinculada a alguma PARCEIRA (sem accounting_owner_id), nenhuma PARCEIRA terá direito a comissão — ainda que outro canal feche a venda.</p>

<h3>6. NÃO INTERFERÊNCIA E PROTEÇÃO DE CARTEIRA</h3>
<p>6.1. A CONTRATADA manterá política de proteção de carteira e rastreamento por origem.</p>
<p>6.2. A PARCEIRA reconhece que:</p>
<p>(a) não terá direito a comissões sobre empresas que não tenham sido atribuídas a ela no sistema; e</p>
<p>(b) não poderá reivindicar comissões por empresas que apenas "receberam material" sem registro formal/aceite.</p>

<h3>7. COMISSÕES E PAGAMENTOS</h3>
<p>7.1. A PARCEIRA fará jus a comissão recorrente de <strong>30% (trinta por cento)</strong> sobre o valor líquido mensal efetivamente recebido pela CONTRATADA referente às empresas ATIVAS indicadas e atribuídas à PARCEIRA.</p>
<p>7.2. "Valor líquido" é o valor recebido menos estornos, chargebacks, impostos incidentes sobre a operação e taxas do meio de pagamento (quando aplicável).</p>
<p>7.3. O pagamento das comissões será apurado mensalmente e pago até o dia 15 do mês subsequente, mediante:</p>
<p>(a) emissão de nota fiscal pela PARCEIRA, quando aplicável; ou</p>
<p>(b) recibo/forma equivalente, conforme legislação e política de pagamento vigente.</p>
<p>7.4. A CONTRATADA disponibilizará no painel da PARCEIRA um demonstrativo com "previsto / aprovado / pago".</p>

<h3>8. OBRIGAÇÕES DA CONTRATADA</h3>
<p>8.1. Fornecer à PARCEIRA:</p>
<p>(a) painel e link rastreável;</p>
<p>(b) kit de marketing e materiais de apoio;</p>
<p>(c) demonstração (demo) e materiais técnicos (LGPD, relatório exemplo);</p>
<p>(d) suporte comercial básico para onboarding inicial.</p>
<p>8.2. Manter registro de evidências e logs do sistema, bem como política de segurança compatível com a finalidade.</p>

<h3>9. OBRIGAÇÕES DA PARCEIRA</h3>
<p>9.1. Indicar empresas de forma ética, transparente e sem promessas enganosas.</p>
<p>9.2. Não oferecer garantias de resultado técnico, jurídico ou de auditoria.</p>
<p>9.3. Não usar marca, materiais e conteúdo da CONTRATADA fora do escopo da parceria, nem alterar materiais oficiais sem autorização.</p>
<p>9.4. Cumprir LGPD e boas práticas de proteção de dados na etapa de indicação.</p>

<h3>10. LIMITAÇÃO DE RESPONSABILIDADE</h3>
<p>10.1. A CONTRATADA fornece uma plataforma de apoio à gestão e evidências. A implementação interna das ações na empresa cliente é responsabilidade do próprio cliente.</p>
<p>10.2. A CONTRATADA não se responsabiliza por decisões de gestão do cliente tomadas com base nos relatórios sem validação interna, nem por falhas de coleta de dados causadas por baixa adesão.</p>

<h3>11. VIGÊNCIA E RESCISÃO</h3>
<p>11.1. Este contrato entra em vigor na data do aceite digital e tem vigência por prazo indeterminado.</p>
<p>11.2. Qualquer parte poderá rescindir mediante aviso prévio de 30 dias.</p>
<p>11.3. A CONTRATADA poderá rescindir imediatamente em caso de:</p>
<p>(a) uso indevido de marca e materiais;</p>
<p>(b) práticas comerciais abusivas;</p>
<p>(c) violação à LGPD;</p>
<p>(d) tentativa de fraude em comissionamento.</p>

<h3>12. CONFIDENCIALIDADE</h3>
<p>12.1. As partes comprometem-se a manter sigilo sobre informações comerciais, valores, processos e dados não públicos.</p>

<h3>13. DISPOSIÇÕES GERAIS</h3>
<p>13.1. O aceite digital tem validade jurídica e substitui assinatura física.</p>
<p>13.2. Alterações de comissão e regras operacionais poderão ocorrer mediante aditivo eletrônico e aceite pela PARCEIRA no painel.</p>
<p>13.3. Foro: São Paulo/SP, com renúncia de qualquer outro, por mais privilegiado que seja.</p>
"""
    },
    "contrato_representante": {
        "title": "CONTRATO DE PARCERIA — REPRESENTANTE COMERCIAL",
        "version": "2.0",
        "content": """
<h2>CONTRATO DE PARCERIA — REPRESENTANTE COMERCIAL</h2>

<h3>PARTES</h3>
<p>De um lado, <strong>CONTABILIDADE OFICIAL NR-1</strong>, pessoa jurídica de direito privado, doravante <strong>"CONTRATADA"</strong>.</p>
<p>E, de outro lado, a pessoa física ou jurídica qualificada no aceite eletrônico, doravante <strong>"REPRESENTANTE"</strong>.</p>

<h3>1. OBJETO</h3>
<p>1.1. O presente contrato tem por objeto a atuação do REPRESENTANTE na prospecção e desenvolvimento comercial de:</p>
<p>(a) Contabilidades parceiras; e</p>
<p>(b) Empresas interessadas no serviço "CONTABILIDADE OFICIAL NR-1 — NR-1 Psicossocial, Dashboard, Relatório e Evidências para PGR" e, quando aplicável, telemedicina corporativa complementar.</p>
<p>1.2. A atuação ocorrerá por meio de link rastreável, CRM, e fluxos oficiais da CONTRATADA.</p>

<h3>2. AUTONOMIA — AUSÊNCIA DE VÍNCULO</h3>
<p>2.1. O REPRESENTANTE atua com autonomia, sem exclusividade, sem vínculo empregatício, e sem subordinação.</p>
<p>2.2. É vedado ao REPRESENTANTE assumir obrigações em nome da CONTRATADA sem autorização formal.</p>

<h3>3. CADASTRO, OWNERSHIP E PROTEÇÃO DE CARTEIRA</h3>
<p>3.1. O REPRESENTANTE terá um link/código de indicação exclusivo.</p>
<p>3.2. Quando o REPRESENTANTE cadastrar uma CONTABILIDADE e esta aceitar o contrato:</p>
<p>(a) a CONTABILIDADE ficará vinculada ao REPRESENTANTE (rep_owner_id).</p>
<p>3.3. Quando a CONTABILIDADE vinculada cadastrar uma EMPRESA:</p>
<p>(a) a EMPRESA ficará vinculada à CONTABILIDADE (accounting_owner_id); e</p>
<p>(b) ficará também vinculada ao REPRESENTANTE dono daquela CONTABILIDADE (rep_owner_id).</p>
<p>3.4. <strong>Bloqueio comercial:</strong></p>
<p>O REPRESENTANTE não poderá prospectar/atuar sobre empresas que estejam cadastradas sob ownership de contabilidade não vinculada a ele, nem acessar tais leads no CRM.</p>

<h3>4. JANELA DE ATIVAÇÃO (30 DIAS) E EXPIRAÇÃO</h3>
<p>4.1. Toda empresa cadastrada como LEAD terá prazo de 30 dias para ativação.</p>
<p>4.2. Após expiração, o lead sai do painel do representante e da contabilidade.</p>
<p>4.3. Comissão após expiração:</p>
<p>(a) se ativar depois por outra origem, o representante e a contabilidade originais não recebem comissão.</p>
<p>(b) se nunca houve contabilidade vinculada, contabilidade não recebe em nenhuma hipótese.</p>

<h3>5. COMISSÕES</h3>
<p>5.1. O REPRESENTANTE fará jus a comissão recorrente de <strong>10% (dez por cento)</strong> sobre o valor líquido mensal efetivamente recebido pela CONTRATADA referente às empresas ATIVAS atribuídas ao REPRESENTANTE no sistema.</p>
<p>5.2. Em empresas atribuídas também a uma CONTABILIDADE:</p>
<p>- aplica-se comissão da contabilidade conforme contrato dela, e a comissão do representante conforme regra do programa.</p>
<p>5.3. Pagamentos: apuração mensal e pagamento até dia 15 do mês subsequente, com demonstrativo no painel.</p>
<p>5.4. Estornos/chargebacks e inadimplência reduzem a base de cálculo do mês correspondente.</p>

<h3>6. OBRIGAÇÕES DO REPRESENTANTE</h3>
<p>6.1. Prospectar de forma ética, sem prometer garantias de auditoria, isenção de multa ou resultados clínicos.</p>
<p>6.2. Usar apenas materiais oficiais (kit) e manter alinhamento de comunicação.</p>
<p>6.3. Registrar negociações no CRM e seguir o fluxo de aceite LGPD antes de contato ativo (quando aplicável).</p>
<p>6.4. Apoiar onboarding inicial, orientando uso da demo, relatório exemplo e página LGPD.</p>

<h3>7. OBRIGAÇÕES DA CONTRATADA</h3>
<p>7.1. Fornecer painel, CRM, links rastreáveis, kits e materiais atualizados.</p>
<p>7.2. Disponibilizar demo e suporte de implantação inicial.</p>
<p>7.3. Manter trilhas de auditoria e segurança do sistema conforme política interna.</p>

<h3>8. CONFIDENCIALIDADE E NÃO DESVIO</h3>
<p>8.1. O REPRESENTANTE se compromete a não divulgar informações internas (preços especiais, regras, comissões, base de leads).</p>
<p>8.2. É vedado ao REPRESENTANTE vender/ceder leads a terceiros fora do sistema.</p>

<h3>9. VIGÊNCIA E RESCISÃO</h3>
<p>9.1. Vigência por prazo indeterminado a partir do aceite.</p>
<p>9.2. Rescisão por qualquer parte com aviso prévio de 30 dias.</p>
<p>9.3. Rescisão imediata pela CONTRATADA em caso de:</p>
<p>(a) fraude/alteração de origem,</p>
<p>(b) práticas abusivas,</p>
<p>(c) violação à LGPD,</p>
<p>(d) uso indevido de marca,</p>
<p>(e) abordagem com promessas proibidas.</p>

<h3>10. DISPOSIÇÕES GERAIS</h3>
<p>10.1. Aceite digital tem validade jurídica.</p>
<p>10.2. Mudanças de regras podem ocorrer via aditivo eletrônico com aceite no painel.</p>
<p>10.3. Foro: São Paulo/SP.</p>
"""
    },
    "contrato_empresa": {
        "title": "TERMOS DE USO E CONTRATO DE PRESTAÇÃO DE SERVIÇOS",
        "version": "1.0",
        "content": """
<h2>TERMOS DE USO E CONTRATO DE PRESTAÇÃO DE SERVIÇOS</h2>

<p><strong>CONTABILIDADE OFICIAL NR-1</strong>, pessoa jurídica de direito privado, doravante denominada <strong>CONTRATADA</strong>.</p>

<p>E de outro lado, a empresa qualificada no aceite eletrônico, doravante denominada <strong>CONTRATANTE</strong>.</p>

<h3>CLÁUSULA 1ª - DO OBJETO</h3>
<p>O presente contrato tem por objeto a prestação de serviços de gestão de conformidade NR-1 Psicossocial através da plataforma digital.</p>

<h3>CLÁUSULA 2ª - DOS SERVIÇOS</h3>
<p>A CONTRATADA disponibilizará à CONTRATANTE:</p>
<p>a) Acesso à plataforma de avaliação NR-1 Psicossocial;</p>
<p>b) Questionários de avaliação de riscos psicossociais;</p>
<p>c) Geração de relatórios e planos de ação;</p>
<p>d) Armazenamento de evidências para auditoria;</p>
<p>e) Treinamentos online para gestores e colaboradores.</p>

<h3>CLÁUSULA 3ª - DO PREÇO E PAGAMENTO</h3>
<p>O valor da mensalidade será conforme o plano contratado, baseado no número de colaboradores da empresa. O pagamento deverá ser realizado até o dia 10 de cada mês.</p>

<h3>CLÁUSULA 4ª - DA INADIMPLÊNCIA</h3>
<p>Em caso de atraso no pagamento superior a 15 dias, o acesso à plataforma poderá ser suspenso até a regularização.</p>

<h3>CLÁUSULA 5ª - DA PROTEÇÃO DE DADOS</h3>
<p>A CONTRATADA compromete-se a tratar os dados pessoais dos colaboradores em conformidade com a LGPD, garantindo anonimato nas avaliações e segurança das informações.</p>

<h3>CLÁUSULA 6ª - DA VIGÊNCIA</h3>
<p>Este contrato tem vigência mensal, renovado automaticamente enquanto houver pagamento da mensalidade.</p>

<h3>CLÁUSULA 7ª - DISPOSIÇÕES GERAIS</h3>
<p>As partes elegem o foro da comarca de São Paulo/SP para dirimir quaisquer controvérsias oriundas deste contrato.</p>
"""
    }
}

@api_router.get("/contracts/status/me")
async def get_my_contract_status(current_user: dict = Depends(get_current_user)):
    """Verifica se o usuário atual já assinou o contrato"""
    user_id = current_user["id"]
    role = current_user["role"]
    
    # Mapear role para tipo de contrato
    contract_type_map = {
        "contabilidade": "contrato_contabilidade",
        "representante": "contrato_representante",
        "empresa": "contrato_empresa"
    }
    
    contract_type = contract_type_map.get(role)
    if not contract_type:
        return {"contract_required": False, "contract_signed": True}
    
    # Verificar se já assinou
    signature = await db.contract_signatures.find_one(
        {"user_id": user_id, "contract_type": contract_type},
        {"_id": 0}
    )
    
    # Verificar também na collection específica (contabilidades, representantes)
    if role == "contabilidade":
        entity = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
        if entity and entity.get("contract_accepted"):
            return {"contract_required": True, "contract_signed": True, "contract_type": contract_type}
    elif role == "representante":
        entity = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
        if entity and entity.get("contract_accepted"):
            return {"contract_required": True, "contract_signed": True, "contract_type": contract_type}
    
    # Verificar no user
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user and user.get("contract_signed"):
        return {"contract_required": True, "contract_signed": True, "contract_type": contract_type}
    
    return {
        "contract_required": True,
        "contract_signed": signature is not None,
        "contract_type": contract_type,
        "signature": signature
    }

@api_router.get("/contracts/signatures")
async def list_contract_signatures(
    contract_type: Optional[str] = None,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """Lista assinaturas de contratos (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if contract_type:
        query["contract_type"] = contract_type
    
    signatures = await db.contract_signatures.find(query, {"_id": 0}).sort("accepted_at", -1).limit(limit).to_list(limit)
    
    # Estatísticas
    stats = {
        "total": await db.contract_signatures.count_documents({}),
        "by_type": {
            "contrato_contabilidade": await db.contract_signatures.count_documents({"contract_type": "contrato_contabilidade"}),
            "contrato_representante": await db.contract_signatures.count_documents({"contract_type": "contrato_representante"}),
            "contrato_empresa": await db.contract_signatures.count_documents({"contract_type": "contrato_empresa"})
        }
    }
    
    return {"signatures": signatures, "stats": stats}

@api_router.get("/contracts/{contract_type}")
async def get_contract_text(contract_type: str):
    """Retorna o texto do contrato para leitura"""
    if contract_type not in CONTRACT_TEXTS:
        raise HTTPException(status_code=404, detail="Tipo de contrato não encontrado")
    
    return CONTRACT_TEXTS[contract_type]

class ContractSignRequest(BaseModel):
    signer_name: str
    signer_document: str  # CPF ou CNPJ
    terms_accepted: bool
    privacy_accepted: bool

@api_router.post("/contracts/sign/{contract_type}")
async def sign_contract(
    contract_type: str,
    request: ContractSignRequest,
    req: Request,
    current_user: dict = Depends(get_current_user)
):
    """Assina contrato digital com captura de dados"""
    if contract_type not in CONTRACT_TEXTS:
        raise HTTPException(status_code=400, detail="Tipo de contrato inválido")
    
    if not request.terms_accepted or not request.privacy_accepted:
        raise HTTPException(status_code=400, detail="Você deve aceitar os termos e política de privacidade")
    
    if not request.signer_name or len(request.signer_name) < 3:
        raise HTTPException(status_code=400, detail="Nome completo é obrigatório")
    
    if not request.signer_document or len(request.signer_document) < 11:
        raise HTTPException(status_code=400, detail="CPF ou CNPJ é obrigatório")
    
    user_id = current_user["id"]
    user_email = current_user["email"]
    user_role = current_user["role"]
    
    # Verificar se já assinou
    existing = await db.contract_signatures.find_one({"user_id": user_id, "contract_type": contract_type})
    if existing:
        raise HTTPException(status_code=400, detail="Você já assinou este contrato")
    
    # Capturar IP e User-Agent
    ip_address = req.client.host if req.client else "unknown"
    forwarded_for = req.headers.get("x-forwarded-for")
    if forwarded_for:
        ip_address = forwarded_for.split(",")[0].strip()
    user_agent = req.headers.get("user-agent", "unknown")
    
    # Buscar entity_id (contabilidade, representante ou empresa)
    entity_id = None
    if user_role == "contabilidade":
        entity = await db.contabilidades.find_one({"email": user_email}, {"_id": 0})
        if entity:
            entity_id = entity["id"]
    elif user_role == "representante":
        entity = await db.representantes.find_one({"email": user_email}, {"_id": 0})
        if entity:
            entity_id = entity["id"]
    elif user_role == "empresa":
        entity = await db.empresas.find_one({"id": current_user.get("empresa_id")}, {"_id": 0})
        if entity:
            entity_id = entity["id"]
    
    # Criar registro de assinatura
    signature = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "user_email": user_email,
        "user_role": user_role,
        "entity_id": entity_id,
        "contract_type": contract_type,
        "contract_version": CONTRACT_TEXTS[contract_type]["version"],
        "signer_name": request.signer_name,
        "signer_document": request.signer_document,
        "accepted_at": datetime.now(timezone.utc).isoformat(),
        "ip_address": ip_address,
        "user_agent": user_agent,
        "terms_accepted": request.terms_accepted,
        "privacy_accepted": request.privacy_accepted
    }
    await db.contract_signatures.insert_one(signature)
    
    # Atualizar status do usuário e entidade
    await db.users.update_one(
        {"id": user_id},
        {"$set": {
            "contract_signed": True,
            "contract_signed_at": datetime.now(timezone.utc).isoformat(),
            "contract_type": contract_type
        }}
    )
    
    # Atualizar collection específica
    if user_role == "contabilidade" and entity_id:
        await db.contabilidades.update_one(
            {"id": entity_id},
            {"$set": {
                "contract_accepted": True,
                "contract_accepted_at": datetime.now(timezone.utc).isoformat(),
                "status": "ativa"  # Muda de pendente para ativa
            }}
        )
    elif user_role == "representante" and entity_id:
        await db.representantes.update_one(
            {"id": entity_id},
            {"$set": {
                "contract_accepted": True,
                "contract_accepted_at": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            }}
        )
    elif user_role == "empresa" and entity_id:
        await db.empresas.update_one(
            {"id": entity_id},
            {"$set": {
                "contract_accepted": True,
                "contract_accepted_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    # Log de evento
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "contract_signed",
        "user_id": user_id,
        "entity_id": entity_id,
        "contract_type": contract_type,
        "message": f"Contrato {contract_type} assinado por {request.signer_name} ({request.signer_document})",
        "ip_address": ip_address,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "message": "Contrato assinado com sucesso!",
        "signature_id": signature["id"],
        "signed_at": signature["accepted_at"]
    }

# ============ TAREFA 19: ENDPOINTS DE ADITIVOS DIGITAIS ============

# Texto padrão do primeiro aditivo de comissões
ADDENDUM_COMMISSION_V1 = {
    "version": "1.0",
    "title": "Aditivo de Comissões v1.0",
    "description": "Regras de comissão para parceiros da plataforma CONTABILIDADE OFICIAL NR-1",
    "content_html": """
<h2>ADITIVO DE COMISSÕES</h2>
<p><strong>Versão 1.0</strong> | Vigente a partir da assinatura</p>

<h3>1. COMISSÕES PARA CONTABILIDADES PARCEIRAS</h3>
<p>1.1. A Contabilidade Parceira receberá <strong>30% (trinta por cento)</strong> do valor da mensalidade de cada empresa cliente indicada, enquanto a empresa mantiver a assinatura ativa.</p>
<p>1.2. A comissão é calculada sobre o valor efetivamente pago pela empresa, após confirmação do pagamento.</p>
<p>1.3. A comissão de telemedicina corporativa será de <strong>5% (cinco por cento)</strong> do valor mensal por colaborador ativo no plano de telemedicina.</p>

<h3>2. COMISSÕES PARA REPRESENTANTES COMERCIAIS</h3>
<p>2.1. O Representante Comercial receberá <strong>10% (dez por cento)</strong> do valor da mensalidade de empresas ativas em sua rede de contabilidades parceiras.</p>
<p>2.2. A comissão do representante é calculada sobre a receita gerada pelas contabilidades que ele indicou à plataforma.</p>
<p>2.3. A comissão de telemedicina para representantes será de <strong>2% (dois por cento)</strong> sobre a receita de telemedicina das contabilidades de sua rede.</p>

<h3>3. CONDIÇÕES DE PAGAMENTO</h3>
<p>3.1. As comissões são consolidadas mensalmente, com fechamento no último dia de cada mês.</p>
<p>3.2. O pagamento das comissões será realizado até o dia 15 do mês subsequente ao fechamento.</p>
<p>3.3. O valor mínimo para saque é de R$ 100,00 (cem reais). Valores inferiores serão acumulados para o próximo período.</p>
<p>3.4. O parceiro deve cadastrar dados bancários válidos para recebimento (conta em seu nome ou da empresa).</p>

<h3>4. REGRAS ESPECIAIS</h3>
<p>4.1. <strong>Janela de Ownership de 30 dias</strong>: Leads registrados ficam vinculados ao parceiro por 30 dias. Após esse período sem conversão, o lead fica disponível para outros parceiros.</p>
<p>4.2. <strong>Hierarquia de comissão</strong>: Quando uma empresa é indicada por contabilidade que foi indicada por representante, ambos recebem suas respectivas comissões.</p>
<p>4.3. <strong>Exclusividade por cliente</strong>: Cada empresa só pode estar vinculada a uma contabilidade para fins de comissão.</p>

<h3>5. TABELA RESUMO</h3>
<table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%;">
<tr style="background-color: #f0f9ff;">
<th>Parceiro</th>
<th>NR-1 Psicossocial</th>
<th>Telemedicina</th>
</tr>
<tr>
<td>Contabilidade Parceira</td>
<td>30%</td>
<td>5%</td>
</tr>
<tr>
<td>Representante Comercial</td>
<td>10%</td>
<td>2%</td>
</tr>
</table>

<h3>6. VIGÊNCIA</h3>
<p>6.1. Este aditivo entra em vigor na data de sua assinatura digital.</p>
<p>6.2. Alterações nas regras de comissão serão comunicadas com antecedência mínima de 30 dias através de novo aditivo.</p>
<p>6.3. A assinatura de novo aditivo substitui automaticamente os termos do aditivo anterior.</p>
""",
    "content_text": """ADITIVO DE COMISSÕES - Versão 1.0

1. COMISSÕES PARA CONTABILIDADES PARCEIRAS
- 30% do valor da mensalidade por empresa indicada
- 5% sobre telemedicina corporativa

2. COMISSÕES PARA REPRESENTANTES COMERCIAIS
- 10% sobre receita das contabilidades indicadas
- 2% sobre telemedicina

3. CONDIÇÕES DE PAGAMENTO
- Fechamento mensal (último dia do mês)
- Pagamento até dia 15 do mês seguinte
- Valor mínimo para saque: R$ 100,00

4. REGRAS ESPECIAIS
- Janela de Ownership: 30 dias
- Hierarquia de comissão respeitada
- Exclusividade por cliente

5. TABELA RESUMO
| Parceiro | NR-1 | Telemedicina |
| Contabilidade | 30% | 5% |
| Representante | 10% | 2% |
""",
    "commission_rules": {
        "contabilidade": {
            "nr1_percent": 30,
            "telemedicina_percent": 5
        },
        "representante": {
            "nr1_percent": 10,
            "telemedicina_percent": 2
        }
    }
}

# TAREFA 20: Aditivo de Política de Uso de Marca e Materiais
ADDENDUM_BRAND_POLICY_V1 = {
    "version": "1.0",
    "title": "Política de Uso de Marca e Materiais v1.0",
    "description": "Diretrizes para uso da marca, materiais de marketing e comunicação da plataforma",
    "addendum_type": "brand_policy",
    "content_html": """
<h2>POLÍTICA DE USO DE MARCA E MATERIAIS</h2>
<p><strong>Versão 1.0</strong> | Vigente a partir da assinatura</p>

<h3>1. DA MARCA "CONTABILIDADE OFICIAL NR-1"</h3>
<p>1.1. A marca "CONTABILIDADE OFICIAL NR-1", incluindo logotipo, cores institucionais e elementos visuais, é de propriedade exclusiva da plataforma.</p>
<p>1.2. O parceiro recebe <strong>licença não-exclusiva e revogável</strong> para uso da marca exclusivamente para fins de divulgação dos serviços da plataforma.</p>
<p>1.3. O uso da marca deve sempre seguir as diretrizes visuais fornecidas no kit de marketing.</p>

<h3>2. USO PERMITIDO</h3>
<p>2.1. <strong>É permitido ao parceiro:</strong></p>
<ul>
<li>Utilizar os materiais oficiais fornecidos no kit de marketing (PDFs, banners, posts)</li>
<li>Mencionar a parceria em seu site e redes sociais, desde que de forma precisa</li>
<li>Distribuir materiais oficiais para prospects e clientes</li>
<li>Utilizar scripts de abordagem e templates de email fornecidos</li>
<li>Exibir selo de "Parceiro Autorizado" conforme modelo fornecido</li>
</ul>

<h3>3. USO PROIBIDO</h3>
<p>3.1. <strong>É expressamente proibido:</strong></p>
<ul>
<li>Modificar, distorcer ou alterar o logotipo ou elementos visuais da marca</li>
<li>Criar materiais próprios utilizando a marca sem aprovação prévia</li>
<li>Utilizar a marca de forma que sugira propriedade ou exclusividade</li>
<li>Fazer promessas ou garantias não autorizadas em nome da plataforma</li>
<li>Utilizar a marca em contextos que possam prejudicar sua reputação</li>
<li>Sublicenciar ou transferir os direitos de uso da marca a terceiros</li>
<li>Registrar domínios, perfis ou páginas utilizando a marca sem autorização</li>
</ul>

<h3>4. MATERIAIS DE MARKETING</h3>
<p>4.1. Todos os materiais de marketing disponibilizados no kit são de uso exclusivo para prospecção e divulgação dos serviços.</p>
<p>4.2. Os materiais não podem ser vendidos ou comercializados separadamente.</p>
<p>4.3. O parceiro deve utilizar sempre a versão mais atualizada dos materiais disponíveis na plataforma.</p>
<p>4.4. Qualquer material personalizado deve ser submetido para aprovação prévia antes do uso.</p>

<h3>5. COMUNICAÇÃO E ABORDAGEM</h3>
<p>5.1. O parceiro deve:</p>
<ul>
<li>Apresentar-se de forma clara como parceiro/representante, nunca como funcionário</li>
<li>Fornecer informações precisas sobre preços, funcionalidades e condições</li>
<li>Respeitar a LGPD em todas as abordagens comerciais</li>
<li>Não fazer spam ou abordagens invasivas que prejudiquem a imagem da marca</li>
<li>Encaminhar dúvidas técnicas ao suporte oficial quando necessário</li>
</ul>

<h3>6. REDES SOCIAIS</h3>
<p>6.1. Ao publicar sobre a plataforma em redes sociais:</p>
<ul>
<li>Utilizar hashtags oficiais: #NR1Psicossocial #NR1Social</li>
<li>Não criar perfis ou páginas que simulem ser canais oficiais</li>
<li>Mencionar claramente que é parceiro/representante autorizado</li>
<li>Utilizar apenas imagens e vídeos fornecidos ou aprovados</li>
</ul>

<h3>7. PROPRIEDADE INTELECTUAL</h3>
<p>7.1. Todo conteúdo, metodologia, software, relatórios e materiais são de propriedade exclusiva da plataforma.</p>
<p>7.2. O parceiro não adquire nenhum direito de propriedade sobre a marca ou materiais.</p>
<p>7.3. Ao término da parceria, todo uso da marca deve cessar imediatamente.</p>

<h3>8. VIOLAÇÕES E PENALIDADES</h3>
<p>8.1. O uso indevido da marca ou materiais pode resultar em:</p>
<ul>
<li><strong>Advertência formal</strong> para infrações leves</li>
<li><strong>Suspensão temporária</strong> do acesso aos materiais</li>
<li><strong>Rescisão da parceria</strong> para infrações graves ou reincidentes</li>
<li><strong>Medidas judiciais</strong> em caso de danos à marca</li>
</ul>
<p>8.2. A plataforma se reserva o direito de solicitar a remoção imediata de qualquer uso não autorizado.</p>

<h3>9. ATUALIZAÇÕES</h3>
<p>9.1. Esta política pode ser atualizada periodicamente.</p>
<p>9.2. Novos aditivos serão comunicados com antecedência mínima de 15 dias.</p>
<p>9.3. O uso continuado dos materiais implica aceitação das atualizações.</p>

<h3>10. VIGÊNCIA</h3>
<p>10.1. Esta política entra em vigor na data de sua assinatura digital.</p>
<p>10.2. Permanece válida enquanto durar a parceria entre as partes.</p>
""",
    "content_text": """POLÍTICA DE USO DE MARCA E MATERIAIS - Versão 1.0

1. DA MARCA
- Marca é propriedade exclusiva da plataforma
- Parceiro recebe licença não-exclusiva e revogável
- Uso deve seguir diretrizes do kit de marketing

2. USO PERMITIDO
- Materiais oficiais do kit
- Menção à parceria de forma precisa
- Scripts e templates fornecidos
- Selo de "Parceiro Autorizado"

3. USO PROIBIDO
- Modificar logotipo ou elementos visuais
- Criar materiais sem aprovação
- Fazer promessas não autorizadas
- Sublicenciar direitos
- Registrar domínios com a marca

4. MATERIAIS DE MARKETING
- Uso exclusivo para prospecção
- Não podem ser vendidos
- Usar sempre versão mais atualizada

5. COMUNICAÇÃO
- Apresentar-se como parceiro, não funcionário
- Informações precisas sobre preços e condições
- Respeitar LGPD
- Não fazer spam

6. REDES SOCIAIS
- Hashtags oficiais: #NR1Psicossocial #NR1Social
- Não simular canais oficiais
- Mencionar que é parceiro autorizado

7. VIOLAÇÕES
- Advertência para infrações leves
- Suspensão para infrações moderadas
- Rescisão para infrações graves
- Medidas judiciais se necessário
""",
    "policy_rules": {
        "allowed": [
            "Usar materiais oficiais do kit",
            "Mencionar parceria de forma precisa",
            "Distribuir materiais para prospects",
            "Usar scripts e templates fornecidos",
            "Exibir selo de Parceiro Autorizado"
        ],
        "prohibited": [
            "Modificar logotipo ou elementos visuais",
            "Criar materiais sem aprovação prévia",
            "Fazer promessas não autorizadas",
            "Sublicenciar direitos da marca",
            "Registrar domínios com a marca"
        ]
    }
}

@api_router.get("/addendums/list")
async def list_addendums(
    current_user: dict = Depends(get_current_user),
    status: Optional[str] = None
):
    """Lista todos os aditivos (para admin ou filtra por applies_to para parceiros)"""
    user_role = current_user["role"]
    
    query = {}
    if status:
        query["status"] = status
    
    # Se não for admin, filtra apenas aditivos ativos que se aplicam ao role do usuário
    if user_role != "admin":
        query["status"] = "active"
        query["applies_to"] = user_role
    
    addendums = await db.commission_addendums.find(query, {"_id": 0}).sort("created_at", -1).to_list(50)
    return {"addendums": addendums}

@api_router.get("/addendums/pending")
async def get_pending_addendums(current_user: dict = Depends(get_current_user)):
    """Retorna aditivos ativos que o usuário ainda não assinou"""
    user_id = current_user["id"]
    user_role = current_user["role"]
    
    # Buscar aditivos ativos que se aplicam ao role do usuário
    active_addendums = await db.commission_addendums.find({
        "status": "active",
        "applies_to": user_role,
        "requires_signature": True
    }, {"_id": 0}).to_list(50)
    
    if not active_addendums:
        return {"pending": [], "has_pending": False}
    
    # Verificar quais o usuário já assinou
    signed = await db.addendum_signatures.find({"user_id": user_id}, {"addendum_id": 1, "_id": 0}).to_list(100)
    signed_ids = {s["addendum_id"] for s in signed}
    
    pending = [a for a in active_addendums if a["id"] not in signed_ids]
    
    return {
        "pending": pending,
        "has_pending": len(pending) > 0
    }

@api_router.get("/addendums/{addendum_id}")
async def get_addendum(addendum_id: str, current_user: dict = Depends(get_current_user)):
    """Retorna detalhes de um aditivo específico"""
    addendum = await db.commission_addendums.find_one({"id": addendum_id}, {"_id": 0})
    if not addendum:
        raise HTTPException(status_code=404, detail="Aditivo não encontrado")
    
    # Verificar se usuário já assinou
    user_id = current_user["id"]
    signature = await db.addendum_signatures.find_one({
        "addendum_id": addendum_id,
        "user_id": user_id
    }, {"_id": 0})
    
    return {
        "addendum": addendum,
        "signed": signature is not None,
        "signature": signature
    }

class AddendumSignRequest(BaseModel):
    signer_name: str
    signer_document: str

@api_router.post("/addendums/{addendum_id}/sign")
async def sign_addendum(
    addendum_id: str,
    request: AddendumSignRequest,
    req: Request,
    current_user: dict = Depends(get_current_user)
):
    """Assina um aditivo digital"""
    user_id = current_user["id"]
    user_email = current_user["email"]
    user_role = current_user["role"]
    
    # Buscar aditivo
    addendum = await db.commission_addendums.find_one({"id": addendum_id}, {"_id": 0})
    if not addendum:
        raise HTTPException(status_code=404, detail="Aditivo não encontrado")
    
    if addendum["status"] != "active":
        raise HTTPException(status_code=400, detail="Este aditivo não está ativo")
    
    if user_role not in addendum["applies_to"]:
        raise HTTPException(status_code=403, detail="Este aditivo não se aplica ao seu perfil")
    
    # Verificar se já assinou
    existing = await db.addendum_signatures.find_one({
        "addendum_id": addendum_id,
        "user_id": user_id
    })
    if existing:
        raise HTTPException(status_code=400, detail="Você já assinou este aditivo")
    
    # Validar dados
    if not request.signer_name or len(request.signer_name) < 3:
        raise HTTPException(status_code=400, detail="Nome completo é obrigatório")
    
    if not request.signer_document or len(request.signer_document) < 11:
        raise HTTPException(status_code=400, detail="CPF ou CNPJ é obrigatório")
    
    # Capturar IP e User-Agent
    ip_address = req.client.host if req.client else "unknown"
    forwarded_for = req.headers.get("x-forwarded-for")
    if forwarded_for:
        ip_address = forwarded_for.split(",")[0].strip()
    user_agent = req.headers.get("user-agent", "unknown")
    
    # Buscar entity_id
    entity_id = None
    if user_role == "contabilidade":
        entity = await db.contabilidades.find_one({"email": user_email}, {"_id": 0})
        if entity:
            entity_id = entity["id"]
    elif user_role == "representante":
        entity = await db.representantes.find_one({"email": user_email}, {"_id": 0})
        if entity:
            entity_id = entity["id"]
    
    # Criar registro de assinatura
    signature = {
        "id": str(uuid.uuid4()),
        "addendum_id": addendum_id,
        "addendum_version": addendum["version"],
        "user_id": user_id,
        "user_email": user_email,
        "user_role": user_role,
        "entity_id": entity_id,
        "signer_name": request.signer_name,
        "signer_document": request.signer_document,
        "accepted_at": datetime.now(timezone.utc).isoformat(),
        "ip_address": ip_address,
        "user_agent": user_agent
    }
    await db.addendum_signatures.insert_one(signature)
    
    # Log de evento
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "addendum_signed",
        "user_id": user_id,
        "entity_id": entity_id,
        "addendum_id": addendum_id,
        "addendum_version": addendum["version"],
        "message": f"Aditivo {addendum['title']} assinado por {request.signer_name}",
        "ip_address": ip_address,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "message": "Aditivo assinado com sucesso!",
        "signature_id": signature["id"],
        "signed_at": signature["accepted_at"]
    }

@api_router.get("/addendums/signatures/me")
async def get_my_addendum_signatures(current_user: dict = Depends(get_current_user)):
    """Retorna todas as assinaturas de aditivos do usuário"""
    user_id = current_user["id"]
    signatures = await db.addendum_signatures.find({"user_id": user_id}, {"_id": 0}).sort("accepted_at", -1).to_list(50)
    return {"signatures": signatures}

# ============ ADMIN: GERENCIAMENTO DE ADITIVOS ============

class CreateAddendumRequest(BaseModel):
    version: str
    title: str
    description: str
    applies_to: List[str]
    content_html: str
    content_text: str
    commission_rules: Dict[str, Any] = {}
    requires_signature: bool = True

@api_router.post("/admin/addendums")
async def create_addendum(
    request: CreateAddendumRequest,
    current_user: dict = Depends(get_current_user)
):
    """Cria um novo aditivo (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    addendum = {
        "id": str(uuid.uuid4()),
        "version": request.version,
        "title": request.title,
        "description": request.description,
        "applies_to": request.applies_to,
        "content_html": request.content_html,
        "content_text": request.content_text,
        "commission_rules": request.commission_rules,
        "status": "draft",
        "effective_date": None,
        "superseded_by": None,
        "created_by": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "published_at": None,
        "requires_signature": request.requires_signature
    }
    await db.commission_addendums.insert_one(addendum)
    
    return {"message": "Aditivo criado", "addendum_id": addendum["id"]}

@api_router.post("/admin/addendums/{addendum_id}/publish")
async def publish_addendum(
    addendum_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Publica um aditivo, tornando-o ativo (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    addendum = await db.commission_addendums.find_one({"id": addendum_id})
    if not addendum:
        raise HTTPException(status_code=404, detail="Aditivo não encontrado")
    
    if addendum["status"] == "active":
        raise HTTPException(status_code=400, detail="Aditivo já está ativo")
    
    # Superseder aditivos anteriores do mesmo tipo
    await db.commission_addendums.update_many(
        {
            "status": "active",
            "applies_to": {"$in": addendum["applies_to"]}
        },
        {
            "$set": {
                "status": "superseded",
                "superseded_by": addendum_id
            }
        }
    )
    
    # Ativar este aditivo
    await db.commission_addendums.update_one(
        {"id": addendum_id},
        {
            "$set": {
                "status": "active",
                "published_at": datetime.now(timezone.utc).isoformat(),
                "effective_date": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"message": "Aditivo publicado com sucesso"}

@api_router.get("/admin/addendums/signatures")
async def get_all_addendum_signatures(
    current_user: dict = Depends(get_current_user),
    addendum_id: Optional[str] = None
):
    """Lista todas as assinaturas de aditivos (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if addendum_id:
        query["addendum_id"] = addendum_id
    
    signatures = await db.addendum_signatures.find(query, {"_id": 0}).sort("accepted_at", -1).to_list(500)
    return {"signatures": signatures, "total": len(signatures)}

@api_router.post("/admin/addendums/seed-default")
async def seed_default_addendum(current_user: dict = Depends(get_current_user)):
    """Cria o aditivo padrão v1.0 se não existir (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    existing = await db.commission_addendums.find_one({"version": "1.0", "status": "active", "title": {"$regex": "Comissões"}})
    if existing:
        return {"message": "Aditivo v1.0 já existe", "addendum_id": existing["id"]}
    
    addendum = {
        "id": str(uuid.uuid4()),
        "version": ADDENDUM_COMMISSION_V1["version"],
        "title": ADDENDUM_COMMISSION_V1["title"],
        "description": ADDENDUM_COMMISSION_V1["description"],
        "applies_to": ["contabilidade", "representante"],
        "content_html": ADDENDUM_COMMISSION_V1["content_html"],
        "content_text": ADDENDUM_COMMISSION_V1["content_text"],
        "commission_rules": ADDENDUM_COMMISSION_V1["commission_rules"],
        "status": "active",
        "effective_date": datetime.now(timezone.utc).isoformat(),
        "superseded_by": None,
        "created_by": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "published_at": datetime.now(timezone.utc).isoformat(),
        "requires_signature": True,
        "addendum_type": "commission"
    }
    await db.commission_addendums.insert_one(addendum)
    
    return {"message": "Aditivo v1.0 criado e ativado", "addendum_id": addendum["id"]}

@api_router.post("/admin/addendums/seed-brand-policy")
async def seed_brand_policy_addendum(current_user: dict = Depends(get_current_user)):
    """Cria o aditivo de Política de Marca v1.0 se não existir (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    existing = await db.commission_addendums.find_one({
        "status": "active", 
        "addendum_type": "brand_policy"
    })
    if existing:
        return {"message": "Aditivo de Política de Marca já existe", "addendum_id": existing["id"]}
    
    addendum = {
        "id": str(uuid.uuid4()),
        "version": ADDENDUM_BRAND_POLICY_V1["version"],
        "title": ADDENDUM_BRAND_POLICY_V1["title"],
        "description": ADDENDUM_BRAND_POLICY_V1["description"],
        "addendum_type": "brand_policy",
        "applies_to": ["contabilidade", "representante"],
        "content_html": ADDENDUM_BRAND_POLICY_V1["content_html"],
        "content_text": ADDENDUM_BRAND_POLICY_V1["content_text"],
        "policy_rules": ADDENDUM_BRAND_POLICY_V1["policy_rules"],
        "status": "active",
        "effective_date": datetime.now(timezone.utc).isoformat(),
        "superseded_by": None,
        "created_by": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "published_at": datetime.now(timezone.utc).isoformat(),
        "requires_signature": True
    }
    await db.commission_addendums.insert_one(addendum)
    
    return {"message": "Aditivo de Política de Marca v1.0 criado e ativado", "addendum_id": addendum["id"]}

# ============ TAREFA 8: CHECKOUT / CONTRATAÇÃO IMEDIATA ============

# Planos com faixa regressiva
PLANOS_NR1 = [
    {"faixa": "1-50", "nome": "Starter", "preco_por_colaborador": 3.98, "minimo": 199, "recursos": ["Avaliações ilimitadas", "Dashboard em tempo real", "Relatórios PDF", "1 campanha por mês", "Suporte por email"]},
    {"faixa": "51-200", "nome": "Professional", "preco_por_colaborador": 1.75, "minimo": 349, "recursos": ["Campanhas ilimitadas", "Segmentação por setor/turno", "Planos de ação automáticos", "Treinamentos inclusos", "Suporte prioritário"]},
    {"faixa": "201-300", "nome": "Business", "preco_por_colaborador": 1.83, "minimo": 549, "recursos": ["Multi-unidades/filiais", "Exportação de dados", "API de integração", "Gerente de conta dedicado"]},
    {"faixa": "301-1000", "nome": "Enterprise", "preco_por_colaborador": 0.85, "minimo": 849, "recursos": ["SSO/SAML", "Customização de relatórios", "Consultoria trimestral", "SLA garantido"]},
    {"faixa": "1000+", "nome": "Corporate", "preco_por_colaborador": None, "minimo": None, "recursos": ["Ambiente dedicado", "Integração ERP/RH", "Treinamento in-company", "Equipe exclusiva"]}
]

class CheckoutRequest(BaseModel):
    """Dados para contratação imediata"""
    empresa_nome: str
    cnpj: str
    cidade: str
    estado: str
    num_colaboradores: int
    email_rh: EmailStr
    nome_rh: str
    telefone: Optional[str] = None
    # Rastreio de origem
    cont_id: Optional[str] = None
    rep_id: Optional[str] = None

def calcular_plano(num_colaboradores: int) -> dict:
    """Calcula o plano baseado no número de colaboradores"""
    if num_colaboradores <= 50:
        plano = PLANOS_NR1[0]
    elif num_colaboradores <= 200:
        plano = PLANOS_NR1[1]
    elif num_colaboradores <= 300:
        plano = PLANOS_NR1[2]
    elif num_colaboradores <= 1000:
        plano = PLANOS_NR1[3]
    else:
        plano = PLANOS_NR1[4]
    
    if plano["preco_por_colaborador"]:
        valor_calculado = num_colaboradores * plano["preco_por_colaborador"]
        valor_final = max(valor_calculado, plano["minimo"])
    else:
        valor_final = None  # Sob consulta
    
    return {
        "nome": plano["nome"],
        "faixa": plano["faixa"],
        "preco_por_colaborador": plano["preco_por_colaborador"],
        "minimo": plano["minimo"],
        "valor_mensal": round(valor_final, 2) if valor_final else None,
        "recursos": plano["recursos"]
    }

@api_router.get("/checkout_legacy/planos")
async def get_planos():
    """Retorna todos os planos disponíveis"""
    return {"planos": PLANOS_NR1}

@api_router.post("/checkout_legacy/calcular")
async def calcular_preco(num_colaboradores: int):
    """Calcula o preço baseado no número de colaboradores"""
    if num_colaboradores < 1:
        raise HTTPException(status_code=400, detail="Número de colaboradores deve ser maior que 0")
    
    plano = calcular_plano(num_colaboradores)
    return {
        "num_colaboradores": num_colaboradores,
        "plano": plano
    }

@api_router.post("/checkout_legacy/contratar")
async def contratar_imediato(data: CheckoutRequest, background_tasks: BackgroundTasks):
    """
    Contratação imediata - Cria empresa ATIVA e usuário RH
    MVP: Sem gateway de pagamento (faturamento posterior)
    """
    # Verificar se email já existe
    existing_user = await db.users.find_one({"email": data.email_rh}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Este email já está cadastrado. Faça login.")
    
    # Verificar CNPJ
    existing_empresa = await db.empresas.find_one({"cnpj": data.cnpj}, {"_id": 0})
    if existing_empresa:
        raise HTTPException(status_code=400, detail="Esta empresa já está cadastrada. Entre em contato com o suporte.")
    
    # Calcular plano
    plano = calcular_plano(data.num_colaboradores)
    
    # Gerar senha temporária
    senha_temp = generate_temp_password()
    hashed_password = bcrypt.hashpw(senha_temp.encode(), bcrypt.gensalt()).decode()
    
    # Criar empresa ATIVA
    empresa_id = str(uuid.uuid4())
    empresa = {
        "id": empresa_id,
        "name": data.empresa_nome,
        "cnpj": data.cnpj,
        "city": data.cidade,
        "state": data.estado,
        "employees_count": str(data.num_colaboradores),
        "sectors": [],
        "shifts": [],
        "cont_id": data.cont_id,
        "rep_id": data.rep_id,
        "is_active": True,
        "has_portal": True,
        "has_telemedicina": False,
        "finance_email": data.email_rh,
        "asaas_customer_id": None,
        "created_at": datetime.now(timezone.utc),
        # Ownership
        "rep_owner_id": data.rep_id,
        "accounting_owner_id": data.cont_id,
        "ownership_expires_at": None,
        "ownership_status": "converted"  # Já é cliente pagante
    }
    await db.empresas.insert_one(empresa)
    
    # Criar usuário RH
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": data.email_rh,
        "password_hash": hashed_password,  # Fixed: use password_hash to match login endpoint
        "name": data.nome_rh,
        "role": "empresa",
        "empresa_id": empresa_id,
        "phone": data.telefone,
        "status": "active",
        "must_change_password": True,
        "created_at": datetime.now(timezone.utc)
    }
    await db.users.insert_one(user)
    
    # Criar assinatura ativa
    subscription = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "plano": plano["nome"],
        "valor_mensal": plano["valor_mensal"],
        "num_colaboradores": data.num_colaboradores,
        "status": "active",
        "data_inicio": datetime.now(timezone.utc).isoformat(),
        "proximo_vencimento": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.subscriptions.insert_one(subscription)
    
    # Registrar contratação
    contratacao = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "user_id": user_id,
        "plano": plano,
        "origem": {
            "cont_id": data.cont_id,
            "rep_id": data.rep_id
        },
        "status": "pendente_pagamento",  # MVP sem gateway
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.contratacoes.insert_one(contratacao)
    
    # Enviar email de boas-vindas com credenciais
    app_url = os.environ.get('APP_URL', 'https://portal-refactor-2.preview.emergentagent.com')
    email_subject = "🎉 Bem-vindo à Contabilidade Oficial NR-1!"
    email_html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0;">Bem-vindo(a), {data.nome_rh}!</h1>
        </div>
        
        <div style="padding: 30px; background: #f8fafc;">
            <p style="font-size: 16px; color: #334155;">
                Sua empresa <strong>{data.empresa_nome}</strong> foi cadastrada com sucesso no plano <strong>{plano['nome']}</strong>.
            </p>
            
            <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0; border: 1px solid #e2e8f0;">
                <h3 style="color: #0d9488; margin-top: 0;">📧 Seus dados de acesso:</h3>
                <p><strong>Email:</strong> {data.email_rh}</p>
                <p><strong>Senha temporária:</strong> <code style="background: #f1f5f9; padding: 4px 8px; border-radius: 4px;">{senha_temp}</code></p>
                <p style="color: #64748b; font-size: 14px;">⚠️ Você deverá trocar a senha no primeiro acesso.</p>
            </div>
            
            <div style="background: #ecfdf5; border-radius: 8px; padding: 20px; margin: 20px 0; border: 1px solid #6ee7b7;">
                <h3 style="color: #059669; margin-top: 0;">🎓 Próximo passo: Treinamento</h3>
                <p>Preparamos 3 vídeos rápidos para você começar a usar a plataforma imediatamente:</p>
                <ol style="color: #334155;">
                    <li>Como cadastrar setores, cargos e colaboradores</li>
                    <li>Como criar campanha e distribuir via WhatsApp/QR</li>
                    <li>Como ler o dashboard e gerar PDF</li>
                </ol>
                <a href="{app_url}/treinamento-inicio" 
                   style="display: inline-block; background: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
                    Assistir Treinamento
                </a>
            </div>
            
            <div style="text-align: center; margin-top: 30px;">
                <a href="{app_url}/login" 
                   style="display: inline-block; background: #1e293b; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                    Acessar Plataforma
                </a>
            </div>
        </div>
        
        <div style="background: #1e293b; padding: 20px; text-align: center; border-radius: 0 0 8px 8px;">
            <p style="color: #94a3b8; margin: 0; font-size: 14px;">
                CONTABILIDADE OFICIAL NR-1 — Gestão de Riscos Psicossociais
            </p>
        </div>
    </div>
    """
    
    # Enviar email (background) - using correct send_email signature
    background_tasks.add_task(
        send_email,
        to_email=data.email_rh,
        to_name=data.nome_rh,
        subject=email_subject,
        html_content=email_html,
        text_content=f"Bem-vindo! Login: {data.email_rh} | Senha: {senha_temp} | Acesse: {app_url}/login",
        template_type="checkout_welcome",
        metadata={"empresa_id": empresa_id, "plano": plano["nome"]},
        db=db
    )
    
    # Notificar parceiros (se houver)
    if data.cont_id:
        notification = {
            "id": str(uuid.uuid4()),
            "user_id": data.cont_id,
            "type": "nova_empresa_contratou",
            "title": "Nova empresa contratou!",
            "message": f"{data.empresa_nome} acabou de contratar o plano {plano['nome']}",
            "read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notification)
    
    return {
        "success": True,
        "message": "Contratação realizada com sucesso!",
        "empresa_id": empresa_id,
        "email": data.email_rh,
        "senha_temporaria": senha_temp,  # Mostrar na tela de sucesso
        "plano": plano,
        "links": {
            "login": f"{app_url}/login",
            "treinamento": f"{app_url}/treinamento-inicio"
        }
    }

# Vídeos de treinamento onboarding
VIDEOS_TREINAMENTO_ONBOARDING = [
    {
        "id": "1",
        "titulo": "Como cadastrar setores, cargos e colaboradores",
        "descricao": "Aprenda a configurar a estrutura da sua empresa para segmentar as avaliações NR-1.",
        "duracao": "5 min",
        "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ",  # Placeholder
        "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
    },
    {
        "id": "2",
        "titulo": "Como criar campanha e distribuir via WhatsApp/QR",
        "descricao": "Veja como criar uma rodada de avaliação e distribuir para seus colaboradores.",
        "duracao": "7 min",
        "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ",  # Placeholder
        "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
    },
    {
        "id": "3",
        "titulo": "Como ler o dashboard e gerar PDF",
        "descricao": "Entenda os resultados da avaliação e gere relatórios para evidência.",
        "duracao": "6 min",
        "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ",  # Placeholder
        "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
    }
]

@api_router.get("/treinamento_legacy/onboarding")
async def get_treinamento_onboarding():
    """Retorna os vídeos de onboarding (público)"""
    return {
        "videos": VIDEOS_TREINAMENTO_ONBOARDING,
        "total": len(VIDEOS_TREINAMENTO_ONBOARDING)
    }

# ============ TAREFA 9: SIMULADORES DE GANHOS E COMISSIONAMENTO ============

# Configuração de comissões - REGRAS OFICIAIS PADRONIZADAS
COMMISSION_CONFIG = {
    "contabilidade": {
        "percentual": 0.20,  # 20% comissão recorrente mensal (PADRÃO OFICIAL)
        "descricao": "20% do valor recorrente mensal das empresas ativas"
    },
    "representante": {
        "percentual": 0.20,  # 20% comissão recorrente mensal (PADRÃO OFICIAL)
        "bonus_primeira_ativacao": 400.00,  # R$ 400 na 1ª empresa da contabilidade
        "descricao": "20% do valor recorrente mensal + R$ 400 bônus primeira ativação"
    },
    "preco_por_colaborador": 3.90,  # Preço médio por colaborador
    "ticket_medio": 299,  # Ticket médio por empresa
    "regras": {
        "PERC_CONTABILIDADE": 20,
        "PERC_REPRESENTANTE": 20,
        "BONUS_PRIMEIRA_ATIVACAO": 400,
        "descricao_bonus": "R$ 400 na primeira ativação da primeira empresa de cada contabilidade vinculada"
    }
}

class SimuladorInput(BaseModel):
    """Entrada do simulador de ganhos"""
    num_empresas: int = 10
    colaboradores_medio: int = 50
    preco_por_colaborador: float = 3.90
    comissao_percentual: float = 20.0  # Em percentual (20 = 20%) - PADRÃO OFICIAL
    incluir_niveis: bool = False

@api_router.get("/comissoes/config")
async def get_commission_config():
    """Retorna configuração de comissões - REGRAS OFICIAIS PADRONIZADAS"""
    return COMMISSION_CONFIG

@api_router.post("/comissoes/simular")
async def simular_ganhos(data: SimuladorInput):
    """
    Simula ganhos potenciais baseado nos parâmetros
    Retorna cenários conservador, realista e agressivo
    """
    # Receita bruta por empresa = colaboradores * preço
    receita_por_empresa = data.colaboradores_medio * data.preco_por_colaborador
    
    # Receita total mensal
    receita_total = receita_por_empresa * data.num_empresas
    
    # Comissão do parceiro
    comissao_decimal = data.comissao_percentual / 100
    comissao_mensal = receita_total * comissao_decimal
    
    # Cenários
    cenarios = {
        "conservador": {
            "multiplicador": 0.7,
            "empresas": int(data.num_empresas * 0.7),
            "mensal": round(comissao_mensal * 0.7, 2),
            "anual": round(comissao_mensal * 0.7 * 12, 2)
        },
        "realista": {
            "multiplicador": 1.0,
            "empresas": data.num_empresas,
            "mensal": round(comissao_mensal, 2),
            "anual": round(comissao_mensal * 12, 2)
        },
        "agressivo": {
            "multiplicador": 1.5,
            "empresas": int(data.num_empresas * 1.5),
            "mensal": round(comissao_mensal * 1.5, 2),
            "anual": round(comissao_mensal * 1.5 * 12, 2)
        }
    }
    
    # Adicionar níveis 2 e 3 se solicitado
    if data.incluir_niveis:
        # Assumir que cada empresa indica em média 2 outras
        empresas_nivel2 = data.num_empresas * 2
        empresas_nivel3 = empresas_nivel2 * 1.5
        
        comissao_nivel2 = empresas_nivel2 * receita_por_empresa * 0.05
        comissao_nivel3 = empresas_nivel3 * receita_por_empresa * 0.02
        
        for cenario in cenarios.values():
            mult = cenario["multiplicador"]
            cenario["nivel_2_mensal"] = round(comissao_nivel2 * mult, 2)
            cenario["nivel_3_mensal"] = round(comissao_nivel3 * mult, 2)
            cenario["total_com_niveis_mensal"] = round(
                cenario["mensal"] + cenario["nivel_2_mensal"] + cenario["nivel_3_mensal"], 2
            )
            cenario["total_com_niveis_anual"] = round(cenario["total_com_niveis_mensal"] * 12, 2)
    
    return {
        "parametros": {
            "num_empresas": data.num_empresas,
            "colaboradores_medio": data.colaboradores_medio,
            "preco_por_colaborador": data.preco_por_colaborador,
            "comissao_percentual": data.comissao_percentual,
            "receita_por_empresa": round(receita_por_empresa, 2)
        },
        "cenarios": cenarios
    }

@api_router.get("/comissoes/meu-ledger")
async def get_meu_ledger(current_user: dict = Depends(get_current_user)):
    """
    Retorna o ledger de comissões do usuário logado
    - Previsto: comissões de empresas ativas na carteira
    - Aprovado: comissões confirmadas aguardando saque
    - Pago: comissões já sacadas
    REGRAS OFICIAIS: 20% para ambos + R$ 400 bônus para representante
    """
    user_id = current_user["id"]
    user_role = current_user["role"]
    
    # Buscar empresas na carteira do usuário - REGRAS OFICIAIS (20% para todos)
    if user_role == "contabilidade":
        empresas = await db.empresas.find({
            "accounting_owner_id": user_id,
            "is_active": True
        }, {"_id": 0}).to_list(500)
        comissao_percentual = COMMISSION_CONFIG["contabilidade"]["percentual"]  # 20%
    elif user_role == "representante":
        empresas = await db.empresas.find({
            "rep_owner_id": user_id,
            "is_active": True
        }, {"_id": 0}).to_list(500)
        comissao_percentual = COMMISSION_CONFIG["representante"]["percentual"]  # 20%
    else:
        return {"error": "Apenas parceiros podem acessar o ledger de comissões"}
    
    # Calcular previsto
    previsto = 0
    for emp in empresas:
        try:
            num_colab = int(emp.get("employees_count", "0").split("-")[0]) or 30
        except:
            num_colab = 30
        receita = num_colab * COMMISSION_CONFIG["preco_por_colaborador"]
        previsto += receita * comissao_percentual
    
    # Buscar comissões aprovadas (aguardando saque)
    comissoes_aprovadas = await db.commissions.find({
        "user_id": user_id,
        "status": "approved"
    }, {"_id": 0}).to_list(500)
    aprovado = sum(c.get("amount", 0) for c in comissoes_aprovadas)
    
    # Buscar comissões pagas
    comissoes_pagas = await db.commissions.find({
        "user_id": user_id,
        "status": "paid"
    }, {"_id": 0}).to_list(500)
    pago = sum(c.get("amount", 0) for c in comissoes_pagas)
    
    # Histórico recente
    historico = await db.commissions.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    # Buscar saques
    saques = await db.payouts.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(5).to_list(5)
    
    return {
        "resumo": {
            "previsto_mensal": round(previsto, 2),
            "previsto_anual": round(previsto * 12, 2),
            "aprovado": round(aprovado, 2),
            "pago_total": round(pago, 2),
            "saldo_disponivel": round(aprovado, 2)  # Disponível para saque
        },
        "carteira": {
            "total_empresas": len(empresas),
            "comissao_percentual": comissao_percentual * 100
        },
        "historico": historico,
        "saques_recentes": saques
    }

@api_router.get("/comissoes/detalhamento/{mes}")
async def get_comissoes_detalhamento(mes: str, current_user: dict = Depends(get_current_user)):
    """
    Retorna detalhamento das comissões de um mês específico
    Formato do mês: YYYY-MM (ex: 2026-01)
    """
    user_id = current_user["id"]
    
    # Buscar comissões do mês
    try:
        ano, mes_num = mes.split("-")
        inicio = datetime(int(ano), int(mes_num), 1, tzinfo=timezone.utc)
        if int(mes_num) == 12:
            fim = datetime(int(ano) + 1, 1, 1, tzinfo=timezone.utc)
        else:
            fim = datetime(int(ano), int(mes_num) + 1, 1, tzinfo=timezone.utc)
    except:
        raise HTTPException(status_code=400, detail="Formato de mês inválido. Use YYYY-MM")
    
    comissoes = await db.commissions.find({
        "user_id": user_id,
        "created_at": {"$gte": inicio.isoformat(), "$lt": fim.isoformat()}
    }, {"_id": 0}).to_list(500)
    
    # Agrupar por empresa
    por_empresa = {}
    for c in comissoes:
        emp_id = c.get("empresa_id", "unknown")
        if emp_id not in por_empresa:
            por_empresa[emp_id] = {
                "empresa_id": emp_id,
                "empresa_nome": c.get("empresa_nome", "Empresa"),
                "total": 0,
                "transacoes": []
            }
        por_empresa[emp_id]["total"] += c.get("amount", 0)
        por_empresa[emp_id]["transacoes"].append(c)
    
    total_mes = sum(c.get("amount", 0) for c in comissoes)
    
    return {
        "mes": mes,
        "total": round(total_mes, 2),
        "por_empresa": list(por_empresa.values()),
        "total_transacoes": len(comissoes)
    }

# ============ TAREFA 10 & 11: PÁGINAS PÚBLICAS LGPD, METODOLOGIA, EVIDÊNCIAS ============

from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY

@api_router.get("/public/lgpd-checklist-pdf")
async def generate_lgpd_checklist_pdf():
    """Gera PDF do Checklist LGPD & Segurança (público, sem autenticação) - Versão reformatada"""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.lib.units import cm
    from reportlab.lib.enums import TA_CENTER
    import hashlib
    
    buffer = io.BytesIO()
    
    # Gerar ID único e hash do documento
    doc_id = f"LGPD-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:8].upper()}"
    hash_input = f"{doc_id}{datetime.now(timezone.utc).isoformat()}"
    doc_hash = hashlib.sha256(hash_input.encode()).hexdigest()[:12].upper()
    
    # Footer function para todas as páginas
    def add_footer(canvas_obj, doc):
        canvas_obj.saveState()
        canvas_obj.setFont('Helvetica', 8)
        canvas_obj.setFillColor(colors.HexColor("#64748b"))
        canvas_obj.drawString(2*cm, 1.5*cm, f"ID: {doc_id} | Hash: {doc_hash}")
        canvas_obj.drawRightString(A4[0] - 2*cm, 1.5*cm, f"Página {doc.page}")
        canvas_obj.drawCentredString(A4[0]/2, 1*cm, "NR-1 SOCIAL — Conformidade Empresarial + Conformidade NR-1 — www.drline.com.br")
        canvas_obj.restoreState()
    
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2.5*cm, leftMargin=2*cm, rightMargin=2*cm)
    
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='DocTitle', fontSize=16, spaceAfter=6, alignment=1, textColor=colors.HexColor("#0d9488"), fontName='Helvetica-Bold'))
    styles.add(ParagraphStyle(name='DocSubtitle', fontSize=10, spaceAfter=15, alignment=1, textColor=colors.HexColor("#64748b")))
    styles.add(ParagraphStyle(name='SectionHeader', fontSize=11, spaceAfter=8, spaceBefore=14, textColor=colors.white, fontName='Helvetica-Bold', backColor=colors.HexColor("#0d9488"), leftIndent=6, rightIndent=6))
    styles.add(ParagraphStyle(name='CheckItem', fontSize=9, spaceAfter=3, leftIndent=12, textColor=colors.HexColor("#334155")))
    styles.add(ParagraphStyle(name='InfoBox', fontSize=8, spaceAfter=2, textColor=colors.HexColor("#64748b"), fontName='Helvetica-Oblique'))
    styles.add(ParagraphStyle(name='FooterNote', fontSize=8, spaceBefore=15, alignment=1, textColor=colors.HexColor("#94a3b8")))
    
    elements = []
    
    # ============== CABEÇALHO ==============
    elements.append(Paragraph("CHECKLIST LGPD & SEGURANÇA DE DADOS", styles['DocTitle']))
    elements.append(Paragraph("NR-1 SOCIAL — Telemedicina Empresarial + Conformidade NR-1", styles['DocSubtitle']))
    
    # Box de metadados
    meta_data = [
        [f"ID do Documento: {doc_id}", f"Data Geração: {datetime.now(timezone.utc).strftime('%d/%m/%Y %H:%M')} UTC"],
        [f"Hash de Integridade: {doc_hash}", "Versão: 1.0"]
    ]
    meta_table = Table(meta_data, colWidths=[8.5*cm, 8.5*cm])
    meta_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor("#64748b")),
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#f1f5f9")),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 12))
    
    # ============== SEÇÃO 1 ==============
    elements.append(Paragraph("1. DADOS COLETADOS E FINALIDADE", styles['SectionHeader']))
    elements.append(Paragraph("✓ <b>Dados mínimos:</b> setor, cargo, turno (sem identificação pessoal nas avaliações)", styles['CheckItem']))
    elements.append(Paragraph("✓ <b>Finalidade:</b> gestão de riscos psicossociais e geração de evidências para NR-1/PGR", styles['CheckItem']))
    elements.append(Paragraph("✓ <b>Base legal:</b> cumprimento de obrigação legal (NR-1) e interesse legítimo", styles['CheckItem']))
    elements.append(Paragraph("✓ <b>Retenção:</b> 24 meses padrão (configurável conforme política da empresa)", styles['CheckItem']))
    elements.append(Paragraph("✓ <b>Direitos do titular:</b> acesso, correção, exclusão, portabilidade quando aplicável", styles['CheckItem']))
    
    # ============== SEÇÃO 2 ==============
    elements.append(Paragraph("2. SEGURANÇA TÉCNICA E CONTROLES", styles['SectionHeader']))
    elements.append(Paragraph("✓ Controle de acesso por perfil (Admin, RH, Contabilidade, Representante)", styles['CheckItem']))
    elements.append(Paragraph("✓ Logs de acesso e alterações (Audit Trail) com data/hora/IP", styles['CheckItem']))
    elements.append(Paragraph("✓ Tokens com expiração para aceites e links de pesquisa", styles['CheckItem']))
    elements.append(Paragraph("✓ Backup automático com política de retenção e recuperação", styles['CheckItem']))
    elements.append(Paragraph("✓ Criptografia em trânsito (HTTPS/TLS 1.3) e armazenamento seguro", styles['CheckItem']))
    elements.append(Paragraph("✓ Política de senha forte e reset seguro por email com token", styles['CheckItem']))
    elements.append(Paragraph("✓ Multi-tenant: isolamento de dados entre empresas", styles['CheckItem']))
    
    # ============== SEÇÃO 3 ==============
    elements.append(Paragraph("3. GOVERNANÇA E MATRIZ DE ACESSO", styles['SectionHeader']))
    
    # Tabela de matriz de acesso
    access_matrix = [
        ["Perfil", "Dados Próprios", "Outras Empresas", "Exportação", "Auditoria"],
        ["Empresa-RH", "✓ Total", "✗ Bloqueado", "✓ Próprios", "✓ Próprios"],
        ["Contabilidade", "✓ Carteira", "✗ Bloqueado", "✓ Carteira", "✗ Não"],
        ["Representante", "✓ Funil", "✗ Bloqueado", "✓ Próprios", "✗ Não"],
        ["Admin", "✓ Total", "✓ Total", "✓ Total", "✓ Total"],
    ]
    access_table = Table(access_matrix, colWidths=[3.2*cm, 3*cm, 3*cm, 3*cm, 3*cm])
    access_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0d9488")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.HexColor("#334155")),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    elements.append(Spacer(1, 4))
    elements.append(access_table)
    
    # ============== SEÇÃO 4 ==============
    elements.append(Paragraph("4. K-ANONIMATO E PRIVACIDADE", styles['SectionHeader']))
    elements.append(Paragraph("✓ Regra N mínimo: resultados por grupo só exibidos se ≥5 respostas", styles['CheckItem']))
    elements.append(Paragraph("✓ Grupos menores são agregados no resultado geral (sem identificação)", styles['CheckItem']))
    elements.append(Paragraph("✓ Respostas são 100% anônimas — não vinculadas a colaboradores", styles['CheckItem']))
    elements.append(Paragraph("✓ Modo microempresa: agregação total para empresas <10 colaboradores", styles['CheckItem']))
    elements.append(Paragraph("✓ RH nunca visualiza respostas individuais", styles['CheckItem']))
    
    # ============== SEÇÃO 5 ==============
    elements.append(Paragraph("5. PROCEDIMENTO DE INCIDENTES", styles['SectionHeader']))
    elements.append(Paragraph("✓ Canal de contato: suporte@drline.com.br", styles['CheckItem']))
    elements.append(Paragraph("✓ Prazo interno de análise: até 72 horas úteis", styles['CheckItem']))
    elements.append(Paragraph("✓ Registro e documentação de todos os incidentes", styles['CheckItem']))
    elements.append(Paragraph("✓ Comunicação ao titular e ANPD quando aplicável (conforme LGPD)", styles['CheckItem']))
    elements.append(Paragraph("✓ Plano de resposta a incidentes documentado", styles['CheckItem']))
    
    # ============== SEÇÃO 6 ==============
    elements.append(Paragraph("6. GERAÇÃO DE EVIDÊNCIAS", styles['SectionHeader']))
    elements.append(Paragraph("✓ Relatórios PDF com ID único, hash de integridade e versionamento", styles['CheckItem']))
    elements.append(Paragraph("✓ Logs de campanha (início, fim, taxa de resposta, responsável)", styles['CheckItem']))
    elements.append(Paragraph("✓ Trilha de auditoria completa com IP e timestamp", styles['CheckItem']))
    elements.append(Paragraph("✓ Exportação de dossiê de evidências para PGR/NR-1/Fiscalização", styles['CheckItem']))
    elements.append(Paragraph("✓ Assinatura digital de fechamento de ciclo", styles['CheckItem']))
    
    # ============== NOTA FINAL ==============
    elements.append(Spacer(1, 15))
    elements.append(Paragraph("Este documento comprova a adoção de medidas técnicas e organizacionais para proteção de dados pessoais em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018).", styles['FooterNote']))
    
    doc.build(elements, onFirstPage=add_footer, onLaterPages=add_footer)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=checklist-lgpd-seguranca-drline.pdf"}
    )

@api_router.get("/public/relatorio-exemplo-pdf")
async def generate_relatorio_exemplo_pdf():
    """Gera PDF de Relatório Exemplo para PGR (público, dados fictícios)"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=30, bottomMargin=30)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=16, textColor=HexColor('#0d9488'), alignment=TA_CENTER, spaceAfter=5)
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=11, textColor=HexColor('#64748b'), alignment=TA_CENTER, spaceAfter=20)
    section_style = ParagraphStyle('Section', parent=styles['Heading2'], fontSize=12, textColor=HexColor('#1e293b'), spaceBefore=15, spaceAfter=8, backColor=HexColor('#f1f5f9'))
    normal_style = ParagraphStyle('Normal', parent=styles['Normal'], fontSize=10, spaceAfter=6)
    bullet_style = ParagraphStyle('Bullet', parent=styles['Normal'], fontSize=9, leftIndent=15, spaceBefore=2, spaceAfter=2)
    highlight_style = ParagraphStyle('Highlight', parent=styles['Normal'], fontSize=11, textColor=HexColor('#0d9488'), spaceBefore=5, spaceAfter=5)
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, textColor=HexColor('#94a3b8'), alignment=TA_CENTER, spaceBefore=20)
    
    elements = []
    
    # Header
    elements.append(Paragraph("RELATÓRIO DE AVALIAÇÃO PSICOSSOCIAL NR-1", title_style))
    elements.append(Paragraph("Anexo para Programa de Gerenciamento de Riscos (PGR)", subtitle_style))
    elements.append(Paragraph("*** DOCUMENTO EXEMPLO - DADOS FICTÍCIOS ***", ParagraphStyle('Warning', parent=styles['Normal'], fontSize=10, textColor=HexColor('#dc2626'), alignment=TA_CENTER, spaceAfter=15)))
    
    # Dados da Empresa
    elements.append(Paragraph("1. IDENTIFICAÇÃO", section_style))
    elements.append(Paragraph("<b>Empresa:</b> Empresa Exemplo LTDA", normal_style))
    elements.append(Paragraph("<b>CNPJ:</b> 00.000.000/0001-00", normal_style))
    elements.append(Paragraph("<b>Período da Campanha:</b> 01/01/2026 a 15/01/2026", normal_style))
    elements.append(Paragraph("<b>Responsável RH:</b> Maria Silva", normal_style))
    
    # Participação
    elements.append(Paragraph("2. PARTICIPAÇÃO", section_style))
    elements.append(Paragraph("<b>Total de colaboradores elegíveis:</b> 150", normal_style))
    elements.append(Paragraph("<b>Respostas recebidas:</b> 127 (84,7%)", normal_style))
    elements.append(Paragraph("<b>Meta mínima por grupo:</b> 5 respostas", normal_style))
    
    # Tabela de participação por setor
    participation_data = [
        ['Setor', 'Elegíveis', 'Respostas', 'Taxa'],
        ['Administrativo', '45', '42', '93%'],
        ['Operacional', '80', '65', '81%'],
        ['Comercial', '25', '20', '80%'],
    ]
    participation_table = Table(participation_data, colWidths=[150, 80, 80, 60])
    participation_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), HexColor('#ffffff')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#e2e8f0')),
        ('BACKGROUND', (0, 1), (-1, -1), HexColor('#f8fafc')),
    ]))
    elements.append(participation_table)
    elements.append(Spacer(1, 10))
    
    # Resultado Geral
    elements.append(Paragraph("3. RESULTADO GERAL", section_style))
    elements.append(Paragraph("<b>Nível de Risco Geral:</b> <font color='#f59e0b'>MÉDIO</font>", highlight_style))
    elements.append(Paragraph("<b>Score médio:</b> 58/100 pontos", normal_style))
    
    # Distribuição de risco
    risk_data = [
        ['Nível de Risco', 'Quantidade', 'Percentual'],
        ['Baixo (0-40)', '38', '30%'],
        ['Médio (41-70)', '71', '56%'],
        ['Alto (71-100)', '18', '14%'],
    ]
    risk_table = Table(risk_data, colWidths=[150, 100, 100])
    risk_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), HexColor('#1e293b')),
        ('TEXTCOLOR', (0, 0), (-1, 0), HexColor('#ffffff')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#e2e8f0')),
        ('BACKGROUND', (0, 1), (0, 1), HexColor('#dcfce7')),
        ('BACKGROUND', (0, 2), (0, 2), HexColor('#fef3c7')),
        ('BACKGROUND', (0, 3), (0, 3), HexColor('#fee2e2')),
    ]))
    elements.append(risk_table)
    elements.append(Spacer(1, 10))
    
    # Resultado por Setor
    elements.append(Paragraph("4. RESULTADO POR SETOR", section_style))
    sector_data = [
        ['Setor', 'Risco', 'Score', 'Ação Prioritária'],
        ['Administrativo', 'Baixo', '35/100', 'Monitoramento'],
        ['Operacional', 'Alto', '72/100', 'Intervenção imediata'],
        ['Comercial', 'Médio', '55/100', 'Plano de melhoria'],
    ]
    sector_table = Table(sector_data, colWidths=[120, 70, 70, 130])
    sector_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), HexColor('#ffffff')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#e2e8f0')),
        ('BACKGROUND', (1, 1), (1, 1), HexColor('#dcfce7')),
        ('TEXTCOLOR', (1, 1), (1, 1), HexColor('#166534')),
        ('BACKGROUND', (1, 2), (1, 2), HexColor('#fee2e2')),
        ('TEXTCOLOR', (1, 2), (1, 2), HexColor('#dc2626')),
        ('BACKGROUND', (1, 3), (1, 3), HexColor('#fef3c7')),
        ('TEXTCOLOR', (1, 3), (1, 3), HexColor('#d97706')),
    ]))
    elements.append(sector_table)
    elements.append(Spacer(1, 10))
    
    # Plano de Ação
    elements.append(Paragraph("5. PLANO DE AÇÃO SUGERIDO", section_style))
    elements.append(Paragraph("<b>Setor Operacional (Risco Alto):</b>", normal_style))
    elements.append(Paragraph("• Realizar reuniões de feedback com gestores imediatamente", bullet_style))
    elements.append(Paragraph("• Avaliar carga de trabalho e redistribuição de tarefas", bullet_style))
    elements.append(Paragraph("• Implementar canal de escuta ativa", bullet_style))
    elements.append(Paragraph("• Agendar reavaliação em 30 dias", bullet_style))
    
    elements.append(Paragraph("<b>Setor Comercial (Risco Médio):</b>", normal_style))
    elements.append(Paragraph("• Promover treinamentos de gestão de tempo", bullet_style))
    elements.append(Paragraph("• Revisar metas e pressão por resultados", bullet_style))
    elements.append(Paragraph("• Agendar reavaliação em 60 dias", bullet_style))
    
    elements.append(Paragraph("<b>Setor Administrativo (Risco Baixo):</b>", normal_style))
    elements.append(Paragraph("• Manter práticas atuais", bullet_style))
    elements.append(Paragraph("• Monitoramento contínuo", bullet_style))
    
    # Evidências
    elements.append(Paragraph("6. EVIDÊNCIAS GERADAS", section_style))
    elements.append(Paragraph("✓ Log de criação da campanha: 01/01/2026 09:00", bullet_style))
    elements.append(Paragraph("✓ Log de encerramento: 15/01/2026 18:00", bullet_style))
    elements.append(Paragraph("✓ 127 registros de resposta (anonimizados)", bullet_style))
    elements.append(Paragraph("✓ Versão do relatório: v1.0", bullet_style))
    elements.append(Paragraph("✓ Hash de integridade: sha256:a1b2c3d4e5...", bullet_style))
    
    # Footer
    elements.append(Spacer(1, 15))
    elements.append(Paragraph("*** ESTE É UM DOCUMENTO EXEMPLO COM DADOS FICTÍCIOS ***", ParagraphStyle('Warning', parent=styles['Normal'], fontSize=9, textColor=HexColor('#dc2626'), alignment=TA_CENTER)))
    elements.append(Paragraph(f"Gerado em {datetime.now(timezone.utc).strftime('%d/%m/%Y às %H:%M')} UTC", footer_style))
    elements.append(Paragraph("CONTABILIDADE OFICIAL NR-1 — Gestão de Riscos Psicossociais", footer_style))
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=relatorio-exemplo-pgr.pdf"}
    )

# ============ CANAL DE DENÚNCIAS ============

# Get next protocol sequence for a tenant
async def get_next_complaint_sequence(tenant_id: str) -> int:
    """Get and increment the complaint sequence counter"""
    result = await db.complaint_sequences.find_one_and_update(
        {"tenant_id": tenant_id},
        {"$inc": {"sequence": 1}},
        upsert=True,
        return_document=True
    )
    return result.get("sequence", 1)

# Check if user has OUVIDORIA role
async def check_ouvidoria_role(user_id: str, tenant_id: str) -> bool:
    """Check if user has ouvidoria role for tenant"""
    user = await db.users.find_one({"_id": user_id})
    if not user:
        return False
    return user.get("role") == "ouvidoria" and user.get("tenant_id") == tenant_id

# Create audit entry for complaint
async def log_complaint_audit(complaint_id: str, action: str, user_id: str = None, user_email: str = None, details: str = None):
    """Log an audit entry for a complaint action"""
    import secrets
    entry = {
        "id": secrets.token_hex(16),
        "action": action,
        "user_id": user_id,
        "user_email": user_email,
        "details": details,
        "created_at": datetime.now(timezone.utc)
    }
    await db.complaints.update_one(
        {"_id": complaint_id},
        {"$push": {"audit_log": entry}}
    )

# PUBLIC: Create complaint (anonymous or identified)
@api_router.post("/complaints/create", response_model=ComplaintCreatedResponse)
async def create_complaint(data: ComplaintCreate, request: Request):
    """Create a new complaint - can be anonymous or identified"""
    
    # Get tenant_id from request header or query param
    tenant_id = request.headers.get("X-Tenant-ID") or request.query_params.get("tenant_id")
    if not tenant_id:
        raise HTTPException(status_code=400, detail="tenant_id é obrigatório")
    
    # Verify tenant exists (check both tenants and empresas collections)
    tenant = await db.tenants.find_one({"id": tenant_id}, {"_id": 0})
    if not tenant:
        tenant = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    if not tenant:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Rate limiting for anonymous complaints
    if data.complaint_type == ComplaintType.ANONIMO:
        # Use a session identifier (not IP for privacy)
        session_id = request.headers.get("X-Session-ID", "anonymous")
        if not RateLimitTracker.check_rate_limit(f"{tenant_id}:{session_id}"):
            remaining = RateLimitTracker.get_remaining(f"{tenant_id}:{session_id}")
            raise HTTPException(
                status_code=429, 
                detail=f"Limite de envios atingido. Tente novamente em 1 hora. Restantes: {remaining}"
            )
    
    # Validate description length
    if len(data.description) < 50:
        raise HTTPException(status_code=400, detail="Descrição deve ter pelo menos 50 caracteres")
    
    # Validate declaration
    if not data.declaration_accepted:
        raise HTTPException(status_code=400, detail="Você deve aceitar a declaração de responsabilidade")
    
    # For identified complaints, require name and email
    if data.complaint_type == ComplaintType.IDENTIFICADO:
        if not data.name or not data.email:
            raise HTTPException(status_code=400, detail="Nome e email são obrigatórios para denúncia identificada")
    
    # Generate protocol and tracking password
    year = datetime.now(timezone.utc).year
    sequence = await get_next_complaint_sequence(tenant_id)
    protocol = generate_protocol(year, sequence)
    tracking_password = generate_tracking_password(10)
    password_hash = hash_tracking_password(tracking_password)
    
    # Encrypt sensitive data
    encrypted_description = encrypt_sensitive_data(data.description)
    encrypted_involved = encrypt_sensitive_data(data.involved_parties) if data.involved_parties else None
    
    # Create complaint document
    complaint_id = str(uuid.uuid4())
    complaint = {
        "_id": complaint_id,
        "protocol": protocol,
        "tracking_password_hash": password_hash,
        "tenant_id": tenant_id,
        "complaint_type": data.complaint_type.value,
        "category": data.category.value,
        "sector": data.sector,
        "description_encrypted": encrypted_description,
        "incident_date": data.incident_date,
        "incident_date_unknown": data.incident_date_unknown,
        "urgency": data.urgency.value,
        "involved_parties_encrypted": encrypted_involved,
        "status": ComplaintStatus.RECEBIDA.value,
        "attachments": [],
        "messages": [],
        "audit_log": [{
            "id": secrets.token_hex(16),
            "action": "criada",
            "details": f"Denúncia {data.complaint_type.value} criada",
            "created_at": datetime.now(timezone.utc)
        }],
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
        "has_unread_supplements": False
    }
    
    # Add identified info only for identified complaints
    if data.complaint_type == ComplaintType.IDENTIFICADO:
        complaint["name"] = data.name
        complaint["email"] = data.email
        complaint["phone"] = data.phone
        complaint["contact_preference"] = data.contact_preference.value if data.contact_preference else None
    
    # DO NOT store IP/user-agent for anonymous complaints
    # This is intentionally omitted for privacy
    
    await db.complaints.insert_one(complaint)
    
    # TODO: Send notification to OUVIDORIA (without content)
    # This would be a simple alert like "Nova denúncia recebida - Protocolo X"
    
    return ComplaintCreatedResponse(
        success=True,
        protocol=protocol,
        tracking_password=tracking_password,
        message="Denúncia registrada com sucesso. Guarde o protocolo e a senha para acompanhamento."
    )

# PUBLIC: Track complaint status
@api_router.post("/complaints/track")
async def track_complaint(protocol: str, password: str):
    """Track a complaint using protocol and password"""
    
    complaint = await db.complaints.find_one({"protocol": protocol.upper()})
    if not complaint:
        raise HTTPException(status_code=404, detail="Protocolo não encontrado")
    
    # Verify password
    if not verify_tracking_password(password.upper(), complaint.get("tracking_password_hash", "")):
        raise HTTPException(status_code=401, detail="Senha de acompanhamento inválida")
    
    # Get only public messages (not internal notes)
    public_messages = [
        {
            "id": msg.get("id"),
            "sender_type": msg.get("sender_type"),
            "content": msg.get("content"),
            "created_at": msg.get("created_at"),
            "attachments": msg.get("attachments", [])
        }
        for msg in complaint.get("messages", [])
        if not msg.get("is_internal", False)
    ]
    
    return {
        "protocol": complaint["protocol"],
        "status": complaint["status"],
        "status_label": STATUS_LABELS.get(ComplaintStatus(complaint["status"]), complaint["status"]),
        "category": complaint["category"],
        "category_label": CATEGORY_LABELS.get(ComplaintCategory(complaint["category"]), complaint["category"]),
        "urgency": complaint["urgency"],
        "created_at": complaint["created_at"],
        "messages": public_messages,
        "can_add_supplement": complaint["status"] != ComplaintStatus.CONCLUIDA.value
    }

# PUBLIC: Add supplement to complaint (denunciante)
@api_router.post("/complaints/supplement")
async def add_complaint_supplement(protocol: str, password: str, data: ComplaintSupplementCreate):
    """Add a supplement/update to an existing complaint"""
    
    complaint = await db.complaints.find_one({"protocol": protocol.upper()})
    if not complaint:
        raise HTTPException(status_code=404, detail="Protocolo não encontrado")
    
    # Verify password
    if not verify_tracking_password(password.upper(), complaint.get("tracking_password_hash", "")):
        raise HTTPException(status_code=401, detail="Senha de acompanhamento inválida")
    
    # Check if complaint is not concluded
    if complaint["status"] == ComplaintStatus.CONCLUIDA.value:
        raise HTTPException(status_code=400, detail="Não é possível adicionar informações a uma denúncia concluída")
    
    # Add supplement message
    message = {
        "id": secrets.token_hex(16),
        "sender_type": "denunciante",
        "content": data.content,
        "attachments": [],
        "created_at": datetime.now(timezone.utc),
        "is_internal": False
    }
    
    await db.complaints.update_one(
        {"_id": complaint["_id"]},
        {
            "$push": {"messages": message},
            "$set": {
                "has_unread_supplements": True,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )
    
    # TODO: Notify OUVIDORIA about new supplement (without content)
    
    return {"success": True, "message": "Informação adicional registrada com sucesso"}

# OUVIDORIA: Get complaints list
@api_router.get("/ouvidoria/complaints")
async def list_complaints(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    status: Optional[str] = None,
    category: Optional[str] = None,
    urgency: Optional[str] = None,
    tenant_id: Optional[str] = None
):
    """List all complaints - OUVIDORIA only"""
    user = await get_current_user(credentials)
    
    # Check if user has ouvidoria role
    if user.get("role") != "ouvidoria":
        raise HTTPException(status_code=403, detail="Acesso restrito à Ouvidoria")
    
    # Use user's tenant_id
    user_tenant_id = user.get("tenant_id")
    if not user_tenant_id:
        raise HTTPException(status_code=403, detail="Usuário não associado a uma empresa")
    
    # Build query
    query = {"tenant_id": user_tenant_id}
    
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if urgency:
        query["urgency"] = urgency
    
    complaints = await db.complaints.find(query).sort("created_at", -1).to_list(500)
    
    # Log audit
    for c in complaints[:1]:  # Log only first access
        await log_complaint_audit(c["_id"], "visualizou_lista", user.get("id"), user.get("email"))
    
    return [
        {
            "id": c["_id"],
            "protocol": c["protocol"],
            "complaint_type": c["complaint_type"],
            "category": c["category"],
            "category_label": CATEGORY_LABELS.get(ComplaintCategory(c["category"]), c["category"]),
            "sector": c["sector"],
            "urgency": c["urgency"],
            "status": c["status"],
            "status_label": STATUS_LABELS.get(ComplaintStatus(c["status"]), c["status"]),
            "created_at": c["created_at"],
            "has_unread_supplements": c.get("has_unread_supplements", False)
        }
        for c in complaints
    ]

# OUVIDORIA: Get complaint detail
@api_router.get("/ouvidoria/complaints/{complaint_id}")
async def get_complaint_detail(
    complaint_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get full complaint detail - OUVIDORIA only"""
    user = await get_current_user(credentials)
    
    if user.get("role") != "ouvidoria":
        raise HTTPException(status_code=403, detail="Acesso restrito à Ouvidoria")
    
    complaint = await db.complaints.find_one({"_id": complaint_id})
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    # Verify tenant access
    if complaint.get("tenant_id") != user.get("tenant_id"):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Log audit
    await log_complaint_audit(complaint_id, "visualizou", user.get("id"), user.get("email"))
    
    # Mark supplements as read
    await db.complaints.update_one(
        {"_id": complaint_id},
        {"$set": {"has_unread_supplements": False}}
    )
    
    # Decrypt sensitive data
    description = decrypt_sensitive_data(complaint.get("description_encrypted", ""))
    involved = decrypt_sensitive_data(complaint.get("involved_parties_encrypted", "")) if complaint.get("involved_parties_encrypted") else None
    
    return {
        "id": complaint["_id"],
        "protocol": complaint["protocol"],
        "tenant_id": complaint["tenant_id"],
        "complaint_type": complaint["complaint_type"],
        "category": complaint["category"],
        "category_label": CATEGORY_LABELS.get(ComplaintCategory(complaint["category"]), complaint["category"]),
        "sector": complaint["sector"],
        "description": description,
        "incident_date": complaint.get("incident_date"),
        "incident_date_unknown": complaint.get("incident_date_unknown", False),
        "urgency": complaint["urgency"],
        "involved_parties": involved,
        "status": complaint["status"],
        "status_label": STATUS_LABELS.get(ComplaintStatus(complaint["status"]), complaint["status"]),
        "name": complaint.get("name"),
        "email": complaint.get("email"),
        "phone": complaint.get("phone"),
        "contact_preference": complaint.get("contact_preference"),
        "attachments": complaint.get("attachments", []),
        "messages": complaint.get("messages", []),
        "audit_log": complaint.get("audit_log", []),
        "created_at": complaint["created_at"],
        "updated_at": complaint.get("updated_at")
    }

# OUVIDORIA: Update complaint status
@api_router.put("/ouvidoria/complaints/{complaint_id}/status")
async def update_complaint_status(
    complaint_id: str,
    data: ComplaintStatusUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update complaint status - OUVIDORIA only"""
    user = await get_current_user(credentials)
    
    if user.get("role") != "ouvidoria":
        raise HTTPException(status_code=403, detail="Acesso restrito à Ouvidoria")
    
    complaint = await db.complaints.find_one({"_id": complaint_id})
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    if complaint.get("tenant_id") != user.get("tenant_id"):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    old_status = complaint["status"]
    new_status = data.status.value
    
    update_data = {
        "status": new_status,
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.complaints.update_one({"_id": complaint_id}, {"$set": update_data})
    
    # Log audit
    await log_complaint_audit(
        complaint_id, 
        "mudou_status", 
        user.get("id"), 
        user.get("email"),
        f"De {old_status} para {new_status}" + (f" - {data.note}" if data.note else "")
    )
    
    return {"success": True, "message": "Status atualizado com sucesso"}

# OUVIDORIA: Add message/response to complaint
@api_router.post("/ouvidoria/complaints/{complaint_id}/message")
async def add_complaint_message(
    complaint_id: str,
    data: ComplaintMessageCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Add a message or internal note to complaint - OUVIDORIA only"""
    user = await get_current_user(credentials)
    
    if user.get("role") != "ouvidoria":
        raise HTTPException(status_code=403, detail="Acesso restrito à Ouvidoria")
    
    complaint = await db.complaints.find_one({"_id": complaint_id})
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    if complaint.get("tenant_id") != user.get("tenant_id"):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    message = {
        "id": secrets.token_hex(16),
        "sender_type": "ouvidoria",
        "content": data.content,
        "attachments": [],
        "created_at": datetime.now(timezone.utc),
        "is_internal": data.is_internal,
        "author_email": user.get("email")
    }
    
    await db.complaints.update_one(
        {"_id": complaint_id},
        {
            "$push": {"messages": message},
            "$set": {"updated_at": datetime.now(timezone.utc)}
        }
    )
    
    # Log audit
    action = "adicionou_nota" if data.is_internal else "enviou_resposta"
    await log_complaint_audit(complaint_id, action, user.get("id"), user.get("email"))
    
    return {"success": True, "message": "Mensagem adicionada com sucesso"}

# OUVIDORIA: Get statistics
@api_router.get("/ouvidoria/stats")
async def get_ouvidoria_stats(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get complaint statistics - OUVIDORIA only"""
    user = await get_current_user(credentials)
    
    if user.get("role") != "ouvidoria":
        raise HTTPException(status_code=403, detail="Acesso restrito à Ouvidoria")
    
    tenant_id = user.get("tenant_id")
    if not tenant_id:
        raise HTTPException(status_code=403, detail="Usuário não associado a uma empresa")
    
    # Total complaints
    total = await db.complaints.count_documents({"tenant_id": tenant_id})
    
    # By status
    pipeline_status = [
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]
    status_results = await db.complaints.aggregate(pipeline_status).to_list(10)
    by_status = {r["_id"]: r["count"] for r in status_results}
    
    # By category
    pipeline_category = [
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}}
    ]
    category_results = await db.complaints.aggregate(pipeline_category).to_list(10)
    by_category = {r["_id"]: r["count"] for r in category_results}
    
    # By urgency
    pipeline_urgency = [
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {"_id": "$urgency", "count": {"$sum": 1}}}
    ]
    urgency_results = await db.complaints.aggregate(pipeline_urgency).to_list(10)
    by_urgency = {r["_id"]: r["count"] for r in urgency_results}
    
    # Recent (last 7 days)
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    recent_count = await db.complaints.count_documents({
        "tenant_id": tenant_id,
        "created_at": {"$gte": week_ago}
    })
    
    return {
        "total": total,
        "by_status": by_status,
        "by_category": by_category,
        "by_urgency": by_urgency,
        "recent_count": recent_count
    }

# PUBLIC: Get tenant info for complaint form
@api_router.get("/complaints/tenant-info/{tenant_id}")
async def get_complaint_tenant_info(tenant_id: str):
    """Get basic tenant info for complaint form"""
    # Try to find in tenants collection first (self-registered companies)
    tenant = await db.tenants.find_one({"id": tenant_id}, {"_id": 0})
    if not tenant:
        # Fallback to empresas collection (legacy companies)
        tenant = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    
    if not tenant:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    return {
        "id": tenant.get("id"),
        "name": tenant.get("name") or tenant.get("razao_social", "Empresa"),
        "has_complaints_enabled": tenant.get("complaints_enabled", True)
    }
@api_router.get("/health")
async def health_check():
    """Health check endpoint para Kubernetes"""
    return {"status": "healthy", "service": "nr1-platform"}

# Endpoint adicional na raiz para health check
@app.get("/health")
async def root_health_check():
    """Health check endpoint na raiz para Kubernetes"""
    return {"status": "healthy", "service": "nr1-platform"}

# ============ PLANNER NR-1 DOWNLOAD (alias para compatibilidade) ============
@api_router.get("/planner-nr1/download")
async def download_planner_nr1():
    """Download do Planner NR-1 (alias para /public/planner-pdf)"""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from io import BytesIO
    
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=50, bottomMargin=50)
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=24, textColor=colors.HexColor('#0d9488'), alignment=1, spaceAfter=30)
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Heading2'], fontSize=14, textColor=colors.HexColor('#64748b'), alignment=1, spaceAfter=20)
    heading_style = ParagraphStyle('Heading', parent=styles['Heading2'], fontSize=16, textColor=colors.HexColor('#1e293b'), spaceBefore=20, spaceAfter=10)
    body_style = ParagraphStyle('Body', parent=styles['Normal'], fontSize=11, textColor=colors.HexColor('#334155'), spaceAfter=8, leading=14)
    
    elements = []
    
    # Capa
    elements.append(Spacer(1, 100))
    elements.append(Paragraph("PLANNER DE ADEQUAÇÃO", title_style))
    elements.append(Paragraph("NR-1 PSICOSSOCIAL 2026", title_style))
    elements.append(Spacer(1, 30))
    elements.append(Paragraph("Cronograma, Checklists e Modelo de Plano de Ação", subtitle_style))
    elements.append(Paragraph("para adequação à nova norma até maio/2026", subtitle_style))
    elements.append(Spacer(1, 50))
    elements.append(Paragraph("CONTABILIDADE OFICIAL NR-1", ParagraphStyle('Footer', parent=styles['Normal'], fontSize=12, textColor=colors.HexColor('#0d9488'), alignment=1)))
    elements.append(PageBreak())
    
    # Página 2 - Cronograma
    elements.append(Paragraph("CRONOGRAMA ATÉ MAIO/2026", heading_style))
    cronograma_data = [
        ["Mês", "Atividade Principal"],
        ["Jan/2026", "Diagnóstico inicial e mapeamento de riscos"],
        ["Fev/2026", "Definição de setores e aplicação piloto"],
        ["Mar/2026", "Campanha completa de avaliação"],
        ["Abr/2026", "Análise de resultados e plano de ação"],
        ["Mai/2026", "Implementação e documentação final"]
    ]
    t = Table(cronograma_data, colWidths=[80, 350])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 10),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0'))
    ]))
    elements.append(t)
    elements.append(PageBreak())
    
    # Página 3 - Checklist
    elements.append(Paragraph("CHECKLIST DE PREPARAÇÃO", heading_style))
    checklist_items = [
        "□ Definir responsável interno pelo projeto NR-1",
        "□ Mapear todos os setores e departamentos da empresa",
        "□ Identificar turnos de trabalho",
        "□ Definir método de coleta (QR Code, WhatsApp, Link)",
        "□ Comunicar colaboradores sobre a avaliação",
        "□ Garantir anonimato e confidencialidade",
        "□ Preparar infraestrutura para coleta (totems, celulares)",
        "□ Definir meta de participação (recomendado: 80%+)"
    ]
    for item in checklist_items:
        elements.append(Paragraph(item, body_style))
    elements.append(PageBreak())
    
    # Página 4 - Contato
    elements.append(Paragraph("PRÓXIMOS PASSOS", heading_style))
    elements.append(Paragraph("Para iniciar a adequação da sua empresa à NR-1 Psicossocial:", body_style))
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("1. Acesse: riscopsico.emergent.host", body_style))
    elements.append(Paragraph("2. Faça o Diagnóstico Rápido gratuito", body_style))
    elements.append(Paragraph("3. Agende uma conversa com nosso especialista", body_style))
    elements.append(Spacer(1, 30))
    elements.append(Paragraph("Dúvidas? Entre em contato:", body_style))
    elements.append(Paragraph("riscopsico.emergent.host/quero-contato", ParagraphStyle('Link', parent=body_style, textColor=colors.HexColor('#0d9488'))))
    
    doc.build(elements)
    buffer.seek(0)
    
    from fastapi.responses import StreamingResponse
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=planner_nr1_2026.pdf"}
    )

# Import Lead Magnet router (TAREFA 12 & 13)
from routers.leadmagnet import router as leadmagnet_router
api_router.include_router(leadmagnet_router)

# Import Diagnostico router (TAREFA 14)
from routers.diagnostico import router as diagnostico_router
api_router.include_router(diagnostico_router)

# Import Questionnaire router (Biblioteca de Perguntas + Versionamento)
from routers.questionnaire import router as questionnaire_router, set_db as set_questionnaire_db, set_jwt_config as set_questionnaire_jwt
set_questionnaire_db(db)
set_questionnaire_jwt(JWT_SECRET, JWT_ALGORITHM)
api_router.include_router(questionnaire_router)

# Import Action Plans router (Plano de Ação + Evidências)
from routers.action_plans import router as action_plans_router, set_db as set_action_plans_db, set_jwt_config as set_action_plans_jwt
set_action_plans_db(db)
set_action_plans_jwt(JWT_SECRET, JWT_ALGORITHM)
api_router.include_router(action_plans_router)

# Import Billing router (Cobrança + Limites + Créditos)
from routers.billing import router as billing_router, set_db as set_billing_db, set_jwt_config as set_billing_jwt
set_billing_db(db)
set_billing_jwt(JWT_SECRET, JWT_ALGORITHM)
api_router.include_router(billing_router)

# Import Training router (Treinamentos + Certificados)
from routers.training import router as training_router, set_db as set_training_db, set_jwt_config as set_training_jwt
set_training_db(db)
set_training_jwt(JWT_SECRET, JWT_ALGORITHM)
api_router.include_router(training_router)

# =============================================================================
# RBAC & MULTI-TENANT ENDPOINTS
# =============================================================================

@api_router.get("/rbac/permissions")
async def get_my_permissions(user: dict = Depends(get_current_user)):
    """Get current user's permissions based on role"""
    user_role = user.get("role", "empresa")
    
    # Map legacy roles to new RBAC roles
    role_mapping = {
        "admin": UserRole.SUPER_ADMIN,
        "empresa": UserRole.RH_ADMIN,  # Default empresa user is rh_admin
        "contabilidade": UserRole.COMPANY_ADMIN,
        "representante": UserRole.MANAGER,
        "super_admin": UserRole.SUPER_ADMIN,
        "company_admin": UserRole.COMPANY_ADMIN,
        "rh_admin": UserRole.RH_ADMIN,
        "manager": UserRole.MANAGER,
        "auditor_readonly": UserRole.AUDITOR_READONLY,
    }
    
    mapped_role = role_mapping.get(user_role, UserRole.AUDITOR_READONLY)
    permissions = get_user_permissions(mapped_role)
    
    return {
        "user_id": user.get("id"),
        "role": mapped_role.value,
        "original_role": user_role,
        "permissions": permissions,
        "tenant_id": user.get("empresa_id") or user.get("contabilidade_id")
    }

@api_router.get("/rbac/roles")
async def list_roles():
    """List all available roles and their descriptions"""
    return {
        "roles": [
            {"value": "super_admin", "label": "Super Admin", "description": "Acesso total à plataforma"},
            {"value": "company_admin", "label": "Administrador da Empresa", "description": "Acesso total à empresa, incluindo cobrança"},
            {"value": "rh_admin", "label": "RH/SST Admin", "description": "Gerencia campanhas, relatórios, planos e evidências"},
            {"value": "manager", "label": "Gestor de Setor", "description": "Acesso apenas aos setores atribuídos"},
            {"value": "auditor_readonly", "label": "Auditor (Somente Leitura)", "description": "Visualiza tudo, sem permissão de edição"},
        ]
    }

# User Management within Tenant
@api_router.get("/tenant/users", response_model=List[TenantUserResponse])
async def list_tenant_users(user: dict = Depends(get_current_user)):
    """List all users in the current tenant"""
    tenant_id = user.get("empresa_id") or user.get("contabilidade_id")
    if not tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID not found")
    
    role = UserRole(user.get("role", "empresa"))
    if not has_permission(role, Permission.VIEW_USERS):
        raise HTTPException(status_code=403, detail="No permission to view users")
    
    users = await db.tenant_users.find(
        {"tenant_id": tenant_id, "is_active": True},
        {"_id": 0, "password_hash": 0}
    ).to_list(length=1000)
    
    return users

@api_router.post("/tenant/users", response_model=TenantUserResponse)
async def create_tenant_user(
    user_data: TenantUserCreate,
    request: Request,
    user: dict = Depends(get_current_user)
):
    """Create a new user in the current tenant"""
    tenant_id = user.get("empresa_id") or user.get("contabilidade_id")
    if not tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID not found")
    
    role = UserRole(user.get("role", "empresa"))
    if not has_permission(role, Permission.MANAGE_USERS):
        raise HTTPException(status_code=403, detail="No permission to manage users")
    
    # Check if email already exists
    existing = await db.tenant_users.find_one({"email": user_data.email, "tenant_id": tenant_id})
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists in this tenant")
    
    new_user = TenantUser(
        tenant_id=tenant_id,
        email=user_data.email,
        name=user_data.name,
        password_hash=hash_password(user_data.password),
        role=user_data.role,
        assigned_departments=user_data.assigned_departments
    )
    
    await db.tenant_users.insert_one(new_user.model_dump())
    
    # Audit log
    audit_entry = create_audit_entry(
        tenant_id=tenant_id,
        user_id=user.get("id"),
        user_email=user.get("email"),
        action_type=AuditActionType.USER_CREATED,
        entity="user",
        entity_id=new_user.id,
        metadata={"new_user_email": user_data.email, "role": user_data.role.value},
        ip_address=request.client.host if request.client else None
    )
    await db.audit_logs.insert_one(audit_entry)
    
    return TenantUserResponse(
        id=new_user.id,
        tenant_id=new_user.tenant_id,
        email=new_user.email,
        name=new_user.name,
        role=new_user.role,
        is_active=new_user.is_active,
        assigned_departments=new_user.assigned_departments,
        created_at=new_user.created_at,
        last_login=new_user.last_login
    )

@api_router.put("/tenant/users/{user_id}")
async def update_tenant_user(
    user_id: str,
    user_data: TenantUserUpdate,
    request: Request,
    user: dict = Depends(get_current_user)
):
    """Update a user in the current tenant"""
    tenant_id = user.get("empresa_id") or user.get("contabilidade_id")
    if not tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID not found")
    
    role = UserRole(user.get("role", "empresa"))
    if not has_permission(role, Permission.MANAGE_USERS):
        raise HTTPException(status_code=403, detail="No permission to manage users")
    
    # Find user
    target_user = await db.tenant_users.find_one({"id": user_id, "tenant_id": tenant_id})
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Update fields
    update_data = {k: v for k, v in user_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.tenant_users.update_one(
        {"id": user_id, "tenant_id": tenant_id},
        {"$set": update_data}
    )
    
    # Audit log
    audit_entry = create_audit_entry(
        tenant_id=tenant_id,
        user_id=user.get("id"),
        user_email=user.get("email"),
        action_type=AuditActionType.USER_UPDATED,
        entity="user",
        entity_id=user_id,
        metadata={"changes": update_data},
        ip_address=request.client.host if request.client else None
    )
    await db.audit_logs.insert_one(audit_entry)
    
    return {"message": "User updated successfully"}

@api_router.delete("/tenant/users/{user_id}")
async def delete_tenant_user(
    user_id: str,
    request: Request,
    user: dict = Depends(get_current_user)
):
    """Soft delete a user in the current tenant"""
    tenant_id = user.get("empresa_id") or user.get("contabilidade_id")
    if not tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID not found")
    
    role = UserRole(user.get("role", "empresa"))
    if not has_permission(role, Permission.MANAGE_USERS):
        raise HTTPException(status_code=403, detail="No permission to manage users")
    
    # Can't delete yourself
    if user_id == user.get("id"):
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    # Soft delete
    result = await db.tenant_users.update_one(
        {"id": user_id, "tenant_id": tenant_id},
        {"$set": {"is_active": False, "updated_at": datetime.now(timezone.utc)}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Audit log
    audit_entry = create_audit_entry(
        tenant_id=tenant_id,
        user_id=user.get("id"),
        user_email=user.get("email"),
        action_type=AuditActionType.USER_DELETED,
        entity="user",
        entity_id=user_id,
        ip_address=request.client.host if request.client else None
    )
    await db.audit_logs.insert_one(audit_entry)
    
    return {"message": "User deleted successfully"}

# Audit Log Endpoints
@api_router.get("/tenant/audit-logs", response_model=List[AuditLogResponse])
async def list_audit_logs(
    limit: int = 100,
    offset: int = 0,
    action_type: Optional[str] = None,
    entity: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    """List audit logs for the current tenant"""
    tenant_id = user.get("empresa_id") or user.get("contabilidade_id")
    if not tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID not found")
    
    role = UserRole(user.get("role", "empresa"))
    if not has_permission(role, Permission.VIEW_AUDIT_LOG):
        raise HTTPException(status_code=403, detail="No permission to view audit logs")
    
    query = {"tenant_id": tenant_id}
    if action_type:
        query["action_type"] = action_type
    if entity:
        query["entity"] = entity
    
    logs = await db.audit_logs.find(
        query,
        {"_id": 0}
    ).sort("timestamp", -1).skip(offset).limit(limit).to_list(length=limit)
    
    return logs

# Helper to log audit from other parts of the code
async def log_audit_action(
    tenant_id: str,
    user_id: str,
    user_email: str,
    action_type: AuditActionType,
    entity: str,
    entity_id: Optional[str] = None,
    metadata: Dict[str, Any] = None,
    request: Request = None
):
    """Helper function to log audit actions from anywhere in the code"""
    audit_entry = create_audit_entry(
        tenant_id=tenant_id,
        user_id=user_id,
        user_email=user_email,
        action_type=action_type,
        entity=entity,
        entity_id=entity_id,
        metadata=metadata,
        ip_address=request.client.host if request and request.client else None
    )
    await db.audit_logs.insert_one(audit_entry)

# Create secondary router for new modules (loaded after api_router)
evidencias_router = APIRouter(prefix="/api")

# ============ MEETINGS MODULE INTEGRATION ============
# Criar e incluir routers de reuniões
meetings_router = create_meetings_router(db, get_current_user, require_company_access)
minutes_router = create_minutes_router(db, get_current_user, require_company_access)
signatures_router = create_signatures_router(db, get_current_user, require_company_access)
pulse_router = create_pulse_router(db, get_current_user, require_company_access)

api_router.include_router(meetings_router)
api_router.include_router(minutes_router)
api_router.include_router(signatures_router)
api_router.include_router(pulse_router)

# Portal do Colaborador
portal_colaborador.set_database(db)
api_router.include_router(portal_colaborador.router)

# Routers Modulares
reports_router.set_dependencies(db, get_current_user)
api_router.include_router(reports_router.router)

admin_router.set_dependencies(db, get_current_user)
api_router.include_router(admin_router.router)

crm_router.set_database(db)
api_router.include_router(crm_router.router)

financeiro_router.set_database(db)
api_router.include_router(financeiro_router.router)

treinamentos_router.set_database(db)
api_router.include_router(treinamentos_router.router)

nr1_structure_router.set_database(db)
api_router.include_router(nr1_structure_router.router)

ownership_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(ownership_router.router)

rate_limiting_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(rate_limiting_router.router)

materials_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(materials_router.router)

checkout_router.set_dependencies(db, JWT_SECRET, send_email, generate_temp_password)
api_router.include_router(checkout_router.router)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============ SCHEDULER FOR EMAIL SEQUENCES (TAREFA 13) ============
import asyncio
from contextlib import asynccontextmanager

async def email_sequence_scheduler():
    """Background task that runs every hour to process email sequences"""
    while True:
        try:
            await asyncio.sleep(3600)  # Wait 1 hour
            
            # Process pending email sequences
            now = datetime.now(timezone.utc)
            pending = await db.email_sequences.find({
                "status": "pending",
                "scheduled_at": {"$lte": now.isoformat()}
            }, {"_id": 0}).to_list(100)
            
            if pending:
                logger.info(f"[Scheduler] Processing {len(pending)} pending email sequences")
                
                for seq in pending:
                    lead_id = seq["lead_id"]
                    
                    # Check if lead stage should cancel sequence
                    lead = await db.leads_planner.find_one({"id": lead_id}, {"_id": 0})
                    if lead and lead.get("stage") in ["reuniao_marcada", "cliente", "perdido"]:
                        await db.email_sequences.update_many(
                            {"lead_id": lead_id, "status": "pending"},
                            {"$set": {"status": "cancelled", "cancelled_at": now.isoformat()}}
                        )
                        logger.info(f"[Scheduler] Cancelled sequence for lead {lead_id} (stage: {lead.get('stage')})")
                        continue
                    
                    # Mark as sent (email sending happens via send_email which logs to DB)
                    app_url = os.environ.get('APP_URL', 'https://portal-refactor-2.preview.emergentagent.com')
                    download_url = f"{app_url}/api/public/planner-pdf"
                    
                    # Import template function
                    from routers.leadmagnet import get_planner_email_template
                    
                    step = seq["step"]
                    template = get_planner_email_template(step, seq["lead_nome"], download_url, app_url)
                    
                    # Send email
                    await send_email(
                        to_email=seq["lead_email"],
                        to_name=seq["lead_nome"],
                        subject=seq["subject"],
                        html_content=template["html"],
                        text_content=template["text"],
                        template_type=f"planner_sequence_{step}",
                        metadata={"lead_id": lead_id, "step": step, "sequence_id": seq["id"]},
                        db=db
                    )
                    
                    await db.email_sequences.update_one(
                        {"id": seq["id"]},
                        {"$set": {"status": "sent", "sent_at": now.isoformat()}}
                    )
                    logger.info(f"[Scheduler] Sent email step {step} to {seq['lead_email']}")
            
        except Exception as e:
            logger.error(f"[Scheduler] Error processing email sequences: {e}")

async def self_registration_payment_checker():
    """Background job to check and block/cancel pending self-registrations"""
    while True:
        await asyncio.sleep(3600)  # Run every hour
        
        try:
            now = datetime.now(timezone.utc)
            
            # Find registrations past payment due date (7 days)
            pending_regs = await db.self_registrations.find({
                "status": "pending_payment",
                "payment_due_date": {"$lt": now}
            }, {"_id": 0}).to_list(100)
            
            for reg in pending_regs:
                days_overdue = (now - reg.get("payment_due_date", now)).days
                
                if days_overdue >= 7:
                    # Cancel after 7 days
                    await db.self_registrations.update_one(
                        {"id": reg["id"]},
                        {"$set": {"status": "cancelled", "updated_at": now}}
                    )
                    
                    await db.notifications.insert_one({
                        "id": str(uuid.uuid4()),
                        "type": "registration_cancelled_auto",
                        "title": "Cadastro Cancelado (Automático)",
                        "message": f"{reg.get('razao_social')} - Cancelado por não pagamento após 7 dias.",
                        "data": {"registration_id": reg["id"]},
                        "read": False,
                        "created_at": now
                    })
                    
                    logger.info(f"[Scheduler] Self-registration {reg['id']} cancelled (7+ days overdue)")
                    
                elif days_overdue >= 3:
                    # Block after 3 days (warning state)
                    if reg.get("status") != "blocked":
                        await db.self_registrations.update_one(
                            {"id": reg["id"]},
                            {"$set": {"status": "blocked", "updated_at": now}}
                        )
                        
                        await db.notifications.insert_one({
                            "id": str(uuid.uuid4()),
                            "type": "registration_blocked_auto",
                            "title": "Cadastro Bloqueado (Automático)",
                            "message": f"{reg.get('razao_social')} - Bloqueado por atraso no pagamento ({days_overdue} dias).",
                            "data": {"registration_id": reg["id"]},
                            "read": False,
                            "created_at": now
                        })
                        
                        logger.info(f"[Scheduler] Self-registration {reg['id']} blocked ({days_overdue} days overdue)")
            
            # Check for employee registration deadlines (15 days after payment)
            deadline_regs = await db.self_registrations.find({
                "status": "payment_received",
                "employees_deadline": {"$lt": now}
            }, {"_id": 0}).to_list(100)
            
            for reg in deadline_regs:
                await db.notifications.insert_one({
                    "id": str(uuid.uuid4()),
                    "type": "employee_deadline_passed",
                    "title": "Prazo de Cadastro Expirado",
                    "message": f"{reg.get('razao_social')} - Prazo de 15 dias para cadastrar colaboradores expirou.",
                    "data": {"registration_id": reg["id"]},
                    "read": False,
                    "created_at": now
                })
                
                # Mark deadline as processed to avoid repeated notifications
                await db.self_registrations.update_one(
                    {"id": reg["id"]},
                    {"$set": {"deadline_notification_sent": True}}
                )
                
                logger.info(f"[Scheduler] Employee deadline notification sent for {reg['id']}")
                    
        except Exception as e:
            logger.error(f"[Scheduler] Error in payment checker: {e}")

# Start scheduler on app startup
@app.on_event("startup")
async def startup_event():
    asyncio.create_task(email_sequence_scheduler())
    asyncio.create_task(self_registration_payment_checker())
    logger.info("[Scheduler] Email sequence scheduler started (runs every hour)")
    logger.info("[Scheduler] Self-registration payment checker started (runs every hour)")
    
    # Gerar PDFs dos kits se não existirem
    try:
        os.makedirs(KITS_DIR, exist_ok=True)
        kit_files = os.listdir(KITS_DIR) if os.path.exists(KITS_DIR) else []
        if len(kit_files) < 6:  # Se faltam kits, regenerar todos
            logger.info("[Startup] Gerando PDFs dos kits de marketing...")
            from kit_pdf_generator import gerar_todos_os_kits
            generated = gerar_todos_os_kits(KITS_DIR)
            logger.info(f"[Startup] {len(generated)} kits gerados: {generated}")
        else:
            logger.info(f"[Startup] Kits já existem: {kit_files}")
    except Exception as e:
        logger.error(f"[Startup] Erro ao gerar kits: {str(e)}")

# =============================================================================
# MÓDULO EVIDÊNCIAS RH / DILIGÊNCIA NR-1
# =============================================================================

# ==================== POLÍTICAS & COMUNICADOS ====================

@evidencias_router.post("/policies/create")
async def create_policy(
    policy: PolicyCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create a new policy - RH/admin only"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    if not tenant_id:
        raise HTTPException(status_code=400, detail="Tenant não identificado")
    
    policy_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    policy_doc = {
        "_id": policy_id,
        "id": policy_id,
        "tenant_id": tenant_id,
        "title": policy.title,
        "policy_type": policy.policy_type.value,
        "description": policy.description,
        "content": policy.content,
        "status": PolicyStatus.DRAFT.value,
        "requires_ack": policy.requires_ack,
        "ack_deadline_days": policy.ack_deadline_days,
        "target_departments": policy.target_departments,
        "target_roles": policy.target_roles,
        "attachments": [],
        "published_at": None,
        "created_by": user.get("id"),
        "created_by_name": user.get("name") or user.get("email"),
        "created_at": now,
        "updated_at": None
    }
    
    await db.policies.insert_one(policy_doc)
    
    # Audit log
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "action": "policy_created",
        "entity_type": "policy",
        "entity_id": policy_id,
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"title": policy.title},
        "created_at": now
    })
    
    return {"success": True, "id": policy_id, "message": "Política criada com sucesso"}

@evidencias_router.get("/policies/list")
async def list_policies(
    status: Optional[str] = None,
    policy_type: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """List policies for tenant"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    query = {"tenant_id": tenant_id}
    if status:
        query["status"] = status
    if policy_type:
        query["policy_type"] = policy_type
    
    policies = await db.policies.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Add ack stats for each policy
    for policy in policies:
        if policy.get("status") == PolicyStatus.PUBLISHED.value and policy.get("requires_ack"):
            ack_stats = await db.policy_acks.aggregate([
                {"$match": {"policy_id": policy["id"]}},
                {"$group": {
                    "_id": "$status",
                    "count": {"$sum": 1}
                }}
            ]).to_list(10)
            
            stats = {"total": 0, "acknowledged": 0, "pending": 0}
            for s in ack_stats:
                stats["total"] += s["count"]
                if s["_id"] == AckStatus.ACKNOWLEDGED.value:
                    stats["acknowledged"] = s["count"]
                elif s["_id"] == AckStatus.PENDING.value:
                    stats["pending"] = s["count"]
            stats["rate"] = round(stats["acknowledged"] / stats["total"] * 100, 1) if stats["total"] > 0 else 0
            policy["ack_stats"] = stats
    
    return policies

@evidencias_router.get("/policies/{policy_id}")
async def get_policy(
    policy_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get policy details"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    policy = await db.policies.find_one({"id": policy_id, "tenant_id": tenant_id}, {"_id": 0})
    if not policy:
        raise HTTPException(status_code=404, detail="Política não encontrada")
    
    return policy

@evidencias_router.put("/policies/{policy_id}/update")
async def update_policy(
    policy_id: str,
    update: PolicyUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update policy - only if in draft status"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    policy = await db.policies.find_one({"id": policy_id, "tenant_id": tenant_id})
    if not policy:
        raise HTTPException(status_code=404, detail="Política não encontrada")
    
    if policy.get("status") != PolicyStatus.DRAFT.value:
        raise HTTPException(status_code=400, detail="Apenas políticas em rascunho podem ser editadas")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.policies.update_one({"id": policy_id}, {"$set": update_data})
    
    return {"success": True, "message": "Política atualizada"}

@evidencias_router.post("/policies/{policy_id}/publish")
async def publish_policy(
    policy_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Publish policy and create ack records for target colaboradores"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    policy = await db.policies.find_one({"id": policy_id, "tenant_id": tenant_id})
    if not policy:
        raise HTTPException(status_code=404, detail="Política não encontrada")
    
    if policy.get("status") != PolicyStatus.DRAFT.value:
        raise HTTPException(status_code=400, detail="Política já foi publicada ou arquivada")
    
    now = datetime.now(timezone.utc)
    
    # Update policy status
    await db.policies.update_one(
        {"id": policy_id},
        {"$set": {"status": PolicyStatus.PUBLISHED.value, "published_at": now, "updated_at": now}}
    )
    
    # Create ack records for all target colaboradores if requires_ack
    if policy.get("requires_ack"):
        # Build query for target colaboradores
        colab_query = {"tenant_id": tenant_id, "ativo": True}
        if policy.get("target_departments"):
            colab_query["setor_id"] = {"$in": policy["target_departments"]}
        if policy.get("target_roles"):
            colab_query["cargo_id"] = {"$in": policy["target_roles"]}
        
        colaboradores = await db.colaboradores.find(colab_query, {"_id": 0}).to_list(10000)
        
        ack_records = []
        for colab in colaboradores:
            ack_records.append({
                "id": str(uuid.uuid4()),
                "policy_id": policy_id,
                "tenant_id": tenant_id,
                "colaborador_id": colab["id"],
                "colaborador_name": colab.get("nome", ""),
                "colaborador_email": colab.get("email", ""),
                "status": AckStatus.PENDING.value,
                "acked_at": None,
                "created_at": now
            })
        
        if ack_records:
            await db.policy_acks.insert_many(ack_records)
    
    # Audit log
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "action": "policy_published",
        "entity_type": "policy",
        "entity_id": policy_id,
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"title": policy.get("title"), "target_count": len(ack_records) if policy.get("requires_ack") else 0},
        "created_at": now
    })
    
    return {"success": True, "message": f"Política publicada. {len(ack_records) if policy.get('requires_ack') else 0} aceites criados."}

@evidencias_router.post("/policies/{policy_id}/archive")
async def archive_policy(
    policy_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Archive a policy"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    await db.policies.update_one(
        {"id": policy_id, "tenant_id": tenant_id},
        {"$set": {"status": PolicyStatus.ARCHIVED.value, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"success": True, "message": "Política arquivada"}

@evidencias_router.get("/policies/pending")
async def get_pending_policies(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get pending policies for current colaborador"""
    user = await get_current_user(credentials)
    
    # Get pending acks for this user (by email or colaborador_id)
    pending = await db.policy_acks.find({
        "$or": [
            {"colaborador_email": user.get("email")},
            {"colaborador_id": user.get("colaborador_id")}
        ],
        "status": AckStatus.PENDING.value
    }, {"_id": 0}).to_list(100)
    
    # Enrich with policy details
    result = []
    for ack in pending:
        policy = await db.policies.find_one({"id": ack["policy_id"]}, {"_id": 0})
        if policy and policy.get("status") == PolicyStatus.PUBLISHED.value:
            result.append({
                "ack_id": ack["id"],
                "policy_id": policy["id"],
                "title": policy["title"],
                "policy_type": policy["policy_type"],
                "description": policy["description"],
                "published_at": policy.get("published_at"),
                "deadline": calculate_ack_deadline(
                    policy.get("published_at") or datetime.now(timezone.utc),
                    policy.get("ack_deadline_days", 7)
                )
            })
    
    return result

@evidencias_router.post("/policies/{policy_id}/ack")
async def acknowledge_policy(
    policy_id: str,
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Acknowledge a policy"""
    user = await get_current_user(credentials)
    now = datetime.now(timezone.utc)
    
    # Find the ack record
    ack = await db.policy_acks.find_one({
        "policy_id": policy_id,
        "$or": [
            {"colaborador_email": user.get("email")},
            {"colaborador_id": user.get("colaborador_id")}
        ],
        "status": AckStatus.PENDING.value
    })
    
    if not ack:
        raise HTTPException(status_code=404, detail="Aceite não encontrado ou já realizado")
    
    # Update ack
    await db.policy_acks.update_one(
        {"id": ack["id"]},
        {"$set": {
            "status": AckStatus.ACKNOWLEDGED.value,
            "acked_at": now,
            "ip_address": request.client.host if request.client else None,
            "user_agent": request.headers.get("user-agent", "")[:500]
        }}
    )
    
    # Audit log
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": ack.get("tenant_id"),
        "action": "policy_acknowledged",
        "entity_type": "policy_ack",
        "entity_id": ack["id"],
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"policy_id": policy_id},
        "created_at": now
    })
    
    return {"success": True, "message": "Política aceita com sucesso"}

@evidencias_router.get("/policies/{policy_id}/ack-report")
async def get_policy_ack_report(
    policy_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get acknowledgment report for a policy"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "auditor_readonly"]:
        raise HTTPException(status_code=403, detail="Acesso restrito")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    policy = await db.policies.find_one({"id": policy_id, "tenant_id": tenant_id}, {"_id": 0})
    if not policy:
        raise HTTPException(status_code=404, detail="Política não encontrada")
    
    acks = await db.policy_acks.find({"policy_id": policy_id}, {"_id": 0}).to_list(10000)
    
    acknowledged = [a for a in acks if a["status"] == AckStatus.ACKNOWLEDGED.value]
    pending = [a for a in acks if a["status"] == AckStatus.PENDING.value]
    
    return {
        "policy": policy,
        "stats": {
            "total": len(acks),
            "acknowledged": len(acknowledged),
            "pending": len(pending),
            "rate": round(len(acknowledged) / len(acks) * 100, 1) if acks else 0
        },
        "acknowledged_list": acknowledged,
        "pending_list": pending
    }

# ==================== CHECKLISTS / PLANO DE AÇÃO ====================

@evidencias_router.post("/action-items/create")
async def create_action_item(
    item: ActionItemCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create action item - RH/admin only"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    item_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    item_doc = {
        "_id": item_id,
        "id": item_id,
        "tenant_id": tenant_id,
        "title": item.title,
        "description": item.description,
        "priority": item.priority.value,
        "category": item.category,
        "status": ActionItemStatus.PENDING.value,
        "due_date": item.due_date,
        "assigned_to": item.assigned_to,
        "assigned_to_name": item.assigned_to_name,
        "department_id": item.department_id,
        "requires_evidence": item.requires_evidence,
        "evidences": [],
        "related_campaign_id": item.related_campaign_id,
        "related_sector": item.related_sector,
        "completion_comment": None,
        "completed_at": None,
        "completed_by": None,
        "created_by": user.get("id"),
        "created_by_name": user.get("name") or user.get("email"),
        "created_at": now,
        "updated_at": None
    }
    
    await db.action_items.insert_one(item_doc)
    
    return {"success": True, "id": item_id, "message": "Ação criada com sucesso"}

@evidencias_router.get("/action-items/list")
async def list_action_items(
    status: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_to: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """List action items for tenant"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    query = {"tenant_id": tenant_id}
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if priority:
        query["priority"] = priority
    if assigned_to:
        query["assigned_to"] = assigned_to
    
    items = await db.action_items.find(query, {"_id": 0}).sort("due_date", 1).to_list(500)
    
    # Check for overdue items
    now = datetime.now(timezone.utc)
    for item in items:
        if item["status"] in [ActionItemStatus.PENDING.value, ActionItemStatus.IN_PROGRESS.value]:
            due_date = item.get("due_date")
            if due_date:
                # Handle both timezone-aware and naive datetimes
                if due_date.tzinfo is None:
                    due_date = due_date.replace(tzinfo=timezone.utc)
                if due_date < now:
                    item["is_overdue"] = True
    
    return items

@evidencias_router.get("/action-items/stats")
async def get_action_items_stats(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get action items statistics"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    pipeline = [
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {
            "_id": "$status",
            "count": {"$sum": 1}
        }}
    ]
    
    by_status = await db.action_items.aggregate(pipeline).to_list(10)
    
    # Count overdue
    overdue_count = await db.action_items.count_documents({
        "tenant_id": tenant_id,
        "status": {"$in": [ActionItemStatus.PENDING.value, ActionItemStatus.IN_PROGRESS.value]},
        "due_date": {"$lt": now}
    })
    
    # By priority
    by_priority = await db.action_items.aggregate([
        {"$match": {"tenant_id": tenant_id, "status": {"$nin": [ActionItemStatus.COMPLETED.value, ActionItemStatus.CANCELLED.value]}}},
        {"$group": {"_id": "$priority", "count": {"$sum": 1}}}
    ]).to_list(10)
    
    # By category
    by_category = await db.action_items.aggregate([
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}}
    ]).to_list(20)
    
    return {
        "by_status": {s["_id"]: s["count"] for s in by_status},
        "by_priority": {p["_id"]: p["count"] for p in by_priority},
        "by_category": {c["_id"]: c["count"] for c in by_category},
        "overdue_count": overdue_count,
        "total": sum(s["count"] for s in by_status)
    }

@evidencias_router.get("/action-items/{item_id}")
async def get_action_item(
    item_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get action item details"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    item = await db.action_items.find_one({"id": item_id, "tenant_id": tenant_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    return item

@evidencias_router.put("/action-items/{item_id}/update")
async def update_action_item(
    item_id: str,
    update: ActionItemUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update action item"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.action_items.update_one(
        {"id": item_id, "tenant_id": tenant_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Ação atualizada"}

@evidencias_router.put("/action-items/{item_id}/status")
async def update_action_item_status(
    item_id: str,
    status_update: ActionItemStatusUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update action item status with required evidence"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    item = await db.action_items.find_one({"id": item_id, "tenant_id": tenant_id})
    if not item:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    # Check evidence requirement for completion
    if status_update.status == ActionItemStatus.COMPLETED:
        if item.get("requires_evidence") and status_update.evidence_required:
            if not item.get("evidences") or len(item["evidences"]) == 0:
                raise HTTPException(status_code=400, detail="Ação requer evidência para ser concluída")
    
    update_data = {
        "status": status_update.status.value,
        "updated_at": now
    }
    
    if status_update.status == ActionItemStatus.COMPLETED:
        update_data["completed_at"] = now
        update_data["completed_by"] = user.get("id")
        update_data["completion_comment"] = status_update.completion_comment
    
    await db.action_items.update_one({"id": item_id}, {"$set": update_data})
    
    # Audit log
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "action": f"action_item_{status_update.status.value}",
        "entity_type": "action_item",
        "entity_id": item_id,
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"title": item.get("title"), "new_status": status_update.status.value},
        "created_at": now
    })
    
    return {"success": True, "message": f"Status atualizado para {ACTION_STATUS_LABELS.get(status_update.status, status_update.status.value)}"}

@evidencias_router.post("/action-items/{item_id}/evidence")
async def add_action_item_evidence(
    item_id: str,
    filename: str,
    file_url: str,
    file_type: str = "document",
    comment: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Add evidence to action item"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    evidence = {
        "id": str(uuid.uuid4()),
        "filename": filename,
        "file_url": file_url,
        "file_type": file_type,
        "uploaded_by": user.get("id"),
        "uploaded_by_name": user.get("name") or user.get("email"),
        "uploaded_at": datetime.now(timezone.utc),
        "comment": comment
    }
    
    await db.action_items.update_one(
        {"id": item_id, "tenant_id": tenant_id},
        {"$push": {"evidences": evidence}, "$set": {"updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"success": True, "evidence_id": evidence["id"], "message": "Evidência adicionada"}

# ==================== EVENTOS + PRESENÇA ====================

@evidencias_router.post("/events/create")
async def create_event(
    event: EventCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create event - RH/admin only"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    event_id = str(uuid.uuid4())
    public_id = generate_event_public_id()
    now = datetime.now(timezone.utc)
    
    event_doc = {
        "_id": event_id,
        "id": event_id,
        "tenant_id": tenant_id,
        "public_id": public_id,
        "title": event.title,
        "event_type": event.event_type.value,
        "description": event.description,
        "status": EventStatus.SCHEDULED.value,
        "scheduled_date": event.scheduled_date,
        "duration_minutes": event.duration_minutes,
        "location": event.location,
        "instructor": event.instructor,
        "max_participants": event.max_participants,
        "target_departments": event.target_departments,
        "requires_attendance": event.requires_attendance,
        "requires_ata": event.requires_ata,
        "has_ata": False,
        "attachments": [],
        "attendance": [],
        "created_by": user.get("id"),
        "created_by_name": user.get("name") or user.get("email"),
        "created_at": now,
        "closed_at": None
    }
    
    await db.events.insert_one(event_doc)
    
    return {"success": True, "id": event_id, "public_id": public_id, "message": "Evento criado com sucesso"}

@evidencias_router.get("/events/list")
async def list_events(
    status: Optional[str] = None,
    event_type: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """List events for tenant"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    query = {"tenant_id": tenant_id}
    if status:
        query["status"] = status
    if event_type:
        query["event_type"] = event_type
    
    events = await db.events.find(query, {"_id": 0}).sort("scheduled_date", -1).to_list(200)
    
    # Add attendance count
    for event in events:
        event["attendance_count"] = len(event.get("attendance", []))
    
    return events

@evidencias_router.get("/events/{event_id}")
async def get_event(
    event_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get event details"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    event = await db.events.find_one({"id": event_id, "tenant_id": tenant_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    event["attendance_count"] = len(event.get("attendance", []))
    return event

@evidencias_router.put("/events/{event_id}/update")
async def update_event(
    event_id: str,
    update: EventUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update event"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.events.update_one(
        {"id": event_id, "tenant_id": tenant_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Evento atualizado"}

@evidencias_router.post("/events/{event_id}/attachments")
async def add_event_attachment(
    event_id: str,
    filename: str,
    file_url: str,
    file_type: str = "material",
    description: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Add attachment to event (ata, material, photo, certificate)"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    attachment = {
        "id": str(uuid.uuid4()),
        "filename": filename,
        "file_url": file_url,
        "file_type": file_type,
        "description": description,
        "uploaded_by": user.get("id"),
        "uploaded_at": now
    }
    
    update_data = {"$push": {"attachments": attachment}, "$set": {"updated_at": now}}
    
    # If it's an ata, mark has_ata as true
    if file_type == "ata":
        update_data["$set"]["has_ata"] = True
    
    await db.events.update_one(
        {"id": event_id, "tenant_id": tenant_id},
        update_data
    )
    
    return {"success": True, "attachment_id": attachment["id"], "message": "Anexo adicionado"}

@evidencias_router.post("/events/{event_id}/close")
async def close_event(
    event_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Close/complete an event"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    event = await db.events.find_one({"id": event_id, "tenant_id": tenant_id})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    # Check if ata is required
    if event.get("requires_ata") and not event.get("has_ata"):
        raise HTTPException(status_code=400, detail="Evento requer ata para ser encerrado")
    
    await db.events.update_one(
        {"id": event_id},
        {"$set": {"status": EventStatus.COMPLETED.value, "closed_at": now, "updated_at": now}}
    )
    
    # Audit log
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "action": "event_closed",
        "entity_type": "event",
        "entity_id": event_id,
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"title": event.get("title"), "attendance_count": len(event.get("attendance", []))},
        "created_at": now
    })
    
    return {"success": True, "message": "Evento encerrado"}

@evidencias_router.get("/events/{event_id}/attendance")
async def get_event_attendance(
    event_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get event attendance list"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    event = await db.events.find_one({"id": event_id, "tenant_id": tenant_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    return {
        "event_id": event_id,
        "title": event.get("title"),
        "attendance": event.get("attendance", []),
        "total": len(event.get("attendance", []))
    }

@evidencias_router.get("/events/{event_id}/attendance-export")
async def export_event_attendance(
    event_id: str,
    format: str = "csv",
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Export event attendance as CSV"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    event = await db.events.find_one({"id": event_id, "tenant_id": tenant_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    attendance = event.get("attendance", [])
    
    if format == "csv":
        import csv
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Nome", "Email", "Setor", "Método Check-in", "Data/Hora"])
        for a in attendance:
            writer.writerow([
                a.get("colaborador_name", ""),
                a.get("colaborador_email", ""),
                a.get("department", ""),
                a.get("check_in_method", ""),
                a.get("check_in_at", "")
            ])
        
        output.seek(0)
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=presenca_{event_id}.csv"}
        )
    
    return {"attendance": attendance}

# PUBLIC ENDPOINTS FOR CHECK-IN

@evidencias_router.get("/events/public/{event_public_id}/info")
async def get_public_event_info(event_public_id: str):
    """Get public event info for check-in page"""
    event = await db.events.find_one({"public_id": event_public_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    if event.get("status") not in [EventStatus.SCHEDULED.value, EventStatus.IN_PROGRESS.value]:
        raise HTTPException(status_code=400, detail="Evento não está aberto para check-in")
    
    # Get tenant name
    tenant = await db.tenants.find_one({"id": event["tenant_id"]}, {"_id": 0})
    if not tenant:
        tenant = await db.empresas.find_one({"id": event["tenant_id"]}, {"_id": 0})
    
    return {
        "public_id": event["public_id"],
        "title": event["title"],
        "event_type": event["event_type"],
        "scheduled_date": event["scheduled_date"],
        "location": event["location"],
        "company_name": tenant.get("name") or tenant.get("razao_social", "Empresa") if tenant else "Empresa"
    }

@evidencias_router.post("/events/checkin")
async def event_checkin(
    event_public_id: str,
    colaborador_email: str,
    colaborador_name: str,
    check_in_method: str = "portal",
    request: Request = None
):
    """Public check-in for event"""
    event = await db.events.find_one({"public_id": event_public_id})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    if event.get("status") not in [EventStatus.SCHEDULED.value, EventStatus.IN_PROGRESS.value]:
        raise HTTPException(status_code=400, detail="Evento não está aberto para check-in")
    
    # Check if already checked in
    existing = [a for a in event.get("attendance", []) if a.get("colaborador_email") == colaborador_email]
    if existing:
        raise HTTPException(status_code=400, detail="Check-in já realizado")
    
    # Check max participants
    if event.get("max_participants") and len(event.get("attendance", [])) >= event["max_participants"]:
        raise HTTPException(status_code=400, detail="Evento lotado")
    
    now = datetime.now(timezone.utc)
    
    # Try to find colaborador in database
    colab = await db.colaboradores.find_one({"email": colaborador_email, "tenant_id": event["tenant_id"]}, {"_id": 0})
    
    attendance_record = {
        "id": str(uuid.uuid4()),
        "colaborador_id": colab.get("id") if colab else None,
        "colaborador_name": colaborador_name,
        "colaborador_email": colaborador_email,
        "department": colab.get("setor_nome") if colab else None,
        "check_in_method": check_in_method,
        "check_in_at": now,
        "device_info": request.headers.get("user-agent", "")[:200] if request else None,
        "ip_address": request.client.host if request and request.client else None
    }
    
    await db.events.update_one(
        {"id": event["id"]},
        {"$push": {"attendance": attendance_record}, "$set": {"status": EventStatus.IN_PROGRESS.value}}
    )
    
    return {"success": True, "message": "Check-in realizado com sucesso!", "name": colaborador_name}

@evidencias_router.post("/events/kiosk-checkin")
async def kiosk_event_checkin(
    event_public_id: str,
    colaborador_cpf: str,
    request: Request = None
):
    """Kiosk check-in using CPF"""
    event = await db.events.find_one({"public_id": event_public_id})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    if event.get("status") not in [EventStatus.SCHEDULED.value, EventStatus.IN_PROGRESS.value]:
        raise HTTPException(status_code=400, detail="Evento não está aberto para check-in")
    
    # Find colaborador by CPF
    colab = await db.colaboradores.find_one({"cpf": colaborador_cpf, "tenant_id": event["tenant_id"]}, {"_id": 0})
    if not colab:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado. Verifique o CPF.")
    
    # Check if already checked in
    existing = [a for a in event.get("attendance", []) if a.get("colaborador_id") == colab["id"]]
    if existing:
        raise HTTPException(status_code=400, detail="Check-in já realizado")
    
    now = datetime.now(timezone.utc)
    
    attendance_record = {
        "id": str(uuid.uuid4()),
        "colaborador_id": colab["id"],
        "colaborador_name": colab.get("nome", ""),
        "colaborador_email": colab.get("email", ""),
        "department": colab.get("setor_nome"),
        "check_in_method": CheckInMethod.KIOSK.value,
        "check_in_at": now,
        "device_info": request.headers.get("user-agent", "")[:200] if request else None,
        "ip_address": request.client.host if request and request.client else None
    }
    
    await db.events.update_one(
        {"id": event["id"]},
        {"$push": {"attendance": attendance_record}, "$set": {"status": EventStatus.IN_PROGRESS.value}}
    )
    
    return {"success": True, "message": f"Check-in realizado! Bem-vindo(a), {colab.get('nome', '')}!", "name": colab.get("nome", "")}

# ==================== ALERTAS ====================

@evidencias_router.get("/alerts/list")
async def list_alerts(
    is_resolved: Optional[bool] = None,
    alert_type: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """List alerts for tenant"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    query = {"tenant_id": tenant_id}
    if is_resolved is not None:
        query["is_resolved"] = is_resolved
    if alert_type:
        query["alert_type"] = alert_type
    
    alerts = await db.alert_instances.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return alerts

@evidencias_router.post("/alerts/rules/create")
async def create_alert_rule(
    rule: AlertRuleCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create alert rule - RH/admin only"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    rule_id = str(uuid.uuid4())
    
    rule_doc = {
        "_id": rule_id,
        "id": rule_id,
        "tenant_id": tenant_id,
        "alert_type": rule.alert_type.value,
        "severity": rule.severity.value,
        "is_active": True,
        "threshold_days": rule.threshold_days,
        "notify_roles": rule.notify_roles,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.alert_rules.insert_one(rule_doc)
    
    return {"success": True, "id": rule_id, "message": "Regra de alerta criada"}

@evidencias_router.put("/alerts/rules/{rule_id}")
async def update_alert_rule(
    rule_id: str,
    is_active: bool,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Enable/disable alert rule"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    await db.alert_rules.update_one(
        {"id": rule_id, "tenant_id": tenant_id},
        {"$set": {"is_active": is_active}}
    )
    
    return {"success": True, "message": "Regra atualizada"}

@evidencias_router.post("/alerts/run")
async def run_alerts_check(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Manually run alerts check"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    alerts_created = 0
    
    # Get active rules
    rules = await db.alert_rules.find({"tenant_id": tenant_id, "is_active": True}, {"_id": 0}).to_list(50)
    
    for rule in rules:
        alert_type = rule["alert_type"]
        
        if alert_type == AlertType.ACTION_OVERDUE.value:
            # Check overdue actions
            overdue_actions = await db.action_items.find({
                "tenant_id": tenant_id,
                "status": {"$in": [ActionItemStatus.PENDING.value, ActionItemStatus.IN_PROGRESS.value]},
                "due_date": {"$lt": now - timedelta(days=rule.get("threshold_days", 0))}
            }, {"_id": 0}).to_list(100)
            
            for action in overdue_actions:
                # Check if alert already exists
                existing = await db.alert_instances.find_one({
                    "related_entity_id": action["id"],
                    "alert_type": alert_type,
                    "is_resolved": False
                })
                if not existing:
                    await db.alert_instances.insert_one({
                        "id": str(uuid.uuid4()),
                        "tenant_id": tenant_id,
                        "alert_type": alert_type,
                        "severity": rule["severity"],
                        "title": f"Ação atrasada: {action['title']}",
                        "message": f"A ação '{action['title']}' está atrasada desde {action['due_date']}",
                        "related_entity_type": "action_item",
                        "related_entity_id": action["id"],
                        "is_read": False,
                        "is_resolved": False,
                        "created_at": now
                    })
                    alerts_created += 1
        
        elif alert_type == AlertType.POLICY_NO_ACK.value:
            # Check policies with pending acks past deadline
            policies = await db.policies.find({
                "tenant_id": tenant_id,
                "status": PolicyStatus.PUBLISHED.value,
                "requires_ack": True
            }, {"_id": 0}).to_list(100)
            
            for policy in policies:
                deadline = calculate_ack_deadline(
                    policy.get("published_at") or now,
                    policy.get("ack_deadline_days", 7)
                )
                if now > deadline + timedelta(days=rule.get("threshold_days", 0)):
                    pending_count = await db.policy_acks.count_documents({
                        "policy_id": policy["id"],
                        "status": AckStatus.PENDING.value
                    })
                    if pending_count > 0:
                        existing = await db.alert_instances.find_one({
                            "related_entity_id": policy["id"],
                            "alert_type": alert_type,
                            "is_resolved": False
                        })
                        if not existing:
                            await db.alert_instances.insert_one({
                                "id": str(uuid.uuid4()),
                                "tenant_id": tenant_id,
                                "alert_type": alert_type,
                                "severity": rule["severity"],
                                "title": f"Política sem aceites: {policy['title']}",
                                "message": f"{pending_count} colaboradores ainda não aceitaram a política '{policy['title']}'",
                                "related_entity_type": "policy",
                                "related_entity_id": policy["id"],
                                "is_read": False,
                                "is_resolved": False,
                                "created_at": now
                            })
                            alerts_created += 1
        
        elif alert_type == AlertType.EVENT_NO_ATA.value:
            # Check completed events without ata
            events = await db.events.find({
                "tenant_id": tenant_id,
                "status": EventStatus.COMPLETED.value,
                "requires_ata": True,
                "has_ata": False
            }, {"_id": 0}).to_list(100)
            
            for event in events:
                existing = await db.alert_instances.find_one({
                    "related_entity_id": event["id"],
                    "alert_type": alert_type,
                    "is_resolved": False
                })
                if not existing:
                    await db.alert_instances.insert_one({
                        "id": str(uuid.uuid4()),
                        "tenant_id": tenant_id,
                        "alert_type": alert_type,
                        "severity": rule["severity"],
                        "title": f"Evento sem ata: {event['title']}",
                        "message": f"O evento '{event['title']}' foi encerrado mas não possui ata anexada",
                        "related_entity_type": "event",
                        "related_entity_id": event["id"],
                        "is_read": False,
                        "is_resolved": False,
                        "created_at": now
                    })
                    alerts_created += 1
    
    return {"success": True, "alerts_created": alerts_created, "message": f"{alerts_created} alertas criados"}

@evidencias_router.put("/alerts/{alert_id}/resolve")
async def resolve_alert(
    alert_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Mark alert as resolved"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    await db.alert_instances.update_one(
        {"id": alert_id, "tenant_id": tenant_id},
        {"$set": {"is_resolved": True, "resolved_at": datetime.now(timezone.utc)}}
    )
    
    return {"success": True, "message": "Alerta resolvido"}

@evidencias_router.put("/alerts/{alert_id}/read")
async def mark_alert_read(
    alert_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Mark alert as read"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    await db.alert_instances.update_one(
        {"id": alert_id, "tenant_id": tenant_id},
        {"$set": {"is_read": True}}
    )
    
    return {"success": True}

# =============================================================================
# MÓDULO TELEPSICOLOGIA - SETORES ALTO RISCO
# =============================================================================

# ==================== CONFIGURAÇÃO ====================

@evidencias_router.get("/company/telepsico-config")
async def get_telepsico_config(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get telepsicologia configuration for company"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    config = await db.telepsico_configs.find_one({"tenant_id": tenant_id}, {"_id": 0})
    
    if not config:
        # Return default config
        default_config = TelePsicoConfig()
        return {
            "tenant_id": tenant_id,
            "enabled": default_config.enabled,
            "consultations_per_month": default_config.consultations_per_month,
            "scheduling_window_days": default_config.scheduling_window_days,
            "auto_detect_high_risk": default_config.auto_detect_high_risk,
            "risk_threshold": default_config.risk_threshold.value,
            "default_message": default_config.default_message
        }
    
    return config

@evidencias_router.put("/company/telepsico-config")
async def update_telepsico_config(
    enabled: bool,
    consultations_per_month: int = 2,
    scheduling_window_days: int = 30,
    auto_detect_high_risk: bool = True,
    risk_threshold: str = "alto",
    default_message: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update telepsicologia configuration"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    config_data = {
        "tenant_id": tenant_id,
        "enabled": enabled,
        "consultations_per_month": consultations_per_month,
        "scheduling_window_days": scheduling_window_days,
        "auto_detect_high_risk": auto_detect_high_risk,
        "risk_threshold": risk_threshold,
        "default_message": default_message or TelePsicoConfig().default_message,
        "updated_at": now
    }
    
    await db.telepsico_configs.update_one(
        {"tenant_id": tenant_id},
        {"$set": config_data},
        upsert=True
    )
    
    return {"success": True, "message": "Configuração atualizada"}

# ==================== SETORES ALTO RISCO ====================

@evidencias_router.get("/nr1/high-risk-sectors")
async def get_high_risk_sectors(
    round_id: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get sectors with high psychosocial risk from NR-1 rounds"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    # Get config for risk threshold
    config = await db.telepsico_configs.find_one({"tenant_id": tenant_id}, {"_id": 0})
    threshold = config.get("risk_threshold", "alto") if config else "alto"
    
    # Build query for campaigns (rounds)
    campaign_query = {"tenant_id": tenant_id, "status": "closed"}
    if round_id:
        campaign_query["id"] = round_id
    
    # Get closed campaigns
    campaigns = await db.survey_campaigns.find(campaign_query, {"_id": 0}).sort("end_date", -1).to_list(10)
    
    high_risk_sectors = []
    
    for campaign in campaigns:
        # Get responses grouped by sector
        pipeline = [
            {"$match": {"campaign_id": campaign["id"], "tenant_id": tenant_id}},
            {"$group": {
                "_id": "$setor_id",
                "setor_nome": {"$first": "$setor_nome"},
                "total_responses": {"$sum": 1},
                "avg_score": {"$avg": "$score"},
                "risk_factors": {"$push": "$risk_factors"}
            }}
        ]
        
        sector_results = await db.survey_responses.aggregate(pipeline).to_list(100)
        
        for sector in sector_results:
            if not sector["_id"]:
                continue
                
            # Calculate risk level
            avg_score = sector.get("avg_score", 0)
            risk_level = calculate_risk_level(avg_score)
            
            # Check if meets threshold
            threshold_levels = {
                "baixo": [RiskLevel.BAIXO, RiskLevel.MODERADO, RiskLevel.ALTO, RiskLevel.CRITICO],
                "moderado": [RiskLevel.MODERADO, RiskLevel.ALTO, RiskLevel.CRITICO],
                "alto": [RiskLevel.ALTO, RiskLevel.CRITICO],
                "critico": [RiskLevel.CRITICO],
            }
            
            if risk_level not in threshold_levels.get(threshold, [RiskLevel.ALTO, RiskLevel.CRITICO]):
                continue
            
            # Get employee count for this sector
            employee_count = await db.colaboradores.count_documents({
                "tenant_id": tenant_id,
                "setor_id": sector["_id"],
                "ativo": True
            })
            
            # Check if preventive plan exists
            existing_plan = await db.preventive_plans.find_one({
                "tenant_id": tenant_id,
                "sector_id": sector["_id"],
                "round_id": campaign["id"]
            }, {"_id": 0})
            
            high_risk_sectors.append({
                "sector_id": sector["_id"],
                "sector_name": sector.get("setor_nome", "Setor"),
                "round_id": campaign["id"],
                "round_name": campaign.get("name", "Rodada"),
                "risk_level": risk_level.value,
                "risk_score": round(avg_score, 1),
                "employee_count": employee_count,
                "response_count": sector["total_responses"],
                "detected_at": campaign.get("end_date"),
                "has_preventive_plan": existing_plan is not None,
                "preventive_plan_id": existing_plan.get("id") if existing_plan else None,
                "preventive_plan_status": existing_plan.get("status") if existing_plan else None
            })
    
    return high_risk_sectors

# ==================== PLANO PREVENTIVO ====================

@evidencias_router.post("/nr1/preventive-plan/create")
async def create_preventive_plan(
    sector_id: str,
    sector_name: str,
    round_id: str,
    round_name: str,
    risk_level: str,
    risk_score: float,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create preventive plan for high-risk sector"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    # Check if plan already exists
    existing = await db.preventive_plans.find_one({
        "tenant_id": tenant_id,
        "sector_id": sector_id,
        "round_id": round_id
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="Plano preventivo já existe para este setor/rodada")
    
    plan_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    # Get employee count
    employee_count = await db.colaboradores.count_documents({
        "tenant_id": tenant_id,
        "setor_id": sector_id,
        "ativo": True
    })
    
    plan_doc = {
        "_id": plan_id,
        "id": plan_id,
        "tenant_id": tenant_id,
        "sector_id": sector_id,
        "sector_name": sector_name,
        "round_id": round_id,
        "round_name": round_name,
        "status": PreventivePlanStatus.OPEN.value,
        "risk_level": risk_level,
        "risk_score": risk_score,
        "employee_count": employee_count,
        "convocations_sent": 0,
        "convocations_scheduled": 0,
        "convocations_completed": 0,
        "checklist": DEFAULT_PREVENTIVE_CHECKLIST.copy(),
        "created_by": user.get("id"),
        "created_at": now,
        "updated_at": None,
        "completed_at": None
    }
    
    await db.preventive_plans.insert_one(plan_doc)
    
    # Audit log
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "action": "preventive_plan_created",
        "entity_type": "preventive_plan",
        "entity_id": plan_id,
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"sector": sector_name, "round": round_name, "risk_level": risk_level},
        "created_at": now
    })
    
    return {"success": True, "id": plan_id, "message": "Plano preventivo criado"}

@evidencias_router.get("/nr1/preventive-plan/{plan_id}")
async def get_preventive_plan(
    plan_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get preventive plan details"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    plan = await db.preventive_plans.find_one({"id": plan_id, "tenant_id": tenant_id}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    # Get convocations for this plan
    convocations = await db.telepsico_convocations.find({
        "tenant_id": tenant_id,
        "sector_id": plan["sector_id"],
        "round_id": plan["round_id"]
    }, {"_id": 0}).to_list(1000)
    
    plan["convocations"] = convocations
    
    return plan

@evidencias_router.put("/nr1/preventive-plan/{plan_id}/status")
async def update_preventive_plan_status(
    plan_id: str,
    status: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update preventive plan status"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    update_data = {"status": status, "updated_at": now}
    if status == PreventivePlanStatus.COMPLETED.value:
        update_data["completed_at"] = now
    
    await db.preventive_plans.update_one(
        {"id": plan_id, "tenant_id": tenant_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Status atualizado"}

@evidencias_router.post("/nr1/preventive-plan/{plan_id}/checklist/complete")
async def complete_checklist_item(
    plan_id: str,
    item_id: str,
    evidence_url: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Complete a checklist item in preventive plan"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    plan = await db.preventive_plans.find_one({"id": plan_id, "tenant_id": tenant_id})
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    # Update checklist item
    checklist = plan.get("checklist", [])
    for item in checklist:
        if item["id"] == item_id:
            item["completed"] = True
            item["completed_at"] = now.isoformat()
            item["completed_by"] = user.get("name") or user.get("email")
            if evidence_url:
                item["evidence_url"] = evidence_url
            break
    
    await db.preventive_plans.update_one(
        {"id": plan_id},
        {"$set": {"checklist": checklist, "updated_at": now}}
    )
    
    return {"success": True, "message": "Item concluído"}

# ==================== CONVOCAÇÕES ====================

@evidencias_router.get("/nr1/preventive-plan/{plan_id}/colaboradores")
async def get_sector_colaboradores(
    plan_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get colaboradores from sector for convocation"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    plan = await db.preventive_plans.find_one({"id": plan_id, "tenant_id": tenant_id}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    # Get colaboradores from sector
    colaboradores = await db.colaboradores.find({
        "tenant_id": tenant_id,
        "setor_id": plan["sector_id"],
        "ativo": True
    }, {"_id": 0}).to_list(1000)
    
    # Get existing convocations
    convocations = await db.telepsico_convocations.find({
        "tenant_id": tenant_id,
        "sector_id": plan["sector_id"],
        "round_id": plan["round_id"]
    }, {"_id": 0}).to_list(1000)
    
    convocation_map = {c["colaborador_id"]: c for c in convocations}
    
    result = []
    for colab in colaboradores:
        conv = convocation_map.get(colab["id"])
        result.append({
            "colaborador_id": colab["id"],
            "name": colab.get("nome", ""),
            "email": colab.get("email", ""),
            "cargo": colab.get("cargo_nome", ""),
            "has_convocation": conv is not None,
            "convocation_status": conv.get("status") if conv else None,
            "convocation_id": conv.get("id") if conv else None
        })
    
    return result

@evidencias_router.post("/nr1/preventive-plan/{plan_id}/invite")
async def send_convocations(
    plan_id: str,
    colaborador_ids: List[str],
    custom_message: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Send convocations to colaboradores"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    plan = await db.preventive_plans.find_one({"id": plan_id, "tenant_id": tenant_id})
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    # Get config for default message
    config = await db.telepsico_configs.find_one({"tenant_id": tenant_id}, {"_id": 0})
    message = custom_message or (config.get("default_message") if config else TelePsicoConfig().default_message)
    
    created_count = 0
    
    for colab_id in colaborador_ids:
        # Check if already has convocation
        existing = await db.telepsico_convocations.find_one({
            "tenant_id": tenant_id,
            "colaborador_id": colab_id,
            "round_id": plan["round_id"]
        })
        
        if existing:
            continue
        
        # Get colaborador info
        colab = await db.colaboradores.find_one({"id": colab_id, "tenant_id": tenant_id}, {"_id": 0})
        if not colab:
            continue
        
        conv_id = str(uuid.uuid4())
        convocation = {
            "_id": conv_id,
            "id": conv_id,
            "tenant_id": tenant_id,
            "colaborador_id": colab_id,
            "colaborador_name": colab.get("nome", ""),
            "colaborador_email": colab.get("email", ""),
            "sector_id": plan["sector_id"],
            "sector_name": plan["sector_name"],
            "round_id": plan["round_id"],
            "status": ConvocationStatus.SENT.value,
            "message": message,
            "message_sent_at": now,
            "wants_scheduling": None,
            "scheduling_notes": None,
            "consultation_date": None,
            "consultation_link": None,
            "created_at": now
        }
        
        await db.telepsico_convocations.insert_one(convocation)
        created_count += 1
    
    # Update plan stats
    await db.preventive_plans.update_one(
        {"id": plan_id},
        {"$inc": {"convocations_sent": created_count}, "$set": {"updated_at": now, "status": PreventivePlanStatus.IN_PROGRESS.value}}
    )
    
    return {"success": True, "created": created_count, "message": f"{created_count} convocações enviadas"}

@evidencias_router.put("/nr1/convocation/{convocation_id}")
async def update_convocation(
    convocation_id: str,
    status: Optional[str] = None,
    wants_scheduling: Optional[bool] = None,
    scheduling_notes: Optional[str] = None,
    consultation_date: Optional[str] = None,
    consultation_link: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update convocation (scheduling, notes, etc.)"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    convocation = await db.telepsico_convocations.find_one({"id": convocation_id, "tenant_id": tenant_id})
    if not convocation:
        raise HTTPException(status_code=404, detail="Convocação não encontrada")
    
    update_data = {"updated_at": now}
    
    if status:
        update_data["status"] = status
    if wants_scheduling is not None:
        update_data["wants_scheduling"] = wants_scheduling
        if wants_scheduling:
            update_data["status"] = ConvocationStatus.WANTS_SCHEDULING.value
    if scheduling_notes is not None:
        update_data["scheduling_notes"] = scheduling_notes
    if consultation_date:
        update_data["consultation_date"] = datetime.fromisoformat(consultation_date.replace('Z', '+00:00'))
        update_data["status"] = ConvocationStatus.SCHEDULED.value
    if consultation_link:
        update_data["consultation_link"] = consultation_link
    
    await db.telepsico_convocations.update_one({"id": convocation_id}, {"$set": update_data})
    
    # Update plan stats if status changed to scheduled or completed
    if status in [ConvocationStatus.SCHEDULED.value, ConvocationStatus.COMPLETED.value]:
        inc_field = "convocations_scheduled" if status == ConvocationStatus.SCHEDULED.value else "convocations_completed"
        await db.preventive_plans.update_one(
            {"sector_id": convocation["sector_id"], "round_id": convocation["round_id"], "tenant_id": tenant_id},
            {"$inc": {inc_field: 1}}
        )
    
    return {"success": True, "message": "Convocação atualizada"}

@evidencias_router.post("/nr1/convocation/{convocation_id}/complete")
async def complete_consultation(
    convocation_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Mark consultation as completed"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    convocation = await db.telepsico_convocations.find_one({"id": convocation_id, "tenant_id": tenant_id})
    if not convocation:
        raise HTTPException(status_code=404, detail="Convocação não encontrada")
    
    await db.telepsico_convocations.update_one(
        {"id": convocation_id},
        {"$set": {
            "status": ConvocationStatus.COMPLETED.value,
            "consultation_completed_at": now,
            "updated_at": now
        }}
    )
    
    # Update plan stats
    await db.preventive_plans.update_one(
        {"sector_id": convocation["sector_id"], "round_id": convocation["round_id"], "tenant_id": tenant_id},
        {"$inc": {"convocations_completed": 1}}
    )
    
    return {"success": True, "message": "Consulta marcada como realizada"}

# ==================== COLABORADOR - MINHAS CONSULTAS ====================

@evidencias_router.get("/telepsico/my-appointments")
async def get_my_appointments(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get appointments for current colaborador"""
    user = await get_current_user(credentials)
    
    # Find convocations by email
    convocations = await db.telepsico_convocations.find({
        "colaborador_email": user.get("email"),
        "status": {"$in": [ConvocationStatus.SCHEDULED.value, ConvocationStatus.COMPLETED.value]}
    }, {"_id": 0}).sort("consultation_date", -1).to_list(20)
    
    return convocations

# ==================== RELATÓRIOS ====================

@evidencias_router.get("/nr1/preventive-plan/{plan_id}/stats-aggregate")
async def get_plan_aggregate_stats(
    plan_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get aggregate stats for preventive plan (no individual data exposed)"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    plan = await db.preventive_plans.find_one({"id": plan_id, "tenant_id": tenant_id}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    # Aggregate stats
    pipeline = [
        {"$match": {"tenant_id": tenant_id, "sector_id": plan["sector_id"], "round_id": plan["round_id"]}},
        {"$group": {
            "_id": "$status",
            "count": {"$sum": 1}
        }}
    ]
    
    status_stats = await db.telepsico_convocations.aggregate(pipeline).to_list(10)
    
    by_status = {s["_id"]: s["count"] for s in status_stats}
    
    return {
        "plan_id": plan_id,
        "sector_name": plan["sector_name"],
        "round_name": plan["round_name"],
        "risk_level": plan["risk_level"],
        "total_employees": plan["employee_count"],
        "convocations_sent": plan["convocations_sent"],
        "by_status": by_status,
        "checklist_progress": sum(1 for item in plan.get("checklist", []) if item.get("completed")) / len(plan.get("checklist", [1])) * 100,
        "plan_status": plan["status"]
    }

@evidencias_router.get("/telepsico/monthly-report")
async def get_monthly_report(
    month: int,
    year: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get monthly report of telepsicologia consultations"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa", "auditor_readonly"]:
        raise HTTPException(status_code=403, detail="Acesso restrito")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    # Date range for the month
    start_date = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    
    # Get convocations for the month
    convocations = await db.telepsico_convocations.find({
        "tenant_id": tenant_id,
        "message_sent_at": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(10000)
    
    # Aggregate by sector
    sector_stats = {}
    for conv in convocations:
        sector = conv.get("sector_name", "Desconhecido")
        if sector not in sector_stats:
            sector_stats[sector] = {"sent": 0, "scheduled": 0, "completed": 0, "declined": 0, "wants_scheduling": 0}
        
        sector_stats[sector]["sent"] += 1
        status = conv.get("status", "")
        if status == ConvocationStatus.SCHEDULED.value:
            sector_stats[sector]["scheduled"] += 1
        elif status == ConvocationStatus.COMPLETED.value:
            sector_stats[sector]["completed"] += 1
        elif status == ConvocationStatus.DECLINED.value:
            sector_stats[sector]["declined"] += 1
        elif status == ConvocationStatus.WANTS_SCHEDULING.value:
            sector_stats[sector]["wants_scheduling"] += 1
    
    by_sector = [{"sector": k, **v} for k, v in sector_stats.items()]
    
    # Calculate rates
    total_sent = len(convocations)
    total_completed = sum(1 for c in convocations if c.get("status") == ConvocationStatus.COMPLETED.value)
    total_declined = sum(1 for c in convocations if c.get("status") == ConvocationStatus.DECLINED.value)
    total_scheduled = sum(1 for c in convocations if c.get("status") == ConvocationStatus.SCHEDULED.value)
    total_wants = sum(1 for c in convocations if c.get("status") == ConvocationStatus.WANTS_SCHEDULING.value)
    
    # Get preventive plans for the month
    plans = await db.preventive_plans.find({
        "tenant_id": tenant_id,
        "created_at": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(100)
    
    # Get high-risk sectors count
    high_risk_sectors = await db.preventive_plans.count_documents({
        "tenant_id": tenant_id,
        "status": {"$ne": "archived"}
    })
    
    return {
        "month": month,
        "year": year,
        "tenant_id": tenant_id,
        "period_label": f"{month:02d}/{year}",
        "summary": {
            "total_convocations": total_sent,
            "total_scheduled": total_scheduled,
            "total_completed": total_completed,
            "total_declined": total_declined,
            "total_wants_scheduling": total_wants,
            "total_pending": total_sent - total_completed - total_declined - total_scheduled - total_wants,
            "completion_rate": round((total_completed / total_sent * 100) if total_sent > 0 else 0, 1),
            "acceptance_rate": round(((total_completed + total_scheduled + total_wants) / total_sent * 100) if total_sent > 0 else 0, 1),
            "decline_rate": round((total_declined / total_sent * 100) if total_sent > 0 else 0, 1)
        },
        "by_sector": by_sector,
        "plans_created": len(plans),
        "active_high_risk_sectors": high_risk_sectors
    }


@evidencias_router.get("/telepsico/report/consolidated")
async def get_consolidated_report(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get consolidated annual report of telepsicologia program"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa", "auditor_readonly"]:
        raise HTTPException(status_code=403, detail="Acesso restrito")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    # Get all convocations
    all_convocations = await db.telepsico_convocations.find({
        "tenant_id": tenant_id
    }, {"_id": 0}).to_list(10000)
    
    # Get all preventive plans
    all_plans = await db.preventive_plans.find({
        "tenant_id": tenant_id
    }, {"_id": 0}).to_list(100)
    
    # Monthly breakdown for last 12 months
    monthly_data = []
    for i in range(12):
        target_month = now.month - i
        target_year = now.year
        if target_month <= 0:
            target_month += 12
            target_year -= 1
        
        start_date = datetime(target_year, target_month, 1, tzinfo=timezone.utc)
        if target_month == 12:
            end_date = datetime(target_year + 1, 1, 1, tzinfo=timezone.utc)
        else:
            end_date = datetime(target_year, target_month + 1, 1, tzinfo=timezone.utc)
        
        month_convocations = []
        for c in all_convocations:
            sent_at = c.get("message_sent_at")
            if sent_at:
                # Handle both aware and naive datetimes
                if sent_at.tzinfo is None:
                    sent_at = sent_at.replace(tzinfo=timezone.utc)
                if start_date <= sent_at < end_date:
                    month_convocations.append(c)
        
        completed = sum(1 for c in month_convocations if c.get("status") == ConvocationStatus.COMPLETED.value)
        
        monthly_data.append({
            "month": target_month,
            "year": target_year,
            "label": f"{target_month:02d}/{target_year}",
            "convocations": len(month_convocations),
            "completed": completed,
            "completion_rate": round((completed / len(month_convocations) * 100) if month_convocations else 0, 1)
        })
    
    monthly_data.reverse()  # Chronological order
    
    # Sector analysis
    sector_analysis = {}
    for conv in all_convocations:
        sector = conv.get("sector_name", "Desconhecido")
        if sector not in sector_analysis:
            sector_analysis[sector] = {
                "total": 0, "completed": 0, "declined": 0, 
                "risk_level": conv.get("risk_level", "N/A")
            }
        sector_analysis[sector]["total"] += 1
        if conv.get("status") == ConvocationStatus.COMPLETED.value:
            sector_analysis[sector]["completed"] += 1
        elif conv.get("status") == ConvocationStatus.DECLINED.value:
            sector_analysis[sector]["declined"] += 1
    
    sectors_list = []
    for name, data in sector_analysis.items():
        sectors_list.append({
            "name": name,
            "total_convocations": data["total"],
            "completed": data["completed"],
            "declined": data["declined"],
            "completion_rate": round((data["completed"] / data["total"] * 100) if data["total"] > 0 else 0, 1),
            "risk_level": data["risk_level"]
        })
    
    # Sort by total convocations descending
    sectors_list.sort(key=lambda x: x["total_convocations"], reverse=True)
    
    # Calculate totals
    total_convocations = len(all_convocations)
    total_completed = sum(1 for c in all_convocations if c.get("status") == ConvocationStatus.COMPLETED.value)
    total_declined = sum(1 for c in all_convocations if c.get("status") == ConvocationStatus.DECLINED.value)
    total_scheduled = sum(1 for c in all_convocations if c.get("status") == ConvocationStatus.SCHEDULED.value)
    
    # Plans by status
    active_plans = sum(1 for p in all_plans if p.get("status") in ["active", "in_progress"])
    completed_plans = sum(1 for p in all_plans if p.get("status") == "completed")
    
    return {
        "generated_at": now.isoformat(),
        "tenant_id": tenant_id,
        "overall": {
            "total_convocations": total_convocations,
            "total_completed": total_completed,
            "total_scheduled": total_scheduled,
            "total_declined": total_declined,
            "overall_completion_rate": round((total_completed / total_convocations * 100) if total_convocations > 0 else 0, 1),
            "overall_acceptance_rate": round(((total_completed + total_scheduled) / total_convocations * 100) if total_convocations > 0 else 0, 1),
            "total_plans": len(all_plans),
            "active_plans": active_plans,
            "completed_plans": completed_plans
        },
        "monthly_trend": monthly_data,
        "by_sector": sectors_list,
        "insights": generate_telepsico_insights(total_convocations, total_completed, total_declined, sectors_list)
    }


def generate_telepsico_insights(total: int, completed: int, declined: int, sectors: list) -> list:
    """Generate actionable insights from telepsicologia data"""
    insights = []
    
    if total == 0:
        insights.append({
            "type": "info",
            "icon": "info",
            "message": "Nenhuma convocação registrada ainda. Crie planos preventivos para setores de alto risco."
        })
        return insights
    
    completion_rate = (completed / total * 100) if total > 0 else 0
    decline_rate = (declined / total * 100) if total > 0 else 0
    
    # Completion rate insights
    if completion_rate >= 70:
        insights.append({
            "type": "success",
            "icon": "check-circle",
            "message": f"Excelente! Taxa de adesão de {completion_rate:.0f}% indica boa receptividade ao programa."
        })
    elif completion_rate >= 40:
        insights.append({
            "type": "warning",
            "icon": "alert-triangle",
            "message": f"Taxa de adesão moderada ({completion_rate:.0f}%). Considere reforçar a comunicação sobre os benefícios."
        })
    else:
        insights.append({
            "type": "error",
            "icon": "x-circle",
            "message": f"Taxa de adesão baixa ({completion_rate:.0f}%). Revise a abordagem e considere ações de engajamento."
        })
    
    # Decline rate insight
    if decline_rate > 30:
        insights.append({
            "type": "warning",
            "icon": "user-x",
            "message": f"{decline_rate:.0f}% dos colaboradores recusaram. Avalie possíveis barreiras ou estigmas."
        })
    
    # Sector-specific insights
    if sectors:
        highest_completion = max(sectors, key=lambda x: x["completion_rate"])
        lowest_completion = min(sectors, key=lambda x: x["completion_rate"])
        
        if highest_completion["completion_rate"] > lowest_completion["completion_rate"] + 20:
            insights.append({
                "type": "info",
                "icon": "bar-chart",
                "message": f"'{highest_completion['name']}' tem melhor adesão ({highest_completion['completion_rate']:.0f}%). Analise práticas que podem ser replicadas."
            })
    
    return insights

# ============ ATAS E TREINAMENTOS ENDPOINTS ============

class AtaCreate(BaseModel):
    """Create meeting minutes (ata) request"""
    title: str
    ata_type: str = "reuniao"  # reuniao, treinamento, sipat, dds, comite, auditoria
    date: str
    time: Optional[str] = None
    location: Optional[str] = None
    duration_minutes: int = 60
    description: Optional[str] = None
    objectives: Optional[str] = None
    topics_discussed: Optional[str] = None
    decisions: Optional[str] = None
    action_items: Optional[str] = None
    next_meeting: Optional[str] = None
    attachments: List[Dict] = []
    participants: List[Dict] = []


class AtaSign(BaseModel):
    """Sign ata request"""
    signed_by: str
    signed_by_id: str


@evidencias_router.get("/evidencias/atas/{tenant_id}")
async def list_atas(tenant_id: str, current_user: dict = Depends(get_current_user)):
    """List all meeting minutes for a tenant"""
    await require_company_access(tenant_id, current_user)
    
    atas = await db.atas.find(
        {"tenant_id": tenant_id},
        {"_id": 0}
    ).sort("date", -1).to_list(200)
    
    return atas


@evidencias_router.post("/evidencias/atas")
async def create_ata(data: AtaCreate, current_user: dict = Depends(get_current_user)):
    """Create a new meeting minutes record"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata_id = str(uuid.uuid4())
    ata = {
        "id": ata_id,
        "tenant_id": tenant_id,
        "title": data.title,
        "ata_type": data.ata_type,
        "date": data.date,
        "time": data.time,
        "location": data.location,
        "duration_minutes": data.duration_minutes,
        "description": data.description,
        "objectives": data.objectives,
        "topics_discussed": data.topics_discussed,
        "decisions": data.decisions,
        "action_items": data.action_items,
        "next_meeting": data.next_meeting,
        "attachments": data.attachments,
        "participants": data.participants,
        "participants_count": len(data.participants),
        "status": "draft",
        "created_by": current_user["id"],
        "created_by_name": current_user.get("name") or current_user.get("email"),
        "created_at": datetime.now(timezone.utc),
        "signed_at": None,
        "signed_by": None,
        "signed_by_id": None,
        "signature_hash": None,
    }
    
    await db.atas.insert_one(ata)
    
    # Return without _id
    if "_id" in ata:
        del ata["_id"]
    
    return {"message": "Ata criada com sucesso", "ata": ata}


@evidencias_router.put("/evidencias/atas/{ata_id}")
async def update_ata(ata_id: str, data: AtaCreate, current_user: dict = Depends(get_current_user)):
    """Update a meeting minutes record"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await db.atas.find_one({"id": ata_id, "tenant_id": tenant_id})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    if ata.get("status") == "signed":
        raise HTTPException(status_code=400, detail="Não é possível editar uma ata assinada")
    
    update_data = {
        "title": data.title,
        "ata_type": data.ata_type,
        "date": data.date,
        "time": data.time,
        "location": data.location,
        "duration_minutes": data.duration_minutes,
        "description": data.description,
        "objectives": data.objectives,
        "topics_discussed": data.topics_discussed,
        "decisions": data.decisions,
        "action_items": data.action_items,
        "participants": data.participants,
        "participants_count": len(data.participants),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.atas.update_one({"id": ata_id}, {"$set": update_data})
    
    return {"message": "Ata atualizada com sucesso"}


@evidencias_router.post("/evidencias/atas/{ata_id}/finalize")
async def finalize_ata(ata_id: str, current_user: dict = Depends(get_current_user)):
    """Mark ata as ready for signature"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await db.atas.find_one({"id": ata_id, "tenant_id": tenant_id})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    await db.atas.update_one(
        {"id": ata_id},
        {"$set": {"status": "pending_signature", "finalized_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "Ata finalizada e aguardando assinatura"}


@evidencias_router.post("/evidencias/atas/{ata_id}/sign")
async def sign_ata(ata_id: str, data: AtaSign, current_user: dict = Depends(get_current_user)):
    """Digitally sign a meeting minutes record"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await db.atas.find_one({"id": ata_id, "tenant_id": tenant_id})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    if ata.get("status") == "signed":
        raise HTTPException(status_code=400, detail="Ata já está assinada")
    
    # Generate signature hash
    import hashlib
    signature_content = f"{ata_id}|{data.signed_by}|{data.signed_by_id}|{datetime.now(timezone.utc).isoformat()}"
    signature_hash = hashlib.sha256(signature_content.encode()).hexdigest()[:32].upper()
    
    signed_at = datetime.now(timezone.utc)
    
    await db.atas.update_one(
        {"id": ata_id},
        {"$set": {
            "status": "signed",
            "signed_at": signed_at,
            "signed_by": data.signed_by,
            "signed_by_id": data.signed_by_id,
            "signature_hash": signature_hash
        }}
    )
    
    # Create evidence record
    evidence = {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "type": f"ata_{ata['ata_type']}",
        "title": f"Ata: {ata['title']}",
        "description": f"Ata assinada digitalmente em {signed_at.strftime('%d/%m/%Y %H:%M')}",
        "ata_id": ata_id,
        "signed_at": signed_at,
        "signed_by": data.signed_by,
        "signature_hash": signature_hash,
        "created_at": datetime.now(timezone.utc)
    }
    await db.evidencias.insert_one(evidence)
    
    return {
        "message": "Ata assinada digitalmente com sucesso",
        "signature_hash": signature_hash,
        "signed_at": signed_at.isoformat()
    }


@evidencias_router.get("/evidencias/atas/{ata_id}/pdf")
async def generate_ata_pdf(ata_id: str, current_user: dict = Depends(get_current_user)):
    """Generate PDF for a signed meeting minutes"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await db.atas.find_one({"id": ata_id, "tenant_id": tenant_id}, {"_id": 0})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    if ata.get("status") != "signed":
        raise HTTPException(status_code=400, detail="Apenas atas assinadas podem gerar PDF")
    
    # Get company info
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0, "name": 1})
    empresa_name = empresa.get("name", "Empresa") if empresa else "Empresa"
    
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.lib.units import inch
    import io
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=0.5*inch, bottomMargin=0.5*inch)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=16, textColor=colors.HexColor('#0d9488'))
    normal_style = styles['Normal']
    
    elements = []
    
    # Header
    elements.append(Paragraph(empresa_name, title_style))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(f"<b>ATA DE {ata['ata_type'].upper()}</b>", styles['Heading2']))
    elements.append(Spacer(1, 0.3*inch))
    
    # Title
    elements.append(Paragraph(f"<b>{ata['title']}</b>", styles['Heading3']))
    elements.append(Spacer(1, 0.2*inch))
    
    # Info table
    info_data = [
        ["Data:", ata.get('date', '-'), "Horário:", ata.get('time', '-')],
        ["Local:", ata.get('location', '-'), "Duração:", f"{ata.get('duration_minutes', 60)} min"],
        ["Participantes:", str(ata.get('participants_count', 0)), "", ""]
    ]
    info_table = Table(info_data, colWidths=[1.2*inch, 2*inch, 1.2*inch, 2*inch])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
        ('BACKGROUND', (2, 0), (2, -1), colors.HexColor('#f1f5f9')),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 0.3*inch))
    
    # Content sections
    if ata.get('objectives'):
        elements.append(Paragraph("<b>Objetivos:</b>", styles['Heading4']))
        elements.append(Paragraph(ata['objectives'], normal_style))
        elements.append(Spacer(1, 0.2*inch))
    
    if ata.get('topics_discussed'):
        elements.append(Paragraph("<b>Pautas Discutidas:</b>", styles['Heading4']))
        elements.append(Paragraph(ata['topics_discussed'].replace('\n', '<br/>'), normal_style))
        elements.append(Spacer(1, 0.2*inch))
    
    if ata.get('decisions'):
        elements.append(Paragraph("<b>Decisões e Encaminhamentos:</b>", styles['Heading4']))
        elements.append(Paragraph(ata['decisions'].replace('\n', '<br/>'), normal_style))
        elements.append(Spacer(1, 0.2*inch))
    
    # Signature block
    elements.append(Spacer(1, 0.5*inch))
    elements.append(Paragraph("<b>ASSINATURA DIGITAL</b>", styles['Heading4']))
    
    sig_data = [
        ["Assinado por:", ata.get('signed_by', '-')],
        ["Data/Hora:", ata.get('signed_at', '-') if isinstance(ata.get('signed_at'), str) else ata.get('signed_at', datetime.now()).strftime('%d/%m/%Y %H:%M') if ata.get('signed_at') else '-'],
        ["Hash:", ata.get('signature_hash', '-')],
    ]
    sig_table = Table(sig_data, colWidths=[1.5*inch, 4*inch])
    sig_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#ecfdf5')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#065f46')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#10b981')),
    ]))
    elements.append(sig_table)
    
    doc.build(elements)
    buffer.seek(0)
    
    from fastapi.responses import StreamingResponse
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=ata_{ata_id}.pdf"}
    )


@evidencias_router.get("/evidencias/training-sessions/{tenant_id}")
async def list_training_sessions(tenant_id: str, current_user: dict = Depends(get_current_user)):
    """List training sessions for a tenant"""
    await require_company_access(tenant_id, current_user)
    
    sessions = await db.training_sessions.find(
        {"tenant_id": tenant_id},
        {"_id": 0}
    ).sort("scheduled_date", -1).to_list(200)
    
    return sessions


# ============ QR CODE PRESENCE & PARTICIPANTS ============

@evidencias_router.get("/evidencias/atas/{ata_id}/qrcode")
async def generate_ata_qrcode(ata_id: str, current_user: dict = Depends(get_current_user)):
    """Generate QR code for digital presence check-in"""
    import qrcode
    import io
    import base64
    
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await db.atas.find_one({"id": ata_id, "tenant_id": tenant_id}, {"_id": 0})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    # Generate check-in URL
    base_url = os.environ.get("APP_URL", "https://portal-refactor-2.preview.emergentagent.com")
    checkin_url = f"{base_url}/checkin/{ata_id}"
    
    # Generate QR code
    qr = qrcode.QRCode(version=1, box_size=10, border=4)
    qr.add_data(checkin_url)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    
    # Return as base64
    qr_base64 = base64.b64encode(buffer.getvalue()).decode()
    
    return {
        "qrcode": f"data:image/png;base64,{qr_base64}",
        "checkin_url": checkin_url,
        "ata_id": ata_id,
        "ata_title": ata.get("title")
    }


class ParticipantCheckin(BaseModel):
    """Participant check-in request"""
    name: str
    email: Optional[str] = None
    cpf: Optional[str] = None
    sector: Optional[str] = None
    role: Optional[str] = None


@evidencias_router.get("/evidencias/atas/{ata_id}/public-info")
async def get_ata_public_info(ata_id: str):
    """Get basic ata information for public checkin page (no auth required)"""
    ata = await db.atas.find_one({"id": ata_id}, {"_id": 0})
    if not ata:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    return {
        "title": ata.get("title", "Evento"),
        "date": ata.get("date"),
        "time": ata.get("time", ""),
        "location": ata.get("location", ""),
        "ata_type": ata.get("ata_type", "reuniao"),
        "status": ata.get("status", "draft"),
        "is_open": ata.get("status") != "signed"
    }


@evidencias_router.post("/evidencias/atas/{ata_id}/checkin")
async def checkin_participant(ata_id: str, data: ParticipantCheckin):
    """Register participant presence via QR code check-in (public endpoint)"""
    ata = await db.atas.find_one({"id": ata_id}, {"_id": 0})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    if ata.get("status") == "signed":
        raise HTTPException(status_code=400, detail="Esta ata já foi encerrada e assinada")
    
    # Check if participant already checked in
    existing = next((p for p in ata.get("participants", []) if p.get("email") == data.email or p.get("cpf") == data.cpf), None)
    if existing:
        raise HTTPException(status_code=400, detail="Participante já registrado")
    
    participant = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "email": data.email,
        "cpf": data.cpf,
        "sector": data.sector,
        "role": data.role,
        "checked_in_at": datetime.now(timezone.utc),
        "method": "qrcode"
    }
    
    await db.atas.update_one(
        {"id": ata_id},
        {
            "$push": {"participants": participant},
            "$inc": {"participants_count": 1}
        }
    )
    
    return {
        "message": "Presença registrada com sucesso!",
        "participant": participant,
        "ata_title": ata.get("title")
    }


class ParticipantImport(BaseModel):
    """Import multiple participants"""
    participants: List[Dict]


@evidencias_router.post("/evidencias/atas/{ata_id}/import-participants")
async def import_participants(ata_id: str, data: ParticipantImport, current_user: dict = Depends(get_current_user)):
    """Import participants from a list (manual or from collaborators)"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await db.atas.find_one({"id": ata_id, "tenant_id": tenant_id}, {"_id": 0})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    if ata.get("status") == "signed":
        raise HTTPException(status_code=400, detail="Não é possível adicionar participantes a uma ata assinada")
    
    imported = []
    for p in data.participants:
        participant = {
            "id": str(uuid.uuid4()),
            "name": p.get("name"),
            "email": p.get("email"),
            "cpf": p.get("cpf"),
            "sector": p.get("sector"),
            "role": p.get("role"),
            "checked_in_at": datetime.now(timezone.utc),
            "method": "import"
        }
        imported.append(participant)
    
    await db.atas.update_one(
        {"id": ata_id},
        {
            "$push": {"participants": {"$each": imported}},
            "$inc": {"participants_count": len(imported)}
        }
    )
    
    return {
        "message": f"{len(imported)} participantes importados com sucesso",
        "imported_count": len(imported)
    }


@evidencias_router.get("/evidencias/atas/{ata_id}/participants")
async def get_ata_participants(ata_id: str, current_user: dict = Depends(get_current_user)):
    """Get participants list for an ata"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await db.atas.find_one({"id": ata_id, "tenant_id": tenant_id}, {"_id": 0, "participants": 1, "title": 1})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    return {
        "ata_id": ata_id,
        "title": ata.get("title"),
        "participants": ata.get("participants", []),
        "total": len(ata.get("participants", []))
    }


@evidencias_router.get("/evidencias/collaborators/{tenant_id}")
async def get_collaborators_for_import(tenant_id: str, current_user: dict = Depends(get_current_user)):
    """Get collaborators list for importing into atas"""
    await require_company_access(tenant_id, current_user)
    
    collaborators = await db.colaboradores.find(
        {"empresa_id": tenant_id, "is_active": True},
        {"_id": 0, "id": 1, "name": 1, "email": 1, "cpf": 1, "sector": 1}
    ).to_list(500)
    
    return collaborators


# ============ DOSSIÊ DE CONFORMIDADE ============

@evidencias_router.get("/evidencias/dossie/{tenant_id}")
async def generate_compliance_dossier(
    tenant_id: str, 
    current_user: dict = Depends(get_current_user),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
):
    """Generate a comprehensive compliance dossier PDF with all evidence"""
    await require_company_access(tenant_id, current_user)
    
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Image
    from reportlab.lib.units import inch
    import io
    
    # Get company info
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    empresa_name = empresa.get("name", "Empresa") if empresa else "Empresa"
    
    # Build date filter
    date_filter = {}
    if start_date:
        date_filter["$gte"] = datetime.fromisoformat(start_date)
    if end_date:
        date_filter["$lte"] = datetime.fromisoformat(end_date)
    
    # Gather all evidence
    # 1. Signed Atas
    atas_query = {"tenant_id": tenant_id, "status": "signed"}
    if date_filter:
        atas_query["signed_at"] = date_filter
    signed_atas = await db.atas.find(atas_query, {"_id": 0}).to_list(100)
    
    # 2. Closed Campaigns
    campaigns_query = {"company_id": tenant_id, "status": "closed"}
    closed_campaigns = await db.nr1_campaigns.find(campaigns_query, {"_id": 0}).to_list(50)
    
    # 3. Accepted Policies
    policies_query = {"tenant_id": tenant_id}
    policies = await db.policies.find(policies_query, {"_id": 0}).to_list(50)
    
    # 4. Action Plans
    action_plans = await db.action_plans.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(100)
    
    # 5. High-risk referrals
    referrals = await db.telepsico_referrals.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(100)
    
    # Create PDF
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=0.5*inch, bottomMargin=0.5*inch)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=20, textColor=colors.HexColor('#0d9488'))
    h2_style = ParagraphStyle('H2', parent=styles['Heading2'], fontSize=14, textColor=colors.HexColor('#1e293b'))
    h3_style = ParagraphStyle('H3', parent=styles['Heading3'], fontSize=12, textColor=colors.HexColor('#334155'))
    normal_style = styles['Normal']
    
    elements = []
    
    # Cover Page
    elements.append(Spacer(1, 2*inch))
    elements.append(Paragraph(empresa_name, title_style))
    elements.append(Spacer(1, 0.5*inch))
    elements.append(Paragraph("<b>DOSSIÊ DE CONFORMIDADE NR-1</b>", styles['Heading1']))
    elements.append(Spacer(1, 0.3*inch))
    elements.append(Paragraph(f"Gerado em: {datetime.now().strftime('%d/%m/%Y às %H:%M')}", normal_style))
    if start_date or end_date:
        period = f"Período: {start_date or 'início'} a {end_date or 'atual'}"
        elements.append(Paragraph(period, normal_style))
    elements.append(PageBreak())
    
    # Table of Contents
    elements.append(Paragraph("<b>ÍNDICE</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    toc_items = [
        "1. Resumo Executivo",
        "2. Campanhas de Avaliação NR-1",
        "3. Atas e Reuniões Assinadas",
        "4. Políticas e Aceites",
        "5. Planos de Ação",
        "6. Encaminhamentos para Telepsicologia",
        "7. Conclusão"
    ]
    for item in toc_items:
        elements.append(Paragraph(item, normal_style))
    elements.append(PageBreak())
    
    # 1. Executive Summary
    elements.append(Paragraph("<b>1. RESUMO EXECUTIVO</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    summary_data = [
        ["Indicador", "Quantidade"],
        ["Campanhas NR-1 realizadas", str(len(closed_campaigns))],
        ["Atas assinadas digitalmente", str(len(signed_atas))],
        ["Políticas publicadas", str(len(policies))],
        ["Planos de ação", str(len(action_plans))],
        ["Encaminhamentos telepsicologia", str(len(referrals))],
    ]
    summary_table = Table(summary_data, colWidths=[3.5*inch, 2*inch])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ('ALIGN', (1, 0), (1, -1), 'CENTER'),
    ]))
    elements.append(summary_table)
    elements.append(PageBreak())
    
    # 2. Campaigns
    elements.append(Paragraph("<b>2. CAMPANHAS DE AVALIAÇÃO NR-1</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    if closed_campaigns:
        for i, c in enumerate(closed_campaigns[:10], 1):
            elements.append(Paragraph(f"<b>2.{i} {c.get('name', 'Campanha')}</b>", h3_style))
            # Get campaign stats
            responses = await db.nr1_responses.find({"campaign_id": c["id"]}, {"_id": 0, "score_percentage": 1, "risk_level": 1}).to_list(1000)
            total_resp = len(responses)
            avg_score = sum(r["score_percentage"] for r in responses) / total_resp if total_resp > 0 else 0
            high_risk = sum(1 for r in responses if r["risk_level"] == "high")
            
            camp_info = [
                ["Data", c.get('end_date', c.get('created_at', '-'))[:10] if c.get('end_date') or c.get('created_at') else '-'],
                ["Respostas", str(total_resp)],
                ["Score médio", f"{avg_score:.1f}%"],
                ["Alto risco", f"{high_risk} ({high_risk/total_resp*100:.1f}%)" if total_resp > 0 else "0"],
            ]
            camp_table = Table(camp_info, colWidths=[2*inch, 3*inch])
            camp_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ]))
            elements.append(camp_table)
            elements.append(Spacer(1, 0.2*inch))
    else:
        elements.append(Paragraph("Nenhuma campanha encerrada no período.", normal_style))
    elements.append(PageBreak())
    
    # 3. Signed Atas
    elements.append(Paragraph("<b>3. ATAS E REUNIÕES ASSINADAS</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    if signed_atas:
        for i, ata in enumerate(signed_atas[:20], 1):
            elements.append(Paragraph(f"<b>3.{i} {ata.get('title', 'Ata')}</b>", h3_style))
            ata_info = [
                ["Tipo", ata.get('ata_type', '-').upper()],
                ["Data", ata.get('date', '-')],
                ["Participantes", str(ata.get('participants_count', 0))],
                ["Assinado por", ata.get('signed_by', '-')],
                ["Hash", ata.get('signature_hash', '-')],
            ]
            ata_table = Table(ata_info, colWidths=[2*inch, 3*inch])
            ata_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ]))
            elements.append(ata_table)
            elements.append(Spacer(1, 0.15*inch))
    else:
        elements.append(Paragraph("Nenhuma ata assinada no período.", normal_style))
    elements.append(PageBreak())
    
    # 4. Policies
    elements.append(Paragraph("<b>4. POLÍTICAS E ACEITES</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    if policies:
        policies_data = [["Política", "Aceites", "Data Publicação"]]
        for p in policies[:20]:
            accepts = await db.policy_accepts.count_documents({"policy_id": p.get("id")})
            policies_data.append([
                p.get('title', '-')[:40],
                str(accepts),
                str(p.get('created_at', '-'))[:10] if p.get('created_at') else '-'
            ])
        pol_table = Table(policies_data, colWidths=[3*inch, 1*inch, 1.5*inch])
        pol_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ]))
        elements.append(pol_table)
    else:
        elements.append(Paragraph("Nenhuma política publicada.", normal_style))
    elements.append(PageBreak())
    
    # 5. Action Plans
    elements.append(Paragraph("<b>5. PLANOS DE AÇÃO</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    if action_plans:
        completed = sum(1 for p in action_plans if p.get("status") == "completed")
        in_progress = sum(1 for p in action_plans if p.get("status") == "in_progress")
        pending = sum(1 for p in action_plans if p.get("status") == "pending")
        
        elements.append(Paragraph(f"Total: {len(action_plans)} | Concluídos: {completed} | Em andamento: {in_progress} | Pendentes: {pending}", normal_style))
        elements.append(Spacer(1, 0.2*inch))
        
        ap_data = [["Ação", "Prioridade", "Status"]]
        for ap in action_plans[:15]:
            ap_data.append([
                ap.get('title', '-')[:40],
                ap.get('priority', '-'),
                ap.get('status', '-')
            ])
        ap_table = Table(ap_data, colWidths=[3*inch, 1*inch, 1.5*inch])
        ap_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ]))
        elements.append(ap_table)
    else:
        elements.append(Paragraph("Nenhum plano de ação registrado.", normal_style))
    elements.append(PageBreak())
    
    # 6. Telepsychology Referrals
    elements.append(Paragraph("<b>6. ENCAMINHAMENTOS PARA TELEPSICOLOGIA</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    if referrals:
        elements.append(Paragraph(f"Total de encaminhamentos: {len(referrals)}", normal_style))
        elements.append(Spacer(1, 0.1*inch))
        
        ref_data = [["Setor", "Data", "Status"]]
        for r in referrals[:15]:
            ref_data.append([
                r.get('sector_name', '-'),
                str(r.get('created_at', '-'))[:10] if r.get('created_at') else '-',
                r.get('status', '-')
            ])
        ref_table = Table(ref_data, colWidths=[2.5*inch, 1.5*inch, 1.5*inch])
        ref_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ]))
        elements.append(ref_table)
    else:
        elements.append(Paragraph("Nenhum encaminhamento registrado.", normal_style))
    elements.append(PageBreak())
    
    # 7. Conclusion
    elements.append(Paragraph("<b>7. CONCLUSÃO</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(
        f"Este dossiê comprova as ações de conformidade com a NR-1 realizadas pela {empresa_name}. "
        f"Todos os documentos foram gerados e assinados digitalmente através da plataforma NR-1 SOCIAL, "
        f"garantindo autenticidade e rastreabilidade para fins de auditoria.",
        normal_style
    ))
    elements.append(Spacer(1, 0.5*inch))
    
    # Footer with generation info
    elements.append(Paragraph("<b>INFORMAÇÕES DO DOCUMENTO</b>", h3_style))
    footer_data = [
        ["Gerado em:", datetime.now().strftime('%d/%m/%Y %H:%M:%S')],
        ["Gerado por:", current_user.get('name') or current_user.get('email')],
        ["Plataforma:", "NR-1 SOCIAL"],
        ["Hash do documento:", hashlib.sha256(f"{tenant_id}{datetime.now().isoformat()}".encode()).hexdigest()[:16].upper()],
    ]
    footer_table = Table(footer_data, colWidths=[2*inch, 4*inch])
    footer_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f1f5f9')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(footer_table)
    
    doc.build(elements)
    buffer.seek(0)
    
    from fastapi.responses import StreamingResponse
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=dossie_conformidade_{tenant_id}_{datetime.now().strftime('%Y%m%d')}.pdf"}
    )


# ============ DEMO MODE ENDPOINTS ============

from demo_mode_module import (
    DEMO_COMPANY_ID, DEMO_COMPANY_NAME, 
    is_demo_company, generate_demo_company_seed,
    generate_demo_response, assign_risk_to_respondents,
    get_default_guide_config, RISK_PROFILES
)

# Create a router for demo mode
demo_router = APIRouter(prefix="/api/demo", tags=["Demo Mode"])


@demo_router.post("/seed")
async def seed_demo_company(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Seed the demo company 'Teste Guiado' with sectors and employees"""
    user = await get_current_user(credentials)
    if user.get("role") not in ["admin"]:
        raise HTTPException(status_code=403, detail="Apenas admin pode criar seed de demo")
    
    # Check if demo company already exists
    existing = await db.empresas.find_one({"id": DEMO_COMPANY_ID})
    if existing:
        # Return existing data summary
        sectors = await db.nr1_departments.find({"company_id": DEMO_COMPANY_ID}).to_list(100)
        employees = await db.demo_employees.find({"company_id": DEMO_COMPANY_ID}).to_list(1000)
        return {
            "status": "exists",
            "message": "Empresa demo já existe",
            "summary": {
                "company_id": DEMO_COMPANY_ID,
                "company_name": DEMO_COMPANY_NAME,
                "total_sectors": len(sectors),
                "total_employees": len(employees)
            }
        }
    
    # Generate seed data
    seed_data = generate_demo_company_seed()
    
    # Insert company
    await db.empresas.insert_one(seed_data["company"])
    
    # Insert sectors as departments
    for sector in seed_data["sectors"]:
        await db.nr1_departments.insert_one(sector)
    
    # Insert shifts
    for shift in seed_data["shifts"]:
        await db.nr1_shifts.insert_one(shift)
    
    # Insert roles
    for role in seed_data["roles"]:
        await db.nr1_roles.insert_one(role)
    
    # Insert employees
    for employee in seed_data["employees"]:
        await db.demo_employees.insert_one(employee)
    
    # Create default user for demo company
    demo_user_id = str(uuid.uuid4())
    demo_user = {
        "_id": demo_user_id,
        "id": demo_user_id,
        "email": "rh@testeguiado.demo",
        "name": "RH Demo",
        "password_hash": bcrypt.hashpw("demo123".encode(), bcrypt.gensalt()).decode(),
        "role": "rh",
        "tenant_id": DEMO_COMPANY_ID,
        "empresa_id": DEMO_COMPANY_ID,
        "is_active": True,
        "is_demo": True,
        "created_at": datetime.now(timezone.utc)
    }
    await db.users.insert_one(demo_user)
    
    return {
        "status": "created",
        "message": "Empresa demo criada com sucesso",
        "summary": seed_data["summary"],
        "demo_user": {
            "email": "rh@testeguiado.demo",
            "password": "demo123"
        }
    }


# Demo Complaints - for demonstrating the Canal de Denúncias module
class DemoComplaintCreate(BaseModel):
    """Create demo complaint request"""
    complaint_type: str  # "anonimo" or "identificado"
    category: str
    sector: str
    description: str
    incident_date: Optional[str] = None
    incident_date_unknown: bool = True
    urgency: str = "media"
    involved_parties: Optional[str] = None
    # Identified only
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    contact_preference: Optional[str] = "email"


@demo_router.post("/complaints/create")
async def create_demo_complaint(data: DemoComplaintCreate):
    """
    Create a demo complaint for the Canal de Denúncias demonstration.
    These complaints are marked with is_demo=True and use a demo tenant.
    """
    
    # Validate description length
    if len(data.description) < 50:
        raise HTTPException(status_code=400, detail="Descrição deve ter pelo menos 50 caracteres")
    
    # For identified complaints, require name and email
    if data.complaint_type == "identificado":
        if not data.name or not data.email:
            raise HTTPException(status_code=400, detail="Nome e email são obrigatórios para denúncia identificada")
    
    # Use demo tenant (test-tenant-plataforma or create one)
    demo_tenant_id = "test-tenant-plataforma"
    
    # Check if demo tenant exists, if not create it
    demo_empresa = await db.empresas.find_one({"id": demo_tenant_id})
    if not demo_empresa:
        demo_empresa = {
            "id": demo_tenant_id,
            "name": "Empresa Teste Demo",
            "cnpj": "00.000.000/0001-99",
            "is_demo": True,
            "is_test_account": True,
            "created_at": datetime.now(timezone.utc)
        }
        await db.empresas.insert_one(demo_empresa)
    
    # Generate protocol and tracking password
    year = datetime.now(timezone.utc).year
    sequence = await get_next_complaint_sequence(demo_tenant_id)
    protocol = generate_protocol(year, sequence)
    tracking_password = generate_tracking_password(10)
    password_hash = hash_tracking_password(tracking_password)
    
    # Encrypt sensitive data
    encrypted_description = encrypt_sensitive_data(data.description)
    encrypted_involved = encrypt_sensitive_data(data.involved_parties) if data.involved_parties else None
    
    # Create complaint document
    complaint_id = str(uuid.uuid4())
    complaint = {
        "_id": complaint_id,
        "protocol": protocol,
        "tracking_password_hash": password_hash,
        "tenant_id": demo_tenant_id,
        "complaint_type": data.complaint_type,
        "category": data.category,
        "sector": data.sector,
        "description_encrypted": encrypted_description,
        "incident_date": data.incident_date,
        "incident_date_unknown": data.incident_date_unknown,
        "urgency": data.urgency,
        "involved_parties_encrypted": encrypted_involved,
        "status": "recebida",
        "attachments": [],
        "messages": [],
        "is_demo": True,  # Mark as demo complaint
        "audit_log": [{
            "id": secrets.token_hex(16),
            "action": "criada",
            "details": f"Denúncia demo {data.complaint_type} criada",
            "created_at": datetime.now(timezone.utc)
        }],
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
        "has_unread_supplements": False
    }
    
    # Add identified info only for identified complaints
    if data.complaint_type == "identificado":
        complaint["name"] = data.name
        complaint["email"] = data.email
        complaint["phone"] = data.phone
        complaint["contact_preference"] = data.contact_preference
    
    await db.complaints.insert_one(complaint)
    
    return {
        "success": True,
        "protocol": protocol,
        "tracking_password": tracking_password,
        "complaint_type": data.complaint_type,
        "category": data.category,
        "message": "Denúncia demo criada com sucesso!",
        "is_demo": True
    }


@demo_router.get("/company")
async def get_demo_company_info(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get demo company info with sectors and employees"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    # Check if user is from demo company
    if tenant_id != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Acesso restrito à empresa Teste Guiado")
    
    company = await db.empresas.find_one({"id": DEMO_COMPANY_ID}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="Empresa demo não encontrada. Execute /api/demo/seed primeiro.")
    
    sectors = await db.nr1_departments.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    shifts = await db.nr1_shifts.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    roles = await db.nr1_roles.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    # Get employee counts by sector
    employees_by_sector = {}
    for sector in sectors:
        count = await db.demo_employees.count_documents({
            "company_id": DEMO_COMPANY_ID,
            "sector_id": sector["id"],
            "is_active": True
        })
        employees_by_sector[sector["id"]] = count
    
    total_employees = sum(employees_by_sector.values())
    
    return {
        "company": company,
        "sectors": sectors,
        "shifts": shifts,
        "roles": roles,
        "employees_by_sector": employees_by_sector,
        "total_employees": total_employees,
        "is_demo": True
    }


@demo_router.get("/sectors/{sector_id}/employees")
async def get_sector_employees(
    sector_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get employees of a specific sector"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    if tenant_id != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Acesso restrito à empresa Teste Guiado")
    
    employees = await db.demo_employees.find(
        {"company_id": DEMO_COMPANY_ID, "sector_id": sector_id, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    return employees


@demo_router.post("/guide")
async def create_or_update_demo_guide(
    data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create or update demo guide configuration for a campaign"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    if tenant_id != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Acesso restrito à empresa Teste Guiado")
    
    campaign_id = data.get("campaign_id")
    sectors_config = data.get("sectors_config", [])
    
    if not campaign_id:
        raise HTTPException(status_code=400, detail="campaign_id é obrigatório")
    
    # Verify campaign belongs to demo company
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id, "company_id": DEMO_COMPANY_ID})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    now = datetime.now(timezone.utc)
    
    # Check if guide exists
    existing = await db.demo_guides.find_one({"campaign_id": campaign_id})
    
    if existing:
        # Update
        await db.demo_guides.update_one(
            {"campaign_id": campaign_id},
            {"$set": {
                "sectors_config": sectors_config,
                "updated_at": now,
                "updated_by_user_id": user.get("id")
            }}
        )
        return {"status": "updated", "message": "Guia atualizado"}
    else:
        # Create
        guide = {
            "id": str(uuid.uuid4()),
            "company_id": DEMO_COMPANY_ID,
            "campaign_id": campaign_id,
            "sectors_config": sectors_config,
            "created_by_user_id": user.get("id"),
            "created_at": now
        }
        await db.demo_guides.insert_one(guide)
        return {"status": "created", "message": "Guia criado", "id": guide["id"]}


@demo_router.get("/guide/{campaign_id}")
async def get_demo_guide(
    campaign_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get demo guide for a campaign"""
    user = await get_current_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    if tenant_id != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Acesso restrito à empresa Teste Guiado")
    
    guide = await db.demo_guides.find_one({"campaign_id": campaign_id}, {"_id": 0})
    
    if not guide:
        # Return default guide
        sectors = await db.nr1_departments.find(
            {"company_id": DEMO_COMPANY_ID, "is_active": True},
            {"_id": 0}
        ).to_list(100)
        
        return {
            "campaign_id": campaign_id,
            "is_default": True,
            "sectors_config": get_default_guide_config(sectors)
        }
    
    return guide


@demo_router.get("/campaign/{campaign_id}/simulator-data")
async def get_simulator_data(campaign_id: str):
    """
    Get all data needed for the simulator page.
    This is a PUBLIC endpoint for the simulator to load.
    """
    # Get campaign
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Verify it's demo company
    if campaign["company_id"] != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Simulador disponível apenas para empresa Teste Guiado")
    
    # Get guide
    guide = await db.demo_guides.find_one({"campaign_id": campaign_id}, {"_id": 0})
    
    # Get sectors
    sectors = await db.nr1_departments.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    # Get shifts
    shifts = await db.nr1_shifts.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    # Get roles
    roles = await db.nr1_roles.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    # Get employees by sector
    employees_by_sector = {}
    for sector in sectors:
        emps = await db.demo_employees.find(
            {"company_id": DEMO_COMPANY_ID, "sector_id": sector["id"], "is_active": True},
            {"_id": 0}
        ).to_list(100)
        employees_by_sector[sector["id"]] = emps
    
    # Build config for each sector
    sectors_config = []
    if guide and guide.get("sectors_config"):
        sectors_config = guide["sectors_config"]
    else:
        sectors_config = get_default_guide_config(sectors)
    
    return {
        "campaign": campaign,
        "sectors": sectors,
        "shifts": shifts,
        "roles": roles,
        "employees_by_sector": employees_by_sector,
        "sectors_config": sectors_config,
        "questions": NR1_QUESTIONS,
        "risk_profiles": RISK_PROFILES
    }


@demo_router.post("/campaign/{campaign_id}/submit-response")
async def submit_demo_response(
    campaign_id: str,
    data: dict
):
    """
    Submit a single response from the simulator.
    Uses the same logic as the real survey submission.
    """
    # Get campaign
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Verify it's demo company
    if campaign["company_id"] != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Apenas empresa Teste Guiado")
    
    if campaign["status"] != "open":
        raise HTTPException(status_code=400, detail="Campanha não está aberta")
    
    # Extract data
    employee_id = data.get("employee_id")
    department_id = data.get("department_id")
    shift_id = data.get("shift_id")
    role_id = data.get("role_id")
    answers = data.get("answers", {})
    target_risk = data.get("target_risk", "medium")
    
    # Check if employee already responded
    existing = await db.nr1_responses.find_one({
        "campaign_id": campaign_id,
        "demo_employee_id": employee_id
    })
    if existing:
        return {"status": "skipped", "message": "Colaborador já respondeu"}
    
    # Generate answers if not provided
    if not answers:
        answers = generate_demo_response(NR1_QUESTIONS, target_risk)
    
    # Calculate score using the same function as real submissions
    score_total, score_percentage, risk_level = calculate_score(answers)
    
    # Create response
    response = SurveyResponse(
        company_id=DEMO_COMPANY_ID,
        campaign_id=campaign_id,
        department_id=department_id,
        shift_id=shift_id,
        role_id=role_id,
        unit_id=None,
        answers=answers,
        score_total=score_total,
        score_percentage=score_percentage,
        risk_level=risk_level
    )
    
    response_dict = response.model_dump()
    response_dict["demo_employee_id"] = employee_id
    response_dict["is_demo"] = True
    response_dict["target_risk"] = target_risk
    
    await db.nr1_responses.insert_one(response_dict)
    
    return {
        "status": "success",
        "response_id": response.id,
        "risk_level": risk_level,
        "score_percentage": score_percentage
    }


@demo_router.get("/check-demo/{company_id}")
async def check_if_demo_company(company_id: str):
    """Check if a company is the demo company (public endpoint)"""
    return {
        "is_demo": company_id == DEMO_COMPANY_ID,
        "demo_company_id": DEMO_COMPANY_ID
    }


@demo_router.post("/seed-historical-campaigns/{company_id}")
async def seed_historical_campaigns(company_id: str):
    """
    Seed historical campaign data for demo/testing purposes.
    Creates 3 campaigns with responses to show evolution over time.
    """
    import random
    from datetime import timedelta
    
    # Get departments, shifts, roles for the company
    departments = await db.nr1_departments.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    shifts = await db.nr1_shifts.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    roles = await db.nr1_roles.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    
    if not departments:
        # Create default departments
        default_depts = ["Administrativo", "Comercial", "Produção", "TI"]
        for dept_name in default_depts:
            dept = {
                "id": str(uuid.uuid4()),
                "company_id": company_id,
                "name": dept_name,
                "is_active": True,
                "created_at": datetime.now(timezone.utc)
            }
            await db.nr1_departments.insert_one(dept)
        departments = await db.nr1_departments.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    
    if not shifts:
        default_shifts = ["Manhã", "Tarde", "Noite"]
        for shift_name in default_shifts:
            shift = {
                "id": str(uuid.uuid4()),
                "company_id": company_id,
                "name": shift_name,
                "is_active": True,
                "created_at": datetime.now(timezone.utc)
            }
            await db.nr1_shifts.insert_one(shift)
        shifts = await db.nr1_shifts.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    
    if not roles:
        default_roles = ["Analista", "Coordenador", "Operador", "Assistente"]
        for role_name in default_roles:
            role = {
                "id": str(uuid.uuid4()),
                "company_id": company_id,
                "name": role_name,
                "is_active": True,
                "created_at": datetime.now(timezone.utc)
            }
            await db.nr1_roles.insert_one(role)
        roles = await db.nr1_roles.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    
    # Campaign configs - showing improvement over time
    campaign_configs = [
        {
            "name": "Baseline - Diagnóstico Inicial",
            "type": "baseline",
            "date_offset": -90,  # 90 days ago
            "response_count": 45,
            "avg_target": 55,  # Starting with more issues
            "high_risk_pct": 25
        },
        {
            "name": "Pulso 1 - Pós Intervenção",
            "type": "pulse",
            "date_offset": -45,  # 45 days ago
            "response_count": 38,
            "avg_target": 65,  # Improvement
            "high_risk_pct": 15
        },
        {
            "name": "Pulso 2 - Acompanhamento",
            "type": "pulse",
            "date_offset": -7,  # 7 days ago
            "response_count": 42,
            "avg_target": 72,  # Further improvement
            "high_risk_pct": 10
        }
    ]
    
    created_campaigns = []
    
    for config in campaign_configs:
        campaign_id = str(uuid.uuid4())
        token = str(uuid.uuid4())[:8].upper()
        campaign_date = datetime.now(timezone.utc) + timedelta(days=config["date_offset"])
        
        campaign = {
            "id": campaign_id,
            "company_id": company_id,
            "name": config["name"],
            "description": f"Campanha de {config['type']} para demonstração",
            "status": "closed",
            "campaign_type": config["type"],
            "is_pulse": config["type"] == "pulse",
            "token": token,
            "start_date": (campaign_date - timedelta(days=7)).isoformat(),
            "end_date": campaign_date.isoformat(),
            "created_at": campaign_date,
            "created_by_user_id": "demo-system",
            "is_demo": True
        }
        await db.nr1_campaigns.insert_one(campaign)
        
        # Generate responses
        for i in range(config["response_count"]):
            dept = random.choice(departments)
            shift = random.choice(shifts)
            role = random.choice(roles)
            
            # Generate score around target with some variance
            base_score = config["avg_target"]
            variance = random.randint(-20, 20)
            score_pct = max(0, min(100, base_score + variance))
            
            # Determine risk level based on score
            if score_pct >= 70:
                risk_level = "low"
            elif score_pct >= 50:
                risk_level = "medium"
            else:
                risk_level = "high"
            
            # Adjust to match target distribution
            if random.random() < config["high_risk_pct"] / 100:
                risk_level = "high"
                score_pct = random.randint(20, 49)
            
            # Generate answers
            answers = {}
            for j in range(1, 16):
                answers[f"q{j}"] = random.randint(0, 4)
            
            response = {
                "id": str(uuid.uuid4()),
                "company_id": company_id,
                "campaign_id": campaign_id,
                "department_id": dept["id"],
                "shift_id": shift["id"],
                "role_id": role["id"],
                "answers": answers,
                "score_percentage": score_pct,
                "risk_level": risk_level,
                "created_at": campaign_date + timedelta(hours=random.randint(1, 168)),
                "is_demo": True
            }
            await db.nr1_responses.insert_one(response)
        
        created_campaigns.append({
            "id": campaign_id,
            "name": config["name"],
            "type": config["type"],
            "responses": config["response_count"]
        })
    
    return {
        "status": "success",
        "message": f"Criadas {len(created_campaigns)} campanhas históricas com respostas",
        "campaigns": created_campaigns
    }


# Add demo router to app
app.include_router(demo_router)

# Include Evidências RH router
app.include_router(evidencias_router)

# =============================================================================
# V2 FEATURES - PAINEL DE RISCO E FILTROS AVANÇADOS
# =============================================================================

v2_router = APIRouter(prefix="/api/v2", tags=["V2 Features"])

@v2_router.get("/risk/sectors/{tenant_id}")
async def get_risk_sectors_dashboard(
    tenant_id: str,
    period: str = "30",
    current_user: dict = Depends(get_current_user)
):
    """Get risk dashboard by sector with trends"""
    try:
        # Get all departments for tenant
        departments = await db.departments.find({"tenant_id": tenant_id}).to_list(1000)
        
        # Get latest campaigns with responses
        campaigns = await db.survey_campaigns.find({
            "tenant_id": tenant_id,
            "campaign_type": {"$in": ["baseline", "pulse"]}
        }).sort("created_at", -1).to_list(100)
        
        sectors_data = []
        
        for dept in departments:
            dept_id = str(dept["_id"])
            dept_name = dept.get("name", "Sem nome")
            
            # Get responses for this department
            dept_responses = await db.survey_responses.find({
                "tenant_id": tenant_id,
                "department_id": dept_id
            }).sort("completed_at", -1).to_list(500)
            
            if not dept_responses:
                continue
            
            # Calculate current score (average of latest responses)
            recent_responses = dept_responses[:50]  # Last 50 responses
            scores = [r.get("score", 50) for r in recent_responses if r.get("score")]
            current_score = sum(scores) / len(scores) if scores else 50
            
            # Determine risk level
            if current_score >= 71:
                risk_level = "high"
            elif current_score >= 41:
                risk_level = "medium"
            else:
                risk_level = "low"
            
            # Calculate trends
            now = datetime.now(timezone.utc)
            
            def get_trend(days):
                cutoff = now - timedelta(days=days)
                old_responses = [r for r in dept_responses if r.get("completed_at") and r["completed_at"] < cutoff]
                if not old_responses:
                    return 0
                old_scores = [r.get("score", 50) for r in old_responses[:30] if r.get("score")]
                old_avg = sum(old_scores) / len(old_scores) if old_scores else current_score
                return round(current_score - old_avg, 1)
            
            trend_30d = get_trend(30)
            trend_60d = get_trend(60)
            trend_90d = get_trend(90)
            
            # Count high risk individuals
            high_risk_count = len([r for r in recent_responses if r.get("score", 0) >= 71])
            
            # Get top risk factors from responses
            factors = []
            for r in recent_responses[:20]:
                if r.get("category_scores"):
                    for cat, score in r["category_scores"].items():
                        if score >= 70:
                            if cat not in factors:
                                factors.append(cat)
            
            # Get employee count
            employee_count = await db.colaboradores.count_documents({
                "tenant_id": tenant_id,
                "department_id": dept_id
            })
            
            # Get last evaluation date
            last_eval = recent_responses[0].get("completed_at") if recent_responses else None
            
            sectors_data.append({
                "id": dept_id,
                "name": dept_name,
                "employees": employee_count or len(set([r.get("colaborador_id") for r in dept_responses if r.get("colaborador_id")])),
                "current_score": round(current_score, 1),
                "risk_level": risk_level,
                "trend_30d": trend_30d,
                "trend_60d": trend_60d,
                "trend_90d": trend_90d,
                "last_evaluation": last_eval.isoformat() if last_eval else None,
                "high_risk_count": high_risk_count,
                "factors": factors[:3],
                "total_responses": len(dept_responses)
            })
        
        # Sort by risk level (high first) then by score
        risk_order = {"high": 0, "medium": 1, "low": 2}
        sectors_data.sort(key=lambda x: (risk_order.get(x["risk_level"], 3), -x["current_score"]))
        
        # Calculate totals
        total_employees = sum(s["employees"] for s in sectors_data)
        total_high_risk = sum(s["high_risk_count"] for s in sectors_data)
        avg_score = sum(s["current_score"] for s in sectors_data) / len(sectors_data) if sectors_data else 0
        
        return {
            "status": "success",
            "tenant_id": tenant_id,
            "period": period,
            "summary": {
                "total_sectors": len(sectors_data),
                "total_employees": total_employees,
                "total_high_risk": total_high_risk,
                "avg_score": round(avg_score, 1),
                "sectors_by_risk": {
                    "high": len([s for s in sectors_data if s["risk_level"] == "high"]),
                    "medium": len([s for s in sectors_data if s["risk_level"] == "medium"]),
                    "low": len([s for s in sectors_data if s["risk_level"] == "low"])
                }
            },
            "sectors": sectors_data,
            "generated_at": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        logger.error(f"Error getting risk sectors dashboard: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.get("/risk/sector/{sector_id}/history")
async def get_sector_risk_history(
    sector_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get historical risk data for a specific sector"""
    try:
        # Get department info
        dept = await db.departments.find_one({"_id": ObjectId(sector_id)})
        if not dept:
            raise HTTPException(status_code=404, detail="Setor não encontrado")
        
        tenant_id = dept.get("tenant_id")
        
        # Get all responses for this department
        responses = await db.survey_responses.find({
            "tenant_id": tenant_id,
            "department_id": sector_id
        }).sort("completed_at", -1).to_list(1000)
        
        # Group by month
        monthly_data = {}
        for r in responses:
            if not r.get("completed_at"):
                continue
            month_key = r["completed_at"].strftime("%Y-%m")
            if month_key not in monthly_data:
                monthly_data[month_key] = []
            monthly_data[month_key].append(r.get("score", 50))
        
        history = []
        for month, scores in sorted(monthly_data.items()):
            avg_score = sum(scores) / len(scores) if scores else 0
            risk_level = "high" if avg_score >= 71 else "medium" if avg_score >= 41 else "low"
            history.append({
                "month": month,
                "avg_score": round(avg_score, 1),
                "risk_level": risk_level,
                "response_count": len(scores)
            })
        
        return {
            "status": "success",
            "sector_id": sector_id,
            "sector_name": dept.get("name"),
            "history": history[-12:],  # Last 12 months
            "total_responses": len(responses)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting sector history: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.get("/reports/comparative/{campaign_id}")
async def get_comparative_report(
    campaign_id: str,
    group_by: str = "sector",
    current_user: dict = Depends(get_current_user)
):
    """Get comparative report grouped by sector, shift, unit, or role"""
    try:
        # Get campaign
        campaign = await db.survey_campaigns.find_one({"_id": ObjectId(campaign_id)})
        if not campaign:
            raise HTTPException(status_code=404, detail="Campanha não encontrada")
        
        tenant_id = campaign.get("tenant_id")
        
        # Get all responses for this campaign
        responses = await db.survey_responses.find({
            "campaign_id": campaign_id
        }).to_list(10000)
        
        if not responses:
            return {
                "status": "success",
                "campaign_id": campaign_id,
                "group_by": group_by,
                "data": [],
                "total_responses": 0
            }
        
        # Determine grouping field
        group_field_map = {
            "sector": "department_id",
            "shift": "shift_id",
            "unit": "unit_id",
            "role": "role_id"
        }
        group_field = group_field_map.get(group_by, "department_id")
        
        # Group responses
        grouped = {}
        for r in responses:
            group_id = r.get(group_field, "unknown")
            if group_id not in grouped:
                grouped[group_id] = []
            grouped[group_id].append(r)
        
        # Get group names
        name_collection_map = {
            "sector": "departments",
            "shift": "shifts",
            "unit": "units",
            "role": "roles"
        }
        collection_name = name_collection_map.get(group_by, "departments")
        
        # Calculate stats for each group
        comparative_data = []
        for group_id, group_responses in grouped.items():
            scores = [r.get("score", 50) for r in group_responses if r.get("score")]
            avg_score = sum(scores) / len(scores) if scores else 50
            
            # Get group name
            group_name = "Não especificado"
            if group_id and group_id != "unknown":
                try:
                    group_doc = await db[collection_name].find_one({"_id": ObjectId(group_id)})
                    if group_doc:
                        group_name = group_doc.get("name", "Sem nome")
                except:
                    pass
            
            # Calculate risk distribution
            high_risk = len([s for s in scores if s >= 71])
            medium_risk = len([s for s in scores if 41 <= s < 71])
            low_risk = len([s for s in scores if s < 41])
            
            risk_level = "high" if avg_score >= 71 else "medium" if avg_score >= 41 else "low"
            
            comparative_data.append({
                "group_id": group_id,
                "group_name": group_name,
                "avg_score": round(avg_score, 1),
                "risk_level": risk_level,
                "total_responses": len(group_responses),
                "risk_distribution": {
                    "high": high_risk,
                    "medium": medium_risk,
                    "low": low_risk
                }
            })
        
        # Sort by score descending
        comparative_data.sort(key=lambda x: x["avg_score"], reverse=True)
        
        # Add ranking
        for i, item in enumerate(comparative_data, 1):
            item["rank"] = i
        
        return {
            "status": "success",
            "campaign_id": campaign_id,
            "campaign_name": campaign.get("name"),
            "group_by": group_by,
            "data": comparative_data,
            "total_responses": len(responses),
            "total_groups": len(comparative_data),
            "generated_at": datetime.now(timezone.utc).isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting comparative report: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.get("/reports/filters/{tenant_id}")
async def get_available_filters(
    tenant_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get available filter options for a tenant"""
    try:
        # Get all filter options
        departments = await db.departments.find({"tenant_id": tenant_id}).to_list(100)
        shifts = await db.shifts.find({"tenant_id": tenant_id}).to_list(100)
        units = await db.units.find({"tenant_id": tenant_id}).to_list(100)
        roles = await db.roles.find({"tenant_id": tenant_id}).to_list(100)
        
        return {
            "status": "success",
            "tenant_id": tenant_id,
            "filters": {
                "sectors": [{"id": str(d["_id"]), "name": d.get("name")} for d in departments],
                "shifts": [{"id": str(s["_id"]), "name": s.get("name")} for s in shifts],
                "units": [{"id": str(u["_id"]), "name": u.get("name")} for u in units],
                "roles": [{"id": str(r["_id"]), "name": r.get("name")} for r in roles]
            }
        }
    except Exception as e:
        logger.error(f"Error getting filters: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - CHECKLISTS
# =============================================================================

# Checklist Templates System
CHECKLIST_TEMPLATES = {
    "industria": {
        "name": "Indústria",
        "description": "Checklist focado em EPIs, turnos, ruído e calor",
        "icon": "🏭",
        "sections": [
            {
                "id": "epis",
                "title": "EPIs e Segurança",
                "items": [
                    {"id": "epi1", "text": "Verificação de EPIs fornecidos", "required": True},
                    {"id": "epi2", "text": "Treinamento de uso de EPIs", "required": True},
                    {"id": "epi3", "text": "Manutenção de equipamentos de segurança", "required": False}
                ]
            },
            {
                "id": "turnos",
                "title": "Gestão de Turnos",
                "items": [
                    {"id": "turno1", "text": "Escalas de trabalho publicadas", "required": True},
                    {"id": "turno2", "text": "Intervalos respeitados", "required": True},
                    {"id": "turno3", "text": "Horas extras controladas", "required": True}
                ]
            },
            {
                "id": "ambiente",
                "title": "Ambiente de Trabalho",
                "items": [
                    {"id": "amb1", "text": "Medição de ruído realizada", "required": True},
                    {"id": "amb2", "text": "Controle de temperatura", "required": True},
                    {"id": "amb3", "text": "Iluminação adequada", "required": False}
                ]
            }
        ]
    },
    "call_center": {
        "name": "Call Center",
        "description": "Checklist focado em metas, pausas e ergonomia",
        "icon": "📞",
        "sections": [
            {
                "id": "metas",
                "title": "Gestão de Metas",
                "items": [
                    {"id": "meta1", "text": "Metas realistas definidas", "required": True},
                    {"id": "meta2", "text": "Feedback regular aos operadores", "required": True},
                    {"id": "meta3", "text": "Reconhecimento de desempenho", "required": False}
                ]
            },
            {
                "id": "pausas",
                "title": "Pausas e Descanso",
                "items": [
                    {"id": "pausa1", "text": "Pausas obrigatórias cumpridas", "required": True},
                    {"id": "pausa2", "text": "Sala de descanso disponível", "required": True},
                    {"id": "pausa3", "text": "Flexibilidade em situações críticas", "required": False}
                ]
            },
            {
                "id": "ergonomia",
                "title": "Ergonomia",
                "items": [
                    {"id": "ergo1", "text": "Mobiliário adequado", "required": True},
                    {"id": "ergo2", "text": "Headsets de qualidade", "required": True},
                    {"id": "ergo3", "text": "Ginástica laboral oferecida", "required": False}
                ]
            }
        ]
    },
    "hospital": {
        "name": "Hospital",
        "description": "Checklist focado em plantões, estresse e carga emocional",
        "icon": "🏥",
        "sections": [
            {
                "id": "plantoes",
                "title": "Gestão de Plantões",
                "items": [
                    {"id": "plant1", "text": "Escalas publicadas com antecedência", "required": True},
                    {"id": "plant2", "text": "Tempo de descanso entre plantões", "required": True},
                    {"id": "plant3", "text": "Equipe de cobertura disponível", "required": True}
                ]
            },
            {
                "id": "estresse",
                "title": "Gestão de Estresse",
                "items": [
                    {"id": "stress1", "text": "Apoio psicológico disponível", "required": True},
                    {"id": "stress2", "text": "Protocolos de debriefing", "required": True},
                    {"id": "stress3", "text": "Ambiente de descompressão", "required": False}
                ]
            }
        ]
    },
    "escritorio": {
        "name": "Escritório",
        "description": "Checklist focado em ergonomia e carga cognitiva",
        "icon": "🏢",
        "sections": [
            {
                "id": "ergonomia",
                "title": "Ergonomia",
                "items": [
                    {"id": "ergo1", "text": "Cadeiras ergonômicas", "required": True},
                    {"id": "ergo2", "text": "Monitores em altura adequada", "required": True},
                    {"id": "ergo3", "text": "Iluminação adequada", "required": True}
                ]
            },
            {
                "id": "cognitiva",
                "title": "Carga Cognitiva",
                "items": [
                    {"id": "cog1", "text": "Reuniões com pauta definida", "required": False},
                    {"id": "cog2", "text": "Horários de foco respeitados", "required": False},
                    {"id": "cog3", "text": "Workload distribuído", "required": True}
                ]
            }
        ]
    }
}


class ChecklistCreate(BaseModel):
    template_id: str
    name: Optional[str] = None


class ChecklistItemUpdate(BaseModel):
    completed: bool
    notes: Optional[str] = None
    evidence_url: Optional[str] = None


@v2_router.get("/checklists/templates")
async def get_checklist_templates(current_user: dict = Depends(get_current_user)):
    """Get all available checklist templates"""
    templates = []
    for template_id, template in CHECKLIST_TEMPLATES.items():
        total_items = sum(len(section["items"]) for section in template["sections"])
        templates.append({
            "id": template_id,
            "name": template["name"],
            "description": template["description"],
            "icon": template["icon"],
            "total_items": total_items,
            "sections_count": len(template["sections"])
        })
    return {"status": "success", "templates": templates}


@v2_router.get("/checklists/{tenant_id}")
async def get_company_checklists(
    tenant_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get all checklists for a company"""
    try:
        checklists = await db.company_checklists.find({"tenant_id": tenant_id}).to_list(100)
        
        result = []
        for checklist in checklists:
            items = checklist.get("items", [])
            completed = len([i for i in items if i.get("completed")])
            total = len(items)
            
            result.append({
                "id": str(checklist["_id"]),
                "name": checklist.get("name"),
                "template_id": checklist.get("template_id"),
                "progress": {
                    "total": total,
                    "completed": completed,
                    "percentage": round(completed / total * 100) if total > 0 else 0
                },
                "status": "completed" if completed == total and total > 0 else "in_progress",
                "created_at": checklist.get("created_at"),
                "updated_at": checklist.get("updated_at")
            })
        
        return {"status": "success", "checklists": result}
    except Exception as e:
        logger.error(f"Error getting checklists: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.post("/checklists")
async def create_checklist(
    data: ChecklistCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new checklist from template"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        template = CHECKLIST_TEMPLATES.get(data.template_id)
        if not template:
            raise HTTPException(status_code=404, detail="Template não encontrado")
        
        # Build items from template
        items = []
        for section in template["sections"]:
            for item in section["items"]:
                items.append({
                    "id": item["id"],
                    "section_id": section["id"],
                    "section_title": section["title"],
                    "text": item["text"],
                    "required": item.get("required", False),
                    "completed": False,
                    "completed_at": None,
                    "completed_by": None,
                    "evidence_url": None,
                    "notes": None
                })
        
        checklist_doc = {
            "tenant_id": tenant_id,
            "template_id": data.template_id,
            "name": data.name or template["name"],
            "items": items,
            "status": "in_progress",
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc),
            "created_by": current_user.get("id")
        }
        
        result = await db.company_checklists.insert_one(checklist_doc)
        
        return {
            "status": "success",
            "message": "Checklist criado com sucesso",
            "checklist_id": str(result.inserted_id)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating checklist: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.get("/checklists/detail/{checklist_id}")
async def get_checklist_detail(
    checklist_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get checklist detail with all items"""
    try:
        checklist = await db.company_checklists.find_one({"_id": ObjectId(checklist_id)})
        if not checklist:
            raise HTTPException(status_code=404, detail="Checklist não encontrado")
        
        items = checklist.get("items", [])
        completed = len([i for i in items if i.get("completed")])
        total = len(items)
        
        # Group items by section
        sections = {}
        for item in items:
            section_id = item.get("section_id", "other")
            if section_id not in sections:
                sections[section_id] = {
                    "id": section_id,
                    "title": item.get("section_title", "Outros"),
                    "items": []
                }
            sections[section_id]["items"].append(item)
        
        return {
            "status": "success",
            "checklist": {
                "id": str(checklist["_id"]),
                "name": checklist.get("name"),
                "template_id": checklist.get("template_id"),
                "sections": list(sections.values()),
                "progress": {
                    "total": total,
                    "completed": completed,
                    "percentage": round(completed / total * 100) if total > 0 else 0
                },
                "status": "completed" if completed == total and total > 0 else "in_progress",
                "created_at": checklist.get("created_at"),
                "updated_at": checklist.get("updated_at")
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting checklist: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.put("/checklists/{checklist_id}/item/{item_id}")
async def update_checklist_item(
    checklist_id: str,
    item_id: str,
    data: ChecklistItemUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a checklist item"""
    try:
        checklist = await db.company_checklists.find_one({"_id": ObjectId(checklist_id)})
        if not checklist:
            raise HTTPException(status_code=404, detail="Checklist não encontrado")
        
        items = checklist.get("items", [])
        updated = False
        
        for item in items:
            if item.get("id") == item_id:
                item["completed"] = data.completed
                item["completed_at"] = datetime.now(timezone.utc) if data.completed else None
                item["completed_by"] = current_user.get("name") if data.completed else None
                if data.notes:
                    item["notes"] = data.notes
                if data.evidence_url:
                    item["evidence_url"] = data.evidence_url
                updated = True
                break
        
        if not updated:
            raise HTTPException(status_code=404, detail="Item não encontrado")
        
        # Check if all items completed
        completed_count = len([i for i in items if i.get("completed")])
        status = "completed" if completed_count == len(items) else "in_progress"
        
        await db.company_checklists.update_one(
            {"_id": ObjectId(checklist_id)},
            {
                "$set": {
                    "items": items,
                    "status": status,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )
        
        return {
            "status": "success",
            "message": "Item atualizado com sucesso",
            "item_completed": data.completed,
            "checklist_status": status
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating checklist item: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - COMMUNICATION LOG
# =============================================================================

class CommunicationSend(BaseModel):
    type: str = "email"  # email, sms, push, portal
    subject: str
    body: str
    recipient_ids: List[str] = []
    campaign_id: Optional[str] = None


@v2_router.get("/communications/{tenant_id}")
async def get_communications_log(
    tenant_id: str,
    type_filter: Optional[str] = None,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """Get communication log for a tenant"""
    try:
        query = {"tenant_id": tenant_id}
        if type_filter:
            query["type"] = type_filter
        
        communications = await db.communication_log.find(query).sort("created_at", -1).limit(limit).to_list(limit)
        
        result = []
        for comm in communications:
            recipients = comm.get("recipients", [])
            read_confirmations = comm.get("read_confirmations", [])
            
            result.append({
                "id": str(comm["_id"]),
                "type": comm.get("type"),
                "subject": comm.get("content", {}).get("subject"),
                "sent_at": comm.get("delivery", {}).get("sent_at"),
                "sent_by": comm.get("delivery", {}).get("sent_by"),
                "status": comm.get("delivery", {}).get("status"),
                "recipients_count": len(recipients),
                "read_count": len(read_confirmations),
                "campaign_id": comm.get("campaign_id")
            })
        
        return {
            "status": "success",
            "communications": result,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting communications: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.post("/communications/send")
async def send_communication(
    data: CommunicationSend,
    current_user: dict = Depends(get_current_user)
):
    """Send a new communication and log it"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        # Get recipients
        recipients = []
        for rid in data.recipient_ids:
            try:
                colab = await db.colaboradores.find_one({"_id": ObjectId(rid)})
                if colab:
                    recipients.append({
                        "id": str(colab["_id"]),
                        "name": colab.get("name"),
                        "email": colab.get("email"),
                        "phone": colab.get("phone")
                    })
            except:
                pass
        
        comm_doc = {
            "tenant_id": tenant_id,
            "type": data.type,
            "campaign_id": data.campaign_id,
            "content": {
                "subject": data.subject,
                "body": data.body
            },
            "recipients": recipients,
            "delivery": {
                "sent_at": datetime.now(timezone.utc),
                "sent_by": current_user.get("name"),
                "status": "sent"
            },
            "read_confirmations": [],
            "created_at": datetime.now(timezone.utc)
        }
        
        result = await db.communication_log.insert_one(comm_doc)
        
        # TODO: Actually send email/SMS via integration
        # For now, just log it
        
        return {
            "status": "success",
            "message": f"Comunicação enviada para {len(recipients)} destinatários",
            "communication_id": str(result.inserted_id)
        }
    except Exception as e:
        logger.error(f"Error sending communication: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.get("/communications/{comm_id}/confirmations")
async def get_read_confirmations(
    comm_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get read confirmations for a communication"""
    try:
        comm = await db.communication_log.find_one({"_id": ObjectId(comm_id)})
        if not comm:
            raise HTTPException(status_code=404, detail="Comunicação não encontrada")
        
        return {
            "status": "success",
            "recipients": comm.get("recipients", []),
            "confirmations": comm.get("read_confirmations", []),
            "total_recipients": len(comm.get("recipients", [])),
            "total_read": len(comm.get("read_confirmations", []))
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting confirmations: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - COMPLAINTS SLA
# =============================================================================

SLA_CONFIG = {
    "alta": {"first_response_hours": 4, "resolution_days": 5},
    "media": {"first_response_hours": 24, "resolution_days": 15},
    "baixa": {"first_response_hours": 48, "resolution_days": 30}
}


@v2_router.get("/complaints/sla-report/{tenant_id}")
async def get_sla_report(
    tenant_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get SLA compliance report for complaints"""
    try:
        complaints = await db.complaints.find({"tenant_id": tenant_id}).to_list(1000)
        
        now = datetime.now(timezone.utc)
        
        stats = {
            "total": len(complaints),
            "on_time": 0,
            "warning": 0,
            "breached": 0,
            "by_urgency": {
                "alta": {"total": 0, "on_time": 0, "breached": 0},
                "media": {"total": 0, "on_time": 0, "breached": 0},
                "baixa": {"total": 0, "on_time": 0, "breached": 0}
            },
            "avg_resolution_time_hours": 0
        }
        
        resolution_times = []
        
        for complaint in complaints:
            urgency = complaint.get("urgency", "media").lower()
            if urgency not in stats["by_urgency"]:
                urgency = "media"
            
            stats["by_urgency"][urgency]["total"] += 1
            
            # Check SLA status
            created_at = complaint.get("created_at")
            status = complaint.get("status", "recebida")
            
            if created_at:
                # Ensure created_at is timezone aware
                if created_at.tzinfo is None:
                    created_at = created_at.replace(tzinfo=timezone.utc)
                
                sla_config = SLA_CONFIG.get(urgency, SLA_CONFIG["media"])
                first_response_deadline = created_at + timedelta(hours=sla_config["first_response_hours"])
                resolution_deadline = created_at + timedelta(days=sla_config["resolution_days"])
                
                # Check if resolved
                if status in ["concluida", "arquivada"]:
                    resolved_at = complaint.get("updated_at") or now
                    # Ensure resolved_at is timezone aware
                    if resolved_at.tzinfo is None:
                        resolved_at = resolved_at.replace(tzinfo=timezone.utc)
                    resolution_time = (resolved_at - created_at).total_seconds() / 3600
                    resolution_times.append(resolution_time)
                    
                    if resolved_at <= resolution_deadline:
                        stats["on_time"] += 1
                        stats["by_urgency"][urgency]["on_time"] += 1
                    else:
                        stats["breached"] += 1
                        stats["by_urgency"][urgency]["breached"] += 1
                else:
                    # Still open
                    if now > resolution_deadline:
                        stats["breached"] += 1
                        stats["by_urgency"][urgency]["breached"] += 1
                    elif now > first_response_deadline - timedelta(hours=2):
                        stats["warning"] += 1
                    else:
                        stats["on_time"] += 1
                        stats["by_urgency"][urgency]["on_time"] += 1
        
        if resolution_times:
            stats["avg_resolution_time_hours"] = round(sum(resolution_times) / len(resolution_times), 1)
        
        # Calculate compliance rate
        stats["compliance_rate"] = round(stats["on_time"] / stats["total"] * 100) if stats["total"] > 0 else 100
        
        return {
            "status": "success",
            "tenant_id": tenant_id,
            "report": stats,
            "sla_config": SLA_CONFIG,
            "generated_at": now.isoformat()
        }
    except Exception as e:
        logger.error(f"Error getting SLA report: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.get("/complaints/{complaint_id}/timeline")
async def get_complaint_timeline(
    complaint_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get full timeline for a complaint"""
    try:
        complaint = await db.complaints.find_one({"_id": ObjectId(complaint_id)})
        if not complaint:
            raise HTTPException(status_code=404, detail="Denúncia não encontrada")
        
        # Build timeline from audit entries
        timeline = []
        
        # Created event
        timeline.append({
            "type": "created",
            "timestamp": complaint.get("created_at"),
            "details": {"protocol": complaint.get("protocol")}
        })
        
        # Add audit entries
        for entry in complaint.get("audit_trail", []):
            timeline.append({
                "type": entry.get("action"),
                "timestamp": entry.get("timestamp"),
                "actor": entry.get("actor_name"),
                "details": entry.get("details", {})
            })
        
        # Add messages
        for msg in complaint.get("messages", []):
            timeline.append({
                "type": "message",
                "timestamp": msg.get("timestamp"),
                "actor": msg.get("sender_name"),
                "details": {"content": msg.get("content")[:100] + "..." if len(msg.get("content", "")) > 100 else msg.get("content", "")}
            })
        
        # Sort by timestamp
        timeline.sort(key=lambda x: x.get("timestamp") or datetime.min.replace(tzinfo=timezone.utc), reverse=True)
        
        return {
            "status": "success",
            "complaint_id": complaint_id,
            "protocol": complaint.get("protocol"),
            "timeline": timeline,
            "current_status": complaint.get("status")
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting timeline: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - CENTRO DE EVIDÊNCIAS (DOSSIÊ)
# =============================================================================

@v2_router.get("/evidence/dossier/{campaign_id}")
async def get_campaign_dossier(
    campaign_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get complete evidence dossier for a campaign"""
    try:
        # Get campaign
        campaign = await db.survey_campaigns.find_one({"_id": ObjectId(campaign_id)})
        if not campaign:
            raise HTTPException(status_code=404, detail="Campanha não encontrada")
        
        tenant_id = campaign.get("tenant_id")
        
        # Get responses for this campaign
        responses = await db.survey_responses.find({"campaign_id": campaign_id}).to_list(10000)
        
        # Calculate metrics
        total_invited = campaign.get("total_invited", 0) or len(responses)
        total_responses = len(responses)
        adhesion_rate = round(total_responses / total_invited * 100) if total_invited > 0 else 0
        
        scores = [r.get("score", 50) for r in responses if r.get("score")]
        avg_score = round(sum(scores) / len(scores)) if scores else 0
        
        # Risk distribution
        high_risk = len([s for s in scores if s >= 71])
        medium_risk = len([s for s in scores if 41 <= s < 71])
        low_risk = len([s for s in scores if s < 41])
        
        # Get related action plan
        action_plan = await db.action_plans.find_one({
            "tenant_id": tenant_id,
            "campaign_id": campaign_id
        })
        
        action_plan_summary = None
        if action_plan:
            items = action_plan.get("items", [])
            completed = len([i for i in items if i.get("status") == "completed"])
            action_plan_summary = {
                "id": str(action_plan["_id"]),
                "total_items": len(items),
                "completed_items": completed,
                "status": "completed" if completed == len(items) and len(items) > 0 else "in_progress"
            }
        
        # Get related atas
        atas = await db.atas.find({
            "tenant_id": tenant_id,
            "campaign_id": campaign_id
        }).to_list(100)
        
        atas_summary = [{
            "id": str(a["_id"]),
            "title": a.get("title"),
            "type": a.get("type"),
            "date": a.get("date"),
            "status": a.get("status"),
            "signed": a.get("status") == "signed"
        } for a in atas]
        
        # Get reevaluations (subsequent campaigns)
        reevaluations = await db.survey_campaigns.find({
            "tenant_id": tenant_id,
            "created_at": {"$gt": campaign.get("created_at")},
            "campaign_type": "pulse"
        }).sort("created_at", 1).limit(5).to_list(5)
        
        reevaluations_data = []
        for reeval in reevaluations:
            reeval_responses = await db.survey_responses.find({
                "campaign_id": str(reeval["_id"])
            }).to_list(1000)
            reeval_scores = [r.get("score", 50) for r in reeval_responses if r.get("score")]
            reeval_avg = round(sum(reeval_scores) / len(reeval_scores)) if reeval_scores else 0
            
            reevaluations_data.append({
                "campaign_id": str(reeval["_id"]),
                "campaign_name": reeval.get("name"),
                "date": reeval.get("created_at"),
                "avg_score": reeval_avg,
                "score_change": reeval_avg - avg_score
            })
        
        dossier = {
            "campaign_id": campaign_id,
            "campaign_name": campaign.get("name"),
            "campaign_type": campaign.get("campaign_type"),
            "created_at": campaign.get("created_at"),
            "dispatch_info": {
                "sent_at": campaign.get("created_at"),
                "method": campaign.get("dispatch_method", "link"),
                "target_sectors": campaign.get("target_departments", [])
            },
            "metrics": {
                "total_invited": total_invited,
                "total_responses": total_responses,
                "adhesion_rate": adhesion_rate,
                "avg_score": avg_score,
                "risk_distribution": {
                    "high": high_risk,
                    "medium": medium_risk,
                    "low": low_risk
                }
            },
            "action_plan": action_plan_summary,
            "atas": atas_summary,
            "reevaluations": reevaluations_data,
            "attachments": [],
            "generated_at": datetime.now(timezone.utc).isoformat()
        }
        
        return {
            "status": "success",
            "dossier": dossier
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting dossier: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.get("/evidence/dossiers/{tenant_id}")
async def list_campaign_dossiers(
    tenant_id: str,
    current_user: dict = Depends(get_current_user)
):
    """List all campaign dossiers for a tenant"""
    try:
        campaigns = await db.survey_campaigns.find({
            "tenant_id": tenant_id
        }).sort("created_at", -1).to_list(100)
        
        dossiers = []
        for campaign in campaigns:
            campaign_id = str(campaign["_id"])
            
            # Quick response count
            response_count = await db.survey_responses.count_documents({"campaign_id": campaign_id})
            
            dossiers.append({
                "campaign_id": campaign_id,
                "campaign_name": campaign.get("name"),
                "campaign_type": campaign.get("campaign_type"),
                "created_at": campaign.get("created_at"),
                "response_count": response_count,
                "has_action_plan": False,  # Would need to check
                "status": campaign.get("status", "active")
            })
        
        return {
            "status": "success",
            "dossiers": dossiers,
            "total": len(dossiers)
        }
    except Exception as e:
        logger.error(f"Error listing dossiers: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - TRILHA DE TREINAMENTOS
# =============================================================================

# Pre-defined training modules with educational video URLs
TRAINING_MODULES = [
    {
        "id": "mod-1",
        "order": 1,
        "title": "Introdução à NR-1",
        "description": "Fundamentos da Norma Regulamentadora e riscos psicossociais",
        "duration_minutes": 45,
        "thumbnail": "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400",
        "videos": [
            {"id": "v1-1", "order": 1, "title": "O que é a NR-1?", "duration_minutes": 10, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Introdução geral à Norma Regulamentadora nº 1"},
            {"id": "v1-2", "order": 2, "title": "Riscos Psicossociais no Trabalho", "duration_minutes": 12, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "O que são e como identificar riscos psicossociais"},
            {"id": "v1-3", "order": 3, "title": "Responsabilidades do Empregador", "duration_minutes": 10, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Obrigações legais das empresas"},
            {"id": "v1-4", "order": 4, "title": "Direitos do Trabalhador", "duration_minutes": 13, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Proteções garantidas pela NR-1"}
        ],
        "quiz": {
            "questions": [
                {"id": "q1-1", "question": "O que são riscos psicossociais?", "options": ["Riscos físicos no ambiente", "Fatores que afetam a saúde mental", "Riscos de acidentes", "Riscos químicos"], "correct_index": 1},
                {"id": "q1-2", "question": "Quem é responsável pela gestão de riscos?", "options": ["Apenas o RH", "Apenas o SESMT", "O empregador", "Os colaboradores"], "correct_index": 2},
                {"id": "q1-3", "question": "A NR-1 é obrigatória para:", "options": ["Apenas grandes empresas", "Apenas indústrias", "Todas as empresas com CLT", "Apenas hospitais"], "correct_index": 2}
            ],
            "passing_score": 70
        }
    },
    {
        "id": "mod-2",
        "order": 2,
        "title": "Identificação de Riscos",
        "description": "Como identificar e classificar riscos psicossociais",
        "duration_minutes": 50,
        "thumbnail": "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400",
        "videos": [
            {"id": "v2-1", "order": 1, "title": "Tipos de Riscos Psicossociais", "duration_minutes": 15, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Categorias e exemplos de riscos"},
            {"id": "v2-2", "order": 2, "title": "Métodos de Avaliação", "duration_minutes": 12, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Ferramentas e técnicas de avaliação"},
            {"id": "v2-3", "order": 3, "title": "Aplicação de Questionários", "duration_minutes": 13, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Como conduzir avaliações anônimas"},
            {"id": "v2-4", "order": 4, "title": "Análise de Resultados", "duration_minutes": 10, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Interpretação de dados e métricas"}
        ],
        "quiz": {
            "questions": [
                {"id": "q2-1", "question": "Qual fator NÃO é considerado risco psicossocial?", "options": ["Sobrecarga de trabalho", "Temperatura ambiente", "Assédio moral", "Falta de autonomia"], "correct_index": 1},
                {"id": "q2-2", "question": "Qual método é mais indicado para avaliação inicial?", "options": ["Entrevistas individuais", "Questionários anônimos", "Observação direta", "Análise documental"], "correct_index": 1}
            ],
            "passing_score": 70
        }
    },
    {
        "id": "mod-3",
        "order": 3,
        "title": "Plano de Ação",
        "description": "Elaboração e implementação de planos de ação",
        "duration_minutes": 40,
        "thumbnail": "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400",
        "videos": [
            {"id": "v3-1", "order": 1, "title": "Estruturando o Plano de Ação", "duration_minutes": 12, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Passo a passo para criar planos eficazes"},
            {"id": "v3-2", "order": 2, "title": "Definindo Prioridades", "duration_minutes": 10, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Como priorizar ações por impacto"},
            {"id": "v3-3", "order": 3, "title": "Acompanhamento e Métricas", "duration_minutes": 10, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "KPIs e indicadores de sucesso"},
            {"id": "v3-4", "order": 4, "title": "Reavaliação Periódica", "duration_minutes": 8, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Ciclo de melhoria contínua"}
        ],
        "quiz": {
            "questions": [
                {"id": "q3-1", "question": "Qual é a frequência mínima recomendada de reavaliação?", "options": ["Mensal", "Trimestral", "Semestral", "Anual"], "correct_index": 2}
            ],
            "passing_score": 70
        }
    }
]


@v2_router.get("/training/modules")
async def get_training_modules(current_user: dict = Depends(get_current_user)):
    """Get all training modules"""
    modules = []
    for mod in TRAINING_MODULES:
        modules.append({
            "id": mod["id"],
            "order": mod["order"],
            "title": mod["title"],
            "description": mod["description"],
            "duration_minutes": mod["duration_minutes"],
            "videos_count": len(mod["videos"]),
            "has_quiz": len(mod.get("quiz", {}).get("questions", [])) > 0
        })
    
    return {
        "status": "success",
        "modules": modules,
        "total": len(modules)
    }


@v2_router.get("/training/modules/{module_id}")
async def get_training_module_detail(
    module_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get detailed training module with videos and quiz"""
    module = next((m for m in TRAINING_MODULES if m["id"] == module_id), None)
    if not module:
        raise HTTPException(status_code=404, detail="Módulo não encontrado")
    
    return {
        "status": "success",
        "module": module
    }


@v2_router.get("/training/progress/{tenant_id}")
async def get_training_progress(
    tenant_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get training progress for all users in tenant"""
    try:
        user_id = current_user.get("id")
        
        # Get user's progress
        progress = await db.training_progress.find({
            "tenant_id": tenant_id,
            "user_id": user_id
        }).to_list(100)
        
        progress_by_module = {}
        for p in progress:
            progress_by_module[p.get("module_id")] = {
                "module_id": p.get("module_id"),
                "videos_completed": p.get("videos_completed", []),
                "quiz_passed": p.get("completed", False),
                "quiz_score": p.get("quiz_attempts", [{}])[-1].get("score", 0) if p.get("quiz_attempts") else 0,
                "completed": p.get("completed", False),
                "certificate_id": p.get("certificate_id")
            }
        
        return {
            "status": "success",
            "user_id": user_id,
            "progress": progress_by_module,
            "total_modules": len(TRAINING_MODULES),
            "completed_modules": len([p for p in progress if p.get("completed")])
        }
    except Exception as e:
        logger.error(f"Error getting training progress: {e}")
        raise HTTPException(status_code=500, detail=str(e))


class VideoProgressUpdate(BaseModel):
    module_id: str
    video_id: str


@v2_router.post("/training/progress/video")
async def mark_video_completed(
    data: VideoProgressUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Mark a video as completed"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        user_id = current_user.get("id")
        
        # Find or create progress record
        progress = await db.training_progress.find_one({
            "tenant_id": tenant_id,
            "user_id": user_id,
            "module_id": data.module_id
        })
        
        if progress:
            videos_completed = progress.get("videos_completed", [])
            if data.video_id not in videos_completed:
                videos_completed.append(data.video_id)
            
            await db.training_progress.update_one(
                {"_id": progress["_id"]},
                {
                    "$set": {
                        "videos_completed": videos_completed,
                        "updated_at": datetime.now(timezone.utc)
                    }
                }
            )
        else:
            await db.training_progress.insert_one({
                "tenant_id": tenant_id,
                "user_id": user_id,
                "user_name": current_user.get("name"),
                "module_id": data.module_id,
                "videos_completed": [data.video_id],
                "quiz_attempts": [],
                "completed": False,
                "started_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)
            })
        
        return {
            "status": "success",
            "message": "Vídeo marcado como assistido"
        }
    except Exception as e:
        logger.error(f"Error marking video: {e}")
        raise HTTPException(status_code=500, detail=str(e))


class QuizSubmission(BaseModel):
    module_id: str
    answers: Dict[str, int]  # question_id -> selected_index


@v2_router.post("/training/progress/quiz")
async def submit_quiz(
    data: QuizSubmission,
    current_user: dict = Depends(get_current_user)
):
    """Submit quiz answers and calculate score"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        user_id = current_user.get("id")
        
        # Get module
        module = next((m for m in TRAINING_MODULES if m["id"] == data.module_id), None)
        if not module:
            raise HTTPException(status_code=404, detail="Módulo não encontrado")
        
        quiz = module.get("quiz", {})
        questions = quiz.get("questions", [])
        passing_score = quiz.get("passing_score", 70)
        
        # Calculate score
        correct = 0
        for q in questions:
            if data.answers.get(q["id"]) == q["correct_index"]:
                correct += 1
        
        score = round(correct / len(questions) * 100) if questions else 0
        passed = score >= passing_score
        
        # Update progress
        progress = await db.training_progress.find_one({
            "tenant_id": tenant_id,
            "user_id": user_id,
            "module_id": data.module_id
        })
        
        quiz_attempt = {
            "attempted_at": datetime.now(timezone.utc),
            "score": score,
            "passed": passed,
            "answers": data.answers
        }
        
        certificate_id = None
        if passed:
            # Generate certificate
            certificate_id = f"CERT-{datetime.now().year}-{uuid.uuid4().hex[:8].upper()}"
            
            await db.training_certificates.insert_one({
                "id": certificate_id,
                "tenant_id": tenant_id,
                "user_id": user_id,
                "user_name": current_user.get("name"),
                "module_id": data.module_id,
                "module_title": module["title"],
                "quiz_score": score,
                "issued_at": datetime.now(timezone.utc),
                "validation_hash": hashlib.sha256(f"{certificate_id}{user_id}{data.module_id}".encode()).hexdigest()
            })
        
        if progress:
            quiz_attempts = progress.get("quiz_attempts", [])
            quiz_attempts.append(quiz_attempt)
            
            await db.training_progress.update_one(
                {"_id": progress["_id"]},
                {
                    "$set": {
                        "quiz_attempts": quiz_attempts,
                        "completed": passed,
                        "completed_at": datetime.now(timezone.utc) if passed else None,
                        "certificate_id": certificate_id,
                        "updated_at": datetime.now(timezone.utc)
                    }
                }
            )
        else:
            await db.training_progress.insert_one({
                "tenant_id": tenant_id,
                "user_id": user_id,
                "user_name": current_user.get("name"),
                "module_id": data.module_id,
                "videos_completed": [],
                "quiz_attempts": [quiz_attempt],
                "completed": passed,
                "completed_at": datetime.now(timezone.utc) if passed else None,
                "certificate_id": certificate_id,
                "started_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)
            })
        
        return {
            "status": "success",
            "score": score,
            "passed": passed,
            "passing_score": passing_score,
            "certificate_id": certificate_id,
            "message": "Parabéns! Você passou no quiz!" if passed else f"Você precisa de {passing_score}% para passar. Tente novamente!"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error submitting quiz: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.get("/training/certificates/{tenant_id}")
async def get_certificates(
    tenant_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get all certificates for a tenant/user"""
    try:
        user_id = current_user.get("id")
        
        certificates = await db.training_certificates.find({
            "tenant_id": tenant_id,
            "user_id": user_id
        }).sort("issued_at", -1).to_list(100)
        
        result = [{
            "id": c.get("id"),
            "module_id": c.get("module_id"),
            "module_title": c.get("module_title"),
            "quiz_score": c.get("quiz_score"),
            "issued_at": c.get("issued_at"),
            "validation_hash": c.get("validation_hash")[:16] + "..."
        } for c in certificates]
        
        return {
            "status": "success",
            "certificates": result,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting certificates: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - AÇÕES AUTOMÁTICAS
# =============================================================================

# Default automation rules
DEFAULT_AUTO_RULES = [
    {
        "id": "rule-high-risk-individual",
        "name": "Colaborador Alto Risco",
        "description": "Quando um colaborador apresenta score >= 71",
        "trigger": {"type": "risk_level", "condition": {"risk_level": "high"}},
        "actions": [
            {"type": "create_task", "config": {"task_title": "Avaliar colaborador em alto risco", "task_assignee": "rh"}},
            {"type": "suggest_intervention", "config": {"intervention_type": "telepsicologia"}}
        ]
    },
    {
        "id": "rule-sector-decline",
        "name": "Setor em Declínio",
        "description": "Quando o score médio do setor piora > 10% em 30 dias",
        "trigger": {"type": "trend", "condition": {"trend_decline": 10}},
        "actions": [
            {"type": "notify", "config": {"notify_roles": ["rh", "gestor"]}},
            {"type": "schedule_reevaluation", "config": {"reevaluation_days": 30}}
        ]
    }
]


class AutoRuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    trigger: Dict[str, Any]
    actions: List[Dict[str, Any]]
    is_active: bool = True


@v2_router.get("/auto-actions/rules/{tenant_id}")
async def get_auto_action_rules(
    tenant_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get automation rules for a tenant"""
    try:
        rules = await db.auto_action_rules.find({"tenant_id": tenant_id}).to_list(100)
        
        if not rules:
            # Return default rules for new tenants
            result = DEFAULT_AUTO_RULES
        else:
            result = [{
                "id": str(r["_id"]),
                "name": r.get("name"),
                "description": r.get("description"),
                "trigger": r.get("trigger"),
                "actions": r.get("actions"),
                "is_active": r.get("is_active", True),
                "created_at": r.get("created_at")
            } for r in rules]
        
        return {
            "status": "success",
            "rules": result,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting auto rules: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.post("/auto-actions/rules")
async def create_auto_action_rule(
    data: AutoRuleCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new automation rule"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        rule_doc = {
            "tenant_id": tenant_id,
            "name": data.name,
            "description": data.description,
            "trigger": data.trigger,
            "actions": data.actions,
            "is_active": data.is_active,
            "created_at": datetime.now(timezone.utc),
            "created_by": current_user.get("id")
        }
        
        result = await db.auto_action_rules.insert_one(rule_doc)
        
        return {
            "status": "success",
            "message": "Regra criada com sucesso",
            "rule_id": str(result.inserted_id)
        }
    except Exception as e:
        logger.error(f"Error creating rule: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.put("/auto-actions/rules/{rule_id}")
async def update_auto_action_rule(
    rule_id: str,
    data: AutoRuleCreate,
    current_user: dict = Depends(get_current_user)
):
    """Update an automation rule"""
    try:
        result = await db.auto_action_rules.update_one(
            {"_id": ObjectId(rule_id)},
            {
                "$set": {
                    "name": data.name,
                    "description": data.description,
                    "trigger": data.trigger,
                    "actions": data.actions,
                    "is_active": data.is_active,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Regra não encontrada")
        
        return {
            "status": "success",
            "message": "Regra atualizada com sucesso"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating rule: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.delete("/auto-actions/rules/{rule_id}")
async def delete_auto_action_rule(
    rule_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete an automation rule"""
    try:
        result = await db.auto_action_rules.delete_one({"_id": ObjectId(rule_id)})
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Regra não encontrada")
        
        return {
            "status": "success",
            "message": "Regra excluída com sucesso"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting rule: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.get("/auto-actions/log/{tenant_id}")
async def get_auto_action_log(
    tenant_id: str,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """Get log of executed automation actions"""
    try:
        logs = await db.auto_action_log.find({
            "tenant_id": tenant_id
        }).sort("triggered_at", -1).limit(limit).to_list(limit)
        
        result = [{
            "id": str(log["_id"]),
            "rule_id": log.get("rule_id"),
            "rule_name": log.get("rule_name"),
            "triggered_by": log.get("triggered_by"),
            "actions_executed": log.get("actions_executed"),
            "triggered_at": log.get("triggered_at")
        } for log in logs]
        
        return {
            "status": "success",
            "logs": result,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting action log: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - AI COMPLIANCE ASSISTANT
# =============================================================================

# Import LLM integration
try:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    AI_AVAILABLE = True
except ImportError:
    AI_AVAILABLE = False
    logger.warning("AI integration not available - emergentintegrations not installed")

# AI System prompts
AI_SYSTEM_PROMPTS = {
    "compliance": """Você é um assistente especializado em conformidade NR-1 (Norma Regulamentadora de Gerenciamento de Riscos Psicossociais) do Brasil.

Suas responsabilidades:
- Explicar relatórios de avaliação de riscos psicossociais
- Sugerir ações preventivas e corretivas
- Ajudar a interpretar dados e tendências
- Orientar sobre melhores práticas de compliance

IMPORTANTE:
- NUNCA forneça diagnósticos médicos
- NUNCA crie receitas ou prescrições
- NUNCA sugira tratamentos médicos específicos
- Sempre recomende consulta profissional quando apropriado
- Foque em ações organizacionais e preventivas

Responda sempre em português brasileiro, de forma clara e profissional.""",

    "communication": """Você é um assistente especializado em comunicação corporativa para RH.

Sua função é ajudar a criar:
- Comunicados internos sobre bem-estar e saúde mental
- Convites para treinamentos e avaliações
- Mensagens de sensibilização sobre NR-1
- Atas de reunião sobre compliance

IMPORTANTE:
- Use linguagem profissional e empática
- Evite termos médicos técnicos
- Não mencione diagnósticos individuais
- Foque no coletivo e na prevenção

Responda sempre em português brasileiro.""",

    "analysis": """Você é um analista de dados especializado em riscos psicossociais ocupacionais.

Sua função é:
- Interpretar métricas de risco (scores, tendências, distribuição)
- Identificar padrões preocupantes
- Sugerir prioridades de intervenção
- Comparar resultados entre setores/períodos

IMPORTANTE:
- Base suas análises apenas nos dados fornecidos
- Não faça diagnósticos de indivíduos
- Foque em ações organizacionais
- Destaque urgências de forma clara

Responda sempre em português brasileiro, usando bullet points quando apropriado."""
}


class AIMessageRequest(BaseModel):
    message: str
    context_type: str = "compliance"  # compliance, communication, analysis
    context_data: Optional[Dict[str, Any]] = None
    session_id: Optional[str] = None


class AICommunicationRequest(BaseModel):
    type: str  # convite, comunicado, ata, alerta
    subject: str
    details: Optional[str] = None
    target_audience: Optional[str] = None


class AIAnalysisRequest(BaseModel):
    data_type: str  # campaign, sector, trend
    data: Dict[str, Any]


@v2_router.post("/ai/chat")
async def ai_chat(
    data: AIMessageRequest,
    current_user: dict = Depends(get_current_user)
):
    """Chat with AI compliance assistant"""
    if not AI_AVAILABLE:
        raise HTTPException(status_code=503, detail="Serviço de IA não disponível")
    
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        user_id = current_user.get("id")
        
        # Get or create session
        session_id = data.session_id or f"ai-{tenant_id}-{user_id}-{datetime.now().strftime('%Y%m%d')}"
        
        # Get system prompt based on context type
        system_prompt = AI_SYSTEM_PROMPTS.get(data.context_type, AI_SYSTEM_PROMPTS["compliance"])
        
        # Add context data to the message if provided
        full_message = data.message
        if data.context_data:
            context_str = "\n\nContexto dos dados:\n"
            for key, value in data.context_data.items():
                context_str += f"- {key}: {value}\n"
            full_message = context_str + "\n\nPergunta do usuário:\n" + data.message
        
        # Initialize AI chat
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=503, detail="Chave de IA não configurada")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=session_id,
            system_message=system_prompt
        ).with_model("openai", "gpt-5.2")
        
        # Send message
        user_message = UserMessage(text=full_message)
        response = await chat.send_message(user_message)
        
        # Log the interaction
        await db.ai_chat_log.insert_one({
            "tenant_id": tenant_id,
            "user_id": user_id,
            "user_name": current_user.get("name"),
            "session_id": session_id,
            "context_type": data.context_type,
            "user_message": data.message,
            "ai_response": response,
            "created_at": datetime.now(timezone.utc)
        })
        
        return {
            "status": "success",
            "response": response,
            "session_id": session_id
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI chat error: {e}")
        raise HTTPException(status_code=500, detail=f"Erro no assistente: {str(e)}")


@v2_router.post("/ai/generate-communication")
async def ai_generate_communication(
    data: AICommunicationRequest,
    current_user: dict = Depends(get_current_user)
):
    """Generate corporate communication using AI"""
    if not AI_AVAILABLE:
        raise HTTPException(status_code=503, detail="Serviço de IA não disponível")
    
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        # Build prompt based on communication type
        prompts = {
            "convite": f"""Crie um convite profissional para:
Assunto: {data.subject}
Detalhes: {data.details or 'Não especificados'}
Público-alvo: {data.target_audience or 'Todos os colaboradores'}

O convite deve ser cordial, claro sobre data/hora/local se aplicável, e motivador para participação.""",

            "comunicado": f"""Crie um comunicado interno sobre:
Assunto: {data.subject}
Detalhes: {data.details or 'Não especificados'}
Público-alvo: {data.target_audience or 'Todos os colaboradores'}

O comunicado deve ser profissional, objetivo e informativo.""",

            "ata": f"""Crie um modelo de ata de reunião sobre:
Assunto: {data.subject}
Detalhes: {data.details or 'Não especificados'}

A ata deve incluir seções para: participantes, pauta, discussões, deliberações, e encaminhamentos.""",

            "alerta": f"""Crie um alerta/aviso interno sobre:
Assunto: {data.subject}
Detalhes: {data.details or 'Não especificados'}
Público-alvo: {data.target_audience or 'Gestores e RH'}

O alerta deve ser direto, destacar a urgência se necessário, e incluir próximos passos recomendados."""
        }
        
        prompt = prompts.get(data.type, prompts["comunicado"])
        
        # Initialize AI chat
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=503, detail="Chave de IA não configurada")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"comm-{tenant_id}-{uuid.uuid4().hex[:8]}",
            system_message=AI_SYSTEM_PROMPTS["communication"]
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return {
            "status": "success",
            "type": data.type,
            "subject": data.subject,
            "generated_content": response
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI communication generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Erro na geração: {str(e)}")


@v2_router.post("/ai/analyze-data")
async def ai_analyze_data(
    data: AIAnalysisRequest,
    current_user: dict = Depends(get_current_user)
):
    """Analyze risk data using AI"""
    if not AI_AVAILABLE:
        raise HTTPException(status_code=503, detail="Serviço de IA não disponível")
    
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        # Format data for analysis
        data_str = json.dumps(data.data, indent=2, default=str, ensure_ascii=False)
        
        prompts = {
            "campaign": f"""Analise os resultados desta campanha de avaliação NR-1:

{data_str}

Forneça:
1. Resumo executivo (3-4 linhas)
2. Principais pontos de atenção
3. Setores/grupos prioritários
4. Ações recomendadas
5. Comparação com benchmarks (se disponível)""",

            "sector": f"""Analise a situação de risco psicossocial deste setor:

{data_str}

Forneça:
1. Avaliação geral do setor
2. Tendência (melhorando/piorando/estável)
3. Fatores de risco identificados
4. Ações prioritárias recomendadas
5. Indicadores para monitoramento""",

            "trend": f"""Analise a tendência dos dados de risco ao longo do tempo:

{data_str}

Forneça:
1. Evolução geral (melhora/piora)
2. Padrões identificados
3. Correlações possíveis
4. Projeção para próximos meses
5. Ações preventivas sugeridas"""
        }
        
        prompt = prompts.get(data.data_type, prompts["campaign"])
        
        # Initialize AI chat
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=503, detail="Chave de IA não configurada")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"analysis-{tenant_id}-{uuid.uuid4().hex[:8]}",
            system_message=AI_SYSTEM_PROMPTS["analysis"]
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return {
            "status": "success",
            "data_type": data.data_type,
            "analysis": response
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI analysis error: {e}")
        raise HTTPException(status_code=500, detail=f"Erro na análise: {str(e)}")


@v2_router.get("/ai/suggestions/{tenant_id}")
async def get_ai_suggestions(
    tenant_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get AI-generated suggestions based on current risk data"""
    if not AI_AVAILABLE:
        raise HTTPException(status_code=503, detail="Serviço de IA não disponível")
    
    try:
        # Get latest campaign data
        latest_campaign = await db.survey_campaigns.find_one(
            {"tenant_id": tenant_id},
            sort=[("created_at", -1)]
        )
        
        if not latest_campaign:
            return {
                "status": "success",
                "suggestions": [],
                "message": "Nenhuma campanha encontrada para gerar sugestões"
            }
        
        campaign_id = str(latest_campaign["_id"])
        
        # Get responses and calculate metrics
        responses = await db.survey_responses.find({"campaign_id": campaign_id}).to_list(1000)
        
        if not responses:
            return {
                "status": "success",
                "suggestions": [],
                "message": "Nenhuma resposta encontrada na última campanha"
            }
        
        scores = [r.get("score", 50) for r in responses if r.get("score")]
        avg_score = sum(scores) / len(scores) if scores else 50
        high_risk_count = len([s for s in scores if s >= 71])
        
        # Build context for AI
        context = {
            "campaign_name": latest_campaign.get("name"),
            "total_responses": len(responses),
            "avg_score": round(avg_score, 1),
            "high_risk_count": high_risk_count,
            "high_risk_percentage": round(high_risk_count / len(responses) * 100, 1) if responses else 0
        }
        
        # Generate suggestions
        prompt = f"""Com base nestes dados da última campanha NR-1:
- Campanha: {context['campaign_name']}
- Total de respostas: {context['total_responses']}
- Score médio de risco: {context['avg_score']}/100 (quanto maior, maior o risco)
- Colaboradores em alto risco (>=71): {context['high_risk_count']} ({context['high_risk_percentage']}%)

Gere 3 a 5 sugestões práticas e acionáveis para o RH. Cada sugestão deve ter:
- Título curto
- Descrição (2-3 frases)
- Prioridade (alta/média/baixa)
- Tipo de ação (prevenção/intervenção/monitoramento)

Formate como JSON array com campos: title, description, priority, action_type"""

        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=503, detail="Chave de IA não configurada")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"suggestions-{tenant_id}",
            system_message="Você é um consultor de RH especializado em NR-1. Responda APENAS com JSON válido, sem explicações adicionais."
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Try to parse JSON response
        suggestions = []
        try:
            # Clean up response - remove markdown if present
            clean_response = response.strip()
            if clean_response.startswith("```"):
                clean_response = clean_response.split("```")[1]
                if clean_response.startswith("json"):
                    clean_response = clean_response[4:]
            suggestions = json.loads(clean_response)
        except json.JSONDecodeError:
            # If JSON parsing fails, create a single suggestion from text
            suggestions = [{
                "title": "Análise de IA",
                "description": response[:500],
                "priority": "média",
                "action_type": "análise"
            }]
        
        return {
            "status": "success",
            "context": context,
            "suggestions": suggestions,
            "generated_at": datetime.now(timezone.utc).isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI suggestions error: {e}")
        raise HTTPException(status_code=500, detail=f"Erro nas sugestões: {str(e)}")


@v2_router.get("/ai/chat-history/{tenant_id}")
async def get_ai_chat_history(
    tenant_id: str,
    limit: int = 20,
    current_user: dict = Depends(get_current_user)
):
    """Get AI chat history for the tenant"""
    try:
        user_id = current_user.get("id")
        
        history = await db.ai_chat_log.find({
            "tenant_id": tenant_id,
            "user_id": user_id
        }).sort("created_at", -1).limit(limit).to_list(limit)
        
        result = [{
            "id": str(h["_id"]),
            "session_id": h.get("session_id"),
            "context_type": h.get("context_type"),
            "user_message": h.get("user_message"),
            "ai_response": h.get("ai_response")[:200] + "..." if len(h.get("ai_response", "")) > 200 else h.get("ai_response"),
            "created_at": h.get("created_at")
        } for h in history]
        
        return {
            "status": "success",
            "history": result,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting AI history: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - NOTIFICATIONS SYSTEM
# =============================================================================

class NotificationCreate(BaseModel):
    type: str  # sla_warning, sla_breach, high_risk, training_due, action_required
    title: str
    message: str
    priority: str = "medium"  # low, medium, high, critical
    link: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None


@v2_router.get("/notifications/{tenant_id}")
async def get_notifications(
    tenant_id: str,
    unread_only: bool = False,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """Get notifications for a tenant"""
    try:
        user_id = current_user.get("id")
        
        query = {
            "tenant_id": tenant_id,
            "$or": [
                {"user_id": user_id},
                {"user_id": None}  # Broadcast notifications
            ]
        }
        
        if unread_only:
            query["read"] = False
        
        notifications = await db.notifications.find(query).sort("created_at", -1).limit(limit).to_list(limit)
        
        result = [{
            "id": str(n["_id"]),
            "type": n.get("type"),
            "title": n.get("title"),
            "message": n.get("message"),
            "priority": n.get("priority"),
            "read": n.get("read", False),
            "link": n.get("link"),
            "created_at": n.get("created_at")
        } for n in notifications]
        
        unread_count = await db.notifications.count_documents({
            **query,
            "read": False
        })
        
        return {
            "status": "success",
            "notifications": result,
            "unread_count": unread_count,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting notifications: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.post("/notifications")
async def create_notification(
    data: NotificationCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a notification"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        notification_doc = {
            "tenant_id": tenant_id,
            "user_id": None,  # Broadcast to all
            "type": data.type,
            "title": data.title,
            "message": data.message,
            "priority": data.priority,
            "link": data.link,
            "metadata": data.metadata or {},
            "read": False,
            "created_at": datetime.now(timezone.utc)
        }
        
        result = await db.notifications.insert_one(notification_doc)
        
        return {
            "status": "success",
            "message": "Notificação criada",
            "notification_id": str(result.inserted_id)
        }
    except Exception as e:
        logger.error(f"Error creating notification: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Mark a notification as read"""
    try:
        result = await db.notifications.update_one(
            {"_id": ObjectId(notification_id)},
            {"$set": {"read": True, "read_at": datetime.now(timezone.utc)}}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Notificação não encontrada")
        
        return {"status": "success", "message": "Notificação marcada como lida"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error marking notification: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.put("/notifications/{tenant_id}/mark-all-read")
async def mark_all_notifications_read(
    tenant_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Mark all notifications as read"""
    try:
        user_id = current_user.get("id")
        
        result = await db.notifications.update_many(
            {
                "tenant_id": tenant_id,
                "$or": [{"user_id": user_id}, {"user_id": None}],
                "read": False
            },
            {"$set": {"read": True, "read_at": datetime.now(timezone.utc)}}
        )
        
        return {
            "status": "success",
            "message": f"{result.modified_count} notificações marcadas como lidas"
        }
    except Exception as e:
        logger.error(f"Error marking all notifications: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - AUTO ACTIONS EXECUTION
# =============================================================================

async def execute_auto_actions(tenant_id: str, trigger_type: str, trigger_data: dict):
    """Execute automation rules based on triggers"""
    try:
        # Get active rules for this tenant
        rules = await db.auto_action_rules.find({
            "tenant_id": tenant_id,
            "is_active": True,
            "trigger.type": trigger_type
        }).to_list(100)
        
        if not rules:
            # Check default rules
            rules = [r for r in DEFAULT_AUTO_RULES if r.get("trigger", {}).get("type") == trigger_type]
        
        executed_actions = []
        
        for rule in rules:
            rule_id = str(rule.get("_id", rule.get("id")))
            rule_name = rule.get("name")
            trigger = rule.get("trigger", {})
            actions = rule.get("actions", [])
            
            # Check if trigger condition is met
            condition_met = False
            
            if trigger_type == "risk_level":
                required_level = trigger.get("condition", {}).get("risk_level")
                actual_level = trigger_data.get("risk_level")
                condition_met = required_level == actual_level
                
            elif trigger_type == "trend":
                required_decline = trigger.get("condition", {}).get("trend_decline", 10)
                actual_decline = trigger_data.get("trend_decline", 0)
                condition_met = actual_decline >= required_decline
                
            elif trigger_type == "sla_breach":
                condition_met = trigger_data.get("breached", False)
            
            if not condition_met:
                continue
            
            # Execute actions
            for action in actions:
                action_type = action.get("type")
                config = action.get("config", {})
                
                if action_type == "create_task":
                    # Create a task in the system
                    await db.tasks.insert_one({
                        "tenant_id": tenant_id,
                        "title": config.get("task_title", "Nova tarefa"),
                        "description": f"Tarefa criada automaticamente pela regra: {rule_name}",
                        "assignee_role": config.get("task_assignee", "rh"),
                        "status": "pending",
                        "priority": "high",
                        "source": "auto_action",
                        "rule_id": rule_id,
                        "trigger_data": trigger_data,
                        "created_at": datetime.now(timezone.utc)
                    })
                    executed_actions.append({"type": "task_created", "rule": rule_name})
                
                elif action_type == "notify":
                    # Create notifications
                    roles = config.get("notify_roles", ["rh"])
                    await db.notifications.insert_one({
                        "tenant_id": tenant_id,
                        "user_id": None,
                        "type": "auto_action",
                        "title": f"Alerta: {rule_name}",
                        "message": f"Uma ação automática foi disparada: {rule_name}. Verifique os detalhes.",
                        "priority": "high",
                        "link": "/dashboard/empresa/acoes-automaticas",
                        "metadata": {"rule_id": rule_id, "trigger_data": trigger_data},
                        "read": False,
                        "created_at": datetime.now(timezone.utc)
                    })
                    executed_actions.append({"type": "notification_sent", "rule": rule_name})
                
                elif action_type == "suggest_intervention":
                    intervention_type = config.get("intervention_type", "acompanhamento")
                    await db.intervention_suggestions.insert_one({
                        "tenant_id": tenant_id,
                        "type": intervention_type,
                        "rule_id": rule_id,
                        "trigger_data": trigger_data,
                        "status": "pending",
                        "created_at": datetime.now(timezone.utc)
                    })
                    executed_actions.append({"type": "intervention_suggested", "rule": rule_name})
                
                elif action_type == "schedule_reevaluation":
                    days = config.get("reevaluation_days", 30)
                    await db.scheduled_reevaluations.insert_one({
                        "tenant_id": tenant_id,
                        "scheduled_for": datetime.now(timezone.utc) + timedelta(days=days),
                        "rule_id": rule_id,
                        "trigger_data": trigger_data,
                        "status": "scheduled",
                        "created_at": datetime.now(timezone.utc)
                    })
                    executed_actions.append({"type": "reevaluation_scheduled", "rule": rule_name, "days": days})
            
            # Log the execution
            await db.auto_action_log.insert_one({
                "tenant_id": tenant_id,
                "rule_id": rule_id,
                "rule_name": rule_name,
                "trigger_type": trigger_type,
                "trigger_data": trigger_data,
                "actions_executed": executed_actions,
                "triggered_at": datetime.now(timezone.utc)
            })
        
        return executed_actions
    except Exception as e:
        logger.error(f"Error executing auto actions: {e}")
        return []


@v2_router.post("/auto-actions/trigger")
async def trigger_auto_action(
    trigger_type: str,
    trigger_data: dict,
    current_user: dict = Depends(get_current_user)
):
    """Manually trigger an automation check"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        executed = await execute_auto_actions(tenant_id, trigger_type, trigger_data)
        
        return {
            "status": "success",
            "message": f"{len(executed)} ações executadas",
            "actions": executed
        }
    except Exception as e:
        logger.error(f"Error triggering auto action: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - SLA MONITORING (Background check)
# =============================================================================

async def check_sla_deadlines():
    """Check SLA deadlines and create notifications for near breaches"""
    try:
        now = datetime.now(timezone.utc)
        
        # Get all tenants with active complaints
        tenants = await db.complaints.distinct("tenant_id")
        
        for tenant_id in tenants:
            # Get open complaints
            complaints = await db.complaints.find({
                "tenant_id": tenant_id,
                "status": {"$nin": ["concluida", "arquivada"]}
            }).to_list(1000)
            
            for complaint in complaints:
                created_at = complaint.get("created_at")
                if not created_at:
                    continue
                
                if created_at.tzinfo is None:
                    created_at = created_at.replace(tzinfo=timezone.utc)
                
                urgency = complaint.get("urgency", "media").lower()
                sla_config = SLA_CONFIG.get(urgency, SLA_CONFIG["media"])
                resolution_deadline = created_at + timedelta(days=sla_config["resolution_days"])
                
                # Warning: 24h before deadline
                warning_threshold = resolution_deadline - timedelta(hours=24)
                
                # Check if we need to send warning
                if warning_threshold <= now < resolution_deadline:
                    # Check if warning already sent
                    existing = await db.notifications.find_one({
                        "tenant_id": tenant_id,
                        "type": "sla_warning",
                        "metadata.complaint_id": str(complaint["_id"])
                    })
                    
                    if not existing:
                        hours_left = (resolution_deadline - now).total_seconds() / 3600
                        await db.notifications.insert_one({
                            "tenant_id": tenant_id,
                            "user_id": None,
                            "type": "sla_warning",
                            "title": "⚠️ SLA próximo do prazo",
                            "message": f"Denúncia {complaint.get('protocol')} vence em {int(hours_left)} horas.",
                            "priority": "high",
                            "link": f"/dashboard/empresa/gestao-sla?complaint={str(complaint['_id'])}",
                            "metadata": {"complaint_id": str(complaint["_id"]), "deadline": resolution_deadline.isoformat()},
                            "read": False,
                            "created_at": now
                        })
                
                # Breach: past deadline
                elif now >= resolution_deadline:
                    existing = await db.notifications.find_one({
                        "tenant_id": tenant_id,
                        "type": "sla_breach",
                        "metadata.complaint_id": str(complaint["_id"])
                    })
                    
                    if not existing:
                        await db.notifications.insert_one({
                            "tenant_id": tenant_id,
                            "user_id": None,
                            "type": "sla_breach",
                            "title": "🔴 SLA violado!",
                            "message": f"Denúncia {complaint.get('protocol')} ultrapassou o prazo de {sla_config['resolution_days']} dias.",
                            "priority": "critical",
                            "link": f"/dashboard/empresa/gestao-sla?complaint={str(complaint['_id'])}",
                            "metadata": {"complaint_id": str(complaint["_id"]), "deadline": resolution_deadline.isoformat()},
                            "read": False,
                            "created_at": now
                        })
                        
                        # Trigger auto action for SLA breach
                        await execute_auto_actions(tenant_id, "sla_breach", {
                            "complaint_id": str(complaint["_id"]),
                            "protocol": complaint.get("protocol"),
                            "breached": True,
                            "days_overdue": (now - resolution_deadline).days
                        })
        
        logger.info("[SLA Monitor] Check completed")
    except Exception as e:
        logger.error(f"[SLA Monitor] Error: {e}")


# Schedule SLA check (runs with the scheduler)
# Note: This should be integrated with the existing APScheduler


# Include V2 router - MUST be at the end after all endpoints are defined
app.include_router(v2_router)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()