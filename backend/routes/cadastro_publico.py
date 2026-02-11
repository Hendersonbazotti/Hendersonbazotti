"""
Router de Cadastro Público - Endpoints públicos para cadastro de empresas
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime, timezone
import uuid
import bcrypt

router = APIRouter(tags=["Cadastro Público"])
security = HTTPBearer()

# Dependencies container
class Dependencies:
    db = None
    hash_password = None

deps = Dependencies()

def set_dependencies(database, hash_password_func):
    """Set database and utility dependencies"""
    deps.db = database
    deps.hash_password = hash_password_func

def hash_password_local(password: str) -> str:
    """Local hash password function as fallback"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

# Models
class CadastroEmpresaPublico(BaseModel):
    company_name: str
    cnpj: str
    city: str
    state: str
    employees_count: str
    finance_email: Optional[str] = None
    responsible_name: str
    responsible_email: EmailStr
    responsible_phone: Optional[str] = None
    password: str
    rep_id: Optional[str] = None
    cont_id: Optional[str] = None

class ContactForm(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    company: Optional[str] = None
    message: str
    source: Optional[str] = None

