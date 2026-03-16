"""
Router de Evidências RH - Módulo de Diligência NR-1
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, Field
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

# Dependencies container (will be injected at runtime)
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

# Wrapper to get current user from credentials
async def get_current_user_wrapper(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Wrapper for get_current_user that uses injected dependency"""
    return await deps.get_current_user(credentials)

# Shorthand aliases for backward compatibility
def _db():
    return deps.db

async def _get_user(credentials):
    return await deps.get_current_user(credentials)

async def _require_access(company_id, user):
    return await deps.require_company_access(company_id, user)

# MÓDULO EVIDÊNCIAS RH / DILIGÊNCIA NR-1
# =============================================================================

# ==================== POLÍTICAS & COMUNICADOS ====================

@router.post("/policies/create")
async def create_policy(
    policy: PolicyCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create a new policy - RH/admin only"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    if not tenant_id:
        raise HTTPException(status_code=400, detail="Tenant não identificado")
    
    policy_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    policy_doc = {
        "_id": policy_id,
        "id": policy_id,
        "tenant_id": tenant_id,
        "title": policy.title,
        "policy_type": policy.policy_type.value,
        "description": policy.description,
        "content": policy.content,
        "status": PolicyStatus.DRAFT.value,
        "requires_ack": policy.requires_ack,
        "ack_deadline_days": policy.ack_deadline_days,
        "target_departments": policy.target_departments,
        "target_roles": policy.target_roles,
        "attachments": [],
        "published_at": None,
        "created_by": user.get("id"),
        "created_by_name": user.get("name") or user.get("email"),
        "created_at": now,
        "updated_at": None
    }
    
    await deps.db.policies.insert_one(policy_doc)
    
    # Audit log
    await deps.db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "action": "policy_created",
        "entity_type": "policy",
        "entity_id": policy_id,
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"title": policy.title},
        "created_at": now
    })
    
    return {"success": True, "id": policy_id, "message": "Política criada com sucesso"}

@router.get("/policies/list")
async def list_policies(
    status: Optional[str] = None,
    policy_type: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """List policies for tenant"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    query = {"tenant_id": tenant_id}
    if status:
        query["status"] = status
    if policy_type:
        query["policy_type"] = policy_type
    
    policies = await deps.db.policies.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Add ack stats for each policy
    for policy in policies:
        if policy.get("status") == PolicyStatus.PUBLISHED.value and policy.get("requires_ack"):
            ack_stats = await deps.db.policy_acks.aggregate([
                {"$match": {"policy_id": policy["id"]}},
                {"$group": {
                    "_id": "$status",
                    "count": {"$sum": 1}
                }}
            ]).to_list(10)
            
            stats = {"total": 0, "acknowledged": 0, "pending": 0}
            for s in ack_stats:
                stats["total"] += s["count"]
                if s["_id"] == AckStatus.ACKNOWLEDGED.value:
                    stats["acknowledged"] = s["count"]
                elif s["_id"] == AckStatus.PENDING.value:
                    stats["pending"] = s["count"]
            stats["rate"] = round(stats["acknowledged"] / stats["total"] * 100, 1) if stats["total"] > 0 else 0
            policy["ack_stats"] = stats
    
    return policies

@router.get("/policies/{policy_id}")
async def get_policy(
    policy_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get policy details"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    policy = await deps.db.policies.find_one({"id": policy_id, "tenant_id": tenant_id}, {"_id": 0})
    if not policy:
        raise HTTPException(status_code=404, detail="Política não encontrada")
    
    return policy

@router.put("/policies/{policy_id}/update")
async def update_policy(
    policy_id: str,
    update: PolicyUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update policy - only if in draft status"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    policy = await deps.db.policies.find_one({"id": policy_id, "tenant_id": tenant_id})
    if not policy:
        raise HTTPException(status_code=404, detail="Política não encontrada")
    
    if policy.get("status") != PolicyStatus.DRAFT.value:
        raise HTTPException(status_code=400, detail="Apenas políticas em rascunho podem ser editadas")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await deps.db.policies.update_one({"id": policy_id}, {"$set": update_data})
    
    return {"success": True, "message": "Política atualizada"}

@router.post("/policies/{policy_id}/publish")
async def publish_policy(
    policy_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Publish policy and create ack records for target colaboradores"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    policy = await deps.db.policies.find_one({"id": policy_id, "tenant_id": tenant_id})
    if not policy:
        raise HTTPException(status_code=404, detail="Política não encontrada")
    
    if policy.get("status") != PolicyStatus.DRAFT.value:
        raise HTTPException(status_code=400, detail="Política já foi publicada ou arquivada")
    
    now = datetime.now(timezone.utc)
    
    # Update policy status
    await deps.db.policies.update_one(
        {"id": policy_id},
        {"$set": {"status": PolicyStatus.PUBLISHED.value, "published_at": now, "updated_at": now}}
    )
    
    # Create ack records for all target colaboradores if requires_ack
    if policy.get("requires_ack"):
        # Build query for target colaboradores
        colab_query = {"tenant_id": tenant_id, "ativo": True}
        if policy.get("target_departments"):
            colab_query["setor_id"] = {"$in": policy["target_departments"]}
        if policy.get("target_roles"):
            colab_query["cargo_id"] = {"$in": policy["target_roles"]}
        
        colaboradores = await deps.db.colaboradores.find(colab_query, {"_id": 0}).to_list(10000)
        
        ack_records = []
        for colab in colaboradores:
            ack_records.append({
                "id": str(uuid.uuid4()),
                "policy_id": policy_id,
                "tenant_id": tenant_id,
                "colaborador_id": colab["id"],
                "colaborador_name": colab.get("nome", ""),
                "colaborador_email": colab.get("email", ""),
                "status": AckStatus.PENDING.value,
                "acked_at": None,
                "created_at": now
            })
        
        if ack_records:
            await deps.db.policy_acks.insert_many(ack_records)
    
    # Audit log
    await deps.db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "action": "policy_published",
        "entity_type": "policy",
        "entity_id": policy_id,
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"title": policy.get("title"), "target_count": len(ack_records) if policy.get("requires_ack") else 0},
        "created_at": now
    })
    
    return {"success": True, "message": f"Política publicada. {len(ack_records) if policy.get('requires_ack') else 0} aceites criados."}

@router.post("/policies/{policy_id}/archive")
async def archive_policy(
    policy_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Archive a policy"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    await deps.db.policies.update_one(
        {"id": policy_id, "tenant_id": tenant_id},
        {"$set": {"status": PolicyStatus.ARCHIVED.value, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"success": True, "message": "Política arquivada"}

@router.get("/policies/pending")
async def get_pending_policies(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get pending policies for current colaborador"""
    user = await _get_user(credentials)
    
    # Get pending acks for this user (by email or colaborador_id)
    pending = await deps.db.policy_acks.find({
        "$or": [
            {"colaborador_email": user.get("email")},
            {"colaborador_id": user.get("colaborador_id")}
        ],
        "status": AckStatus.PENDING.value
    }, {"_id": 0}).to_list(100)
    
    # Enrich with policy details
    result = []
    for ack in pending:
        policy = await deps.db.policies.find_one({"id": ack["policy_id"]}, {"_id": 0})
        if policy and policy.get("status") == PolicyStatus.PUBLISHED.value:
            result.append({
                "ack_id": ack["id"],
                "policy_id": policy["id"],
                "title": policy["title"],
                "policy_type": policy["policy_type"],
                "description": policy["description"],
                "published_at": policy.get("published_at"),
                "deadline": calculate_ack_deadline(
                    policy.get("published_at") or datetime.now(timezone.utc),
                    policy.get("ack_deadline_days", 7)
                )
            })
    
    return result

@router.post("/policies/{policy_id}/ack")
async def acknowledge_policy(
    policy_id: str,
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Acknowledge a policy"""
    user = await _get_user(credentials)
    now = datetime.now(timezone.utc)
    
    # Find the ack record
    ack = await deps.db.policy_acks.find_one({
        "policy_id": policy_id,
        "$or": [
            {"colaborador_email": user.get("email")},
            {"colaborador_id": user.get("colaborador_id")}
        ],
        "status": AckStatus.PENDING.value
    })
    
    if not ack:
        raise HTTPException(status_code=404, detail="Aceite não encontrado ou já realizado")
    
    # Update ack
    await deps.db.policy_acks.update_one(
        {"id": ack["id"]},
        {"$set": {
            "status": AckStatus.ACKNOWLEDGED.value,
            "acked_at": now,
            "ip_address": request.client.host if request.client else None,
            "user_agent": request.headers.get("user-agent", "")[:500]
        }}
    )
    
    # Audit log
    await deps.db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": ack.get("tenant_id"),
        "action": "policy_acknowledged",
        "entity_type": "policy_ack",
        "entity_id": ack["id"],
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"policy_id": policy_id},
        "created_at": now
    })
    
    return {"success": True, "message": "Política aceita com sucesso"}

@router.get("/policies/{policy_id}/ack-report")
async def get_policy_ack_report(
    policy_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get acknowledgment report for a policy"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa", "auditor_readonly"]:
        raise HTTPException(status_code=403, detail="Acesso restrito")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    policy = await deps.db.policies.find_one({"id": policy_id, "tenant_id": tenant_id}, {"_id": 0})
    if not policy:
        raise HTTPException(status_code=404, detail="Política não encontrada")
    
    acks = await deps.db.policy_acks.find({"policy_id": policy_id}, {"_id": 0}).to_list(10000)
    
    acknowledged = [a for a in acks if a["status"] == AckStatus.ACKNOWLEDGED.value]
    pending = [a for a in acks if a["status"] == AckStatus.PENDING.value]
    
    return {
        "policy": policy,
        "stats": {
            "total": len(acks),
            "acknowledged": len(acknowledged),
            "pending": len(pending),
            "rate": round(len(acknowledged) / len(acks) * 100, 1) if acks else 0
        },
        "acknowledged_list": acknowledged,
        "pending_list": pending
    }

# ==================== CHECKLISTS / PLANO DE AÇÃO ====================

@router.post("/action-items/create")
async def create_action_item(
    item: ActionItemCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create action item - RH/admin only"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    item_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    item_doc = {
        "_id": item_id,
        "id": item_id,
        "tenant_id": tenant_id,
        "title": item.title,
        "description": item.description,
        "priority": item.priority.value,
        "category": item.category,
        "status": ActionItemStatus.PENDING.value,
        "due_date": item.due_date,
        "assigned_to": item.assigned_to,
        "assigned_to_name": item.assigned_to_name,
        "department_id": item.department_id,
        "requires_evidence": item.requires_evidence,
        "evidences": [],
        "related_campaign_id": item.related_campaign_id,
        "related_sector": item.related_sector,
        "completion_comment": None,
        "completed_at": None,
        "completed_by": None,
        "created_by": user.get("id"),
        "created_by_name": user.get("name") or user.get("email"),
        "created_at": now,
        "updated_at": None
    }
    
    await deps.db.action_items.insert_one(item_doc)
    
    return {"success": True, "id": item_id, "message": "Ação criada com sucesso"}

@router.get("/action-items/list")
async def list_action_items(
    status: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_to: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """List action items for tenant"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    query = {"tenant_id": tenant_id}
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if priority:
        query["priority"] = priority
    if assigned_to:
        query["assigned_to"] = assigned_to
    
    items = await deps.db.action_items.find(query, {"_id": 0}).sort("due_date", 1).to_list(500)
    
    # Check for overdue items
    now = datetime.now(timezone.utc)
    for item in items:
        if item["status"] in [ActionItemStatus.PENDING.value, ActionItemStatus.IN_PROGRESS.value]:
            due_date = item.get("due_date")
            if due_date:
                # Handle both timezone-aware and naive datetimes
                if due_date.tzinfo is None:
                    due_date = due_date.replace(tzinfo=timezone.utc)
                if due_date < now:
                    item["is_overdue"] = True
    
    return items

@router.get("/action-items/stats")
async def get_action_items_stats(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get action items statistics"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    pipeline = [
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {
            "_id": "$status",
            "count": {"$sum": 1}
        }}
    ]
    
    by_status = await deps.db.action_items.aggregate(pipeline).to_list(10)
    
    # Count overdue
    overdue_count = await deps.db.action_items.count_documents({
        "tenant_id": tenant_id,
        "status": {"$in": [ActionItemStatus.PENDING.value, ActionItemStatus.IN_PROGRESS.value]},
        "due_date": {"$lt": now}
    })
    
    # By priority
    by_priority = await deps.db.action_items.aggregate([
        {"$match": {"tenant_id": tenant_id, "status": {"$nin": [ActionItemStatus.COMPLETED.value, ActionItemStatus.CANCELLED.value]}}},
        {"$group": {"_id": "$priority", "count": {"$sum": 1}}}
    ]).to_list(10)
    
    # By category
    by_category = await deps.db.action_items.aggregate([
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}}
    ]).to_list(20)
    
    return {
        "by_status": {s["_id"]: s["count"] for s in by_status},
        "by_priority": {p["_id"]: p["count"] for p in by_priority},
        "by_category": {c["_id"]: c["count"] for c in by_category},
        "overdue_count": overdue_count,
        "total": sum(s["count"] for s in by_status)
    }

@router.get("/action-items/{item_id}")
async def get_action_item(
    item_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get action item details"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    item = await deps.db.action_items.find_one({"id": item_id, "tenant_id": tenant_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    return item

@router.put("/action-items/{item_id}/update")
async def update_action_item(
    item_id: str,
    update: ActionItemUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update action item"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await deps.db.action_items.update_one(
        {"id": item_id, "tenant_id": tenant_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Ação atualizada"}

@router.put("/action-items/{item_id}/status")
async def update_action_item_status(
    item_id: str,
    status_update: ActionItemStatusUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update action item status with required evidence"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    item = await deps.db.action_items.find_one({"id": item_id, "tenant_id": tenant_id})
    if not item:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    # Check evidence requirement for completion
    if status_update.status == ActionItemStatus.COMPLETED:
        if item.get("requires_evidence") and status_update.evidence_required:
            if not item.get("evidences") or len(item["evidences"]) == 0:
                raise HTTPException(status_code=400, detail="Ação requer evidência para ser concluída")
    
    update_data = {
        "status": status_update.status.value,
        "updated_at": now
    }
    
    if status_update.status == ActionItemStatus.COMPLETED:
        update_data["completed_at"] = now
        update_data["completed_by"] = user.get("id")
        update_data["completion_comment"] = status_update.completion_comment
    
    await deps.db.action_items.update_one({"id": item_id}, {"$set": update_data})
    
    # Audit log
    await deps.db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "action": f"action_item_{status_update.status.value}",
        "entity_type": "action_item",
        "entity_id": item_id,
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"title": item.get("title"), "new_status": status_update.status.value},
        "created_at": now
    })
    
    return {"success": True, "message": f"Status atualizado para {ACTION_STATUS_LABELS.get(status_update.status, status_update.status.value)}"}

@router.post("/action-items/{item_id}/evidence")
async def add_action_item_evidence(
    item_id: str,
    filename: str,
    file_url: str,
    file_type: str = "document",
    comment: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Add evidence to action item"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    evidence = {
        "id": str(uuid.uuid4()),
        "filename": filename,
        "file_url": file_url,
        "file_type": file_type,
        "uploaded_by": user.get("id"),
        "uploaded_by_name": user.get("name") or user.get("email"),
        "uploaded_at": datetime.now(timezone.utc),
        "comment": comment
    }
    
    await deps.db.action_items.update_one(
        {"id": item_id, "tenant_id": tenant_id},
        {"$push": {"evidences": evidence}, "$set": {"updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"success": True, "evidence_id": evidence["id"], "message": "Evidência adicionada"}

# ==================== EVENTOS + PRESENÇA ====================

@router.post("/events/create")
async def create_event(
    event: EventCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create event - RH/admin only"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    event_id = str(uuid.uuid4())
    public_id = generate_event_public_id()
    now = datetime.now(timezone.utc)
    
    event_doc = {
        "_id": event_id,
        "id": event_id,
        "tenant_id": tenant_id,
        "public_id": public_id,
        "title": event.title,
        "event_type": event.event_type.value,
        "description": event.description,
        "status": EventStatus.SCHEDULED.value,
        "scheduled_date": event.scheduled_date,
        "duration_minutes": event.duration_minutes,
        "location": event.location,
        "instructor": event.instructor,
        "max_participants": event.max_participants,
        "target_departments": event.target_departments,
        "requires_attendance": event.requires_attendance,
        "requires_ata": event.requires_ata,
        "has_ata": False,
        "attachments": [],
        "attendance": [],
        "created_by": user.get("id"),
        "created_by_name": user.get("name") or user.get("email"),
        "created_at": now,
        "closed_at": None
    }
    
    await deps.db.events.insert_one(event_doc)
    
    return {"success": True, "id": event_id, "public_id": public_id, "message": "Evento criado com sucesso"}

@router.get("/events/list")
async def list_events(
    status: Optional[str] = None,
    event_type: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """List events for tenant"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    query = {"tenant_id": tenant_id}
    if status:
        query["status"] = status
    if event_type:
        query["event_type"] = event_type
    
    events = await deps.db.events.find(query, {"_id": 0}).sort("scheduled_date", -1).to_list(200)
    
    # Add attendance count
    for event in events:
        event["attendance_count"] = len(event.get("attendance", []))
    
    return events

@router.get("/events/{event_id}")
async def get_event(
    event_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get event details"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    event = await deps.db.events.find_one({"id": event_id, "tenant_id": tenant_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    event["attendance_count"] = len(event.get("attendance", []))
    return event

@router.put("/events/{event_id}/update")
async def update_event(
    event_id: str,
    update: EventUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update event"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await deps.db.events.update_one(
        {"id": event_id, "tenant_id": tenant_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Evento atualizado"}

@router.post("/events/{event_id}/attachments")
async def add_event_attachment(
    event_id: str,
    filename: str,
    file_url: str,
    file_type: str = "material",
    description: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Add attachment to event (ata, material, photo, certificate)"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    attachment = {
        "id": str(uuid.uuid4()),
        "filename": filename,
        "file_url": file_url,
        "file_type": file_type,
        "description": description,
        "uploaded_by": user.get("id"),
        "uploaded_at": now
    }
    
    update_data = {"$push": {"attachments": attachment}, "$set": {"updated_at": now}}
    
    # If it's an ata, mark has_ata as true
    if file_type == "ata":
        update_data["$set"]["has_ata"] = True
    
    await deps.db.events.update_one(
        {"id": event_id, "tenant_id": tenant_id},
        update_data
    )
    
    return {"success": True, "attachment_id": attachment["id"], "message": "Anexo adicionado"}

@router.post("/events/{event_id}/close")
async def close_event(
    event_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Close/complete an event"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    event = await deps.db.events.find_one({"id": event_id, "tenant_id": tenant_id})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    # Check if ata is required
    if event.get("requires_ata") and not event.get("has_ata"):
        raise HTTPException(status_code=400, detail="Evento requer ata para ser encerrado")
    
    await deps.db.events.update_one(
        {"id": event_id},
        {"$set": {"status": EventStatus.COMPLETED.value, "closed_at": now, "updated_at": now}}
    )
    
    # Audit log
    await deps.db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "action": "event_closed",
        "entity_type": "event",
        "entity_id": event_id,
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"title": event.get("title"), "attendance_count": len(event.get("attendance", []))},
        "created_at": now
    })
    
    return {"success": True, "message": "Evento encerrado"}

@router.get("/events/{event_id}/attendance")
async def get_event_attendance(
    event_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get event attendance list"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    event = await deps.db.events.find_one({"id": event_id, "tenant_id": tenant_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    return {
        "event_id": event_id,
        "title": event.get("title"),
        "attendance": event.get("attendance", []),
        "total": len(event.get("attendance", []))
    }

@router.get("/events/{event_id}/attendance-export")
async def export_event_attendance(
    event_id: str,
    format: str = "csv",
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Export event attendance as CSV"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    event = await deps.db.events.find_one({"id": event_id, "tenant_id": tenant_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    attendance = event.get("attendance", [])
    
    if format == "csv":
        import csv
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Nome", "Email", "Setor", "Método Check-in", "Data/Hora"])
        for a in attendance:
            writer.writerow([
                a.get("colaborador_name", ""),
                a.get("colaborador_email", ""),
                a.get("department", ""),
                a.get("check_in_method", ""),
                a.get("check_in_at", "")
            ])
        
        output.seek(0)
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=presenca_{event_id}.csv"}
        )
    
    return {"attendance": attendance}

# PUBLIC ENDPOINTS FOR CHECK-IN

@router.get("/events/public/{event_public_id}/info")
async def get_public_event_info(event_public_id: str):
    """Get public event info for check-in page"""
    event = await deps.db.events.find_one({"public_id": event_public_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    if event.get("status") not in [EventStatus.SCHEDULED.value, EventStatus.IN_PROGRESS.value]:
        raise HTTPException(status_code=400, detail="Evento não está aberto para check-in")
    
    # Get tenant name
    tenant = await deps.db.tenants.find_one({"id": event["tenant_id"]}, {"_id": 0})
    if not tenant:
        tenant = await deps.db.empresas.find_one({"id": event["tenant_id"]}, {"_id": 0})
    
    return {
        "public_id": event["public_id"],
        "title": event["title"],
        "event_type": event["event_type"],
        "scheduled_date": event["scheduled_date"],
        "location": event["location"],
        "company_name": tenant.get("name") or tenant.get("razao_social", "Empresa") if tenant else "Empresa"
    }

@router.post("/events/checkin")
async def event_checkin(
    event_public_id: str,
    colaborador_email: str,
    colaborador_name: str,
    check_in_method: str = "portal",
    request: Request = None
):
    """Public check-in for event"""
    event = await deps.db.events.find_one({"public_id": event_public_id})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    if event.get("status") not in [EventStatus.SCHEDULED.value, EventStatus.IN_PROGRESS.value]:
        raise HTTPException(status_code=400, detail="Evento não está aberto para check-in")
    
    # Check if already checked in
    existing = [a for a in event.get("attendance", []) if a.get("colaborador_email") == colaborador_email]
    if existing:
        raise HTTPException(status_code=400, detail="Check-in já realizado")
    
    # Check max participants
    if event.get("max_participants") and len(event.get("attendance", [])) >= event["max_participants"]:
        raise HTTPException(status_code=400, detail="Evento lotado")
    
    now = datetime.now(timezone.utc)
    
    # Try to find colaborador in database
    colab = await deps.db.colaboradores.find_one({"email": colaborador_email, "tenant_id": event["tenant_id"]}, {"_id": 0})
    
    attendance_record = {
        "id": str(uuid.uuid4()),
        "colaborador_id": colab.get("id") if colab else None,
        "colaborador_name": colaborador_name,
        "colaborador_email": colaborador_email,
        "department": colab.get("setor_nome") if colab else None,
        "check_in_method": check_in_method,
        "check_in_at": now,
        "device_info": request.headers.get("user-agent", "")[:200] if request else None,
        "ip_address": request.client.host if request and request.client else None
    }
    
    await deps.db.events.update_one(
        {"id": event["id"]},
        {"$push": {"attendance": attendance_record}, "$set": {"status": EventStatus.IN_PROGRESS.value}}
    )
    
    return {"success": True, "message": "Check-in realizado com sucesso!", "name": colaborador_name}

@router.post("/events/kiosk-checkin")
async def kiosk_event_checkin(
    event_public_id: str,
    colaborador_cpf: str,
    request: Request = None
):
    """Kiosk check-in using CPF"""
    event = await deps.db.events.find_one({"public_id": event_public_id})
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    if event.get("status") not in [EventStatus.SCHEDULED.value, EventStatus.IN_PROGRESS.value]:
        raise HTTPException(status_code=400, detail="Evento não está aberto para check-in")
    
    # Find colaborador by CPF
    colab = await deps.db.colaboradores.find_one({"cpf": colaborador_cpf, "tenant_id": event["tenant_id"]}, {"_id": 0})
    if not colab:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado. Verifique o CPF.")
    
    # Check if already checked in
    existing = [a for a in event.get("attendance", []) if a.get("colaborador_id") == colab["id"]]
    if existing:
        raise HTTPException(status_code=400, detail="Check-in já realizado")
    
    now = datetime.now(timezone.utc)
    
    attendance_record = {
        "id": str(uuid.uuid4()),
        "colaborador_id": colab["id"],
        "colaborador_name": colab.get("nome", ""),
        "colaborador_email": colab.get("email", ""),
        "department": colab.get("setor_nome"),
        "check_in_method": CheckInMethod.KIOSK.value,
        "check_in_at": now,
        "device_info": request.headers.get("user-agent", "")[:200] if request else None,
        "ip_address": request.client.host if request and request.client else None
    }
    
    await deps.db.events.update_one(
        {"id": event["id"]},
        {"$push": {"attendance": attendance_record}, "$set": {"status": EventStatus.IN_PROGRESS.value}}
    )
    
    return {"success": True, "message": f"Check-in realizado! Bem-vindo(a), {colab.get('nome', '')}!", "name": colab.get("nome", "")}

# ==================== ALERTAS ====================

@router.get("/alerts/list")
async def list_alerts(
    is_resolved: Optional[bool] = None,
    alert_type: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """List alerts for tenant"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    query = {"tenant_id": tenant_id}
    if is_resolved is not None:
        query["is_resolved"] = is_resolved
    if alert_type:
        query["alert_type"] = alert_type
    
    alerts = await deps.db.alert_instances.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return alerts

@router.post("/alerts/rules/create")
async def create_alert_rule(
    rule: AlertRuleCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create alert rule - RH/admin only"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    rule_id = str(uuid.uuid4())
    
    rule_doc = {
        "_id": rule_id,
        "id": rule_id,
        "tenant_id": tenant_id,
        "alert_type": rule.alert_type.value,
        "severity": rule.severity.value,
        "is_active": True,
        "threshold_days": rule.threshold_days,
        "notify_roles": rule.notify_roles,
        "created_at": datetime.now(timezone.utc)
    }
    
    await deps.db.alert_rules.insert_one(rule_doc)
    
    return {"success": True, "id": rule_id, "message": "Regra de alerta criada"}

@router.put("/alerts/rules/{rule_id}")
async def update_alert_rule(
    rule_id: str,
    is_active: bool,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Enable/disable alert rule"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    await deps.db.alert_rules.update_one(
        {"id": rule_id, "tenant_id": tenant_id},
        {"$set": {"is_active": is_active}}
    )
    
    return {"success": True, "message": "Regra atualizada"}

@router.post("/alerts/run")
async def run_alerts_check(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Manually run alerts check"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    alerts_created = 0
    
    # Get active rules
    rules = await deps.db.alert_rules.find({"tenant_id": tenant_id, "is_active": True}, {"_id": 0}).to_list(50)
    
    for rule in rules:
        alert_type = rule["alert_type"]
        
        if alert_type == AlertType.ACTION_OVERDUE.value:
            # Check overdue actions
            overdue_actions = await deps.db.action_items.find({
                "tenant_id": tenant_id,
                "status": {"$in": [ActionItemStatus.PENDING.value, ActionItemStatus.IN_PROGRESS.value]},
                "due_date": {"$lt": now - timedelta(days=rule.get("threshold_days", 0))}
            }, {"_id": 0}).to_list(100)
            
            for action in overdue_actions:
                # Check if alert already exists
                existing = await deps.db.alert_instances.find_one({
                    "related_entity_id": action["id"],
                    "alert_type": alert_type,
                    "is_resolved": False
                })
                if not existing:
                    await deps.db.alert_instances.insert_one({
                        "id": str(uuid.uuid4()),
                        "tenant_id": tenant_id,
                        "alert_type": alert_type,
                        "severity": rule["severity"],
                        "title": f"Ação atrasada: {action['title']}",
                        "message": f"A ação '{action['title']}' está atrasada desde {action['due_date']}",
                        "related_entity_type": "action_item",
                        "related_entity_id": action["id"],
                        "is_read": False,
                        "is_resolved": False,
                        "created_at": now
                    })
                    alerts_created += 1
        
        elif alert_type == AlertType.POLICY_NO_ACK.value:
            # Check policies with pending acks past deadline
            policies = await deps.db.policies.find({
                "tenant_id": tenant_id,
                "status": PolicyStatus.PUBLISHED.value,
                "requires_ack": True
            }, {"_id": 0}).to_list(100)
            
            for policy in policies:
                deadline = calculate_ack_deadline(
                    policy.get("published_at") or now,
                    policy.get("ack_deadline_days", 7)
                )
                if now > deadline + timedelta(days=rule.get("threshold_days", 0)):
                    pending_count = await deps.db.policy_acks.count_documents({
                        "policy_id": policy["id"],
                        "status": AckStatus.PENDING.value
                    })
                    if pending_count > 0:
                        existing = await deps.db.alert_instances.find_one({
                            "related_entity_id": policy["id"],
                            "alert_type": alert_type,
                            "is_resolved": False
                        })
                        if not existing:
                            await deps.db.alert_instances.insert_one({
                                "id": str(uuid.uuid4()),
                                "tenant_id": tenant_id,
                                "alert_type": alert_type,
                                "severity": rule["severity"],
                                "title": f"Política sem aceites: {policy['title']}",
                                "message": f"{pending_count} colaboradores ainda não aceitaram a política '{policy['title']}'",
                                "related_entity_type": "policy",
                                "related_entity_id": policy["id"],
                                "is_read": False,
                                "is_resolved": False,
                                "created_at": now
                            })
                            alerts_created += 1
        
        elif alert_type == AlertType.EVENT_NO_ATA.value:
            # Check completed events without ata
            events = await deps.db.events.find({
                "tenant_id": tenant_id,
                "status": EventStatus.COMPLETED.value,
                "requires_ata": True,
                "has_ata": False
            }, {"_id": 0}).to_list(100)
            
            for event in events:
                existing = await deps.db.alert_instances.find_one({
                    "related_entity_id": event["id"],
                    "alert_type": alert_type,
                    "is_resolved": False
                })
                if not existing:
                    await deps.db.alert_instances.insert_one({
                        "id": str(uuid.uuid4()),
                        "tenant_id": tenant_id,
                        "alert_type": alert_type,
                        "severity": rule["severity"],
                        "title": f"Evento sem ata: {event['title']}",
                        "message": f"O evento '{event['title']}' foi encerrado mas não possui ata anexada",
                        "related_entity_type": "event",
                        "related_entity_id": event["id"],
                        "is_read": False,
                        "is_resolved": False,
                        "created_at": now
                    })
                    alerts_created += 1
    
    return {"success": True, "alerts_created": alerts_created, "message": f"{alerts_created} alertas criados"}

@router.put("/alerts/{alert_id}/resolve")
async def resolve_alert(
    alert_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Mark alert as resolved"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    await deps.db.alert_instances.update_one(
        {"id": alert_id, "tenant_id": tenant_id},
        {"$set": {"is_resolved": True, "resolved_at": datetime.now(timezone.utc)}}
    )
    
    return {"success": True, "message": "Alerta resolvido"}

@router.put("/alerts/{alert_id}/read")
async def mark_alert_read(
    alert_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Mark alert as read"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    await deps.db.alert_instances.update_one(
        {"id": alert_id, "tenant_id": tenant_id},
        {"$set": {"is_read": True}}
    )
    
    return {"success": True}

# =============================================================================
# MÓDULO TELEPSICOLOGIA - SETORES ALTO RISCO
# =============================================================================

# ==================== CONFIGURAÇÃO ====================

@router.get("/company/telepsico-config")
async def get_telepsico_config(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get telepsicologia configuration for company"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    config = await deps.db.telepsico_configs.find_one({"tenant_id": tenant_id}, {"_id": 0})
    
    if not config:
        # Return default config
        default_config = TelePsicoConfig()
        return {
            "tenant_id": tenant_id,
            "enabled": default_config.enabled,
            "consultations_per_month": default_config.consultations_per_month,
            "scheduling_window_days": default_config.scheduling_window_days,
            "auto_detect_high_risk": default_config.auto_detect_high_risk,
            "risk_threshold": default_config.risk_threshold.value,
            "default_message": default_config.default_message
        }
    
    return config

@router.put("/company/telepsico-config")
async def update_telepsico_config(
    enabled: bool,
    consultations_per_month: int = 2,
    scheduling_window_days: int = 30,
    auto_detect_high_risk: bool = True,
    risk_threshold: str = "alto",
    default_message: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update telepsicologia configuration"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    config_data = {
        "tenant_id": tenant_id,
        "enabled": enabled,
        "consultations_per_month": consultations_per_month,
        "scheduling_window_days": scheduling_window_days,
        "auto_detect_high_risk": auto_detect_high_risk,
        "risk_threshold": risk_threshold,
        "default_message": default_message or TelePsicoConfig().default_message,
        "updated_at": now
    }
    
    await deps.db.telepsico_configs.update_one(
        {"tenant_id": tenant_id},
        {"$set": config_data},
        upsert=True
    )
    
    return {"success": True, "message": "Configuração atualizada"}

# ==================== SETORES ALTO RISCO ====================

@router.get("/nr1/high-risk-sectors")
async def get_high_risk_sectors(
    round_id: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get sectors with high psychosocial risk from NR-1 rounds"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    # Get config for risk threshold
    config = await deps.db.telepsico_configs.find_one({"tenant_id": tenant_id}, {"_id": 0})
    threshold = config.get("risk_threshold", "alto") if config else "alto"
    
    high_risk_sectors = []
    
    # First, try to get from high_risk_sectors collection (populated by demo seed or other sources)
    hr_query = {"company_id": tenant_id}
    if round_id:
        hr_query["round_id"] = round_id
    
    cached_sectors = await deps.db.high_risk_sectors.find(hr_query, {"_id": 0}).to_list(100)
    
    if cached_sectors:
        return cached_sectors
    
    # Fallback: Build query for campaigns (rounds) from survey_campaigns
    campaign_query = {"tenant_id": tenant_id, "status": "closed"}
    if round_id:
        campaign_query["id"] = round_id
    
    # Get closed campaigns
    campaigns = await deps.db.survey_campaigns.find(campaign_query, {"_id": 0}).sort("end_date", -1).to_list(10)
    
    # Also try nr1_campaigns
    if not campaigns:
        nr1_query = {"company_id": tenant_id, "status": {"$in": ["closed", "encerrada"]}}
        if round_id:
            nr1_query["id"] = round_id
        campaigns = await deps.db.nr1_campaigns.find(nr1_query, {"_id": 0}).sort("end_date", -1).to_list(10)
    
    for campaign in campaigns:
        # Get responses grouped by sector
        pipeline = [
            {"$match": {"campaign_id": campaign["id"], "tenant_id": tenant_id}},
            {"$group": {
                "_id": "$setor_id",
                "setor_nome": {"$first": "$setor_nome"},
                "total_responses": {"$sum": 1},
                "avg_score": {"$avg": "$score"},
                "risk_factors": {"$push": "$risk_factors"}
            }}
        ]
        
        sector_results = await deps.db.survey_responses.aggregate(pipeline).to_list(100)
        
        for sector in sector_results:
            if not sector["_id"]:
                continue
                
            # Calculate risk level
            avg_score = sector.get("avg_score", 0)
            risk_level = calculate_risk_level(avg_score)
            
            # Check if meets threshold
            threshold_levels = {
                "baixo": [RiskLevel.BAIXO, RiskLevel.MODERADO, RiskLevel.ALTO, RiskLevel.CRITICO],
                "moderado": [RiskLevel.MODERADO, RiskLevel.ALTO, RiskLevel.CRITICO],
                "alto": [RiskLevel.ALTO, RiskLevel.CRITICO],
                "critico": [RiskLevel.CRITICO],
            }
            
            if risk_level not in threshold_levels.get(threshold, [RiskLevel.ALTO, RiskLevel.CRITICO]):
                continue
            
            # Get employee count for this sector
            employee_count = await deps.db.colaboradores.count_documents({
                "tenant_id": tenant_id,
                "setor_id": sector["_id"],
                "ativo": True
            })
            
            # Check if preventive plan exists
            existing_plan = await deps.db.preventive_plans.find_one({
                "tenant_id": tenant_id,
                "sector_id": sector["_id"],
                "round_id": campaign["id"]
            }, {"_id": 0})
            
            high_risk_sectors.append({
                "sector_id": sector["_id"],
                "sector_name": sector.get("setor_nome", "Setor"),
                "round_id": campaign["id"],
                "round_name": campaign.get("name", "Rodada"),
                "risk_level": risk_level.value,
                "risk_score": round(avg_score, 1),
                "employee_count": employee_count,
                "response_count": sector["total_responses"],
                "detected_at": campaign.get("end_date"),
                "has_preventive_plan": existing_plan is not None,
                "preventive_plan_id": existing_plan.get("id") if existing_plan else None,
                "preventive_plan_status": existing_plan.get("status") if existing_plan else None
            })
    
    return high_risk_sectors

# ==================== PLANO PREVENTIVO ====================

@router.post("/nr1/preventive-plan/create")
async def create_preventive_plan(
    sector_id: str,
    sector_name: str,
    round_id: str,
    round_name: str,
    risk_level: str,
    risk_score: float,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create preventive plan for high-risk sector"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    # Check if plan already exists
    existing = await deps.db.preventive_plans.find_one({
        "tenant_id": tenant_id,
        "sector_id": sector_id,
        "round_id": round_id
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="Plano preventivo já existe para este setor/rodada")
    
    plan_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    # Get employee count
    employee_count = await deps.db.colaboradores.count_documents({
        "tenant_id": tenant_id,
        "setor_id": sector_id,
        "ativo": True
    })
    
    plan_doc = {
        "_id": plan_id,
        "id": plan_id,
        "tenant_id": tenant_id,
        "sector_id": sector_id,
        "sector_name": sector_name,
        "round_id": round_id,
        "round_name": round_name,
        "status": PreventivePlanStatus.OPEN.value,
        "risk_level": risk_level,
        "risk_score": risk_score,
        "employee_count": employee_count,
        "convocations_sent": 0,
        "convocations_scheduled": 0,
        "convocations_completed": 0,
        "checklist": DEFAULT_PREVENTIVE_CHECKLIST.copy(),
        "created_by": user.get("id"),
        "created_at": now,
        "updated_at": None,
        "completed_at": None
    }
    
    await deps.db.preventive_plans.insert_one(plan_doc)
    
    # Audit log
    await deps.db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "action": "preventive_plan_created",
        "entity_type": "preventive_plan",
        "entity_id": plan_id,
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "details": {"sector": sector_name, "round": round_name, "risk_level": risk_level},
        "created_at": now
    })
    
    return {"success": True, "id": plan_id, "message": "Plano preventivo criado"}

@router.get("/nr1/preventive-plan/{plan_id}")
async def get_preventive_plan(
    plan_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get preventive plan details"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    plan = await deps.db.preventive_plans.find_one({"id": plan_id, "tenant_id": tenant_id}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    # Get convocations for this plan
    convocations = await deps.db.telepsico_convocations.find({
        "tenant_id": tenant_id,
        "sector_id": plan["sector_id"],
        "round_id": plan["round_id"]
    }, {"_id": 0}).to_list(1000)
    
    plan["convocations"] = convocations
    
    return plan

@router.put("/nr1/preventive-plan/{plan_id}/status")
async def update_preventive_plan_status(
    plan_id: str,
    status: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update preventive plan status"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    update_data = {"status": status, "updated_at": now}
    if status == PreventivePlanStatus.COMPLETED.value:
        update_data["completed_at"] = now
    
    await deps.db.preventive_plans.update_one(
        {"id": plan_id, "tenant_id": tenant_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Status atualizado"}

@router.post("/nr1/preventive-plan/{plan_id}/checklist/complete")
async def complete_checklist_item(
    plan_id: str,
    item_id: str,
    evidence_url: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Complete a checklist item in preventive plan"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    plan = await deps.db.preventive_plans.find_one({"id": plan_id, "tenant_id": tenant_id})
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    # Update checklist item
    checklist = plan.get("checklist", [])
    for item in checklist:
        if item["id"] == item_id:
            item["completed"] = True
            item["completed_at"] = now.isoformat()
            item["completed_by"] = user.get("name") or user.get("email")
            if evidence_url:
                item["evidence_url"] = evidence_url
            break
    
    await deps.db.preventive_plans.update_one(
        {"id": plan_id},
        {"$set": {"checklist": checklist, "updated_at": now}}
    )
    
    return {"success": True, "message": "Item concluído"}

# ==================== CONVOCAÇÕES ====================

@router.get("/nr1/preventive-plan/{plan_id}/colaboradores")
async def get_sector_colaboradores(
    plan_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get colaboradores from sector for convocation"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    plan = await deps.db.preventive_plans.find_one({"id": plan_id, "tenant_id": tenant_id}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    # Get colaboradores from sector
    colaboradores = await deps.db.colaboradores.find({
        "tenant_id": tenant_id,
        "setor_id": plan["sector_id"],
        "ativo": True
    }, {"_id": 0}).to_list(1000)
    
    # Get existing convocations
    convocations = await deps.db.telepsico_convocations.find({
        "tenant_id": tenant_id,
        "sector_id": plan["sector_id"],
        "round_id": plan["round_id"]
    }, {"_id": 0}).to_list(1000)
    
    convocation_map = {c["colaborador_id"]: c for c in convocations}
    
    result = []
    for colab in colaboradores:
        conv = convocation_map.get(colab["id"])
        result.append({
            "colaborador_id": colab["id"],
            "name": colab.get("nome", ""),
            "email": colab.get("email", ""),
            "cargo": colab.get("cargo_nome", ""),
            "has_convocation": conv is not None,
            "convocation_status": conv.get("status") if conv else None,
            "convocation_id": conv.get("id") if conv else None
        })
    
    return result

@router.post("/nr1/preventive-plan/{plan_id}/invite")
async def send_convocations(
    plan_id: str,
    colaborador_ids: List[str],
    custom_message: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Send convocations to colaboradores"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    plan = await deps.db.preventive_plans.find_one({"id": plan_id, "tenant_id": tenant_id})
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    # Get config for default message
    config = await deps.db.telepsico_configs.find_one({"tenant_id": tenant_id}, {"_id": 0})
    message = custom_message or (config.get("default_message") if config else TelePsicoConfig().default_message)
    
    created_count = 0
    
    for colab_id in colaborador_ids:
        # Check if already has convocation
        existing = await deps.db.telepsico_convocations.find_one({
            "tenant_id": tenant_id,
            "colaborador_id": colab_id,
            "round_id": plan["round_id"]
        })
        
        if existing:
            continue
        
        # Get colaborador info
        colab = await deps.db.colaboradores.find_one({"id": colab_id, "tenant_id": tenant_id}, {"_id": 0})
        if not colab:
            continue
        
        conv_id = str(uuid.uuid4())
        convocation = {
            "_id": conv_id,
            "id": conv_id,
            "tenant_id": tenant_id,
            "colaborador_id": colab_id,
            "colaborador_name": colab.get("nome", ""),
            "colaborador_email": colab.get("email", ""),
            "sector_id": plan["sector_id"],
            "sector_name": plan["sector_name"],
            "round_id": plan["round_id"],
            "status": ConvocationStatus.SENT.value,
            "message": message,
            "message_sent_at": now,
            "wants_scheduling": None,
            "scheduling_notes": None,
            "consultation_date": None,
            "consultation_link": None,
            "created_at": now
        }
        
        await deps.db.telepsico_convocations.insert_one(convocation)
        created_count += 1
    
    # Update plan stats
    await deps.db.preventive_plans.update_one(
        {"id": plan_id},
        {"$inc": {"convocations_sent": created_count}, "$set": {"updated_at": now, "status": PreventivePlanStatus.IN_PROGRESS.value}}
    )
    
    return {"success": True, "created": created_count, "message": f"{created_count} convocações enviadas"}

@router.put("/nr1/convocation/{convocation_id}")
async def update_convocation(
    convocation_id: str,
    status: Optional[str] = None,
    wants_scheduling: Optional[bool] = None,
    scheduling_notes: Optional[str] = None,
    consultation_date: Optional[str] = None,
    consultation_link: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update convocation (scheduling, notes, etc.)"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    convocation = await deps.db.telepsico_convocations.find_one({"id": convocation_id, "tenant_id": tenant_id})
    if not convocation:
        raise HTTPException(status_code=404, detail="Convocação não encontrada")
    
    update_data = {"updated_at": now}
    
    if status:
        update_data["status"] = status
    if wants_scheduling is not None:
        update_data["wants_scheduling"] = wants_scheduling
        if wants_scheduling:
            update_data["status"] = ConvocationStatus.WANTS_SCHEDULING.value
    if scheduling_notes is not None:
        update_data["scheduling_notes"] = scheduling_notes
    if consultation_date:
        update_data["consultation_date"] = datetime.fromisoformat(consultation_date.replace('Z', '+00:00'))
        update_data["status"] = ConvocationStatus.SCHEDULED.value
    if consultation_link:
        update_data["consultation_link"] = consultation_link
    
    await deps.db.telepsico_convocations.update_one({"id": convocation_id}, {"$set": update_data})
    
    # Update plan stats if status changed to scheduled or completed
    if status in [ConvocationStatus.SCHEDULED.value, ConvocationStatus.COMPLETED.value]:
        inc_field = "convocations_scheduled" if status == ConvocationStatus.SCHEDULED.value else "convocations_completed"
        await deps.db.preventive_plans.update_one(
            {"sector_id": convocation["sector_id"], "round_id": convocation["round_id"], "tenant_id": tenant_id},
            {"$inc": {inc_field: 1}}
        )
    
    return {"success": True, "message": "Convocação atualizada"}

@router.post("/nr1/convocation/{convocation_id}/complete")
async def complete_consultation(
    convocation_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Mark consultation as completed"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa"]:
        raise HTTPException(status_code=403, detail="Acesso restrito a RH/Admin")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    convocation = await deps.db.telepsico_convocations.find_one({"id": convocation_id, "tenant_id": tenant_id})
    if not convocation:
        raise HTTPException(status_code=404, detail="Convocação não encontrada")
    
    await deps.db.telepsico_convocations.update_one(
        {"id": convocation_id},
        {"$set": {
            "status": ConvocationStatus.COMPLETED.value,
            "consultation_completed_at": now,
            "updated_at": now
        }}
    )
    
    # Update plan stats
    await deps.db.preventive_plans.update_one(
        {"sector_id": convocation["sector_id"], "round_id": convocation["round_id"], "tenant_id": tenant_id},
        {"$inc": {"convocations_completed": 1}}
    )
    
    return {"success": True, "message": "Consulta marcada como realizada"}

# ==================== COLABORADOR - MINHAS CONSULTAS ====================

@router.get("/telepsico/my-appointments")
async def get_my_appointments(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get appointments for current colaborador"""
    user = await _get_user(credentials)
    
    # Find convocations by email
    convocations = await deps.db.telepsico_convocations.find({
        "colaborador_email": user.get("email"),
        "status": {"$in": [ConvocationStatus.SCHEDULED.value, ConvocationStatus.COMPLETED.value]}
    }, {"_id": 0}).sort("consultation_date", -1).to_list(20)
    
    return convocations

# ==================== RELATÓRIOS ====================

@router.get("/nr1/preventive-plan/{plan_id}/stats-aggregate")
async def get_plan_aggregate_stats(
    plan_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get aggregate stats for preventive plan (no individual data exposed)"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    plan = await deps.db.preventive_plans.find_one({"id": plan_id, "tenant_id": tenant_id}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    # Aggregate stats
    pipeline = [
        {"$match": {"tenant_id": tenant_id, "sector_id": plan["sector_id"], "round_id": plan["round_id"]}},
        {"$group": {
            "_id": "$status",
            "count": {"$sum": 1}
        }}
    ]
    
    status_stats = await deps.db.telepsico_convocations.aggregate(pipeline).to_list(10)
    
    by_status = {s["_id"]: s["count"] for s in status_stats}
    
    return {
        "plan_id": plan_id,
        "sector_name": plan["sector_name"],
        "round_name": plan["round_name"],
        "risk_level": plan["risk_level"],
        "total_employees": plan["employee_count"],
        "convocations_sent": plan["convocations_sent"],
        "by_status": by_status,
        "checklist_progress": sum(1 for item in plan.get("checklist", []) if item.get("completed")) / len(plan.get("checklist", [1])) * 100,
        "plan_status": plan["status"]
    }

@router.get("/telepsico/monthly-report")
async def get_monthly_report(
    month: int,
    year: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get monthly report of telepsicologia consultations"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa", "auditor_readonly"]:
        raise HTTPException(status_code=403, detail="Acesso restrito")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    # Date range for the month
    start_date = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    
    # Get convocations for the month
    convocations = await deps.db.telepsico_convocations.find({
        "tenant_id": tenant_id,
        "message_sent_at": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(10000)
    
    # Aggregate by sector
    sector_stats = {}
    for conv in convocations:
        sector = conv.get("sector_name", "Desconhecido")
        if sector not in sector_stats:
            sector_stats[sector] = {"sent": 0, "scheduled": 0, "completed": 0, "declined": 0, "wants_scheduling": 0}
        
        sector_stats[sector]["sent"] += 1
        status = conv.get("status", "")
        if status == ConvocationStatus.SCHEDULED.value:
            sector_stats[sector]["scheduled"] += 1
        elif status == ConvocationStatus.COMPLETED.value:
            sector_stats[sector]["completed"] += 1
        elif status == ConvocationStatus.DECLINED.value:
            sector_stats[sector]["declined"] += 1
        elif status == ConvocationStatus.WANTS_SCHEDULING.value:
            sector_stats[sector]["wants_scheduling"] += 1
    
    by_sector = [{"sector": k, **v} for k, v in sector_stats.items()]
    
    # Calculate rates
    total_sent = len(convocations)
    total_completed = sum(1 for c in convocations if c.get("status") == ConvocationStatus.COMPLETED.value)
    total_declined = sum(1 for c in convocations if c.get("status") == ConvocationStatus.DECLINED.value)
    total_scheduled = sum(1 for c in convocations if c.get("status") == ConvocationStatus.SCHEDULED.value)
    total_wants = sum(1 for c in convocations if c.get("status") == ConvocationStatus.WANTS_SCHEDULING.value)
    
    # Get preventive plans for the month
    plans = await deps.db.preventive_plans.find({
        "tenant_id": tenant_id,
        "created_at": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(100)
    
    # Get high-risk sectors count
    high_risk_sectors = await deps.db.preventive_plans.count_documents({
        "tenant_id": tenant_id,
        "status": {"$ne": "archived"}
    })
    
    return {
        "month": month,
        "year": year,
        "tenant_id": tenant_id,
        "period_label": f"{month:02d}/{year}",
        "summary": {
            "total_convocations": total_sent,
            "total_scheduled": total_scheduled,
            "total_completed": total_completed,
            "total_declined": total_declined,
            "total_wants_scheduling": total_wants,
            "total_pending": total_sent - total_completed - total_declined - total_scheduled - total_wants,
            "completion_rate": round((total_completed / total_sent * 100) if total_sent > 0 else 0, 1),
            "acceptance_rate": round(((total_completed + total_scheduled + total_wants) / total_sent * 100) if total_sent > 0 else 0, 1),
            "decline_rate": round((total_declined / total_sent * 100) if total_sent > 0 else 0, 1)
        },
        "by_sector": by_sector,
        "plans_created": len(plans),
        "active_high_risk_sectors": high_risk_sectors
    }


@router.get("/telepsico/report/consolidated")
async def get_consolidated_report(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get consolidated annual report of telepsicologia program"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin", "rh", "empresa_admin", "empresa", "auditor_readonly"]:
        raise HTTPException(status_code=403, detail="Acesso restrito")
    
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    now = datetime.now(timezone.utc)
    
    # Get all convocations
    all_convocations = await deps.db.telepsico_convocations.find({
        "tenant_id": tenant_id
    }, {"_id": 0}).to_list(10000)
    
    # Get all preventive plans
    all_plans = await deps.db.preventive_plans.find({
        "tenant_id": tenant_id
    }, {"_id": 0}).to_list(100)
    
    # Monthly breakdown for last 12 months
    monthly_data = []
    for i in range(12):
        target_month = now.month - i
        target_year = now.year
        if target_month <= 0:
            target_month += 12
            target_year -= 1
        
        start_date = datetime(target_year, target_month, 1, tzinfo=timezone.utc)
        if target_month == 12:
            end_date = datetime(target_year + 1, 1, 1, tzinfo=timezone.utc)
        else:
            end_date = datetime(target_year, target_month + 1, 1, tzinfo=timezone.utc)
        
        month_convocations = []
        for c in all_convocations:
            sent_at = c.get("message_sent_at")
            if sent_at:
                # Handle both aware and naive datetimes
                if sent_at.tzinfo is None:
                    sent_at = sent_at.replace(tzinfo=timezone.utc)
                if start_date <= sent_at < end_date:
                    month_convocations.append(c)
        
        completed = sum(1 for c in month_convocations if c.get("status") == ConvocationStatus.COMPLETED.value)
        
        monthly_data.append({
            "month": target_month,
            "year": target_year,
            "label": f"{target_month:02d}/{target_year}",
            "convocations": len(month_convocations),
            "completed": completed,
            "completion_rate": round((completed / len(month_convocations) * 100) if month_convocations else 0, 1)
        })
    
    monthly_data.reverse()  # Chronological order
    
    # Sector analysis
    sector_analysis = {}
    for conv in all_convocations:
        sector = conv.get("sector_name", "Desconhecido")
        if sector not in sector_analysis:
            sector_analysis[sector] = {
                "total": 0, "completed": 0, "declined": 0, 
                "risk_level": conv.get("risk_level", "N/A")
            }
        sector_analysis[sector]["total"] += 1
        if conv.get("status") == ConvocationStatus.COMPLETED.value:
            sector_analysis[sector]["completed"] += 1
        elif conv.get("status") == ConvocationStatus.DECLINED.value:
            sector_analysis[sector]["declined"] += 1
    
    sectors_list = []
    for name, data in sector_analysis.items():
        sectors_list.append({
            "name": name,
            "total_convocations": data["total"],
            "completed": data["completed"],
            "declined": data["declined"],
            "completion_rate": round((data["completed"] / data["total"] * 100) if data["total"] > 0 else 0, 1),
            "risk_level": data["risk_level"]
        })
    
    # Sort by total convocations descending
    sectors_list.sort(key=lambda x: x["total_convocations"], reverse=True)
    
    # Calculate totals
    total_convocations = len(all_convocations)
    total_completed = sum(1 for c in all_convocations if c.get("status") == ConvocationStatus.COMPLETED.value)
    total_declined = sum(1 for c in all_convocations if c.get("status") == ConvocationStatus.DECLINED.value)
    total_scheduled = sum(1 for c in all_convocations if c.get("status") == ConvocationStatus.SCHEDULED.value)
    
    # Plans by status
    active_plans = sum(1 for p in all_plans if p.get("status") in ["active", "in_progress"])
    completed_plans = sum(1 for p in all_plans if p.get("status") == "completed")
    
    return {
        "generated_at": now.isoformat(),
        "tenant_id": tenant_id,
        "overall": {
            "total_convocations": total_convocations,
            "total_completed": total_completed,
            "total_scheduled": total_scheduled,
            "total_declined": total_declined,
            "overall_completion_rate": round((total_completed / total_convocations * 100) if total_convocations > 0 else 0, 1),
            "overall_acceptance_rate": round(((total_completed + total_scheduled) / total_convocations * 100) if total_convocations > 0 else 0, 1),
            "total_plans": len(all_plans),
            "active_plans": active_plans,
            "completed_plans": completed_plans
        },
        "monthly_trend": monthly_data,
        "by_sector": sectors_list,
        "insights": generate_telepsico_insights(total_convocations, total_completed, total_declined, sectors_list)
    }


def generate_telepsico_insights(total: int, completed: int, declined: int, sectors: list) -> list:
    """Generate actionable insights from telepsicologia data"""
    insights = []
    
    if total == 0:
        insights.append({
            "type": "info",
            "icon": "info",
            "message": "Nenhuma convocação registrada ainda. Crie planos preventivos para setores de alto risco."
        })
        return insights
    
    completion_rate = (completed / total * 100) if total > 0 else 0
    decline_rate = (declined / total * 100) if total > 0 else 0
    
    # Completion rate insights
    if completion_rate >= 70:
        insights.append({
            "type": "success",
            "icon": "check-circle",
            "message": f"Excelente! Taxa de adesão de {completion_rate:.0f}% indica boa receptividade ao programa."
        })
    elif completion_rate >= 40:
        insights.append({
            "type": "warning",
            "icon": "alert-triangle",
            "message": f"Taxa de adesão moderada ({completion_rate:.0f}%). Considere reforçar a comunicação sobre os benefícios."
        })
    else:
        insights.append({
            "type": "error",
            "icon": "x-circle",
            "message": f"Taxa de adesão baixa ({completion_rate:.0f}%). Revise a abordagem e considere ações de engajamento."
        })
    
    # Decline rate insight
    if decline_rate > 30:
        insights.append({
            "type": "warning",
            "icon": "user-x",
            "message": f"{decline_rate:.0f}% dos colaboradores recusaram. Avalie possíveis barreiras ou estigmas."
        })
    
    # Sector-specific insights
    if sectors:
        highest_completion = max(sectors, key=lambda x: x["completion_rate"])
        lowest_completion = min(sectors, key=lambda x: x["completion_rate"])
        
        if highest_completion["completion_rate"] > lowest_completion["completion_rate"] + 20:
            insights.append({
                "type": "info",
                "icon": "bar-chart",
                "message": f"'{highest_completion['name']}' tem melhor adesão ({highest_completion['completion_rate']:.0f}%). Analise práticas que podem ser replicadas."
            })
    
    return insights

# ============ ATAS E TREINAMENTOS ENDPOINTS ============

class AtaCreate(BaseModel):
    """Create meeting minutes (ata) request"""
    title: str
    ata_type: str = "reuniao"  # reuniao, treinamento, sipat, dds, comite, auditoria
    date: str
    time: Optional[str] = None
    location: Optional[str] = None
    duration_minutes: int = 60
    description: Optional[str] = None
    objectives: Optional[str] = None
    topics_discussed: Optional[str] = None
    decisions: Optional[str] = None
    action_items: Optional[str] = None
    next_meeting: Optional[str] = None
    attachments: List[Dict] = []
    participants: List[Dict] = []


class AtaSign(BaseModel):
    """Sign ata request"""
    signed_by: str
    signed_by_id: str


@router.get("/evidencias/atas/{tenant_id}")
async def list_atas(tenant_id: str, current_user: dict = Depends(get_current_user_wrapper)):
    """List all meeting minutes for a tenant"""
    await _require_access(tenant_id, current_user)
    
    atas = await deps.db.atas.find(
        {"tenant_id": tenant_id},
        {"_id": 0}
    ).sort("date", -1).to_list(200)
    
    return atas


@router.post("/evidencias/atas")
async def create_ata(data: AtaCreate, current_user: dict = Depends(get_current_user_wrapper)):
    """Create a new meeting minutes record"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata_id = str(uuid.uuid4())
    ata = {
        "id": ata_id,
        "tenant_id": tenant_id,
        "title": data.title,
        "ata_type": data.ata_type,
        "date": data.date,
        "time": data.time,
        "location": data.location,
        "duration_minutes": data.duration_minutes,
        "description": data.description,
        "objectives": data.objectives,
        "topics_discussed": data.topics_discussed,
        "decisions": data.decisions,
        "action_items": data.action_items,
        "next_meeting": data.next_meeting,
        "attachments": data.attachments,
        "participants": data.participants,
        "participants_count": len(data.participants),
        "status": "draft",
        "created_by": current_user["id"],
        "created_by_name": current_user.get("name") or current_user.get("email"),
        "created_at": datetime.now(timezone.utc),
        "signed_at": None,
        "signed_by": None,
        "signed_by_id": None,
        "signature_hash": None,
    }
    
    await deps.db.atas.insert_one(ata)
    
    # Return without _id
    if "_id" in ata:
        del ata["_id"]
    
    return {"message": "Ata criada com sucesso", "ata": ata}


@router.put("/evidencias/atas/{ata_id}")
async def update_ata(ata_id: str, data: AtaCreate, current_user: dict = Depends(get_current_user_wrapper)):
    """Update a meeting minutes record"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await deps.db.atas.find_one({"id": ata_id, "tenant_id": tenant_id})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    if ata.get("status") == "signed":
        raise HTTPException(status_code=400, detail="Não é possível editar uma ata assinada")
    
    update_data = {
        "title": data.title,
        "ata_type": data.ata_type,
        "date": data.date,
        "time": data.time,
        "location": data.location,
        "duration_minutes": data.duration_minutes,
        "description": data.description,
        "objectives": data.objectives,
        "topics_discussed": data.topics_discussed,
        "decisions": data.decisions,
        "action_items": data.action_items,
        "participants": data.participants,
        "participants_count": len(data.participants),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await deps.db.atas.update_one({"id": ata_id}, {"$set": update_data})
    
    return {"message": "Ata atualizada com sucesso"}


@router.post("/evidencias/atas/{ata_id}/finalize")
async def finalize_ata(ata_id: str, current_user: dict = Depends(get_current_user_wrapper)):
    """Mark ata as ready for signature"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await deps.db.atas.find_one({"id": ata_id, "tenant_id": tenant_id})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    await deps.db.atas.update_one(
        {"id": ata_id},
        {"$set": {"status": "pending_signature", "finalized_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "Ata finalizada e aguardando assinatura"}


@router.post("/evidencias/atas/{ata_id}/sign")
async def sign_ata(ata_id: str, data: AtaSign, current_user: dict = Depends(get_current_user_wrapper)):
    """Digitally sign a meeting minutes record"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await deps.db.atas.find_one({"id": ata_id, "tenant_id": tenant_id})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    if ata.get("status") == "signed":
        raise HTTPException(status_code=400, detail="Ata já está assinada")
    
    # Generate signature hash
    import hashlib
    signature_content = f"{ata_id}|{data.signed_by}|{data.signed_by_id}|{datetime.now(timezone.utc).isoformat()}"
    signature_hash = hashlib.sha256(signature_content.encode()).hexdigest()[:32].upper()
    
    signed_at = datetime.now(timezone.utc)
    
    await deps.db.atas.update_one(
        {"id": ata_id},
        {"$set": {
            "status": "signed",
            "signed_at": signed_at,
            "signed_by": data.signed_by,
            "signed_by_id": data.signed_by_id,
            "signature_hash": signature_hash
        }}
    )
    
    # Create evidence record
    evidence = {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "type": f"ata_{ata['ata_type']}",
        "title": f"Ata: {ata['title']}",
        "description": f"Ata assinada digitalmente em {signed_at.strftime('%d/%m/%Y %H:%M')}",
        "ata_id": ata_id,
        "signed_at": signed_at,
        "signed_by": data.signed_by,
        "signature_hash": signature_hash,
        "created_at": datetime.now(timezone.utc)
    }
    await deps.db.evidencias.insert_one(evidence)
    
    return {
        "message": "Ata assinada digitalmente com sucesso",
        "signature_hash": signature_hash,
        "signed_at": signed_at.isoformat()
    }


@router.get("/evidencias/atas/{ata_id}/pdf")
async def generate_ata_pdf(ata_id: str, current_user: dict = Depends(get_current_user_wrapper)):
    """Generate PDF for a signed meeting minutes"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await deps.db.atas.find_one({"id": ata_id, "tenant_id": tenant_id}, {"_id": 0})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    if ata.get("status") != "signed":
        raise HTTPException(status_code=400, detail="Apenas atas assinadas podem gerar PDF")
    
    # Get company info
    empresa = await deps.db.empresas.find_one({"id": tenant_id}, {"_id": 0, "name": 1})
    empresa_name = empresa.get("name", "Empresa") if empresa else "Empresa"
    
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.lib.units import inch
    import io
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=0.5*inch, bottomMargin=0.5*inch)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=16, textColor=colors.HexColor('#0d9488'))
    normal_style = styles['Normal']
    
    elements = []
    
    # Header
    elements.append(Paragraph(empresa_name, title_style))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(f"<b>ATA DE {ata['ata_type'].upper()}</b>", styles['Heading2']))
    elements.append(Spacer(1, 0.3*inch))
    
    # Title
    elements.append(Paragraph(f"<b>{ata['title']}</b>", styles['Heading3']))
    elements.append(Spacer(1, 0.2*inch))
    
    # Info table
    info_data = [
        ["Data:", ata.get('date', '-'), "Horário:", ata.get('time', '-')],
        ["Local:", ata.get('location', '-'), "Duração:", f"{ata.get('duration_minutes', 60)} min"],
        ["Participantes:", str(ata.get('participants_count', 0)), "", ""]
    ]
    info_table = Table(info_data, colWidths=[1.2*inch, 2*inch, 1.2*inch, 2*inch])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
        ('BACKGROUND', (2, 0), (2, -1), colors.HexColor('#f1f5f9')),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 0.3*inch))
    
    # Content sections
    if ata.get('objectives'):
        elements.append(Paragraph("<b>Objetivos:</b>", styles['Heading4']))
        elements.append(Paragraph(ata['objectives'], normal_style))
        elements.append(Spacer(1, 0.2*inch))
    
    if ata.get('topics_discussed'):
        elements.append(Paragraph("<b>Pautas Discutidas:</b>", styles['Heading4']))
        elements.append(Paragraph(ata['topics_discussed'].replace('\n', '<br/>'), normal_style))
        elements.append(Spacer(1, 0.2*inch))
    
    if ata.get('decisions'):
        elements.append(Paragraph("<b>Decisões e Encaminhamentos:</b>", styles['Heading4']))
        elements.append(Paragraph(ata['decisions'].replace('\n', '<br/>'), normal_style))
        elements.append(Spacer(1, 0.2*inch))
    
    # Signature block
    elements.append(Spacer(1, 0.5*inch))
    elements.append(Paragraph("<b>ASSINATURA DIGITAL</b>", styles['Heading4']))
    
    sig_data = [
        ["Assinado por:", ata.get('signed_by', '-')],
        ["Data/Hora:", ata.get('signed_at', '-') if isinstance(ata.get('signed_at'), str) else ata.get('signed_at', datetime.now()).strftime('%d/%m/%Y %H:%M') if ata.get('signed_at') else '-'],
        ["Hash:", ata.get('signature_hash', '-')],
    ]
    sig_table = Table(sig_data, colWidths=[1.5*inch, 4*inch])
    sig_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#ecfdf5')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#065f46')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#10b981')),
    ]))
    elements.append(sig_table)
    
    doc.build(elements)
    buffer.seek(0)
    
    from fastapi.responses import StreamingResponse
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=ata_{ata_id}.pdf"}
    )


@router.get("/evidencias/training-sessions/{tenant_id}")
async def list_training_sessions(tenant_id: str, current_user: dict = Depends(get_current_user_wrapper)):
    """List training sessions for a tenant"""
    await _require_access(tenant_id, current_user)
    
    sessions = await deps.db.training_sessions.find(
        {"tenant_id": tenant_id},
        {"_id": 0}
    ).sort("scheduled_date", -1).to_list(200)
    
    return sessions


# ============ QR CODE PRESENCE & PARTICIPANTS ============

@router.get("/evidencias/atas/{ata_id}/qrcode")
async def generate_ata_qrcode(ata_id: str, current_user: dict = Depends(get_current_user_wrapper)):
    """Generate QR code for digital presence check-in"""
    import qrcode
    import io
    import base64
    
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await deps.db.atas.find_one({"id": ata_id, "tenant_id": tenant_id}, {"_id": 0})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    # Generate check-in URL
    base_url = os.environ.get("APP_URL", "https://partner-onboarding-3.preview.emergentagent.com")
    checkin_url = f"{base_url}/checkin/{ata_id}"
    
    # Generate QR code
    qr = qrcode.QRCode(version=1, box_size=10, border=4)
    qr.add_data(checkin_url)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    
    # Return as base64
    qr_base64 = base64.b64encode(buffer.getvalue()).decode()
    
    return {
        "qrcode": f"data:image/png;base64,{qr_base64}",
        "checkin_url": checkin_url,
        "ata_id": ata_id,
        "ata_title": ata.get("title")
    }


class ParticipantCheckin(BaseModel):
    """Participant check-in request"""
    name: str
    email: Optional[str] = None
    cpf: Optional[str] = None
    sector: Optional[str] = None
    role: Optional[str] = None


@router.get("/evidencias/atas/{ata_id}/public-info")
async def get_ata_public_info(ata_id: str):
    """Get basic ata information for public checkin page (no auth required)"""
    ata = await deps.db.atas.find_one({"id": ata_id}, {"_id": 0})
    if not ata:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    
    return {
        "title": ata.get("title", "Evento"),
        "date": ata.get("date"),
        "time": ata.get("time", ""),
        "location": ata.get("location", ""),
        "ata_type": ata.get("ata_type", "reuniao"),
        "status": ata.get("status", "draft"),
        "is_open": ata.get("status") != "signed"
    }


@router.post("/evidencias/atas/{ata_id}/checkin")
async def checkin_participant(ata_id: str, data: ParticipantCheckin):
    """Register participant presence via QR code check-in (public endpoint)"""
    ata = await deps.db.atas.find_one({"id": ata_id}, {"_id": 0})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    if ata.get("status") == "signed":
        raise HTTPException(status_code=400, detail="Esta ata já foi encerrada e assinada")
    
    # Check if participant already checked in
    existing = next((p for p in ata.get("participants", []) if p.get("email") == data.email or p.get("cpf") == data.cpf), None)
    if existing:
        raise HTTPException(status_code=400, detail="Participante já registrado")
    
    participant = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "email": data.email,
        "cpf": data.cpf,
        "sector": data.sector,
        "role": data.role,
        "checked_in_at": datetime.now(timezone.utc),
        "method": "qrcode"
    }
    
    await deps.db.atas.update_one(
        {"id": ata_id},
        {
            "$push": {"participants": participant},
            "$inc": {"participants_count": 1}
        }
    )
    
    return {
        "message": "Presença registrada com sucesso!",
        "participant": participant,
        "ata_title": ata.get("title")
    }


class ParticipantImport(BaseModel):
    """Import multiple participants"""
    participants: List[Dict]


@router.post("/evidencias/atas/{ata_id}/import-participants")
async def import_participants(ata_id: str, data: ParticipantImport, current_user: dict = Depends(get_current_user_wrapper)):
    """Import participants from a list (manual or from collaborators)"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await deps.db.atas.find_one({"id": ata_id, "tenant_id": tenant_id}, {"_id": 0})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    if ata.get("status") == "signed":
        raise HTTPException(status_code=400, detail="Não é possível adicionar participantes a uma ata assinada")
    
    imported = []
    for p in data.participants:
        participant = {
            "id": str(uuid.uuid4()),
            "name": p.get("name"),
            "email": p.get("email"),
            "cpf": p.get("cpf"),
            "sector": p.get("sector"),
            "role": p.get("role"),
            "checked_in_at": datetime.now(timezone.utc),
            "method": "import"
        }
        imported.append(participant)
    
    await deps.db.atas.update_one(
        {"id": ata_id},
        {
            "$push": {"participants": {"$each": imported}},
            "$inc": {"participants_count": len(imported)}
        }
    )
    
    return {
        "message": f"{len(imported)} participantes importados com sucesso",
        "imported_count": len(imported)
    }


@router.get("/evidencias/atas/{ata_id}/participants")
async def get_ata_participants(ata_id: str, current_user: dict = Depends(get_current_user_wrapper)):
    """Get participants list for an ata"""
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    ata = await deps.db.atas.find_one({"id": ata_id, "tenant_id": tenant_id}, {"_id": 0, "participants": 1, "title": 1})
    if not ata:
        raise HTTPException(status_code=404, detail="Ata não encontrada")
    
    return {
        "ata_id": ata_id,
        "title": ata.get("title"),
        "participants": ata.get("participants", []),
        "total": len(ata.get("participants", []))
    }


@router.get("/evidencias/collaborators/{tenant_id}")
async def get_collaborators_for_import(tenant_id: str, current_user: dict = Depends(get_current_user_wrapper)):
    """Get collaborators list for importing into atas"""
    await _require_access(tenant_id, current_user)
    
    collaborators = await deps.db.colaboradores.find(
        {"empresa_id": tenant_id, "is_active": True},
        {"_id": 0, "id": 1, "name": 1, "email": 1, "cpf": 1, "sector": 1}
    ).to_list(500)
    
    return collaborators


# ============ DOSSIÊ DE CONFORMIDADE ============

@router.get("/evidencias/dossie/{tenant_id}")
async def generate_compliance_dossier(
    tenant_id: str, 
    current_user: dict = Depends(get_current_user_wrapper),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
):
    """Generate a comprehensive compliance dossier PDF with all evidence"""
    await _require_access(tenant_id, current_user)
    
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Image
    from reportlab.lib.units import inch
    import io
    
    # Get company info
    empresa = await deps.db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    empresa_name = empresa.get("name", "Empresa") if empresa else "Empresa"
    
    # Build date filter
    date_filter = {}
    if start_date:
        date_filter["$gte"] = datetime.fromisoformat(start_date)
    if end_date:
        date_filter["$lte"] = datetime.fromisoformat(end_date)
    
    # Gather all evidence
    # 1. Signed Atas
    atas_query = {"tenant_id": tenant_id, "status": "signed"}
    if date_filter:
        atas_query["signed_at"] = date_filter
    signed_atas = await deps.db.atas.find(atas_query, {"_id": 0}).to_list(100)
    
    # 2. Closed Campaigns
    campaigns_query = {"company_id": tenant_id, "status": "closed"}
    closed_campaigns = await deps.db.nr1_campaigns.find(campaigns_query, {"_id": 0}).to_list(50)
    
    # 3. Accepted Policies
    policies_query = {"tenant_id": tenant_id}
    policies = await deps.db.policies.find(policies_query, {"_id": 0}).to_list(50)
    
    # 4. Action Plans
    action_plans = await deps.db.action_plans.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(100)
    
    # 5. High-risk referrals
    referrals = await deps.db.telepsico_referrals.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(100)
    
    # Create PDF
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=0.5*inch, bottomMargin=0.5*inch)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=20, textColor=colors.HexColor('#0d9488'))
    h2_style = ParagraphStyle('H2', parent=styles['Heading2'], fontSize=14, textColor=colors.HexColor('#1e293b'))
    h3_style = ParagraphStyle('H3', parent=styles['Heading3'], fontSize=12, textColor=colors.HexColor('#334155'))
    normal_style = styles['Normal']
    
    elements = []
    
    # Cover Page
    elements.append(Spacer(1, 2*inch))
    elements.append(Paragraph(empresa_name, title_style))
    elements.append(Spacer(1, 0.5*inch))
    elements.append(Paragraph("<b>DOSSIÊ DE CONFORMIDADE NR-1</b>", styles['Heading1']))
    elements.append(Spacer(1, 0.3*inch))
    elements.append(Paragraph(f"Gerado em: {datetime.now().strftime('%d/%m/%Y às %H:%M')}", normal_style))
    if start_date or end_date:
        period = f"Período: {start_date or 'início'} a {end_date or 'atual'}"
        elements.append(Paragraph(period, normal_style))
    elements.append(PageBreak())
    
    # Table of Contents
    elements.append(Paragraph("<b>ÍNDICE</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    toc_items = [
        "1. Resumo Executivo",
        "2. Campanhas de Avaliação NR-1",
        "3. Atas e Reuniões Assinadas",
        "4. Políticas e Aceites",
        "5. Planos de Ação",
        "6. Encaminhamentos para Telepsicologia",
        "7. Conclusão"
    ]
    for item in toc_items:
        elements.append(Paragraph(item, normal_style))
    elements.append(PageBreak())
    
    # 1. Executive Summary
    elements.append(Paragraph("<b>1. RESUMO EXECUTIVO</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    summary_data = [
        ["Indicador", "Quantidade"],
        ["Campanhas NR-1 realizadas", str(len(closed_campaigns))],
        ["Atas assinadas digitalmente", str(len(signed_atas))],
        ["Políticas publicadas", str(len(policies))],
        ["Planos de ação", str(len(action_plans))],
        ["Encaminhamentos telepsicologia", str(len(referrals))],
    ]
    summary_table = Table(summary_data, colWidths=[3.5*inch, 2*inch])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ('ALIGN', (1, 0), (1, -1), 'CENTER'),
    ]))
    elements.append(summary_table)
    elements.append(PageBreak())
    
    # 2. Campaigns
    elements.append(Paragraph("<b>2. CAMPANHAS DE AVALIAÇÃO NR-1</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    if closed_campaigns:
        for i, c in enumerate(closed_campaigns[:10], 1):
            elements.append(Paragraph(f"<b>2.{i} {c.get('name', 'Campanha')}</b>", h3_style))
            # Get campaign stats
            responses = await deps.db.nr1_responses.find({"campaign_id": c["id"]}, {"_id": 0, "score_percentage": 1, "risk_level": 1}).to_list(1000)
            total_resp = len(responses)
            avg_score = sum(r["score_percentage"] for r in responses) / total_resp if total_resp > 0 else 0
            high_risk = sum(1 for r in responses if r["risk_level"] == "high")
            
            camp_info = [
                ["Data", c.get('end_date', c.get('created_at', '-'))[:10] if c.get('end_date') or c.get('created_at') else '-'],
                ["Respostas", str(total_resp)],
                ["Score médio", f"{avg_score:.1f}%"],
                ["Alto risco", f"{high_risk} ({high_risk/total_resp*100:.1f}%)" if total_resp > 0 else "0"],
            ]
            camp_table = Table(camp_info, colWidths=[2*inch, 3*inch])
            camp_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ]))
            elements.append(camp_table)
            elements.append(Spacer(1, 0.2*inch))
    else:
        elements.append(Paragraph("Nenhuma campanha encerrada no período.", normal_style))
    elements.append(PageBreak())
    
    # 3. Signed Atas
    elements.append(Paragraph("<b>3. ATAS E REUNIÕES ASSINADAS</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    if signed_atas:
        for i, ata in enumerate(signed_atas[:20], 1):
            elements.append(Paragraph(f"<b>3.{i} {ata.get('title', 'Ata')}</b>", h3_style))
            ata_info = [
                ["Tipo", ata.get('ata_type', '-').upper()],
                ["Data", ata.get('date', '-')],
                ["Participantes", str(ata.get('participants_count', 0))],
                ["Assinado por", ata.get('signed_by', '-')],
                ["Hash", ata.get('signature_hash', '-')],
            ]
            ata_table = Table(ata_info, colWidths=[2*inch, 3*inch])
            ata_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ]))
            elements.append(ata_table)
            elements.append(Spacer(1, 0.15*inch))
    else:
        elements.append(Paragraph("Nenhuma ata assinada no período.", normal_style))
    elements.append(PageBreak())
    
    # 4. Policies
    elements.append(Paragraph("<b>4. POLÍTICAS E ACEITES</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    if policies:
        policies_data = [["Política", "Aceites", "Data Publicação"]]
        for p in policies[:20]:
            accepts = await deps.db.policy_accepts.count_documents({"policy_id": p.get("id")})
            policies_data.append([
                p.get('title', '-')[:40],
                str(accepts),
                str(p.get('created_at', '-'))[:10] if p.get('created_at') else '-'
            ])
        pol_table = Table(policies_data, colWidths=[3*inch, 1*inch, 1.5*inch])
        pol_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ]))
        elements.append(pol_table)
    else:
        elements.append(Paragraph("Nenhuma política publicada.", normal_style))
    elements.append(PageBreak())
    
    # 5. Action Plans
    elements.append(Paragraph("<b>5. PLANOS DE AÇÃO</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    if action_plans:
        completed = sum(1 for p in action_plans if p.get("status") == "completed")
        in_progress = sum(1 for p in action_plans if p.get("status") == "in_progress")
        pending = sum(1 for p in action_plans if p.get("status") == "pending")
        
        elements.append(Paragraph(f"Total: {len(action_plans)} | Concluídos: {completed} | Em andamento: {in_progress} | Pendentes: {pending}", normal_style))
        elements.append(Spacer(1, 0.2*inch))
        
        ap_data = [["Ação", "Prioridade", "Status"]]
        for ap in action_plans[:15]:
            ap_data.append([
                ap.get('title', '-')[:40],
                ap.get('priority', '-'),
                ap.get('status', '-')
            ])
        ap_table = Table(ap_data, colWidths=[3*inch, 1*inch, 1.5*inch])
        ap_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ]))
        elements.append(ap_table)
    else:
        elements.append(Paragraph("Nenhum plano de ação registrado.", normal_style))
    elements.append(PageBreak())
    
    # 6. Telepsychology Referrals
    elements.append(Paragraph("<b>6. ENCAMINHAMENTOS PARA TELEPSICOLOGIA</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    
    if referrals:
        elements.append(Paragraph(f"Total de encaminhamentos: {len(referrals)}", normal_style))
        elements.append(Spacer(1, 0.1*inch))
        
        ref_data = [["Setor", "Data", "Status"]]
        for r in referrals[:15]:
            ref_data.append([
                r.get('sector_name', '-'),
                str(r.get('created_at', '-'))[:10] if r.get('created_at') else '-',
                r.get('status', '-')
            ])
        ref_table = Table(ref_data, colWidths=[2.5*inch, 1.5*inch, 1.5*inch])
        ref_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ]))
        elements.append(ref_table)
    else:
        elements.append(Paragraph("Nenhum encaminhamento registrado.", normal_style))
    elements.append(PageBreak())
    
    # 7. Conclusion
    elements.append(Paragraph("<b>7. CONCLUSÃO</b>", h2_style))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(
        f"Este dossiê comprova as ações de conformidade com a NR-1 realizadas pela {empresa_name}. "
        f"Todos os documentos foram gerados e assinados digitalmente através da plataforma NR-1 SOCIAL, "
        f"garantindo autenticidade e rastreabilidade para fins de auditoria.",
        normal_style
    ))
    elements.append(Spacer(1, 0.5*inch))
    
    # Footer with generation info
    elements.append(Paragraph("<b>INFORMAÇÕES DO DOCUMENTO</b>", h3_style))
    footer_data = [
        ["Gerado em:", datetime.now().strftime('%d/%m/%Y %H:%M:%S')],
        ["Gerado por:", current_user.get('name') or current_user.get('email')],
        ["Plataforma:", "NR-1 SOCIAL"],
        ["Hash do documento:", hashlib.sha256(f"{tenant_id}{datetime.now().isoformat()}".encode()).hexdigest()[:16].upper()],
    ]
    footer_table = Table(footer_data, colWidths=[2*inch, 4*inch])
    footer_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f1f5f9')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(footer_table)
    
    doc.build(elements)
    buffer.seek(0)
    
    from fastapi.responses import StreamingResponse
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=dossie_conformidade_{tenant_id}_{datetime.now().strftime('%Y%m%d')}.pdf"}
    )

