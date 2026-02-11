"""
Router de V2 Features - Painel de Risco e Filtros Avançados
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone, timedelta
import uuid
import io
import logging

router = APIRouter(prefix="/api/v2", tags=["V2 Features"])
security = HTTPBearer()
logger = logging.getLogger(__name__)

# Dependencies container
class Dependencies:
    db = None
    get_current_user = None
    require_company_access = None

deps = Dependencies()

def set_dependencies(database, get_user_func, require_access_func):
    """Set database and auth dependencies"""
    deps.db = database
    deps.get_current_user = get_user_func
    deps.require_company_access = require_access_func

# Wrapper for dependency injection
async def get_current_user_wrapper(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Wrapper for get_current_user that uses injected dependency"""
    return await deps.get_current_user(credentials)

async def _get_user(credentials):
    return await deps.get_current_user(credentials)

async def _require_access(company_id, user):
    return await deps.require_company_access(company_id, user)

# SLA Config for complaints
SLA_CONFIG = {
    "urgente": {
        "first_contact_hours": 4,
        "resolution_days": 3,
        "priority": 1
    },
    "alta": {
        "first_contact_hours": 12,
        "resolution_days": 7,
        "priority": 2
    },
    "media": {
        "first_contact_hours": 24,
        "resolution_days": 15,
        "priority": 3
    },
    "baixa": {
        "first_contact_hours": 48,
        "resolution_days": 30,
        "priority": 4
    }
}

