"""
Router de Entidades - CRUD de Representantes, Contabilidades e Empresas
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import jwt
import io
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch

router = APIRouter(tags=["Entidades"])
security = HTTPBearer()

db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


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


# ============ MODELS ============

class Representante(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: Optional[str] = Field(default_factory=lambda: str(uuid.uuid4()))
    name: Optional[str] = Field(default=None, alias="nome")
    nome: Optional[str] = None
    email: str
    phone: Optional[str] = Field(default=None, alias="telefone")
    telefone: Optional[str] = None
    city: Optional[str] = Field(default=None, alias="cidade")
    cidade: Optional[str] = None
    state: Optional[str] = Field(default=None, alias="estado")
    estado: Optional[str] = None
    commission_rate: float = Field(default=0.10, alias="comissao_percentual")
    comissao_percentual: Optional[float] = None
    ref_code: Optional[str] = Field(default=None, alias="codigo")
    codigo: Optional[str] = None
    status: Optional[str] = None
    ativo: Optional[bool] = None
    created_at: Optional[datetime] = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    @property
    def display_name(self):
        return self.name or self.nome or "Sem nome"


class Contabilidade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    cnpj: Optional[str] = None
    rep_id: Optional[str] = None
    status: str = "pre_lead"
    commission_rate: float = 0.15
    ref_code: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Empresa(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: Optional[str] = None
    razao_social: Optional[str] = None
    nome_fantasia: Optional[str] = None
    cnpj: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    cidade: Optional[str] = None
    state: Optional[str] = None
    num_colaboradores: int = 0
    cont_id: Optional[str] = None
    rep_id: Optional[str] = None
    tenant_id: Optional[str] = None
    is_active: bool = True
    has_telemedicina: bool = False
    created_at: Optional[datetime] = Field(default_factory=lambda: datetime.now(timezone.utc))


class Avaliacao(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    title: str
    status: str = "draft"
    score: Optional[float] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ REPRESENTANTES ============

@router.post("/representantes", response_model=Representante)
async def create_representante(rep: Representante, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Criar representante (Admin only)"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    rep_dict = rep.model_dump()
    rep_dict["created_at"] = rep_dict["created_at"].isoformat()
    await db.representantes.insert_one(rep_dict)
    return rep


@router.get("/representantes", response_model=List[Representante])
async def list_representantes(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Listar representantes"""
    await get_current_user(credentials)
    reps = await db.representantes.find({}, {"_id": 0}).to_list(1000)
    return reps


# ============ CONTABILIDADES ============

@router.post("/contabilidades", response_model=Contabilidade)
async def create_contabilidade(cont: Contabilidade, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Criar contabilidade"""
    await get_current_user(credentials)
    cont_dict = cont.model_dump()
    cont_dict["created_at"] = cont_dict["created_at"].isoformat()
    await db.contabilidades.insert_one(cont_dict)
    return cont


@router.get("/contabilidades")
async def list_contabilidades(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Listar contabilidades"""
    await get_current_user(credentials)
    conts = await db.contabilidades.find({}, {"_id": 0}).to_list(1000)
    # Normalize field names - backend uses 'name' but some data has 'nome'
    normalized = []
    for c in conts:
        if 'nome' in c and 'name' not in c:
            c['name'] = c.pop('nome')
        if 'telefone' in c and 'phone' not in c:
            c['phone'] = c.get('telefone')
        if 'cidade' in c and 'city' not in c:
            c['city'] = c.get('cidade')
        if 'uf' in c and 'state' not in c:
            c['state'] = c.get('uf')
        normalized.append(c)
    return normalized


@router.put("/contabilidades/{cont_id}", response_model=Contabilidade)
async def update_contabilidade(cont_id: str, updates: dict, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Atualizar contabilidade"""
    await get_current_user(credentials)
    await db.contabilidades.update_one({"id": cont_id}, {"$set": updates})
    cont = await db.contabilidades.find_one({"id": cont_id}, {"_id": 0})
    return Contabilidade(**cont)


# ============ EMPRESAS ============

@router.post("/empresas", response_model=Empresa)
async def create_empresa(empresa: Empresa, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Criar empresa"""
    await get_current_user(credentials)
    emp_dict = empresa.model_dump()
    emp_dict["created_at"] = emp_dict["created_at"].isoformat()
    await db.empresas.insert_one(emp_dict)
    return empresa


@router.get("/empresas")
async def list_empresas(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Listar empresas"""
    await get_current_user(credentials)
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(1000)
    return empresas


@router.get("/empresas/{empresa_id}")
async def get_empresa(empresa_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Buscar empresa por ID"""
    await get_current_user(credentials)
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa not found")
    return empresa


# ============ AVALIAÇÕES ============

@router.post("/avaliacoes", response_model=Avaliacao)
async def create_avaliacao(avaliacao: Avaliacao, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Criar avaliação"""
    await get_current_user(credentials)
    aval_dict = avaliacao.model_dump()
    aval_dict["created_at"] = aval_dict["created_at"].isoformat()
    await db.avaliacoes.insert_one(aval_dict)
    return avaliacao


@router.get("/avaliacoes/{empresa_id}", response_model=List[Avaliacao])
async def list_avaliacoes(empresa_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Listar avaliações de uma empresa"""
    await get_current_user(credentials)
    avaliacoes = await db.avaliacoes.find({"empresa_id": empresa_id}, {"_id": 0}).to_list(100)
    return avaliacoes


@router.get("/avaliacoes/{avaliacao_id}/pdf")
async def generate_pdf(avaliacao_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Gerar PDF da avaliação"""
    await get_current_user(credentials)
    
    avaliacao = await db.avaliacoes.find_one({"id": avaliacao_id}, {"_id": 0})
    if not avaliacao:
        raise HTTPException(status_code=404, detail="Avaliação not found")
    
    empresa = await db.empresas.find_one({"id": avaliacao["empresa_id"]}, {"_id": 0})
    
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    
    p.setFont("Helvetica-Bold", 18)
    p.drawString(1*inch, height - 1*inch, "CONTABILIDADE OFICIAL NR-1")
    
    p.setFont("Helvetica-Bold", 14)
    p.drawString(1*inch, height - 1.5*inch, "Relatório de Avaliação NR-1 Psicossocial")
    
    p.setFont("Helvetica", 12)
    p.drawString(1*inch, height - 2*inch, f"Empresa: {empresa.get('name', 'N/A') if empresa else 'N/A'}")
    p.drawString(1*inch, height - 2.3*inch, f"CNPJ: {empresa.get('cnpj', 'N/A') if empresa else 'N/A'}")
    p.drawString(1*inch, height - 2.6*inch, f"Avaliação: {avaliacao.get('title', 'N/A')}")
    p.drawString(1*inch, height - 2.9*inch, f"Status: {avaliacao.get('status', 'N/A')}")
    p.drawString(1*inch, height - 3.2*inch, f"Data: {avaliacao.get('created_at', 'N/A')[:10]}")
    
    p.setFont("Helvetica", 10)
    p.drawString(1*inch, 1*inch, "Documento gerado automaticamente pela plataforma CONTABILIDADE OFICIAL NR-1")
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    return StreamingResponse(
        buffer, 
        media_type="application/pdf", 
        headers={"Content-Disposition": f"attachment; filename=avaliacao_{avaliacao_id}.pdf"}
    )
