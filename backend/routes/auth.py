"""
Router de Autenticação - Login, Registro, Recuperação de senha
"""

from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timezone, timedelta
import uuid
import hashlib
import secrets
import jwt

router = APIRouter(prefix="/auth", tags=["Autenticação"])

# Database e dependências serão injetadas
db = None
SECRET_KEY = None
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

def set_dependencies(database, secret_key):
    global db, SECRET_KEY
    db = database
    SECRET_KEY = secret_key


# ============ HELPERS ============

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return hash_password(plain_password) == hashed_password

def generate_temp_password(length: int = 10) -> str:
    alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%"
    return ''.join(secrets.choice(alphabet) for _ in range(length))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


# ============ MODELS ============

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    panel: Optional[str] = None


class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "empresa"
    empresa_id: Optional[str] = None
    tenant_id: Optional[str] = None


class User(BaseModel):
    id: str
    email: str
    name: str
    role: str
    empresa_id: Optional[str] = None
    tenant_id: Optional[str] = None
    is_active: Optional[bool] = True
    is_trial: Optional[bool] = False
    trial_days_left: Optional[int] = None
    trial_expires_at: Optional[str] = None
    allowed_panel: Optional[str] = None
    created_at: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: User


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


# ============ ENDPOINTS ============

@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserRegister, background_tasks: BackgroundTasks):
    """Registro de novo usuário"""
    existing = await db.users.find_one({"email": user_data.email.lower()}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user_data.model_dump(exclude={"password"})
    user_dict["email"] = user_data.email.lower()
    user_dict["id"] = str(uuid.uuid4())
    user_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    user_dict["password_hash"] = hash_password(user_data.password)
    user_dict["is_active"] = True
    
    await db.users.insert_one(user_dict)
    
    user = User(**{k: v for k, v in user_dict.items() if k != "password_hash"})
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    return TokenResponse(access_token=token, token_type="bearer", user=user)


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    """Login de usuário"""
    user_doc = await db.users.find_one({"email": credentials.email.lower()}, {"_id": 0})
    if not user_doc or not verify_password(credentials.password, user_doc.get("password_hash") or user_doc.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check if user is active
    if user_doc.get("is_active") == False:
        raise HTTPException(status_code=401, detail="Conta desativada. Contate o administrador.")
    
    # RBAC: Validate panel access if panel is specified
    if credentials.panel:
        user_role = user_doc.get("role", "").lower()
        allowed_panel = user_doc.get("allowed_panel", "")
        
        panel_role_mapping = {
            "empresa": ["empresa", "rh", "admin_empresa", "colaborador"],
            "parceiro": ["contabilidade", "parceiro"],
            "representante": ["representante"],
            "ouvidoria": ["ouvidoria"],
            "admin": ["admin", "superadmin"]
        }
        
        if allowed_panel and allowed_panel != credentials.panel:
            panel_names = {
                "empresa": "Painel Empresa",
                "parceiro": "Painel Parceiro",
                "representante": "Painel Representante",
                "ouvidoria": "Painel Ouvidoria",
                "admin": "Painel NR-1 SOCIAL"
            }
            raise HTTPException(
                status_code=403, 
                detail=f"Usuário não tem permissão para {panel_names.get(credentials.panel, 'este painel')}."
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
    
    return TokenResponse(access_token=token, token_type="bearer", user=user)


@router.post("/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    """Inicia processo de recuperação de senha"""
    user = await db.users.find_one({"email": request.email.lower()}, {"_id": 0})
    if not user:
        # Não revelar se email existe
        return {"message": "Se o email existir, você receberá instruções para recuperar sua senha"}
    
    # Gerar token de reset
    reset_token = secrets.token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
    
    await db.password_reset_tokens.insert_one({
        "token": reset_token,
        "user_id": user["id"],
        "email": request.email.lower(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "expires_at": expires_at.isoformat(),
        "used": False
    })
    
    # TODO: Enviar email com link de reset
    # O link seria: /reset-password?token={reset_token}
    
    return {"message": "Se o email existir, você receberá instruções para recuperar sua senha"}


@router.post("/reset-password")
async def reset_password(request: ResetPasswordRequest):
    """Reseta a senha usando o token"""
    token_doc = await db.password_reset_tokens.find_one({
        "token": request.token,
        "used": False
    })
    
    if not token_doc:
        raise HTTPException(status_code=400, detail="Token inválido ou expirado")
    
    # Verificar expiração
    expires_at = datetime.fromisoformat(token_doc["expires_at"].replace('Z', '+00:00'))
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Token expirado")
    
    # Atualizar senha
    await db.users.update_one(
        {"id": token_doc["user_id"]},
        {"$set": {"password_hash": hash_password(request.new_password)}}
    )
    
    # Marcar token como usado
    await db.password_reset_tokens.update_one(
        {"token": request.token},
        {"$set": {"used": True, "used_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Senha alterada com sucesso"}
