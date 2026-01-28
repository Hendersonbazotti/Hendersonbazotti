"""
Authentication router for NR-1 Platform
/auth/* endpoints
"""
from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from datetime import datetime, timezone
import uuid

from config import db
from dependencies import get_current_user, hash_password, verify_password, create_access_token
from models.user import User, UserRegister, UserLogin, TokenResponse
from email_module import send_welcome_kit_email

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserRegister, background_tasks: BackgroundTasks):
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
        background_tasks.add_task(
            send_welcome_kit_email,
            db,
            user.email,
            user.name,
            user.role
        )
    
    return TokenResponse(access_token=token, token_type="bearer", user=user)


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc or not verify_password(credentials.password, user_doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = User(**{k: v for k, v in user_doc.items() if k != "password_hash"})
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    return TokenResponse(access_token=token, token_type="bearer", user=user)


@router.get("/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(**current_user)
