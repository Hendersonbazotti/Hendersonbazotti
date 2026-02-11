"""
Router de Evidências RH - Módulo de Diligência NR-1
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import io
import hashlib
import qrcode
from base64 import b64encode

# Import Evidências RH Module types
from evidencias_rh_module import (
    PolicyStatus, PolicyType, AckStatus,
    ActionItemStatus, ActionItemPriority,
    EventType, EventStatus, CheckInMethod,
    AlertType, AlertSeverity,
    PolicyAttachment, PolicyCreate, PolicyUpdate, PolicyAck, PolicyResponse,
    ActionItemEvidence, ActionItemCreate, ActionItemUpdate, ActionItemStatusUpdate, ActionItemResponse,
    EventAttachment, EventAttendance, EventCreate, EventUpdate, EventResponse,
    AlertRule, AlertInstance, AlertRuleCreate,
    POLICY_TYPE_LABELS, POLICY_STATUS_LABELS,
    ACTION_STATUS_LABELS, ACTION_PRIORITY_LABELS,
    EVENT_TYPE_LABELS, EVENT_STATUS_LABELS, ALERT_TYPE_LABELS,
    generate_event_public_id, calculate_ack_deadline, check_action_overdue
)

# Import Telepsicologia Module
from telepsico_module import (
    RiskLevel, ConvocationStatus, PreventivePlanStatus,
    TelePsicoConfig, HighRiskSector, ColaboradorConvocation, PreventivePlan,
    ConvocationCreate, ConvocationUpdate, MonthlyReport,
    RISK_LEVEL_LABELS, CONVOCATION_STATUS_LABELS, PREVENTIVE_STATUS_LABELS,
    DEFAULT_PREVENTIVE_CHECKLIST, get_risk_color, calculate_risk_level
)

router = APIRouter(prefix="/api", tags=["Evidências RH"])
security = HTTPBearer()

# Dependencies will be injected
db = None
get_current_user = None
require_company_access = None

def set_dependencies(database, get_user_func, require_access_func):
    """Set database and auth dependencies"""
    global db, get_current_user, require_company_access
    db = database
    get_current_user = get_user_func
    require_company_access = require_access_func

