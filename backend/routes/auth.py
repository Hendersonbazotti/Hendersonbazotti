"""
Router de Autenticação Completo - Login, Registro, Recuperação de Senha, Convites
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import bcrypt
import jwt
import random
import string
import os

# Rate Limiting
from utils.rate_limiter import get_rate_limiter

# Configuração de Rate Limiting
RATE_LIMIT_IP_MAX = 5        # Máximo de falhas por IP
RATE_LIMIT_IP_WINDOW = 60    # Janela de 1 minuto para IP
RATE_LIMIT_EMAIL_MAX = 10    # Máximo de falhas por email
RATE_LIMIT_EMAIL_WINDOW = 600  # Janela de 10 minutos para email

router = APIRouter(tags=["Autenticação"])
security = HTTPBearer()

# Database e dependências - injetadas via set_dependencies
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours


def set_dependencies(database, jwt_secret):
    """Injeta dependências do banco de dados e JWT"""
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


# ============ HELPERS ============

# Lista de tokens invalidados (em produção, usar Redis ou banco de dados)
invalidated_tokens = set()


def hash_password(password: str) -> str:
    """Hash password using bcrypt"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against hash"""
    if not hashed_password:
        return False
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception:
        return False


def generate_temp_password(length: int = 10) -> str:
    """Generate a temporary password with 1 uppercase, 1 lowercase, and 4+ numbers"""
    uppercase = random.choice(string.ascii_uppercase)
    lowercase = random.choice(string.ascii_lowercase)
    numbers = ''.join(random.choices(string.digits, k=4))
    remaining = ''.join(random.choices(string.ascii_letters + string.digits, k=length-6))
    password = list(uppercase + lowercase + numbers + remaining)
    random.shuffle(password)
    return ''.join(password)


def create_access_token(data: dict) -> str:
    """Create JWT access token"""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current authenticated user from JWT token"""
    try:
        token = credentials.credentials
        
        # Verificar se token foi invalidado via logout
        if token in invalidated_tokens:
            raise HTTPException(status_code=401, detail="Sessão encerrada. Faça login novamente.")
        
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
    except Exception as e:
        if "Sessão encerrada" in str(e):
            raise e
        raise HTTPException(status_code=401, detail="Invalid token")


# ============ MODELS ============

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "empresa"
    empresa_id: Optional[str] = None
    tenant_id: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str
    panel: Optional[str] = None


class User(BaseModel):
    id: str = None
    email: str
    name: str
    role: str
    empresa_id: Optional[str] = None
    tenant_id: Optional[str] = None
    is_active: Optional[bool] = True
    is_trial: Optional[bool] = False
    is_demo: Optional[bool] = False
    trial_days_left: Optional[int] = None
    trial_expires_at: Optional[str] = None
    allowed_panel: Optional[str] = None
    created_at: Optional[str] = None
    phone: Optional[str] = None
    created_by: Optional[str] = None
    must_change_password: Optional[bool] = False

    def __init__(self, **data):
        if 'id' not in data or data['id'] is None:
            data['id'] = str(uuid.uuid4())
        # Convert datetime to string for created_at
        if 'created_at' in data and data['created_at'] is not None:
            if isinstance(data['created_at'], datetime):
                data['created_at'] = data['created_at'].isoformat()
        super().__init__(**data)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: User


class CompanyUserInvite(BaseModel):
    email: EmailStr
    name: str
    role: str
    phone: Optional[str] = None


class AcceptInvite(BaseModel):
    token: str
    password: str


class ForgotPasswordInit(BaseModel):
    email: str


class ForgotPasswordVerifyPhone(BaseModel):
    email: str
    phone_last_4: str


class ForgotPasswordVerifyCode(BaseModel):
    email: str
    reset_token: str
    code: str


class ForgotPasswordResend(BaseModel):
    email: str
    reset_token: str


class ForgotPasswordSendLink(BaseModel):
    email: str
    reset_token: str


class SimplePasswordResetRequest(BaseModel):
    email: str


class SimplePasswordReset(BaseModel):
    token: str
    new_password: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


# ============ AUTH ENDPOINTS ============

@router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserRegister, background_tasks: BackgroundTasks):
    """Registro de novo usuário"""
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user_data.model_dump(exclude={"password"})
    user_dict["id"] = str(uuid.uuid4())
    user_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    user_dict["password_hash"] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    user = User(**{k: v for k, v in user_dict.items() if k != "password_hash"})
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    # TAREFA 16: Enviar email de boas-vindas com kit de marketing
    if user.role in ["contabilidade", "representante", "empresa"]:
        # Import here to avoid circular imports
        try:
            from email_module import send_welcome_kit_email
            background_tasks.add_task(
                send_welcome_kit_email,
                db,
                user.email,
                user.name,
                user.role
            )
        except ImportError:
            pass
    
    return TokenResponse(access_token=token, token_type="bearer", user=user)


def get_client_ip(request: Request) -> str:
    """Extrai o IP real do cliente, considerando proxies"""
    # Verificar headers de proxy reverso
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip
    
    # Fallback para IP direto
    return request.client.host if request.client else "unknown"


@router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin, request: Request):
    """Login de usuário com rate limiting"""
    
    # ========== RATE LIMITING ==========
    rate_limiter = get_rate_limiter()
    client_ip = get_client_ip(request)
    email_key = f"email:{credentials.email.lower()}"
    ip_key = f"ip:{client_ip}"
    
    # Verificar limite por IP (5 falhas/minuto)
    ip_allowed, ip_retry = rate_limiter.check_rate_limit(
        key=ip_key,
        max_attempts=RATE_LIMIT_IP_MAX,
        window_seconds=RATE_LIMIT_IP_WINDOW
    )
    
    if not ip_allowed:
        return JSONResponse(
            status_code=429,
            content={
                "detail": f"Muitas tentativas deste IP. Aguarde {ip_retry // 60} minuto(s) e tente novamente.",
                "retry_after": ip_retry
            },
            headers={"Retry-After": str(ip_retry)}
        )
    
    # Verificar limite por email (10 falhas/10 minutos)
    email_allowed, email_retry = rate_limiter.check_rate_limit(
        key=email_key,
        max_attempts=RATE_LIMIT_EMAIL_MAX,
        window_seconds=RATE_LIMIT_EMAIL_WINDOW
    )
    
    if not email_allowed:
        return JSONResponse(
            status_code=429,
            content={
                "detail": f"Muitas tentativas para este email. Aguarde {email_retry // 60} minuto(s) e tente novamente.",
                "retry_after": email_retry
            },
            headers={"Retry-After": str(email_retry)}
        )
    # ========== FIM RATE LIMITING ==========
    
    user_doc = await db.users.find_one({"email": credentials.email.lower()}, {"_id": 0})
    
    # Se não encontrar em users, verificar se é um viewer_user
    is_viewer_user = False
    if not user_doc:
        viewer_user = await db.viewer_users.find_one({
            "email": credentials.email.lower(),
            "active": True
        }, {"_id": 0})
        
        if viewer_user:
            # Verificar se a senha foi criada para esse viewer user
            viewer_user_auth = await db.viewer_users_auth.find_one({
                "viewer_user_id": viewer_user.get("id")
            }, {"_id": 0})
            
            if viewer_user_auth and verify_password(credentials.password, viewer_user_auth.get("password_hash", "")):
                is_viewer_user = True
                # Criar user_doc baseado no viewer_user para o resto do fluxo
                user_doc = {
                    "id": viewer_user.get("id"),
                    "email": viewer_user.get("email"),
                    "name": viewer_user.get("name"),
                    "role": "viewer",
                    "allowed_panel": "empresa",
                    "empresa_id": viewer_user.get("tenant_id"),
                    "tenant_id": viewer_user.get("tenant_id"),
                    "can_sign": viewer_user.get("can_sign", False),
                    "is_viewer_user": True,
                    "viewer_role": viewer_user.get("role", "viewer")
                }
            else:
                # Registrar tentativa falha
                rate_limiter.record_attempt(ip_key, success=False)
                rate_limiter.record_attempt(email_key, success=False)
                raise HTTPException(status_code=401, detail="Credenciais inválidas")
        else:
            # Registrar tentativa falha
            rate_limiter.record_attempt(ip_key, success=False)
            rate_limiter.record_attempt(email_key, success=False)
            raise HTTPException(status_code=401, detail="Credenciais inválidas")
    elif not verify_password(credentials.password, user_doc.get("password_hash") or user_doc.get("password")):
        # Registrar tentativa falha
        rate_limiter.record_attempt(ip_key, success=False)
        rate_limiter.record_attempt(email_key, success=False)
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    
    # Check if user is active
    if user_doc.get("is_active") == False:
        raise HTTPException(status_code=401, detail="Conta desativada. Contate o administrador.")
    
    # RBAC: Validate panel access if panel is specified
    if credentials.panel:
        user_role = user_doc.get("role", "").lower()
        allowed_panel = user_doc.get("allowed_panel", "")
        
        panel_role_mapping = {
            "empresa": ["empresa", "rh", "admin_empresa", "colaborador", "empresa_empresa", "admin", "gestor", "ouvidor"],
            "empresa_parceira": ["empresa_parceira"],
            "parceiro": ["contabilidade", "parceiro"],
            "representante": ["representante"],
            "ouvidoria": ["ouvidoria", "ouvidor"],
            "advogado": ["advogado"],
            "admin": ["admin", "superadmin", "super_admin"]
        }
        
        # SEGURANÇA: Usuários com empresa_id NÃO podem acessar o painel admin geral
        if credentials.panel == "admin":
            user_empresa_id = user_doc.get("empresa_id")
            if user_empresa_id:
                raise HTTPException(
                    status_code=403, 
                    detail="Acesso negado. Usuários de empresas não podem acessar o painel administrativo geral. Use o Painel Empresa."
                )
        
        if allowed_panel and allowed_panel != credentials.panel:
            panel_names = {
                "empresa": "Painel Empresa",
                "empresa_parceira": "Painel Empresa Parceira",
                "parceiro": "Painel Contabilidade",
                "representante": "Painel Representante",
                "ouvidoria": "Painel Ouvidoria",
                "advogado": "Painel Advogado",
                "admin": "Painel NR-1 SOCIAL"
            }
            raise HTTPException(
                status_code=403, 
                detail=f"Usuário não tem permissão para {panel_names.get(credentials.panel, 'este painel')}. Tente {panel_names.get(allowed_panel, 'outro painel')}."
            )
        
        if not allowed_panel:
            allowed_roles = panel_role_mapping.get(credentials.panel, [])
            if user_role not in allowed_roles:
                raise HTTPException(
                    status_code=403, 
                    detail=f"Usuário com role '{user_role}' não pode acessar este painel"
                )
    
    # Calculate trial days left
    trial_days_left = None
    is_trial = user_doc.get("is_trial", False)
    trial_expires_at = user_doc.get("trial_expires_at")
    
    if is_trial and trial_expires_at:
        if isinstance(trial_expires_at, str):
            trial_expires_at = datetime.fromisoformat(trial_expires_at.replace('Z', '+00:00'))
        elif isinstance(trial_expires_at, datetime) and trial_expires_at.tzinfo is None:
            trial_expires_at = trial_expires_at.replace(tzinfo=timezone.utc)
        
        now = datetime.now(timezone.utc)
        if trial_expires_at > now:
            trial_days_left = (trial_expires_at - now).days
        else:
            trial_days_left = 0
            await db.users.update_one(
                {"id": user_doc["id"]},
                {"$set": {"is_trial": False, "is_blocked": True}}
            )
    
    user_data = {k: v for k, v in user_doc.items() if k not in ["password_hash", "password"]}
    user_data["trial_days_left"] = trial_days_left
    user_data["is_trial"] = is_trial
    user_data["trial_expires_at"] = trial_expires_at.isoformat() if isinstance(trial_expires_at, datetime) else trial_expires_at
    
    user = User(**user_data)
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    # Login bem-sucedido - resetar contadores de rate limiting
    rate_limiter.reset(ip_key)
    rate_limiter.reset(email_key)
    
    return TokenResponse(access_token=token, token_type="bearer", user=user)


@router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    """Obter dados do usuário autenticado"""
    trial_days_left = None
    is_trial = current_user.get("is_trial", False)
    trial_expires_at = current_user.get("trial_expires_at")
    
    if is_trial and trial_expires_at:
        if isinstance(trial_expires_at, str):
            trial_expires_at = datetime.fromisoformat(trial_expires_at.replace('Z', '+00:00'))
        elif isinstance(trial_expires_at, datetime) and trial_expires_at.tzinfo is None:
            trial_expires_at = trial_expires_at.replace(tzinfo=timezone.utc)
        
        now = datetime.now(timezone.utc)
        if trial_expires_at > now:
            trial_days_left = (trial_expires_at - now).days
        else:
            trial_days_left = 0
    
    user_data = {**current_user}
    user_data["trial_days_left"] = trial_days_left
    
    return User(**user_data)


# ============ TROCAR SENHA ============

@router.post("/auth/change-password")
async def change_password(data: ChangePasswordRequest, current_user: dict = Depends(get_current_user)):
    """Troca de senha (obrigatória ou voluntária)"""
    
    # Verificar senha atual
    user_doc = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    if not user_doc:
        # Pode ser colaborador
        user_doc = await db.colaboradores.find_one({"id": current_user["id"]}, {"_id": 0})
    
    if not user_doc:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    if not verify_password(data.current_password, user_doc.get("password_hash", "")):
        raise HTTPException(status_code=400, detail="Senha atual incorreta")
    
    # Validar nova senha
    if len(data.new_password) < 8:
        raise HTTPException(status_code=400, detail="Nova senha deve ter no mínimo 8 caracteres")
    
    # Atualizar senha
    new_hash = hash_password(data.new_password)
    
    # Tentar atualizar em users ou colaboradores
    result = await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"password_hash": new_hash, "must_change_password": False}}
    )
    
    if result.modified_count == 0:
        await db.colaboradores.update_one(
            {"id": current_user["id"]},
            {"$set": {"password_hash": new_hash, "must_change_password": False}}
        )
    
    return {"success": True, "message": "Senha alterada com sucesso"}


# ============ COMPANY USER INVITE ============

@router.post("/empresa/{empresa_id}/users/invite")
async def invite_company_user(empresa_id: str, data: CompanyUserInvite, current_user: dict = Depends(get_current_user)):
    """Invite a new user to the company via email"""
    # Validate access
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        if current_user.get("empresa_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Acesso negado")
    
    if current_user["role"] not in ["admin", "empresa", "admin_empresa"]:
        raise HTTPException(status_code=403, detail="Apenas administradores podem convidar usuários")
    
    allowed_roles = ["rh", "ouvidoria", "admin_empresa", "gestor", "diretor"]
    if data.role not in allowed_roles:
        raise HTTPException(status_code=400, detail=f"Role inválido. Apenas: {', '.join(allowed_roles)}")
    
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    invite_token = str(uuid.uuid4())
    
    role_panel_map = {
        "rh": "empresa",
        "admin_empresa": "empresa",
        "ouvidoria": "ouvidoria",
        "gestor": "empresa",
        "diretor": "empresa"
    }
    
    invite_data = {
        "token": invite_token,
        "email": data.email.lower(),
        "name": data.name,
        "role": data.role,
        "phone": data.phone,
        "empresa_id": empresa_id,
        "allowed_panel": role_panel_map.get(data.role, "empresa"),
        "invited_by": current_user["id"],
        "invited_by_name": current_user.get("name", ""),
        "created_at": datetime.now(timezone.utc),
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "used": False
    }
    
    await db.user_invites.insert_one(invite_data)
    
    company = await db.empresas.find_one({"tenant_id": empresa_id}, {"_id": 0})
    company_name = company.get("name", "Empresa") if company else "Empresa"
    
    base_url = os.environ.get("FRONTEND_URL", "https://nr1social.br")
    invite_link = f"{base_url}/aceitar-convite?token={invite_token}"
    print(f"[MOCK EMAIL] Invite for {data.email}: {invite_link}")
    print(f"  Company: {company_name}")
    print(f"  Role: {data.role}")
    print(f"  Invited by: {current_user.get('name')}")
    
    return {
        "success": True,
        "message": f"Convite enviado para {data.email}",
        "invite_token": invite_token,
        "invite_link": invite_link
    }


@router.get("/auth/invite/{token}")
async def get_invite_details(token: str):
    """Get invite details for accept page"""
    invite = await db.user_invites.find_one({"token": token, "used": False}, {"_id": 0})
    
    if not invite:
        raise HTTPException(status_code=404, detail="Convite não encontrado ou já utilizado")
    
    expires_at = invite.get("expires_at")
    if expires_at:
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
        elif expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > expires_at:
            raise HTTPException(status_code=400, detail="Convite expirado")
    
    empresa_id = invite.get("empresa_id")
    # Try to find company by id first, then by tenant_id
    company = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not company:
        company = await db.empresas.find_one({"tenant_id": empresa_id}, {"_id": 0})
    company_name = company.get("razao_social") or company.get("name", "Empresa") if company else "Empresa"
    
    return {
        "email": invite.get("email"),
        "name": invite.get("name"),
        "role": invite.get("role"),
        "company_name": company_name,
        "invited_by": invite.get("invited_by_name")
    }


@router.post("/auth/accept-invite")
async def accept_invite(data: AcceptInvite):
    """Accept invite and create user account"""
    invite = await db.user_invites.find_one({"token": data.token, "used": False})
    
    if not invite:
        raise HTTPException(status_code=404, detail="Convite não encontrado ou já utilizado")
    
    expires_at = invite.get("expires_at")
    if expires_at:
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
        elif expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > expires_at:
            raise HTTPException(status_code=400, detail="Convite expirado")
    
    password = data.password
    if len(password) < 6:
        raise HTTPException(status_code=400, detail="Senha deve ter no mínimo 6 caracteres")
    if not any(c.isupper() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos uma letra maiúscula")
    if not any(c.islower() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos uma letra minúscula")
    if not any(c.isdigit() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos um número")
    
    user = User(
        email=invite.get("email"),
        name=invite.get("name"),
        role=invite.get("role"),
        empresa_id=invite.get("empresa_id"),
        tenant_id=invite.get("empresa_id"),
        phone=invite.get("phone"),
        allowed_panel=invite.get("allowed_panel"),
        created_by=invite.get("invited_by")
    )
    
    user_dict = user.model_dump()
    user_dict["password_hash"] = hash_password(password)
    
    await db.users.insert_one(user_dict)
    
    await db.user_invites.update_one(
        {"token": data.token},
        {"$set": {"used": True, "used_at": datetime.now(timezone.utc), "user_id": user.id}}
    )
    
    response_dict = {k: v for k, v in user_dict.items() if k not in ["password_hash", "_id"]}
    
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    return {
        "success": True,
        "message": "Conta criada com sucesso!",
        "access_token": token,
        "user": response_dict
    }


# ============ PASSWORD RECOVERY ============

@router.post("/auth/forgot-password/init")
async def forgot_password_init(data: ForgotPasswordInit):
    """Step 1: Verify email exists and return phone hint"""
    user = await db.users.find_one({"email": data.email.lower()}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Email não encontrado")
    
    phone = user.get("phone") or user.get("whatsapp") or ""
    if len(phone) < 4:
        raise HTTPException(status_code=400, detail="Celular não cadastrado. Contate o suporte.")
    
    clean_phone = ''.join(filter(str.isdigit, phone))
    return {
        "phone_last_2": clean_phone[-2:] if len(clean_phone) >= 2 else "**"
    }


@router.post("/auth/forgot-password/verify-phone")
async def forgot_password_verify_phone(data: ForgotPasswordVerifyPhone):
    """Step 2: Verify phone last 4 digits and send SMS code"""
    user = await db.users.find_one({"email": data.email.lower()}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Email não encontrado")
    
    phone = user.get("phone") or user.get("whatsapp") or ""
    clean_phone = ''.join(filter(str.isdigit, phone))
    
    if len(clean_phone) < 4:
        raise HTTPException(status_code=400, detail="Celular não cadastrado")
    
    if clean_phone[-4:] != data.phone_last_4:
        raise HTTPException(status_code=400, detail="Dígitos incorretos")
    
    code = ''.join([str(random.randint(0, 9)) for _ in range(4)])
    reset_token = str(uuid.uuid4())
    
    await db.password_resets.update_one(
        {"email": data.email.lower()},
        {
            "$set": {
                "email": data.email.lower(),
                "code": code,
                "reset_token": reset_token,
                "attempts": 0,
                "created_at": datetime.now(timezone.utc),
                "expires_at": datetime.now(timezone.utc) + timedelta(minutes=10)
            }
        },
        upsert=True
    )
    
    print(f"[MOCK SMS] Code for {data.email}: {code} (sent to {clean_phone})")
    
    return {
        "reset_token": reset_token,
        "message": "Código enviado por SMS"
    }


@router.post("/auth/forgot-password/verify-code")
async def forgot_password_verify_code(data: ForgotPasswordVerifyCode):
    """Step 3: Verify SMS code and send password reset email"""
    reset_doc = await db.password_resets.find_one({
        "email": data.email.lower(),
        "reset_token": data.reset_token
    })
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Solicitação inválida ou expirada")
    
    expires_at = reset_doc.get("expires_at")
    if expires_at:
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
        elif expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Código expirado. Solicite um novo.")
    
    attempts = reset_doc.get("attempts", 0)
    if attempts >= 5:
        raise HTTPException(status_code=400, detail="Muitas tentativas. Solicite um novo código.")
    
    if reset_doc.get("code") != data.code:
        await db.password_resets.update_one(
            {"email": data.email.lower()},
            {"$inc": {"attempts": 1}}
        )
        raise HTTPException(status_code=400, detail="Código inválido")
    
    email_token = str(uuid.uuid4())
    
    await db.password_resets.update_one(
        {"email": data.email.lower()},
        {
            "$set": {
                "email_token": email_token,
                "email_sent_at": datetime.now(timezone.utc),
                "email_expires_at": datetime.now(timezone.utc) + timedelta(hours=1)
            }
        }
    )
    
    base_url = os.environ.get("FRONTEND_URL", "https://nr1social.br")
    reset_link = f"{base_url}/redefinir-senha?token={email_token}"
    print(f"[MOCK EMAIL] Password reset link for {data.email}: {reset_link}")
    
    return {
        "success": True,
        "message": "Email de recuperação enviado",
        "email_sent": True
    }


@router.post("/auth/forgot-password/resend-code")
async def forgot_password_resend_code(data: ForgotPasswordResend):
    """Resend SMS code"""
    reset_doc = await db.password_resets.find_one({
        "email": data.email.lower(),
        "reset_token": data.reset_token
    })
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Solicitação inválida")
    
    user = await db.users.find_one({"email": data.email.lower()}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    phone = user.get("phone") or user.get("whatsapp") or ""
    clean_phone = ''.join(filter(str.isdigit, phone))
    
    code = ''.join([str(random.randint(0, 9)) for _ in range(4)])
    new_token = str(uuid.uuid4())
    
    await db.password_resets.update_one(
        {"email": data.email.lower()},
        {
            "$set": {
                "code": code,
                "reset_token": new_token,
                "attempts": 0,
                "created_at": datetime.now(timezone.utc),
                "expires_at": datetime.now(timezone.utc) + timedelta(minutes=10)
            }
        }
    )
    
    print(f"[MOCK SMS] New code for {data.email}: {code}")
    
    return {
        "reset_token": new_token,
        "message": "Novo código enviado"
    }


@router.post("/auth/forgot-password/resend-email")
async def forgot_password_resend_email(data: ForgotPasswordResend):
    """Resend password reset email"""
    reset_doc = await db.password_resets.find_one({
        "email": data.email.lower(),
        "reset_token": data.reset_token
    })
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Solicitação inválida")
    
    email_token = reset_doc.get("email_token") or str(uuid.uuid4())
    
    await db.password_resets.update_one(
        {"email": data.email.lower()},
        {
            "$set": {
                "email_token": email_token,
                "email_sent_at": datetime.now(timezone.utc),
                "email_expires_at": datetime.now(timezone.utc) + timedelta(hours=1)
            }
        }
    )
    
    base_url = os.environ.get("FRONTEND_URL", "https://nr1social.br")
    reset_link = f"{base_url}/redefinir-senha?token={email_token}"
    print(f"[MOCK EMAIL] Password reset link resent for {data.email}: {reset_link}")
    
    return {"message": "Email reenviado"}


@router.post("/auth/forgot-password/send-link")
async def forgot_password_send_link(data: ForgotPasswordSendLink):
    """Send password reset email after SMS verification"""
    reset_doc = await db.password_resets.find_one({
        "email": data.email.lower(),
        "reset_token": data.reset_token
    })
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Solicitação inválida")
    
    email_token = reset_doc.get("email_token") or str(uuid.uuid4())
    
    await db.password_resets.update_one(
        {"email": data.email.lower()},
        {
            "$set": {
                "email_token": email_token,
                "email_sent_at": datetime.now(timezone.utc),
                "email_expires_at": datetime.now(timezone.utc) + timedelta(hours=1)
            }
        }
    )
    
    base_url = os.environ.get("FRONTEND_URL", "https://nr1social.br")
    reset_link = f"{base_url}/redefinir-senha?token={email_token}"
    print(f"[MOCK EMAIL] Password reset link for {data.email}: {reset_link}")
    
    return {"success": True, "message": "Email enviado"}


@router.post("/auth/forgot-password/resend")
async def forgot_password_resend(data: ForgotPasswordResend):
    """Resend SMS code - alias for resend-code"""
    return await forgot_password_resend_code(data)


@router.post("/auth/forgot-password")
async def simple_forgot_password(data: SimplePasswordResetRequest):
    """Simple forgot password - sends email with reset link"""
    email = data.email.lower().strip()
    
    user = await db.users.find_one({"email": email}, {"_id": 0})
    
    if not user:
        return {"success": True, "message": "Se o email estiver cadastrado, você receberá o link"}
    
    reset_token = str(uuid.uuid4())
    expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
    
    await db.password_resets.update_one(
        {"email": email},
        {
            "$set": {
                "email": email,
                "reset_token": reset_token,
                "expires_at": expires_at,
                "created_at": datetime.now(timezone.utc),
                "used": False
            }
        },
        upsert=True
    )
    
    base_url = os.environ.get("FRONTEND_URL", "https://nr1social.br")
    reset_link = f"{base_url}/redefinir-senha?token={reset_token}"
    
    masked = email[0] + "***" + email[email.index("@")-1:] if "@" in email else email
    
    print(f"[Password Reset] Token generated for {masked}")
    print(f"[EMAIL] Reset link for {email}: {reset_link}")
    
    return {"success": True, "message": "Email de recuperação enviado"}


@router.post("/auth/reset-password")
async def simple_reset_password(data: SimplePasswordReset):
    """Reset password using token"""
    reset_doc = await db.password_resets.find_one({
        "$or": [
            {"email_token": data.token, "used": {"$ne": True}},
            {"reset_token": data.token, "used": {"$ne": True}}
        ]
    })
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Token inválido ou expirado")
    
    expires_at = reset_doc.get("email_expires_at") or reset_doc.get("expires_at")
    if expires_at:
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
        elif expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > expires_at:
            raise HTTPException(status_code=400, detail="Token expirado. Solicite um novo link.")
    
    email = reset_doc.get("email")
    
    password = data.new_password
    if len(password) < 6:
        raise HTTPException(status_code=400, detail="Senha deve ter no mínimo 6 caracteres")
    if not any(c.isupper() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos uma letra maiúscula")
    if not any(c.islower() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos uma letra minúscula")
    if not any(c.isdigit() for c in password):
        raise HTTPException(status_code=400, detail="Senha deve ter pelo menos um número")
    
    hashed_password = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    
    result = await db.users.update_one(
        {"email": email},
        {"$set": {"password_hash": hashed_password, "password": hashed_password, "updated_at": datetime.now(timezone.utc)}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    await db.password_resets.update_one(
        {"email": email},
        {"$set": {"used": True, "used_at": datetime.now(timezone.utc)}}
    )
    
    print(f"[Password Reset] Password changed successfully for {email}")
    
    return {"success": True, "message": "Senha alterada com sucesso"}


# ============ LOGOUT ============


@router.post("/auth/logout")
async def logout(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Logout - invalida o token atual no servidor.
    O token é adicionado a uma lista negra até expirar.
    """
    try:
        token = credentials.credentials
        
        # Verificar se token é válido antes de invalidar
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        
        # Adicionar token à lista de invalidados
        invalidated_tokens.add(token)
        
        # Log do logout
        user_id = payload.get("sub")
        email = payload.get("email")
        print(f"[LOGOUT] User {email} (ID: {user_id}) logged out successfully")
        
        return {
            "success": True,
            "message": "Logout realizado com sucesso"
        }
    except jwt.ExpiredSignatureError:
        # Token já expirou, mas ainda assim consideramos logout bem-sucedido
        return {
            "success": True,
            "message": "Sessão já expirada"
        }
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")


async def is_token_invalidated(token: str) -> bool:
    """Verifica se o token foi invalidado via logout"""
    return token in invalidated_tokens


async def get_current_user_with_logout_check(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Versão aprimorada do get_current_user que verifica se o token foi invalidado.
    Use esta função para rotas que precisam de verificação mais rigorosa.
    """
    try:
        token = credentials.credentials
        
        # Verificar se token foi invalidado via logout
        if await is_token_invalidated(token):
            raise HTTPException(status_code=401, detail="Sessão encerrada. Faça login novamente.")
        
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token inválido")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")
    except Exception:
        raise HTTPException(status_code=401, detail="Token inválido")


# ============ TEST ACCOUNTS ============

@router.post("/auth/create-test-accounts")
async def create_test_accounts():
    """
    Creates test accounts for all user roles.
    These accounts have full access (no trial restrictions).
    Password for all: teste123
    """
    TEST_TENANT_ID = "test-tenant-plataforma"
    
    test_empresa = {
        "id": TEST_TENANT_ID,
        "tenant_id": TEST_TENANT_ID,
        "name": "Empresa Teste Plataforma",
        "cnpj": "00.000.000/0001-99",
        "city": "São Paulo",
        "state": "SP",
        "employees_count": "100-300",
        "is_active": True,
        "is_test_account": True,
        "created_at": datetime.now(timezone.utc)
    }
    
    existing_admin = await db.users.find_one({"email": "admin@teste.com"})
    if existing_admin:
        return {
            "status": "already_exists",
            "message": "Contas de teste já existem",
            "accounts": [
                {"email": "admin@teste.com", "role": "admin"},
                {"email": "empresa@teste.com", "role": "empresa"},
                {"email": "contabilidade@teste.com", "role": "contabilidade"},
                {"email": "representante@teste.com", "role": "representante"},
                {"email": "ouvidoria@teste.com", "role": "ouvidoria"},
                {"email": "colaborador@teste.com", "role": "colaborador"},
            ]
        }
    
    await db.empresas.update_one(
        {"id": TEST_TENANT_ID},
        {"$set": test_empresa},
        upsert=True
    )
    
    test_subscription = {
        "id": str(uuid.uuid4()),
        "empresa_id": TEST_TENANT_ID,
        "plan_name": "Enterprise (Teste)",
        "amount": 0,
        "status": "active",
        "is_test_account": True,
        "created_at": datetime.now(timezone.utc)
    }
    await db.subscriptions.update_one(
        {"empresa_id": TEST_TENANT_ID},
        {"$set": test_subscription},
        upsert=True
    )
    
    hashed_password = hash_password("teste123")
    
    test_users = [
        {
            "id": str(uuid.uuid4()),
            "email": "admin@teste.com",
            "name": "Admin Teste",
            "password_hash": hashed_password,
            "role": "admin",
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "empresa@teste.com",
            "name": "RH Empresa Teste",
            "password_hash": hashed_password,
            "role": "empresa",
            "empresa_id": TEST_TENANT_ID,
            "tenant_id": TEST_TENANT_ID,
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "contabilidade@teste.com",
            "name": "Contabilidade Teste",
            "password_hash": hashed_password,
            "role": "contabilidade",
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "contract_signed": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "representante@teste.com",
            "name": "Representante Teste",
            "password_hash": hashed_password,
            "role": "representante",
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "contract_signed": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "ouvidoria@teste.com",
            "name": "Ouvidor Teste",
            "password_hash": hashed_password,
            "role": "ouvidoria",
            "empresa_id": TEST_TENANT_ID,
            "tenant_id": TEST_TENANT_ID,
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "colaborador@teste.com",
            "name": "Colaborador Teste",
            "password_hash": hashed_password,
            "role": "colaborador",
            "empresa_id": TEST_TENANT_ID,
            "tenant_id": TEST_TENANT_ID,
            "is_active": True,
            "is_trial": False,
            "is_test_account": True,
            "created_at": datetime.now(timezone.utc)
        },
    ]
    
    created_accounts = []
    for user in test_users:
        await db.users.update_one(
            {"email": user["email"]},
            {"$set": user},
            upsert=True
        )
        created_accounts.append({
            "email": user["email"],
            "role": user["role"],
            "name": user["name"]
        })
    
    test_collaborator = {
        "id": str(uuid.uuid4()),
        "empresa_id": TEST_TENANT_ID,
        "tenant_id": TEST_TENANT_ID,
        "name": "Colaborador Teste",
        "email": "colaborador@teste.com",
        "cpf": "000.000.000-00",
        "sector": "Administrativo",
        "is_active": True,
        "is_test_account": True,
        "created_at": datetime.now(timezone.utc)
    }
    await db.colaboradores.update_one(
        {"email": "colaborador@teste.com"},
        {"$set": test_collaborator},
        upsert=True
    )
    
    return {
        "status": "created",
        "message": "Contas de teste criadas com sucesso!",
        "tenant_id": TEST_TENANT_ID,
        "password": "teste123",
        "accounts": created_accounts
    }
