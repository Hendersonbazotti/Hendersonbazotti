"""
Módulo Telepsicologia - Setores Alto Risco NR-1
Protocolo: Setor Alto Risco → Triagem + Telepsicologia
"""
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from enum import Enum
import uuid

# ============== ENUMS ==============

class RiskLevel(str, Enum):
    BAIXO = "baixo"
    MODERADO = "moderado"
    ALTO = "alto"
    CRITICO = "critico"

class ConvocationStatus(str, Enum):
    PENDING = "pending"           # Aguardando envio
    SENT = "sent"                 # Mensagem enviada
    WANTS_SCHEDULING = "wants_scheduling"  # Colaborador quer agendamento
    SCHEDULED = "scheduled"       # Consulta agendada
    COMPLETED = "completed"       # Consulta realizada
    DECLINED = "declined"         # Colaborador recusou

class PreventivePlanStatus(str, Enum):
    OPEN = "open"                 # Plano aberto
    IN_PROGRESS = "in_progress"   # Em acompanhamento
    COMPLETED = "completed"       # Concluído
    ARCHIVED = "archived"         # Arquivado

# ============== MODELS ==============

class TelePsicoConfig(BaseModel):
    """Configuração de telepsicologia por empresa"""
    enabled: bool = False
    consultations_per_month: int = 2
    scheduling_window_days: int = 30
    auto_detect_high_risk: bool = True
    risk_threshold: RiskLevel = RiskLevel.ALTO
    default_message: str = """Olá,

Seu setor foi identificado com sinais de risco psicossocial elevado na última avaliação NR-1. 

Como medida preventiva, a empresa disponibiliza consultas com psicólogo via telemedicina. Este é um procedimento normal e NÃO OBRIGATÓRIO, oferecido como benefício para cuidar da sua saúde mental.

Se desejar agendar uma consulta, por favor entre em contato com o RH ou responda a esta mensagem.

Atenciosamente,
Equipe de Saúde e Segurança"""

class HighRiskSector(BaseModel):
    """Setor identificado com alto risco"""
    sector_id: str
    sector_name: str
    round_id: str
    round_name: str
    risk_level: RiskLevel
    risk_score: float
    employee_count: int
    detected_at: datetime
    factors: List[str] = []  # Fatores de risco identificados

class ColaboradorConvocation(BaseModel):
    """Convocação de colaborador para telepsicologia"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    colaborador_id: str
    colaborador_name: str
    colaborador_email: str
    sector_id: str
    sector_name: str
    round_id: str
    status: ConvocationStatus = ConvocationStatus.PENDING
    message_sent_at: Optional[datetime] = None
    wants_scheduling: Optional[bool] = None
    scheduling_notes: Optional[str] = None  # Notas do RH
    consultation_date: Optional[datetime] = None
    consultation_link: Optional[str] = None
    consultation_completed_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None

class PreventivePlan(BaseModel):
    """Plano preventivo do setor"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    sector_id: str
    sector_name: str
    round_id: str
    round_name: str
    status: PreventivePlanStatus = PreventivePlanStatus.OPEN
    risk_level: RiskLevel
    risk_score: float
    employee_count: int
    convocations_sent: int = 0
    convocations_scheduled: int = 0
    convocations_completed: int = 0
    checklist: List[Dict] = []  # Checklist operacional
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class ConvocationCreate(BaseModel):
    """Criar convocação"""
    colaborador_id: str
    colaborador_name: str
    colaborador_email: str
    sector_id: str
    sector_name: str
    round_id: str
    custom_message: Optional[str] = None

class ConvocationUpdate(BaseModel):
    """Atualizar convocação"""
    status: Optional[ConvocationStatus] = None
    wants_scheduling: Optional[bool] = None
    scheduling_notes: Optional[str] = None
    consultation_date: Optional[datetime] = None
    consultation_link: Optional[str] = None

class MonthlyReport(BaseModel):
    """Relatório mensal de telepsicologia"""
    tenant_id: str
    month: int
    year: int
    total_convocations: int
    total_scheduled: int
    total_completed: int
    total_declined: int
    by_sector: List[Dict]
    generated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ============== LABELS ==============

RISK_LEVEL_LABELS = {
    RiskLevel.BAIXO: "Baixo",
    RiskLevel.MODERADO: "Moderado",
    RiskLevel.ALTO: "Alto",
    RiskLevel.CRITICO: "Crítico",
}

CONVOCATION_STATUS_LABELS = {
    ConvocationStatus.PENDING: "Aguardando Envio",
    ConvocationStatus.SENT: "Mensagem Enviada",
    ConvocationStatus.WANTS_SCHEDULING: "Quer Agendamento",
    ConvocationStatus.SCHEDULED: "Agendada",
    ConvocationStatus.COMPLETED: "Realizada",
    ConvocationStatus.DECLINED: "Recusou",
}

PREVENTIVE_STATUS_LABELS = {
    PreventivePlanStatus.OPEN: "Aberto",
    PreventivePlanStatus.IN_PROGRESS: "Em Acompanhamento",
    PreventivePlanStatus.COMPLETED: "Concluído",
    PreventivePlanStatus.ARCHIVED: "Arquivado",
}

# ============== DEFAULT CHECKLIST ==============

DEFAULT_PREVENTIVE_CHECKLIST = [
    {
        "id": "room",
        "title": "Reservar sala/ambiente privativo para teleconsulta",
        "description": "Definir local com privacidade para colaborador realizar a consulta",
        "completed": False,
        "completed_at": None,
        "completed_by": None,
        "evidence_url": None
    },
    {
        "id": "policy",
        "title": "Definir horário e política de uso",
        "description": "Estabelecer regras de uso do espaço sem exposição do colaborador",
        "completed": False,
        "completed_at": None,
        "completed_by": None,
        "evidence_url": None
    },
    {
        "id": "orientation",
        "title": "Orientar colaboradores sobre privacidade",
        "description": "Informar que podem usar próprio celular com fones",
        "completed": False,
        "completed_at": None,
        "completed_by": None,
        "evidence_url": None
    },
    {
        "id": "communication",
        "title": "Fixar comunicado interno",
        "description": "Divulgar internamente sobre o benefício de forma não invasiva",
        "completed": False,
        "completed_at": None,
        "completed_by": None,
        "evidence_url": None
    }
]

# ============== HELPER FUNCTIONS ==============

def get_risk_color(level: RiskLevel) -> str:
    """Get color class for risk level"""
    colors = {
        RiskLevel.BAIXO: "green",
        RiskLevel.MODERADO: "yellow",
        RiskLevel.ALTO: "orange",
        RiskLevel.CRITICO: "red",
    }
    return colors.get(level, "gray")

def calculate_risk_level(score: float) -> RiskLevel:
    """Calculate risk level from score"""
    if score >= 80:
        return RiskLevel.CRITICO
    elif score >= 60:
        return RiskLevel.ALTO
    elif score >= 40:
        return RiskLevel.MODERADO
    else:
        return RiskLevel.BAIXO
