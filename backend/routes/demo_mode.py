"""
Router de Demo Mode - Endpoints para demonstração
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import logging

from demo_mode_module import (
    DEMO_COMPANY_ID, DEMO_COMPANY_NAME, 
    is_demo_company, generate_demo_company_seed,
    generate_demo_response, assign_risk_to_respondents,
    get_default_guide_config, RISK_PROFILES
)

router = APIRouter(prefix="/api/demo", tags=["Demo Mode"])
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

async def _get_user(credentials):
    return await deps.get_current_user(credentials)

async def _require_access(company_id, user):
    return await deps.require_company_access(company_id, user)

