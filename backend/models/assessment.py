"""Assessment Models - NR-1 Evaluations"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone
import uuid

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
