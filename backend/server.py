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
from routes import simuladores as simuladores_router
from routes import nr1_campaigns as nr1_campaigns_router
from routes import empresa_colaboradores as empresa_colaboradores_router
from routes import auth as auth_router
from routes import denuncias as denuncias_router
from routes import leads as leads_router
from routes import notifications as notifications_router
from routes import email as email_router
from routes import aceite_tokens as aceite_tokens_router
from routes import avaliacoes_nr1 as avaliacoes_nr1_router
from routes import self_registration as self_registration_router
from routes import asaas as asaas_router
from routes import admin_expanded as admin_expanded_router
from routes import payouts as payouts_router
from routes import tenant_rbac as tenant_rbac_router
from routes import colaborador_portal as colaborador_portal_router
from routes import addendums_public as addendums_public_router
from routes import billing as billing_v2_router
from routes import commissions as commissions_v2_router
from routes import dashboards as dashboards_router
from routes import entidades as entidades_router
from routes import library as library_router
from routes import coupons as coupons_router
from routes import carteira as carteira_router
from routes import automation as automation_router
from routes import telemedicina as telemedicina_router
from routes import planner as planner_router
from routes import public_pages as public_pages_router
from routes import evidencias_rh as evidencias_rh_router
from routes import demo_mode as demo_mode_router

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

# --- Teams (Optional) ---

# --- Privacy Settings (k-anonimato) ---

# --- CSV Import ---

# --- Campaign Management ---

# --- TAREFA 7: Endpoint público para responder via token ---

# ============ PULSE SURVEYS & HISTORICAL COMPARISON ============

# --- TAREFA 7: Dashboard em tempo real ---

# --- TAREFA 7: Geração de Relatório PDF ---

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

# --- Reports & Aggregates ---

# NOTE: Action Library and Evidence Library migrated to routes/library.py
# NOTE: Dashboard endpoints migrated to routes/dashboards.py
# NOTE: Entidades CRUD migrated to routes/entidades.py
# NOTE: Carteira endpoints migrated to routes/carteira.py
# NOTE: Coupons endpoints migrated to routes/coupons.py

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

# NOTE: Automation endpoints migrated to routes/automation.py
# NOTE: Coupons endpoints migrated to routes/coupons.py
# NOTE: Telemedicina endpoints migrated to routes/telemedicina.py

# ===== FAMILIARES TELEMEDICINA =====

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

# NOTE: /billing/check-status, /billing/overdue, /billing/events moved to routes/billing.py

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

# NOTE: /commission-rules and /commissions/* endpoints moved to routes/commissions.py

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

# NOTE: /commissions/panel/representante and /commissions/panel/contabilidade 
# moved to routes/commissions.py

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

# NOTE: /colaborador/* routes migrated to routes/colaborador_portal.py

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

# === KITS PARA PARCEIROS ===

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

# NOTE: /addendums/* routes migrated to routes/addendums_public.py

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


# NOTE: Simuladores migrated to routes/simuladores.py
# COMMISSION_CONFIG and comissoes/detalhamento endpoint are in the router

# NOTE: Public pages (LGPD PDF, Relatório Exemplo PDF) migrated to routes/public_pages.py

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

@api_router.get("/health")
async def health_check():
    """Health check endpoint para Kubernetes"""
    return {"status": "healthy", "service": "nr1-platform"}

# Endpoint adicional na raiz para health check
@app.get("/health")
async def root_health_check():
    """Health check endpoint na raiz para Kubernetes"""
    return {"status": "healthy", "service": "nr1-platform"}

# NOTE: Planner NR-1 Download migrated to routes/planner.py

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

simuladores_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(simuladores_router.router)

nr1_campaigns_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(nr1_campaigns_router.router)

empresa_colaboradores_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(empresa_colaboradores_router.router)

# Auth Router
auth_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(auth_router.router)

# Denúncias/Ouvidoria Router
denuncias_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(denuncias_router.router)

# Leads Router
leads_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(leads_router.router)

# Notifications Router
notifications_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(notifications_router.router)

# Email Router
email_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(email_router.router)

# Aceite/Tokens Router
aceite_tokens_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(aceite_tokens_router.router)

# Avaliações NR-1 Router
avaliacoes_nr1_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(avaliacoes_nr1_router.router)

# Self Registration Router
self_registration_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(self_registration_router.router)

# Asaas Router
asaas_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(asaas_router.router)

# Admin Expanded Router
admin_expanded_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(admin_expanded_router.router)

# Payouts Router (Saques)
payouts_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(payouts_router.router)

# Tenant RBAC Router
tenant_rbac_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(tenant_rbac_router.router)

# Colaborador Portal Router
colaborador_portal_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(colaborador_portal_router.router)

# Addendums Public Router
addendums_public_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(addendums_public_router.router)

# Billing V2 Router
billing_v2_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(billing_v2_router.router)

# Commissions V2 Router
commissions_v2_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(commissions_v2_router.router)

# Dashboards Router
dashboards_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(dashboards_router.router)

# Entidades Router
entidades_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(entidades_router.router)

# Library Router (action-library, evidence-library)
library_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(library_router.router)

# Coupons Router
coupons_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(coupons_router.router)

# Carteira Router
carteira_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(carteira_router.router)

# Automation Router
automation_router.set_dependencies(db, JWT_SECRET, send_followup_email_3_days, send_followup_email_7_days_discount)
api_router.include_router(automation_router.router)

# Telemedicina Router
telemedicina_router.set_dependencies(db, JWT_SECRET, require_company_access, create_audit_entry, AuditActionType)
api_router.include_router(telemedicina_router.router)

# Planner Router
planner_router.set_dependencies(db, JWT_SECRET)
api_router.include_router(planner_router.router)

# Public Pages Router (PDFs públicos LGPD, Relatório Exemplo)
api_router.include_router(public_pages_router.router)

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
                    app_url = os.environ.get('APP_URL', 'https://modulerize-nr1.preview.emergentagent.com')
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


# NOTE: MÓDULO EVIDÊNCIAS RH migrado para routes/evidencias_rh.py (~2800 linhas)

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

# Include Evidências RH router (migrado para routes/evidencias_rh.py)
evidencias_rh_router.set_dependencies(db, get_current_user, require_company_access)
app.include_router(evidencias_rh_router.router)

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