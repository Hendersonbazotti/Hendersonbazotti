"""Training Models - Treinamento, Material, Progress"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone
import uuid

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

class Material(BaseModel):
    """Material da biblioteca (PDF, DOC, etc.)"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = None
    file_name: str
    file_type: str
    file_size: int
    category: str
    tags: List[str] = []
    is_active: bool = True
    download_count: int = 0
    uploaded_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TreinamentoProgress(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    user_id: Optional[str] = None
    treinamento_id: str
    completed: bool = False
    completed_at: Optional[datetime] = None

class TreinamentoCreate(BaseModel):
    title: str
    description: Optional[str] = None
    video_url: str
    tipo: str
    order: int = 1
    duration_minutes: Optional[int] = None
    is_active: Optional[bool] = True

class TreinamentoUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    video_url: Optional[str] = None
    tipo: Optional[str] = None
    order: Optional[int] = None
    duration_minutes: Optional[int] = None
    is_active: Optional[bool] = None
