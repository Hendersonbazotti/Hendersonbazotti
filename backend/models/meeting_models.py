"""
Meeting Models - NR-1 SOCIAL
Modelos para reuniões, atas digitais, participantes e assinaturas
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum
from datetime import datetime
import uuid


# ============ ENUMS ============

class MeetingType(str, Enum):
    ACTION_PLAN = "action_plan"  # Reunião de Plano de Ação - obrigatória quando risco alto
    KPI_REVIEW = "kpi_review"    # Reunião de Revisão de Indicadores - recorrente
    INCIDENT_ALERT = "incident_alert"  # Reunião de Incidente/Alerta - extraordinária


class MeetingStatus(str, Enum):
    DRAFT = "draft"
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELED = "canceled"


class AttendanceStatus(str, Enum):
    INVITED = "invited"
    CONFIRMED = "confirmed"
    PRESENT = "present"
    ABSENT = "absent"


class SignatureStatus(str, Enum):
    PENDING = "pending"
    SIGNED = "signed"
    DECLINED = "declined"


class MinuteStatus(str, Enum):
    DRAFT = "draft"
    READY_FOR_SIGNATURE = "ready_for_signature"
    IN_SIGNATURE = "in_signature"
    ARCHIVED = "archived"


class PulseTriggerSource(str, Enum):
    AUTO = "auto"
    MANUAL = "manual"


class PulseStatus(str, Enum):
    SCHEDULED = "scheduled"
    SENT = "sent"
    COMPLETED = "completed"


class RiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


# ============ SUB-MODELS ============

class AgendaItem(BaseModel):
    """Item da pauta da reunião"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = None
    duration_minutes: Optional[int] = None
    completed: bool = False


class RiskSnapshot(BaseModel):
    """Snapshot do risco do setor no momento da convocação"""
    risk_level: RiskLevel
    score: Optional[float] = None
    total_responses: Optional[int] = None
    high_risk_factors: Optional[List[str]] = []
    captured_at: str


class SignatureAudit(BaseModel):
    """Trilha de auditoria da assinatura"""
    ip_address: str
    signed_at: str
    user_id: Optional[str] = None
    user_email: str
    user_agent: Optional[str] = None


class ActionPlanItem(BaseModel):
    """Item do plano de ação vinculado à ata"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    action: str
    responsible: str
    deadline: str
    evidence_required: Optional[str] = None
    status: str = "pending"  # pending, in_progress, completed


class Attachment(BaseModel):
    """Anexo da reunião ou ata"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    url: str
    type: str  # pdf, image, link
    uploaded_at: str
    uploaded_by: Optional[str] = None


# ============ MAIN MODELS ============

class Participant(BaseModel):
    """Participante de uma reunião"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    role: Optional[str] = None  # Cargo/função
    cpf: Optional[str] = None
    attendance_status: AttendanceStatus = AttendanceStatus.INVITED
    signature_required: bool = False
    signature_status: SignatureStatus = SignatureStatus.PENDING
    signature_audit: Optional[SignatureAudit] = None
    added_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())


class Meeting(BaseModel):
    """Modelo principal de Reunião"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    unit_id: Optional[str] = None
    sector_id: Optional[str] = None
    sector_name: Optional[str] = None
    
    meeting_type: MeetingType
    title: str
    objective: Optional[str] = None
    agenda_items: List[AgendaItem] = []
    
    scheduled_start: str
    scheduled_end: Optional[str] = None
    actual_start: Optional[str] = None
    actual_end: Optional[str] = None
    
    status: MeetingStatus = MeetingStatus.DRAFT
    
    created_by_user_id: str
    created_by_name: Optional[str] = None
    convoked_by: str = "manual"  # manual, system
    
    participants: List[Participant] = []
    attachments: List[Attachment] = []
    
    related_risk_snapshot: Optional[RiskSnapshot] = None
    related_campaign_id: Optional[str] = None
    
    # Campos de controle
    notification_sent: bool = False
    minute_id: Optional[str] = None
    
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())


class DigitalMinute(BaseModel):
    """Ata Digital da reunião"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    meeting_id: str
    company_id: str
    sector_id: Optional[str] = None
    sector_name: Optional[str] = None
    meeting_type: MeetingType
    
    status: MinuteStatus = MinuteStatus.DRAFT
    
    # Campos auto-preenchidos
    auto_prefilled: dict = Field(default_factory=dict)
    # Estrutura: {
    #   "date": str, "time_start": str, "time_end": str,
    #   "sector": str, "participants": [], "agenda": [],
    #   "risk_indicators": {}, "pending_actions": []
    # }
    
    # Campos editáveis
    decisions: Optional[str] = None
    prioritized_risks: Optional[str] = None
    next_steps: Optional[str] = None
    observations: Optional[str] = None
    
    # Plano de ação vinculado
    action_plan_items: List[ActionPlanItem] = []
    
    # Participantes e assinaturas
    participants: List[Participant] = []
    
    # Controle de assinaturas
    signature_request_sent_at: Optional[str] = None
    all_required_signatures_completed: bool = False
    
    # PDF gerado
    pdf_url: Optional[str] = None
    pdf_generated_at: Optional[str] = None
    
    # Metadados
    created_by: str
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    archived_at: Optional[str] = None


class PulseCampaign(BaseModel):
    """Campanha de Pulso (avaliação curta pós-reunião)"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    sector_id: str
    sector_name: Optional[str] = None
    
    trigger_source: PulseTriggerSource = PulseTriggerSource.MANUAL
    scheduled_for: str
    
    status: PulseStatus = PulseStatus.SCHEDULED
    
    result_risk_level: Optional[RiskLevel] = None
    result_score: Optional[float] = None
    responses_count: Optional[int] = None
    
    linked_meeting_id: Optional[str] = None
    linked_campaign_id: Optional[str] = None  # Campanha NR-1 original
    
    # Reunião criada automaticamente se risco continuar alto
    generated_meeting_id: Optional[str] = None
    
    created_by: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    completed_at: Optional[str] = None


class CompanyMeetingSettings(BaseModel):
    """Configurações de reuniões por empresa"""
    company_id: str
    enable_auto_meetings: bool = True
    high_risk_action_plan_meeting_due_days: int = 7
    pulse_after_action_plan_days: int = 15
    enable_monthly_review_for_medium_risk: bool = True
    low_risk_review_frequency: str = "quarterly"  # quarterly, monthly
    require_sms_for_high_risk_minutes: bool = False
    
    updated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())


# ============ REQUEST/RESPONSE MODELS ============

class MeetingCreate(BaseModel):
    """Modelo para criar reunião"""
    meeting_type: MeetingType
    title: str
    objective: Optional[str] = None
    sector_id: Optional[str] = None
    unit_id: Optional[str] = None
    scheduled_start: str
    scheduled_end: Optional[str] = None
    agenda_items: List[dict] = []
    participants: List[dict] = []


class MeetingUpdate(BaseModel):
    """Modelo para atualizar reunião"""
    title: Optional[str] = None
    objective: Optional[str] = None
    scheduled_start: Optional[str] = None
    scheduled_end: Optional[str] = None
    status: Optional[MeetingStatus] = None
    agenda_items: Optional[List[dict]] = None


class ParticipantAdd(BaseModel):
    """Modelo para adicionar participante"""
    name: str
    email: str
    role: Optional[str] = None
    cpf: Optional[str] = None
    signature_required: bool = False


class MinuteUpdate(BaseModel):
    """Modelo para atualizar ata"""
    decisions: Optional[str] = None
    prioritized_risks: Optional[str] = None
    next_steps: Optional[str] = None
    observations: Optional[str] = None
    action_plan_items: Optional[List[dict]] = None


class SignatureRequest(BaseModel):
    """Modelo para requisição de assinatura"""
    participant_id: str
    ip_address: str
    user_agent: Optional[str] = None


class PulseCreate(BaseModel):
    """Modelo para criar campanha de pulso"""
    sector_id: str
    scheduled_for: str
    linked_meeting_id: Optional[str] = None


# ============ MEETING TYPE LABELS ============

MEETING_TYPE_LABELS = {
    MeetingType.ACTION_PLAN: {
        "label": "Reunião de Plano de Ação",
        "description": "Reunião obrigatória para definir ações em setores de risco alto",
        "color": "red"
    },
    MeetingType.KPI_REVIEW: {
        "label": "Reunião de Revisão de Indicadores",
        "description": "Reunião recorrente para acompanhamento de métricas",
        "color": "blue"
    },
    MeetingType.INCIDENT_ALERT: {
        "label": "Reunião de Incidente/Alerta",
        "description": "Reunião extraordinária para tratar situações urgentes",
        "color": "orange"
    }
}
