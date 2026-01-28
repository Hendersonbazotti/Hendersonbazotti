"""
CRM models for NR-1 Platform
Leads, Tasks, Follow-ups
"""
from pydantic import BaseModel, EmailStr
from typing import Optional


class CRMLeadUpdate(BaseModel):
    """Model for updating CRM lead"""
    stage: Optional[str] = None
    responsavel_id: Optional[str] = None
    notas: Optional[str] = None
    temperatura: Optional[str] = None
    valor_estimado: Optional[float] = None
    motivo_perda: Optional[str] = None


class CRMTaskCreate(BaseModel):
    """Model for creating task"""
    lead_id: str
    lead_type: str
    title: str
    description: Optional[str] = None
    due_date: str
    due_time: Optional[str] = "09:00"
    priority: Optional[str] = "media"
    task_type: Optional[str] = "follow_up"


class CRMTaskUpdate(BaseModel):
    """Model for updating task"""
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[str] = None
    due_time: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    completed_at: Optional[str] = None
    notes: Optional[str] = None


class FollowUpEmail(BaseModel):
    """Model for sending follow-up email"""
    lead_id: str
    lead_type: str
    subject: Optional[str] = None
    message: Optional[str] = None
    schedule_task: bool = True
    task_days: int = 3


# Lead models for public registration
class ContabilidadeParceiraLead(BaseModel):
    nome_contabilidade: str
    cnpj: str
    cidade: str
    uf: str
    responsavel: str
    email: EmailStr
    whatsapp: str
    aceite_comunicacoes: bool = False


class EmpresaLead(BaseModel):
    empresa: str
    responsavel: str
    email: EmailStr
    telefone: Optional[str] = None
    whatsapp: Optional[str] = None
    cnpj: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    colaboradores: Optional[str] = None
    interesse: Optional[str] = None
    mensagem: Optional[str] = None
    origem: Optional[str] = None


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
