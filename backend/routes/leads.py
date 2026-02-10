"""
Router de Leads - Gerenciamento de leads de empresas, contabilidades e representantes
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timezone
import uuid
import jwt

router = APIRouter(prefix="/leads", tags=["Leads"])
security = HTTPBearer()

# Database e dependências - injetadas via set_dependencies
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    """Injeta dependências do banco de dados e JWT"""
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current authenticated user from JWT token"""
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

class ContabilidadeParceiraLead(BaseModel):
    nome_escritorio: str
    responsavel: str
    email: EmailStr
    telefone: Optional[str] = None
    whatsapp: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    qtd_clientes: Optional[str] = None
    interesse: Optional[str] = None
    mensagem: Optional[str] = None
    origem: Optional[str] = None


class EmpresaLead(BaseModel):
    empresa: Optional[str] = None
    responsavel: str
    email: EmailStr
    telefone: Optional[str] = None
    whatsapp: Optional[str] = None
    cnpj: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    colaboradores: Optional[str] = None
    interesse: Optional[str] = None
    melhor_horario: Optional[str] = None
    mensagem: Optional[str] = None
    origem: Optional[str] = None
    utm_source: Optional[str] = None
    utm_campaign: Optional[str] = None
    utm_content: Optional[str] = None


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


# ============ CONTABILIDADE PARCEIRA ============

@router.post("/contabilidade-parceira")
async def create_contabilidade_parceira_lead(lead: ContabilidadeParceiraLead):
    """Cadastro de lead de contabilidade parceira - Kit do Parceiro"""
    existing = await db.leads_contabilidade.find_one({"email": lead.email})
    if existing:
        await db.leads_contabilidade.update_one(
            {"email": lead.email},
            {"$set": {
                **lead.model_dump(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        return {"message": "Lead atualizado", "status": "updated"}
    
    lead_dict = lead.model_dump()
    lead_dict["id"] = str(uuid.uuid4())
    lead_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    lead_dict["status"] = "novo"
    lead_dict["kit_enviado"] = False
    
    await db.leads_contabilidade.insert_one(lead_dict)
    
    return {"message": "Lead cadastrado com sucesso", "status": "created", "id": lead_dict["id"]}


@router.get("/contabilidade-parceira")
async def list_contabilidade_leads(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista todos os leads de contabilidades parceiras (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    leads = await db.leads_contabilidade.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return leads


@router.put("/contabilidade-parceira/{lead_id}/marcar-kit-enviado")
async def marcar_kit_enviado(lead_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Marca o kit como enviado para um lead (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    result = await db.leads_contabilidade.update_one(
        {"id": lead_id},
        {"$set": {"kit_enviado": True, "kit_enviado_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    
    return {"message": "Kit marcado como enviado"}


# ============ EMPRESA ============

@router.post("/empresa")
async def create_empresa_lead(lead: EmpresaLead):
    """Cadastro de lead de empresa interessada"""
    lead_dict = lead.model_dump()
    lead_dict["id"] = str(uuid.uuid4())
    lead_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    lead_dict["status"] = "novo"
    lead_dict["tipo"] = "empresa"
    
    await db.leads_empresa.insert_one(lead_dict)
    
    # TODO: Enviar email de confirmação via integração
    print(f"[MOCK EMAIL] Lead empresa cadastrado: {lead.email}")
    
    return {"message": "Lead cadastrado com sucesso", "id": lead_dict["id"]}


# ============ REPRESENTANTE ============

@router.post("/representante")
async def create_representante_lead(lead: RepresentanteLead):
    """Cadastro de lead de representante interessado"""
    lead_dict = lead.model_dump()
    lead_dict["id"] = str(uuid.uuid4())
    lead_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.leads_representante.insert_one(lead_dict)
    
    # TODO: Enviar email de contrato via integração
    print(f"[MOCK EMAIL] Lead representante cadastrado: {lead.email}")
    
    return {"message": "Cadastro de representante recebido", "id": lead_dict["id"]}


@router.get("/representante")
async def list_representante_leads(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista todos os leads de representantes (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    leads = await db.leads_representante.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return leads
