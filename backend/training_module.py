"""
Training Module for Dr. Line Platform
======================================
Implements:
- Training catalog (templates)
- Training sessions
- Attendance tracking
- Certificates
- Reports
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from enum import Enum
import uuid
import hashlib

# =============================================================================
# ENUMS
# =============================================================================

class TrainingType(str, Enum):
    """Types of training"""
    AWARENESS = "awareness"         # Sensibilização
    TECHNICAL = "technical"         # Técnico
    LEADERSHIP = "leadership"       # Liderança
    ONBOARDING = "onboarding"      # Integração
    REFRESHER = "refresher"         # Reciclagem
    WORKSHOP = "workshop"           # Workshop
    PALESTRA = "palestra"           # Palestra

class TrainingAudience(str, Enum):
    """Target audience for training"""
    ALL = "all"                     # Todos
    MANAGERS = "managers"           # Gestores
    EMPLOYEES = "employees"         # Colaboradores
    HR = "hr"                       # RH/SST
    SPECIFIC = "specific"           # Público específico

class TrainingMode(str, Enum):
    """Training delivery mode"""
    PRESENTIAL = "presential"       # Presencial
    ONLINE_LIVE = "online_live"     # Online ao vivo
    ONLINE_ASYNC = "online_async"   # Online assíncrono
    HYBRID = "hybrid"               # Híbrido

class SessionStatus(str, Enum):
    """Training session status"""
    SCHEDULED = "scheduled"         # Agendada
    IN_PROGRESS = "in_progress"     # Em andamento
    COMPLETED = "completed"         # Concluída
    CANCELLED = "cancelled"         # Cancelada

class AttendanceStatus(str, Enum):
    """Attendance status"""
    CONFIRMED = "confirmed"         # Confirmado
    PRESENT = "present"             # Presente
    ABSENT = "absent"               # Ausente
    JUSTIFIED = "justified"         # Falta justificada

# =============================================================================
# PYDANTIC MODELS - Training Catalog
# =============================================================================

class TrainingCatalog(BaseModel):
    """Training template/catalog item"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: Optional[str] = None  # None = system template
    
    # Basic info
    name: str
    description: Optional[str] = None
    training_type: TrainingType = TrainingType.AWARENESS
    target_audience: TrainingAudience = TrainingAudience.ALL
    
    # Content
    objectives: List[str] = []              # Learning objectives
    topics: List[str] = []                  # Topics covered
    duration_minutes: int = 60              # Expected duration
    
    # Materials
    material_url: Optional[str] = None      # Slides/material URL
    video_url: Optional[str] = None         # Video URL
    additional_materials: List[Dict[str, str]] = []  # [{name, url, type}]
    
    # Requirements
    prerequisites: Optional[str] = None
    max_participants: Optional[int] = None
    requires_certificate: bool = False
    
    # Metadata
    is_system: bool = False                 # System default template
    is_active: bool = True
    created_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TrainingCatalogCreate(BaseModel):
    """Create training catalog request"""
    name: str
    description: Optional[str] = None
    training_type: TrainingType = TrainingType.AWARENESS
    target_audience: TrainingAudience = TrainingAudience.ALL
    objectives: List[str] = []
    topics: List[str] = []
    duration_minutes: int = 60
    material_url: Optional[str] = None
    requires_certificate: bool = False

class TrainingCatalogUpdate(BaseModel):
    """Update training catalog request"""
    name: Optional[str] = None
    description: Optional[str] = None
    training_type: Optional[TrainingType] = None
    target_audience: Optional[TrainingAudience] = None
    objectives: Optional[List[str]] = None
    topics: Optional[List[str]] = None
    duration_minutes: Optional[int] = None
    material_url: Optional[str] = None
    video_url: Optional[str] = None
    requires_certificate: Optional[bool] = None
    is_active: Optional[bool] = None

# =============================================================================
# PYDANTIC MODELS - Training Sessions
# =============================================================================

class TrainingSession(BaseModel):
    """Actual training session/occurrence"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    catalog_id: str                         # Reference to catalog item
    
    # Session info
    title: str
    description: Optional[str] = None
    
    # Schedule
    scheduled_date: str                     # ISO date
    scheduled_time: Optional[str] = None    # HH:MM
    duration_minutes: int = 60
    mode: TrainingMode = TrainingMode.PRESENTIAL
    
    # Location
    location: Optional[str] = None          # Physical location or meeting link
    meeting_url: Optional[str] = None       # Online meeting URL
    
    # Instructor
    instructor_name: Optional[str] = None
    instructor_email: Optional[str] = None
    instructor_external: bool = False       # External instructor
    
    # Scope
    department_ids: List[str] = []          # Target departments (empty = all)
    invited_employee_ids: List[str] = []    # Specific employees (empty = all in departments)
    
    # Status
    status: SessionStatus = SessionStatus.SCHEDULED
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    
    # Results
    notes: Optional[str] = None             # Session notes/observations
    actual_duration_minutes: Optional[int] = None
    
    # Attachments
    attendance_list_url: Optional[str] = None   # Uploaded attendance PDF
    recording_url: Optional[str] = None         # Recording URL
    slides_url: Optional[str] = None            # Slides used
    photos: List[str] = []                      # Photo URLs
    
    # Metadata
    created_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TrainingSessionCreate(BaseModel):
    """Create training session request"""
    catalog_id: str
    title: str
    description: Optional[str] = None
    scheduled_date: str
    scheduled_time: Optional[str] = None
    duration_minutes: int = 60
    mode: TrainingMode = TrainingMode.PRESENTIAL
    location: Optional[str] = None
    meeting_url: Optional[str] = None
    instructor_name: Optional[str] = None
    instructor_email: Optional[str] = None
    department_ids: List[str] = []
    invited_employee_ids: List[str] = []

class TrainingSessionUpdate(BaseModel):
    """Update training session request"""
    title: Optional[str] = None
    description: Optional[str] = None
    scheduled_date: Optional[str] = None
    scheduled_time: Optional[str] = None
    duration_minutes: Optional[int] = None
    mode: Optional[TrainingMode] = None
    location: Optional[str] = None
    meeting_url: Optional[str] = None
    instructor_name: Optional[str] = None
    notes: Optional[str] = None

# =============================================================================
# PYDANTIC MODELS - Attendance
# =============================================================================

class TrainingAttendance(BaseModel):
    """Attendance record for a session"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    tenant_id: str
    
    # Participant
    employee_id: Optional[str] = None       # If registered employee
    participant_name: str
    participant_email: Optional[str] = None
    participant_cpf: Optional[str] = None
    department_name: Optional[str] = None
    
    # Status
    status: AttendanceStatus = AttendanceStatus.CONFIRMED
    checked_in_at: Optional[datetime] = None
    checked_out_at: Optional[datetime] = None
    
    # Feedback
    rating: Optional[int] = None            # 1-5
    feedback: Optional[str] = None
    
    # Certificate
    certificate_generated: bool = False
    certificate_id: Optional[str] = None
    certificate_url: Optional[str] = None
    
    # Metadata
    registered_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AttendanceRegister(BaseModel):
    """Register attendance request"""
    employee_id: Optional[str] = None
    participant_name: str
    participant_email: Optional[str] = None
    participant_cpf: Optional[str] = None
    department_name: Optional[str] = None

class AttendanceUpdate(BaseModel):
    """Update attendance status"""
    status: AttendanceStatus
    rating: Optional[int] = None
    feedback: Optional[str] = None

# =============================================================================
# PYDANTIC MODELS - Certificates
# =============================================================================

class TrainingCertificate(BaseModel):
    """Training certificate"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    session_id: str
    attendance_id: str
    
    # Participant
    participant_name: str
    participant_cpf: Optional[str] = None
    
    # Training info
    training_name: str
    training_date: str
    duration_hours: float
    instructor_name: Optional[str] = None
    
    # Certificate
    certificate_number: str                 # Unique number
    verification_hash: str                  # Hash for verification
    issued_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    pdf_url: Optional[str] = None

# =============================================================================
# PYDANTIC MODELS - Reports
# =============================================================================

class TrainingReport(BaseModel):
    """Training consolidated report"""
    tenant_id: str
    period_start: str
    period_end: str
    
    # Summary
    total_sessions: int
    total_participants: int
    total_hours: float
    unique_employees_trained: int
    
    # By type
    sessions_by_type: Dict[str, int]
    
    # By department
    participants_by_department: Dict[str, int]
    
    # Completion
    completion_rate: float
    average_rating: Optional[float]
    
    # Details
    sessions: List[Dict[str, Any]]

# =============================================================================
# HELPER FUNCTIONS
# =============================================================================

def generate_certificate_number(tenant_id: str, session_id: str, attendance_id: str) -> str:
    """Generate unique certificate number"""
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    unique_part = uuid.uuid4().hex[:6].upper()
    return f"CERT-{timestamp}-{unique_part}"

def generate_verification_hash(certificate: dict) -> str:
    """Generate hash for certificate verification"""
    content = f"{certificate.get('certificate_number', '')}"
    content += f"|{certificate.get('participant_name', '')}"
    content += f"|{certificate.get('training_name', '')}"
    content += f"|{certificate.get('training_date', '')}"
    content += f"|{certificate.get('issued_at', '')}"
    return hashlib.sha256(content.encode()).hexdigest()[:16].upper()

# Default training templates
DEFAULT_TRAINING_CATALOG = [
    {
        "name": "NR-1: Introdução aos Riscos Psicossociais",
        "description": "Treinamento introdutório sobre riscos psicossociais no ambiente de trabalho conforme NR-1.",
        "training_type": TrainingType.AWARENESS.value,
        "target_audience": TrainingAudience.ALL.value,
        "duration_minutes": 60,
        "objectives": [
            "Compreender o conceito de riscos psicossociais",
            "Identificar fatores de risco no ambiente de trabalho",
            "Conhecer as obrigações legais da NR-1",
            "Entender a importância da prevenção"
        ],
        "topics": [
            "O que são riscos psicossociais",
            "Principais fatores de risco",
            "Sinais de alerta",
            "NR-1 e suas exigências",
            "Papel da empresa e do colaborador"
        ],
        "requires_certificate": True,
        "is_system": True
    },
    {
        "name": "Liderança e Saúde Mental da Equipe",
        "description": "Capacitação para gestores sobre como identificar e apoiar colaboradores com sinais de sofrimento psíquico.",
        "training_type": TrainingType.LEADERSHIP.value,
        "target_audience": TrainingAudience.MANAGERS.value,
        "duration_minutes": 120,
        "objectives": [
            "Reconhecer sinais de estresse e burnout na equipe",
            "Desenvolver habilidades de escuta ativa",
            "Criar ambiente de trabalho saudável",
            "Saber quando e como encaminhar para apoio profissional"
        ],
        "topics": [
            "Papel do líder na saúde mental",
            "Sinais de alerta na equipe",
            "Comunicação empática",
            "Gestão de carga de trabalho",
            "Recursos e encaminhamentos"
        ],
        "requires_certificate": True,
        "is_system": True
    },
    {
        "name": "Gestão do Estresse no Trabalho",
        "description": "Workshop prático com técnicas de gerenciamento de estresse para colaboradores.",
        "training_type": TrainingType.WORKSHOP.value,
        "target_audience": TrainingAudience.ALL.value,
        "duration_minutes": 90,
        "objectives": [
            "Identificar fontes pessoais de estresse",
            "Aprender técnicas de relaxamento",
            "Desenvolver estratégias de enfrentamento",
            "Criar plano pessoal de bem-estar"
        ],
        "topics": [
            "O que é estresse",
            "Identificando gatilhos",
            "Técnicas de respiração",
            "Organização do tempo",
            "Limites saudáveis"
        ],
        "requires_certificate": False,
        "is_system": True
    },
    {
        "name": "Prevenção ao Assédio Moral e Sexual",
        "description": "Treinamento obrigatório sobre identificação e prevenção de assédio no ambiente de trabalho.",
        "training_type": TrainingType.AWARENESS.value,
        "target_audience": TrainingAudience.ALL.value,
        "duration_minutes": 60,
        "objectives": [
            "Entender o que caracteriza assédio moral e sexual",
            "Conhecer os canais de denúncia",
            "Saber como agir como testemunha",
            "Compreender as consequências legais"
        ],
        "topics": [
            "Definições e exemplos",
            "Consequências para vítimas",
            "Responsabilidade da empresa",
            "Canais de denúncia",
            "Proteção ao denunciante"
        ],
        "requires_certificate": True,
        "is_system": True
    }
]

def create_default_catalog_items() -> List[dict]:
    """Create default system training templates"""
    items = []
    for template in DEFAULT_TRAINING_CATALOG:
        item = {
            "id": str(uuid.uuid4()),
            "tenant_id": None,
            **template,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        items.append(item)
    return items

# Labels
TRAINING_TYPE_LABELS = {
    TrainingType.AWARENESS.value: "Sensibilização",
    TrainingType.TECHNICAL.value: "Técnico",
    TrainingType.LEADERSHIP.value: "Liderança",
    TrainingType.ONBOARDING.value: "Integração",
    TrainingType.REFRESHER.value: "Reciclagem",
    TrainingType.WORKSHOP.value: "Workshop",
    TrainingType.PALESTRA.value: "Palestra"
}

AUDIENCE_LABELS = {
    TrainingAudience.ALL.value: "Todos",
    TrainingAudience.MANAGERS.value: "Gestores",
    TrainingAudience.EMPLOYEES.value: "Colaboradores",
    TrainingAudience.HR.value: "RH/SST",
    TrainingAudience.SPECIFIC.value: "Público Específico"
}

MODE_LABELS = {
    TrainingMode.PRESENTIAL.value: "Presencial",
    TrainingMode.ONLINE_LIVE.value: "Online ao Vivo",
    TrainingMode.ONLINE_ASYNC.value: "Online Assíncrono",
    TrainingMode.HYBRID.value: "Híbrido"
}

SESSION_STATUS_LABELS = {
    SessionStatus.SCHEDULED.value: "Agendada",
    SessionStatus.IN_PROGRESS.value: "Em Andamento",
    SessionStatus.COMPLETED.value: "Concluída",
    SessionStatus.CANCELLED.value: "Cancelada"
}

ATTENDANCE_STATUS_LABELS = {
    AttendanceStatus.CONFIRMED.value: "Confirmado",
    AttendanceStatus.PRESENT.value: "Presente",
    AttendanceStatus.ABSENT.value: "Ausente",
    AttendanceStatus.JUSTIFIED.value: "Falta Justificada"
}

def get_type_label(t: str) -> str:
    return TRAINING_TYPE_LABELS.get(t, t)

def get_audience_label(a: str) -> str:
    return AUDIENCE_LABELS.get(a, a)

def get_mode_label(m: str) -> str:
    return MODE_LABELS.get(m, m)

def get_session_status_label(s: str) -> str:
    return SESSION_STATUS_LABELS.get(s, s)

def get_attendance_status_label(s: str) -> str:
    return ATTENDANCE_STATUS_LABELS.get(s, s)
