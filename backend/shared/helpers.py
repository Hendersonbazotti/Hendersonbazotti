"""
Shared Helpers - Funções utilitárias compartilhadas entre routers
Centralização de funções comuns para evitar duplicação de código
"""

import bcrypt
import jwt
import secrets
import string
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any
from fastapi import HTTPException
import uuid

# ============ PASSWORD HELPERS ============

def hash_password(password: str) -> str:
    """Hash a password using bcrypt"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against a hash"""
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))


def generate_temp_password(length: int = 10) -> str:
    """Generate a random temporary password"""
    alphabet = string.ascii_letters + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(length))


# ============ TOKEN HELPERS ============

def create_access_token(data: dict, jwt_secret: str, expires_delta: timedelta = None) -> str:
    """Create a JWT access token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(hours=24)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, jwt_secret, algorithm="HS256")
    return encoded_jwt


def decode_token(token: str, jwt_secret: str) -> Optional[dict]:
    """Decode a JWT token and return payload"""
    try:
        payload = jwt.decode(token, jwt_secret, algorithms=["HS256"])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ============ BILLING HELPERS ============

def calculate_next_due_date(start_date: datetime, due_day: int) -> datetime:
    """Calcula próxima data de vencimento"""
    now = datetime.now(timezone.utc)
    next_month = now.replace(day=1) + timedelta(days=32)
    next_month = next_month.replace(day=1)
    
    try:
        due_date = next_month.replace(day=due_day)
    except ValueError:
        due_date = next_month.replace(day=28)
    
    return due_date


async def create_billing_event(db, company_id: str, event_type: str, message: str, user_id: Optional[str] = None):
    """Cria log de evento de cobrança"""
    event = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "type": event_type,
        "message": message,
        "created_by_user_id": user_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.billing_events.insert_one(event)
    return event


# ============ CLASSIFICATION HELPERS ============

def calcular_classificacao(pontuacao: int) -> str:
    """Calcula classificação de risco NR-1 baseado na pontuação"""
    if pontuacao <= 20:
        return "baixo"
    elif pontuacao <= 40:
        return "medio"
    elif pontuacao <= 60:
        return "alto"
    else:
        return "critico"


def gerar_plano_acao(classificacao: str) -> str:
    """Gera plano de ação baseado na classificação"""
    planos = {
        "baixo": "Manter práticas atuais e realizar avaliações periódicas semestrais.",
        "medio": "Implementar programa de bem-estar, treinar lideranças e revisar políticas de carga horária.",
        "alto": "Ação imediata: Criar comitê de saúde mental, contratar apoio psicológico, revisar processos críticos.",
        "critico": "URGENTE: Intervenção especializada necessária. Contratar consultoria de saúde ocupacional, afastar casos críticos, implementar programa emergencial."
    }
    return planos.get(classificacao, "Classificação inválida")


# ============ COUPON HELPERS ============

def generate_coupon_code(length: int = 8) -> str:
    """Gera código único de cupom"""
    chars = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(chars) for _ in range(length))


# ============ DATE/TIME HELPERS ============

def get_month_range(year: int, month: int) -> tuple:
    """Retorna início e fim de um mês"""
    inicio = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        fim = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        fim = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    return inicio, fim


def format_currency_brl(value: float) -> str:
    """Formata valor em moeda brasileira"""
    return f"R$ {value:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


# ============ OWNERSHIP HELPERS ============

OWNERSHIP_STATUS = {
    "pending": "Pendente - aguardando primeira conversão",
    "active": "Ativo - dentro do período de 30 dias",
    "expired": "Expirado - período de 30 dias encerrado sem conversão",
    "converted": "Convertido - empresa pagou, comissão gerada"
}


def calculate_ownership_status(ownership_status: str, expires_at: str) -> dict:
    """Calcula status de exibição do ownership"""
    now = datetime.now(timezone.utc)
    
    if ownership_status == "active" and expires_at:
        expires_dt = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
        if now > expires_dt:
            return {"display_status": "expired", "days_remaining": 0}
        else:
            days = max(0, (expires_dt - now).days)
            return {"display_status": "active", "days_remaining": days}
    elif ownership_status == "converted":
        return {"display_status": "converted", "days_remaining": None}
    else:
        return {"display_status": ownership_status, "days_remaining": None}


# ============ AUDIT HELPERS ============

def create_audit_log(
    tenant_id: str,
    user_id: str,
    user_email: str,
    action_type: str,
    entity: str,
    entity_id: str,
    metadata: dict = None
) -> dict:
    """Cria entrada de log de auditoria"""
    return {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "user_id": user_id,
        "user_email": user_email,
        "action_type": action_type,
        "entity": entity,
        "entity_id": entity_id,
        "metadata": metadata or {},
        "created_at": datetime.now(timezone.utc).isoformat()
    }


# ============ VALIDATION HELPERS ============

def validate_cpf(cpf: str) -> bool:
    """Valida CPF brasileiro"""
    cpf = ''.join(filter(str.isdigit, cpf))
    if len(cpf) != 11:
        return False
    if cpf == cpf[0] * 11:
        return False
    
    # Primeiro dígito
    soma = sum(int(cpf[i]) * (10 - i) for i in range(9))
    resto = (soma * 10) % 11
    if resto == 10:
        resto = 0
    if resto != int(cpf[9]):
        return False
    
    # Segundo dígito
    soma = sum(int(cpf[i]) * (11 - i) for i in range(10))
    resto = (soma * 10) % 11
    if resto == 10:
        resto = 0
    if resto != int(cpf[10]):
        return False
    
    return True


def validate_cnpj(cnpj: str) -> bool:
    """Valida CNPJ brasileiro"""
    cnpj = ''.join(filter(str.isdigit, cnpj))
    if len(cnpj) != 14:
        return False
    if cnpj == cnpj[0] * 14:
        return False
    
    # Validação dos dígitos verificadores
    def calc_digit(cnpj, weights):
        soma = sum(int(cnpj[i]) * weights[i] for i in range(len(weights)))
        resto = soma % 11
        return 0 if resto < 2 else 11 - resto
    
    weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    
    if calc_digit(cnpj, weights1) != int(cnpj[12]):
        return False
    if calc_digit(cnpj, weights2) != int(cnpj[13]):
        return False
    
    return True


def format_cpf(cpf: str) -> str:
    """Formata CPF: 000.000.000-00"""
    cpf = ''.join(filter(str.isdigit, cpf))
    if len(cpf) == 11:
        return f"{cpf[:3]}.{cpf[3:6]}.{cpf[6:9]}-{cpf[9:]}"
    return cpf


def format_cnpj(cnpj: str) -> str:
    """Formata CNPJ: 00.000.000/0000-00"""
    cnpj = ''.join(filter(str.isdigit, cnpj))
    if len(cnpj) == 14:
        return f"{cnpj[:2]}.{cnpj[2:5]}.{cnpj[5:8]}/{cnpj[8:12]}-{cnpj[12:]}"
    return cnpj


# ============ UNIQUENESS VALIDATION HELPERS ============

def normalize_cpf_cnpj(value: str) -> str:
    """Remove caracteres especiais do CPF/CNPJ"""
    return ''.join(filter(str.isdigit, value))


async def check_unique_email(db, email: str, exclude_collections: list = None) -> dict:
    """
    Verifica se email já existe em qualquer coleção de usuários/entidades.
    Retorna: {"exists": bool, "collection": str ou None, "entity_type": str ou None}
    """
    email_lower = email.lower()
    exclude = exclude_collections or []
    
    # Coleções para verificar (pares: collection_name, entity_type)
    collections_to_check = [
        ("users", "Usuário", "email"),
        ("empresas_parceiras", "Empresa Parceira", "email"),
        ("representantes", "Representante", "email"),
        ("contabilidades", "Contabilidade", "email"),
    ]
    
    for collection, entity_type, field in collections_to_check:
        if collection in exclude:
            continue
        
        existing = await db[collection].find_one({field: {"$regex": f"^{email_lower}$", "$options": "i"}})
        if existing:
            return {"exists": True, "collection": collection, "entity_type": entity_type}
    
    return {"exists": False, "collection": None, "entity_type": None}


async def check_unique_cpf(db, cpf: str, exclude_collections: list = None) -> dict:
    """
    Verifica se CPF já existe em qualquer coleção.
    """
    cpf_normalized = normalize_cpf_cnpj(cpf)
    exclude = exclude_collections or []
    
    collections_to_check = [
        ("users", "Usuário", "cpf"),
        ("representantes", "Representante", "cpf"),
    ]
    
    for collection, entity_type, field in collections_to_check:
        if collection in exclude:
            continue
        
        # Verifica com e sem formatação
        existing = await db[collection].find_one({
            "$or": [
                {field: cpf},
                {field: cpf_normalized},
                {field: {"$regex": f"^{cpf_normalized}$"}}
            ]
        })
        if existing:
            return {"exists": True, "collection": collection, "entity_type": entity_type}
    
    return {"exists": False, "collection": None, "entity_type": None}


async def check_unique_cnpj(db, cnpj: str, exclude_collections: list = None) -> dict:
    """
    Verifica se CNPJ já existe em qualquer coleção.
    """
    cnpj_normalized = normalize_cpf_cnpj(cnpj)
    exclude = exclude_collections or []
    
    collections_to_check = [
        ("empresas", "Empresa", "cnpj"),
        ("empresas_parceiras", "Empresa Parceira", "cnpj"),
        ("contabilidades", "Contabilidade", "cnpj"),
    ]
    
    for collection, entity_type, field in collections_to_check:
        if collection in exclude:
            continue
        
        # Verifica com e sem formatação
        existing = await db[collection].find_one({
            "$or": [
                {field: cnpj},
                {field: cnpj_normalized},
                {field: {"$regex": f"^{cnpj_normalized}$"}}
            ]
        })
        if existing:
            return {"exists": True, "collection": collection, "entity_type": entity_type}
    
    return {"exists": False, "collection": None, "entity_type": None}


async def validate_unique_registration(
    db, 
    email: str = None, 
    cpf: str = None, 
    cnpj: str = None,
    exclude_collections: list = None
) -> dict:
    """
    Valida unicidade de Email, CPF e CNPJ em todas as coleções.
    Retorna: {"valid": bool, "error": str ou None, "field": str ou None}
    """
    errors = []
    
    if email:
        email_check = await check_unique_email(db, email, exclude_collections)
        if email_check["exists"]:
            errors.append({
                "field": "email",
                "message": f"Este email já está cadastrado como {email_check['entity_type']}."
            })
    
    if cpf:
        cpf_check = await check_unique_cpf(db, cpf, exclude_collections)
        if cpf_check["exists"]:
            errors.append({
                "field": "cpf",
                "message": f"Este CPF já está cadastrado como {cpf_check['entity_type']}."
            })
    
    if cnpj:
        cnpj_check = await check_unique_cnpj(db, cnpj, exclude_collections)
        if cnpj_check["exists"]:
            errors.append({
                "field": "cnpj",
                "message": f"Este CNPJ já está cadastrado como {cnpj_check['entity_type']}."
            })
    
    if errors:
        return {
            "valid": False,
            "errors": errors,
            "error_message": " | ".join([e["message"] for e in errors])
        }
    
    return {"valid": True, "errors": [], "error_message": None}
