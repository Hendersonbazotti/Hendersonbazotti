"""
Action Plan & Evidence Module for Dr. Line Platform
====================================================
Implements:
- Action plans linked to campaigns
- Action workflow (status tracking)
- Evidence uploads and attachments
- Digital signatures for completion
- Audit trail integration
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

class ActionStatus(str, Enum):
    """Action workflow status"""
    PLANNED = "planned"           # Planejada - inicial
    IN_PROGRESS = "in_progress"   # Em execução
    COMPLETED = "completed"       # Concluída - aguardando validação
    VERIFIED = "verified"         # Verificada - com assinatura
    CANCELLED = "cancelled"       # Cancelada

class ActionPriority(str, Enum):
    """Action priority levels"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class EvidenceType(str, Enum):
    """Types of evidence"""
    DOCUMENT = "document"         # PDF, DOC, etc.
    IMAGE = "image"               # Photos
    LINK = "link"                 # External URL
    CHECKLIST = "checklist"       # Internal checklist completion
    SIGNATURE = "signature"       # Digital signature
    NOTE = "note"                 # Text note/comment

class ActionType(str, Enum):
    """Types of actions"""
    TRAINING = "training"                   # Treinamento
    PROCESS_CHANGE = "process_change"       # Mudança de processo
    COMMUNICATION = "communication"         # Comunicação/reunião
    POLICY = "policy"                       # Política/procedimento
    INFRASTRUCTURE = "infrastructure"       # Infraestrutura/ambiente
    SUPPORT = "support"                     # Apoio/suporte psicológico
    MONITORING = "monitoring"               # Monitoramento contínuo
    OTHER = "other"                         # Outro

# =============================================================================
# PYDANTIC MODELS - Actions
# =============================================================================

class Action(BaseModel):
    """Individual action in an action plan"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    campaign_id: str
    
    # Action details
    title: str
    description: Optional[str] = None
    action_type: ActionType = ActionType.OTHER
    risk_dimension: Optional[str] = None  # Category from questionnaire
    risk_level: Optional[str] = None      # low, medium, high
    
    # Scope
    department_id: Optional[str] = None   # If action is for specific department
    department_name: Optional[str] = None
    
    # Assignment
    responsible_user_id: Optional[str] = None
    responsible_name: Optional[str] = None
    responsible_email: Optional[str] = None
    
    # Timeline
    deadline: Optional[str] = None        # ISO date string
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    verified_at: Optional[datetime] = None
    
    # Status
    status: ActionStatus = ActionStatus.PLANNED
    priority: ActionPriority = ActionPriority.MEDIUM
    progress_percent: int = 0
    
    # Expected outcomes
    expected_evidence: Optional[str] = None   # What evidence is expected
    success_indicator: Optional[str] = None   # How to measure success
    
    # Checklist (optional sub-tasks)
    checklist: List[Dict[str, Any]] = []  # [{id, text, completed, completed_at}]
    
    # Completion/Verification
    completion_notes: Optional[str] = None
    signed_by_user_id: Optional[str] = None
    signed_by_name: Optional[str] = None
    signed_at: Optional[datetime] = None
    signature_hash: Optional[str] = None  # Hash for integrity
    
    # Metadata
    created_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ActionCreate(BaseModel):
    """Create action request"""
    campaign_id: str
    title: str
    description: Optional[str] = None
    action_type: ActionType = ActionType.OTHER
    risk_dimension: Optional[str] = None
    risk_level: Optional[str] = None
    department_id: Optional[str] = None
    responsible_user_id: Optional[str] = None
    responsible_name: Optional[str] = None
    responsible_email: Optional[str] = None
    deadline: Optional[str] = None
    priority: ActionPriority = ActionPriority.MEDIUM
    expected_evidence: Optional[str] = None
    success_indicator: Optional[str] = None
    checklist: List[Dict[str, Any]] = []

class ActionUpdate(BaseModel):
    """Update action request"""
    title: Optional[str] = None
    description: Optional[str] = None
    action_type: Optional[ActionType] = None
    department_id: Optional[str] = None
    responsible_user_id: Optional[str] = None
    responsible_name: Optional[str] = None
    responsible_email: Optional[str] = None
    deadline: Optional[str] = None
    priority: Optional[ActionPriority] = None
    expected_evidence: Optional[str] = None
    success_indicator: Optional[str] = None
    checklist: Optional[List[Dict[str, Any]]] = None
    progress_percent: Optional[int] = None

class ActionStatusUpdate(BaseModel):
    """Update action status"""
    status: ActionStatus
    notes: Optional[str] = None

class ActionCompletion(BaseModel):
    """Complete action with signature"""
    completion_notes: Optional[str] = None
    checklist_completed: bool = False

# =============================================================================
# PYDANTIC MODELS - Evidences
# =============================================================================

class Evidence(BaseModel):
    """Evidence attached to an action"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    action_id: str
    campaign_id: str
    
    # Evidence details
    type: EvidenceType
    title: str
    description: Optional[str] = None
    
    # File/Link
    file_url: Optional[str] = None        # Storage URL
    file_name: Optional[str] = None
    file_size: Optional[int] = None       # Bytes
    file_type: Optional[str] = None       # MIME type
    external_link: Optional[str] = None   # For link type
    
    # Metadata
    created_by_user_id: str
    created_by_name: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EvidenceCreate(BaseModel):
    """Create evidence request"""
    action_id: str
    type: EvidenceType
    title: str
    description: Optional[str] = None
    file_url: Optional[str] = None
    file_name: Optional[str] = None
    file_size: Optional[int] = None
    file_type: Optional[str] = None
    external_link: Optional[str] = None

# =============================================================================
# PYDANTIC MODELS - Action Notes (Diário de bordo)
# =============================================================================

class ActionNote(BaseModel):
    """Notes/comments on an action"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    action_id: str
    tenant_id: str
    
    text: str
    note_type: str = "comment"  # comment, update, issue, resolution
    
    created_by_user_id: str
    created_by_name: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ActionNoteCreate(BaseModel):
    """Create action note request"""
    text: str
    note_type: str = "comment"

# =============================================================================
# PYDANTIC MODELS - Action Plan Summary
# =============================================================================

class ActionPlanSummary(BaseModel):
    """Summary of action plan for a campaign"""
    campaign_id: str
    campaign_name: str
    risk_level: str
    
    total_actions: int
    by_status: Dict[str, int]  # {planned: 5, in_progress: 3, ...}
    by_priority: Dict[str, int]  # {high: 2, medium: 5, ...}
    
    overdue_count: int
    due_soon_count: int  # Due in next 7 days
    completion_rate: float  # % completed/verified
    
    last_updated: datetime

# =============================================================================
# HELPER FUNCTIONS
# =============================================================================

def generate_signature_hash(action: dict, user_id: str, timestamp: datetime) -> str:
    """Generate hash for digital signature integrity"""
    content = f"{action.get('id', '')}"
    content += f"|{action.get('title', '')}"
    content += f"|{action.get('status', '')}"
    content += f"|{user_id}"
    content += f"|{timestamp.isoformat()}"
    return hashlib.sha256(content.encode()).hexdigest()[:16].upper()

def calculate_action_progress(action: dict) -> int:
    """Calculate action progress based on checklist and status"""
    status = action.get("status", "planned")
    
    # Status-based progress
    status_progress = {
        ActionStatus.PLANNED.value: 0,
        ActionStatus.IN_PROGRESS.value: 25,
        ActionStatus.COMPLETED.value: 90,
        ActionStatus.VERIFIED.value: 100,
        ActionStatus.CANCELLED.value: 0
    }
    
    base_progress = status_progress.get(status, 0)
    
    # If in progress, calculate from checklist
    if status == ActionStatus.IN_PROGRESS.value:
        checklist = action.get("checklist", [])
        if checklist:
            completed = sum(1 for item in checklist if item.get("completed", False))
            checklist_progress = (completed / len(checklist)) * 65  # 25-90 range
            return min(89, int(25 + checklist_progress))
    
    return base_progress

def create_default_actions_for_risk(
    tenant_id: str,
    campaign_id: str,
    risk_level: str,
    department_id: Optional[str] = None,
    department_name: Optional[str] = None
) -> List[dict]:
    """Create default recommended actions based on risk level"""
    
    actions_by_risk = {
        "low": [
            {
                "title": "Manter canais de comunicação abertos",
                "description": "Garantir que as equipes tenham acesso a canais de feedback e comunicação com a liderança.",
                "action_type": ActionType.COMMUNICATION.value,
                "priority": ActionPriority.LOW.value,
                "expected_evidence": "Atas de reuniões, registros de feedback",
                "success_indicator": "Manutenção do clima positivo na próxima avaliação"
            },
            {
                "title": "Documentar boas práticas existentes",
                "description": "Identificar e documentar as práticas que contribuem para o bom ambiente de trabalho.",
                "action_type": ActionType.PROCESS_CHANGE.value,
                "priority": ActionPriority.LOW.value,
                "expected_evidence": "Documento de boas práticas",
                "success_indicator": "Práticas documentadas e compartilhadas"
            }
        ],
        "medium": [
            {
                "title": "Revisar distribuição de carga de trabalho",
                "description": "Analisar e redistribuir tarefas para equilibrar a carga entre a equipe.",
                "action_type": ActionType.PROCESS_CHANGE.value,
                "priority": ActionPriority.MEDIUM.value,
                "deadline_days": 30,
                "expected_evidence": "Planilha de redistribuição, ata de reunião com equipe",
                "success_indicator": "Redução de queixas sobre carga de trabalho"
            },
            {
                "title": "Implementar programa de feedback estruturado",
                "description": "Criar rotina de feedback regular entre gestores e equipes.",
                "action_type": ActionType.COMMUNICATION.value,
                "priority": ActionPriority.MEDIUM.value,
                "deadline_days": 45,
                "expected_evidence": "Modelo de feedback, registros de aplicação",
                "success_indicator": "Melhoria na percepção de reconhecimento"
            },
            {
                "title": "Treinamento sobre gestão de estresse",
                "description": "Capacitar gestores em identificação e gestão de estresse na equipe.",
                "action_type": ActionType.TRAINING.value,
                "priority": ActionPriority.MEDIUM.value,
                "deadline_days": 45,
                "expected_evidence": "Lista de presença, material do treinamento",
                "success_indicator": "Gestores capacitados, redução de sinais de estresse"
            }
        ],
        "high": [
            {
                "title": "Diagnóstico aprofundado com especialista",
                "description": "Contratar especialista em saúde ocupacional para diagnóstico detalhado.",
                "action_type": ActionType.SUPPORT.value,
                "priority": ActionPriority.CRITICAL.value,
                "deadline_days": 15,
                "expected_evidence": "Laudo técnico, relatório do especialista",
                "success_indicator": "Diagnóstico completo com recomendações"
            },
            {
                "title": "Implementar programa de apoio psicológico",
                "description": "Disponibilizar canal de atendimento psicológico para colaboradores.",
                "action_type": ActionType.SUPPORT.value,
                "priority": ActionPriority.CRITICAL.value,
                "deadline_days": 7,
                "expected_evidence": "Contrato com prestador, comunicado aos colaboradores",
                "success_indicator": "Canal disponível e utilizado"
            },
            {
                "title": "Revisar estrutura de trabalho e metas",
                "description": "Reunião emergencial para revisar metas e estrutura que podem estar causando sobrecarga.",
                "action_type": ActionType.PROCESS_CHANGE.value,
                "priority": ActionPriority.CRITICAL.value,
                "deadline_days": 7,
                "expected_evidence": "Ata de reunião, nova estrutura documentada",
                "success_indicator": "Metas revisadas e comunicadas"
            },
            {
                "title": "Criar comitê de saúde mental",
                "description": "Formar comitê com representantes para acompanhamento das ações.",
                "action_type": ActionType.MONITORING.value,
                "priority": ActionPriority.HIGH.value,
                "deadline_days": 7,
                "expected_evidence": "Ata de constituição, atas de reuniões quinzenais",
                "success_indicator": "Comitê ativo com reuniões regulares"
            },
            {
                "title": "Estabelecer canal confidencial para relatos",
                "description": "Criar canal seguro para colaboradores reportarem problemas.",
                "action_type": ActionType.COMMUNICATION.value,
                "priority": ActionPriority.HIGH.value,
                "deadline_days": 15,
                "expected_evidence": "Comunicado do canal, política de uso",
                "success_indicator": "Canal implementado e comunicado"
            }
        ]
    }
    
    templates = actions_by_risk.get(risk_level, actions_by_risk["medium"])
    actions = []
    
    for template in templates:
        deadline = None
        if template.get("deadline_days"):
            from datetime import timedelta
            deadline = (datetime.now(timezone.utc) + timedelta(days=template["deadline_days"])).strftime("%Y-%m-%d")
        
        action = {
            "id": str(uuid.uuid4()),
            "tenant_id": tenant_id,
            "campaign_id": campaign_id,
            "title": template["title"],
            "description": template.get("description"),
            "action_type": template.get("action_type", ActionType.OTHER.value),
            "risk_level": risk_level,
            "department_id": department_id,
            "department_name": department_name,
            "deadline": deadline,
            "status": ActionStatus.PLANNED.value,
            "priority": template.get("priority", ActionPriority.MEDIUM.value),
            "expected_evidence": template.get("expected_evidence"),
            "success_indicator": template.get("success_indicator"),
            "checklist": [],
            "progress_percent": 0,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        actions.append(action)
    
    return actions

def get_action_status_label(status: str) -> str:
    """Get Portuguese label for action status"""
    labels = {
        ActionStatus.PLANNED.value: "Planejada",
        ActionStatus.IN_PROGRESS.value: "Em Execução",
        ActionStatus.COMPLETED.value: "Concluída",
        ActionStatus.VERIFIED.value: "Verificada",
        ActionStatus.CANCELLED.value: "Cancelada"
    }
    return labels.get(status, status)

def get_priority_label(priority: str) -> str:
    """Get Portuguese label for priority"""
    labels = {
        ActionPriority.LOW.value: "Baixa",
        ActionPriority.MEDIUM.value: "Média",
        ActionPriority.HIGH.value: "Alta",
        ActionPriority.CRITICAL.value: "Crítica"
    }
    return labels.get(priority, priority)

def get_action_type_label(action_type: str) -> str:
    """Get Portuguese label for action type"""
    labels = {
        ActionType.TRAINING.value: "Treinamento",
        ActionType.PROCESS_CHANGE.value: "Mudança de Processo",
        ActionType.COMMUNICATION.value: "Comunicação",
        ActionType.POLICY.value: "Política/Procedimento",
        ActionType.INFRASTRUCTURE.value: "Infraestrutura",
        ActionType.SUPPORT.value: "Apoio/Suporte",
        ActionType.MONITORING.value: "Monitoramento",
        ActionType.OTHER.value: "Outro"
    }
    return labels.get(action_type, action_type)
