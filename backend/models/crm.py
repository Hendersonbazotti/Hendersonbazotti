"""CRM Models - Leads, Tasks, Contacts"""

from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime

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
    telefone: str
    qtd_empresas: str
    interesse_principal: str
    como_conheceu: str

class CRMLeadUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
    next_contact_date: Optional[datetime] = None
    assigned_to: Optional[str] = None
    priority: Optional[str] = None
    tags: Optional[List[str]] = None

class CRMTaskCreate(BaseModel):
    lead_id: str
    title: str
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    priority: str = "normal"
    assigned_to: Optional[str] = None

class CRMTaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    completed_at: Optional[datetime] = None
