"""
Módulo Evidências RH / Diligência NR-1
Implementa: Políticas, Checklists, Eventos, Alertas
"""
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from enum import Enum
import uuid

# ============== ENUMS ==============

class PolicyStatus(str, Enum):
    DRAFT = "draft"
    PUBLISHED = "published"
    ARCHIVED = "archived"

class PolicyType(str, Enum):
    POLICY = "policy"           # Política
    COMMUNICATION = "communication"  # Comunicado
    PROCEDURE = "procedure"     # Procedimento
    REGULATION = "regulation"   # Regulamento

class AckStatus(str, Enum):
    PENDING = "pending"
    ACKNOWLEDGED = "acknowledged"
    EXPIRED = "expired"

class ActionItemStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    OVERDUE = "overdue"

class ActionItemPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class EventType(str, Enum):
    TRAINING = "training"       # Treinamento
    WORKSHOP = "workshop"       # Workshop
    SIPAT = "sipat"            # SIPAT
    DDS = "dds"                # DDS - Diálogo Diário de Segurança
    MEETING = "meeting"         # Reunião
    AWARENESS = "awareness"     # Palestra/Conscientização
    OTHER = "other"

class EventStatus(str, Enum):
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class CheckInMethod(str, Enum):
    QR_CODE = "qr_code"
    KIOSK = "kiosk"
    PORTAL = "portal"
    MANUAL = "manual"

class AlertType(str, Enum):
    ACTION_OVERDUE = "action_overdue"
    POLICY_NO_ACK = "policy_no_ack"
    TRAINING_PENDING = "training_pending"
    EVENT_NO_ATTENDANCE = "event_no_attendance"
    EVENT_NO_ATA = "event_no_ata"

class AlertSeverity(str, Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"

# ============== MODELS - POLICIES ==============

class PolicyAttachment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    file_url: str
    file_size: int = 0
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PolicyCreate(BaseModel):
    title: str
    policy_type: PolicyType = PolicyType.POLICY
    description: str
    content: str  # HTML or markdown
    requires_ack: bool = True
    ack_deadline_days: int = 7  # Days to acknowledge after publish
    target_departments: List[str] = []  # Empty = all departments
    target_roles: List[str] = []  # Empty = all roles
    attachments: List[Dict] = []

class PolicyUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None
    requires_ack: Optional[bool] = None
    ack_deadline_days: Optional[int] = None
    target_departments: Optional[List[str]] = None
    target_roles: Optional[List[str]] = None

class PolicyAck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    policy_id: str
    colaborador_id: str
    colaborador_name: str
    colaborador_email: str
    status: AckStatus = AckStatus.PENDING
    acked_at: Optional[datetime] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None

class PolicyResponse(BaseModel):
    id: str
    tenant_id: str
    title: str
    policy_type: PolicyType
    description: str
    content: str
    status: PolicyStatus
    requires_ack: bool
    ack_deadline_days: int
    target_departments: List[str]
    target_roles: List[str]
    attachments: List[PolicyAttachment]
    published_at: Optional[datetime]
    created_by: str
    created_at: datetime
    updated_at: Optional[datetime]
    ack_stats: Optional[Dict] = None  # {total, acknowledged, pending, rate}

# ============== MODELS - ACTION ITEMS (CHECKLISTS) ==============

class ActionItemEvidence(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    file_url: str
    file_type: str  # image, document, etc
    uploaded_by: str
    uploaded_by_name: str
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    comment: Optional[str] = None

class ActionItemCreate(BaseModel):
    title: str
    description: str
    priority: ActionItemPriority = ActionItemPriority.MEDIUM
    category: str  # e.g., "nr1_psicossocial", "seguranca", "treinamento"
    due_date: datetime
    assigned_to: Optional[str] = None  # user_id
    assigned_to_name: Optional[str] = None
    department_id: Optional[str] = None
    requires_evidence: bool = True
    related_campaign_id: Optional[str] = None  # Link to NR-1 campaign
    related_sector: Optional[str] = None

class ActionItemUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[ActionItemPriority] = None
    due_date: Optional[datetime] = None
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None

class ActionItemStatusUpdate(BaseModel):
    status: ActionItemStatus
    completion_comment: Optional[str] = None
    evidence_required: bool = True

class ActionItemResponse(BaseModel):
    id: str
    tenant_id: str
    title: str
    description: str
    priority: ActionItemPriority
    category: str
    status: ActionItemStatus
    due_date: datetime
    assigned_to: Optional[str]
    assigned_to_name: Optional[str]
    department_id: Optional[str]
    requires_evidence: bool
    evidences: List[ActionItemEvidence]
    related_campaign_id: Optional[str]
    related_sector: Optional[str]
    completion_comment: Optional[str]
    completed_at: Optional[datetime]
    completed_by: Optional[str]
    created_by: str
    created_at: datetime
    updated_at: Optional[datetime]

# ============== MODELS - EVENTS ==============

class EventAttachment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    file_url: str
    file_type: str  # ata, material, photo, certificate
    description: Optional[str] = None
    uploaded_by: str
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EventAttendance(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    colaborador_id: str
    colaborador_name: str
    colaborador_email: str
    department: Optional[str] = None
    check_in_method: CheckInMethod
    check_in_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    device_info: Optional[str] = None
    ip_address: Optional[str] = None

class EventCreate(BaseModel):
    title: str
    event_type: EventType
    description: str
    scheduled_date: datetime
    duration_minutes: int = 60
    location: str  # Physical location or "Online"
    instructor: Optional[str] = None
    max_participants: Optional[int] = None
    target_departments: List[str] = []  # Empty = all
    requires_attendance: bool = True
    requires_ata: bool = True

class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    location: Optional[str] = None
    instructor: Optional[str] = None
    max_participants: Optional[int] = None

class EventResponse(BaseModel):
    id: str
    tenant_id: str
    public_id: str  # For QR code / public check-in
    title: str
    event_type: EventType
    description: str
    status: EventStatus
    scheduled_date: datetime
    duration_minutes: int
    location: str
    instructor: Optional[str]
    max_participants: Optional[int]
    target_departments: List[str]
    requires_attendance: bool
    requires_ata: bool
    has_ata: bool
    attachments: List[EventAttachment]
    attendance_count: int
    created_by: str
    created_at: datetime
    closed_at: Optional[datetime]

# ============== MODELS - ALERTS ==============

class AlertRule(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    alert_type: AlertType
    severity: AlertSeverity
    is_active: bool = True
    threshold_days: int = 0  # e.g., 3 days overdue
    notify_roles: List[str] = ["rh", "empresa_admin"]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AlertInstance(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    alert_type: AlertType
    severity: AlertSeverity
    title: str
    message: str
    related_entity_type: str  # policy, action_item, event, training
    related_entity_id: str
    is_read: bool = False
    is_resolved: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    resolved_at: Optional[datetime] = None

class AlertRuleCreate(BaseModel):
    alert_type: AlertType
    severity: AlertSeverity = AlertSeverity.WARNING
    threshold_days: int = 0
    notify_roles: List[str] = ["rh", "empresa_admin"]

# ============== LABELS ==============

POLICY_TYPE_LABELS = {
    PolicyType.POLICY: "Política",
    PolicyType.COMMUNICATION: "Comunicado",
    PolicyType.PROCEDURE: "Procedimento",
    PolicyType.REGULATION: "Regulamento",
}

POLICY_STATUS_LABELS = {
    PolicyStatus.DRAFT: "Rascunho",
    PolicyStatus.PUBLISHED: "Publicada",
    PolicyStatus.ARCHIVED: "Arquivada",
}

ACTION_STATUS_LABELS = {
    ActionItemStatus.PENDING: "Pendente",
    ActionItemStatus.IN_PROGRESS: "Em Andamento",
    ActionItemStatus.COMPLETED: "Concluída",
    ActionItemStatus.CANCELLED: "Cancelada",
    ActionItemStatus.OVERDUE: "Atrasada",
}

ACTION_PRIORITY_LABELS = {
    ActionItemPriority.LOW: "Baixa",
    ActionItemPriority.MEDIUM: "Média",
    ActionItemPriority.HIGH: "Alta",
    ActionItemPriority.CRITICAL: "Crítica",
}

EVENT_TYPE_LABELS = {
    EventType.TRAINING: "Treinamento",
    EventType.WORKSHOP: "Workshop",
    EventType.SIPAT: "SIPAT",
    EventType.DDS: "DDS",
    EventType.MEETING: "Reunião",
    EventType.AWARENESS: "Palestra",
    EventType.OTHER: "Outro",
}

EVENT_STATUS_LABELS = {
    EventStatus.SCHEDULED: "Agendado",
    EventStatus.IN_PROGRESS: "Em Andamento",
    EventStatus.COMPLETED: "Concluído",
    EventStatus.CANCELLED: "Cancelado",
}

ALERT_TYPE_LABELS = {
    AlertType.ACTION_OVERDUE: "Ação Atrasada",
    AlertType.POLICY_NO_ACK: "Política sem Aceite",
    AlertType.TRAINING_PENDING: "Treinamento Pendente",
    AlertType.EVENT_NO_ATTENDANCE: "Evento sem Presença",
    AlertType.EVENT_NO_ATA: "Evento sem Ata",
}

# ============== HELPER FUNCTIONS ==============

def generate_event_public_id() -> str:
    """Generate a short public ID for events (for QR codes)"""
    import secrets
    return secrets.token_urlsafe(8)[:12].upper()

def calculate_ack_deadline(published_at: datetime, days: int) -> datetime:
    """Calculate acknowledgment deadline"""
    from datetime import timedelta
    return published_at + timedelta(days=days)

def check_action_overdue(due_date: datetime) -> bool:
    """Check if action item is overdue"""
    return datetime.now(timezone.utc) > due_date
