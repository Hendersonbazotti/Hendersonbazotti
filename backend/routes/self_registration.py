"""
Router de Auto-Cadastro (Self-Registration) - Cadastro público de empresas
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import jwt
import bcrypt

router = APIRouter(prefix="/self-registration", tags=["Auto-Cadastro"])
security = HTTPBearer()

# Database e dependências
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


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

class SelfRegistrationCreate(BaseModel):
    # Dados da empresa
    razao_social: str
    nome_fantasia: Optional[str] = None
    cnpj: str
    email: EmailStr
    telefone: str
    cidade: str
    estado: str
    cep: Optional[str] = None
    endereco: Optional[str] = None
    employees_count: str
    
    # Dados do responsável
    responsavel_nome: str
    responsavel_email: EmailStr
    responsavel_telefone: str
    responsavel_cargo: Optional[str] = None
    
    # Plano escolhido
    plano: str
    valor_mensal: float
    valor_setup: Optional[float] = 0
    
    # Rastreamento
    utm_source: Optional[str] = None
    utm_medium: Optional[str] = None
    utm_campaign: Optional[str] = None
    indicador: Optional[str] = None
    rep_id: Optional[str] = None
    cont_id: Optional[str] = None


class SelfRegistrationWithContract(SelfRegistrationCreate):
    aceite_contrato: bool = True
    aceite_lgpd: bool = True
    senha: str


# ============ ENDPOINTS ============

@router.post("/create")
async def create_self_registration(data: SelfRegistrationCreate, background_tasks: BackgroundTasks):
    """Cadastro público de empresa - sem contrato ainda"""
    
    # Verificar CNPJ duplicado
    existing = await db.empresas.find_one({"cnpj": data.cnpj})
    if existing:
        raise HTTPException(status_code=400, detail="CNPJ já cadastrado")
    
    existing_reg = await db.self_registrations.find_one({"cnpj": data.cnpj, "status": {"$ne": "cancelled"}})
    if existing_reg:
        raise HTTPException(status_code=400, detail="Já existe um cadastro pendente para este CNPJ")
    
    registration_id = str(uuid.uuid4())
    tenant_id = str(uuid.uuid4())
    
    registration = {
        "id": registration_id,
        "tenant_id": tenant_id,
        
        # Dados empresa
        "razao_social": data.razao_social,
        "nome_fantasia": data.nome_fantasia or data.razao_social,
        "cnpj": data.cnpj,
        "email": data.email,
        "telefone": data.telefone,
        "cidade": data.cidade,
        "estado": data.estado,
        "cep": data.cep,
        "endereco": data.endereco,
        "employees_count": data.employees_count,
        
        # Responsável
        "responsavel_nome": data.responsavel_nome,
        "responsavel_email": data.responsavel_email,
        "responsavel_telefone": data.responsavel_telefone,
        "responsavel_cargo": data.responsavel_cargo,
        
        # Plano
        "plano": data.plano,
        "valor_mensal": data.valor_mensal,
        "valor_setup": data.valor_setup or 0,
        
        # Rastreamento
        "utm_source": data.utm_source,
        "utm_medium": data.utm_medium,
        "utm_campaign": data.utm_campaign,
        "indicador": data.indicador,
        "rep_id": data.rep_id,
        "cont_id": data.cont_id,
        
        # Status
        "status": "pending_payment",
        "contract_signed": False,
        "payment_confirmed": False,
        
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.self_registrations.insert_one(registration)
    
    print(f"[MOCK EMAIL] Nova solicitação de cadastro: {data.razao_social} ({data.cnpj})")
    
    return {
        "success": True,
        "registration_id": registration_id,
        "tenant_id": tenant_id,
        "message": "Cadastro recebido! Aguarde confirmação do pagamento."
    }


@router.post("/create-with-contract")
async def create_self_registration_with_contract(data: SelfRegistrationWithContract, background_tasks: BackgroundTasks):
    """Cadastro público de empresa com aceite de contrato e criação imediata"""
    
    if not data.aceite_contrato or not data.aceite_lgpd:
        raise HTTPException(status_code=400, detail="É necessário aceitar o contrato e os termos LGPD")
    
    if len(data.senha) < 6:
        raise HTTPException(status_code=400, detail="Senha deve ter no mínimo 6 caracteres")
    
    # Verificar CNPJ duplicado
    existing = await db.empresas.find_one({"cnpj": data.cnpj})
    if existing:
        raise HTTPException(status_code=400, detail="CNPJ já cadastrado")
    
    tenant_id = str(uuid.uuid4())
    user_id = str(uuid.uuid4())
    
    # Criar empresa
    empresa = {
        "id": tenant_id,
        "tenant_id": tenant_id,
        "name": data.nome_fantasia or data.razao_social,
        "razao_social": data.razao_social,
        "cnpj": data.cnpj,
        "email": data.email,
        "phone": data.telefone,
        "city": data.cidade,
        "state": data.estado,
        "cep": data.cep,
        "address": data.endereco,
        "employees_count": data.employees_count,
        
        # Rastreamento
        "utm_source": data.utm_source,
        "utm_medium": data.utm_medium,
        "utm_campaign": data.utm_campaign,
        "indicador": data.indicador,
        "rep_id": data.rep_id,
        "cont_id": data.cont_id,
        
        # Status
        "is_active": True,
        "is_trial": True,
        "trial_expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "contract_signed": True,
        "contract_signed_at": datetime.now(timezone.utc).isoformat(),
        "lgpd_accepted": True,
        "lgpd_accepted_at": datetime.now(timezone.utc).isoformat(),
        
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.empresas.insert_one(empresa)
    
    # Criar usuário RH
    user = {
        "id": user_id,
        "email": data.responsavel_email.lower(),
        "name": data.responsavel_nome,
        "password_hash": hash_password(data.senha),
        "role": "empresa",
        "empresa_id": tenant_id,
        "tenant_id": tenant_id,
        "phone": data.responsavel_telefone,
        "cargo": data.responsavel_cargo,
        "is_active": True,
        "is_trial": True,
        "trial_expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user)
    
    # Criar assinatura trial
    subscription = {
        "id": str(uuid.uuid4()),
        "empresa_id": tenant_id,
        "plan_name": data.plano,
        "amount": data.valor_mensal,
        "setup_fee": data.valor_setup,
        "status": "trial",
        "trial_days": 7,
        "trial_expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.subscriptions.insert_one(subscription)
    
    # Log do cadastro
    registration_log = {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "user_id": user_id,
        "type": "self_registration_with_contract",
        "data": {
            "plano": data.plano,
            "valor_mensal": data.valor_mensal,
            "utm_source": data.utm_source,
            "rep_id": data.rep_id,
            "cont_id": data.cont_id
        },
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.self_registrations.insert_one(registration_log)
    
    print(f"[MOCK EMAIL] Empresa criada com sucesso: {data.razao_social}")
    print(f"[MOCK EMAIL] Acesso: {data.responsavel_email}")
    
    # Gerar token de acesso
    token = jwt.encode(
        {"sub": user_id, "email": user["email"], "role": user["role"], "exp": datetime.now(timezone.utc) + timedelta(hours=24)},
        JWT_SECRET,
        algorithm=JWT_ALGORITHM
    )
    
    return {
        "success": True,
        "tenant_id": tenant_id,
        "user_id": user_id,
        "access_token": token,
        "message": "Empresa cadastrada com sucesso! Você tem 7 dias de teste grátis.",
        "trial_expires_at": empresa["trial_expires_at"]
    }


@router.get("/by-tenant/{tenant_id}")
async def get_registration_by_tenant(tenant_id: str):
    """Busca cadastro por tenant_id"""
    registration = await db.self_registrations.find_one({"tenant_id": tenant_id}, {"_id": 0})
    if not registration:
        empresa = await db.empresas.find_one({"tenant_id": tenant_id}, {"_id": 0})
        if empresa:
            return {"found_in": "empresas", "data": empresa}
        raise HTTPException(status_code=404, detail="Cadastro não encontrado")
    
    return {"found_in": "self_registrations", "data": registration}
