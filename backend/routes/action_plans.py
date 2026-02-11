"""
Action Plan Routes for Dr. Line Platform
=========================================
Endpoints for action plan and evidence management:
- Create/List/Update actions
- Status workflow (planned -> in_progress -> completed -> verified)
- Evidence uploads
- Digital signatures for completion
"""

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import uuid
import os
import sys

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from action_plan_module import (
    Action, ActionCreate, ActionUpdate, ActionStatus, ActionStatusUpdate,
    ActionCompletion, ActionPriority, ActionType,
    Evidence, EvidenceCreate, EvidenceType,
    ActionNote, ActionNoteCreate,
    ActionPlanSummary,
    generate_signature_hash, calculate_action_progress,
    create_default_actions_for_risk,
    get_action_status_label, get_priority_label, get_action_type_label
)
from rbac_module import (
    TenantContext, get_tenant_context, Permission,
    AuditActionType, log_audit_action
)

router = APIRouter(prefix="/action-plans", tags=["Action Plans"])

# Will be set by main app
db = None

def set_db(database):
    global db
    db = database

# Dependency will be injected directly from the main app's security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt

security = HTTPBearer()

# Settings will be injected
_jwt_secret = None
_jwt_algorithm = "HS256"

def set_jwt_config(secret, algorithm="HS256"):
    global _jwt_secret, _jwt_algorithm
    _jwt_secret = secret
    _jwt_algorithm = algorithm

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Authenticate user from JWT token"""
    if _jwt_secret is None:
        raise HTTPException(status_code=500, detail="JWT not configured")
    try:
        token = credentials.credentials
        payload = jwt.decode(token, _jwt_secret, algorithms=[_jwt_algorithm])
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

# =============================================================================
# ACTION ENDPOINTS
# =============================================================================

@router.get("/campaigns/{campaign_id}/actions")
async def list_campaign_actions(
    campaign_id: str,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """List all actions for a campaign"""
    ctx = get_tenant_context(current_user)
    
    # Verify campaign access
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if not ctx.validate_tenant_access(campaign):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Build query
    query = {"campaign_id": campaign_id, "tenant_id": ctx.tenant_id or campaign.get("company_id")}
    
    if status:
        query["status"] = status
    if priority:
        query["priority"] = priority
    
    actions = await db.actions.find(query).sort([("priority", 1), ("deadline", 1)]).to_list(200)
    
    # Remove MongoDB _id
    for action in actions:
        if "_id" in action:
            del action["_id"]
        # Calculate progress
        action["progress_percent"] = calculate_action_progress(action)
    
    return actions

@router.post("/campaigns/{campaign_id}/actions")
async def create_action(
    campaign_id: str,
    data: ActionCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new action for a campaign"""
    ctx = get_tenant_context(current_user)
    
    # Verify campaign access
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if not ctx.validate_tenant_access(campaign):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Create action
    action = Action(
        tenant_id=ctx.tenant_id or campaign.get("company_id"),
        campaign_id=campaign_id,
        **data.model_dump(exclude={"campaign_id"}),
        created_by=ctx.user_id
    )
    
    action_dict = action.model_dump()
    await db.actions.insert_one(action_dict)
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.ACTION_PLAN_CREATED,
        "action", action.id,
        {"campaign_id": campaign_id, "title": action.title}
    )
    
    if "_id" in action_dict:
        del action_dict["_id"]
    
    return action_dict

@router.post("/campaigns/{campaign_id}/generate-defaults")
async def generate_default_actions(
    campaign_id: str,
    risk_level: str = "medium",
    department_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Generate default recommended actions based on risk level"""
    ctx = get_tenant_context(current_user)
    
    # Verify campaign access
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if not ctx.validate_tenant_access(campaign):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    tenant_id = ctx.tenant_id or campaign.get("company_id")
    
    # Get department name if ID provided
    department_name = None
    if department_id:
        dept = await db.nr1_departments.find_one({"id": department_id})
        if dept:
            department_name = dept.get("name")
    
    # Generate actions
    actions = create_default_actions_for_risk(
        tenant_id=tenant_id,
        campaign_id=campaign_id,
        risk_level=risk_level,
        department_id=department_id,
        department_name=department_name
    )
    
    # Insert all
    if actions:
        await db.actions.insert_many(actions)
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.ACTION_PLAN_CREATED,
        "action_plan", campaign_id,
        {"generated_count": len(actions), "risk_level": risk_level}
    )
    
    return {"message": f"{len(actions)} ações geradas com sucesso", "actions": actions}

@router.get("/actions/{action_id}")
async def get_action(
    action_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a specific action with details"""
    ctx = get_tenant_context(current_user)
    
    action = await db.actions.find_one({"id": action_id})
    if not action:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    if not ctx.validate_tenant_access(action):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Get evidences
    evidences = await db.evidences.find({"action_id": action_id}).to_list(100)
    for e in evidences:
        if "_id" in e:
            del e["_id"]
    
    # Get notes
    notes = await db.action_notes.find({"action_id": action_id}).sort("created_at", -1).to_list(100)
    for n in notes:
        if "_id" in n:
            del n["_id"]
    
    if "_id" in action:
        del action["_id"]
    
    action["evidences"] = evidences
    action["notes"] = notes
    action["progress_percent"] = calculate_action_progress(action)
    
    return action

@router.put("/actions/{action_id}")
async def update_action(
    action_id: str,
    data: ActionUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update an action"""
    ctx = get_tenant_context(current_user)
    
    action = await db.actions.find_one({"id": action_id})
    if not action:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    if not ctx.validate_tenant_access(action):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Cannot edit verified or cancelled actions
    if action.get("status") in [ActionStatus.VERIFIED.value, ActionStatus.CANCELLED.value]:
        raise HTTPException(status_code=400, detail="Não é possível editar ação verificada ou cancelada")
    
    # Build update
    updates = data.model_dump(exclude_unset=True)
    updates["updated_at"] = datetime.now(timezone.utc)
    
    await db.actions.update_one({"id": action_id}, {"$set": updates})
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.ACTION_PLAN_UPDATED,
        "action", action_id,
        {"updated_fields": list(updates.keys())}
    )
    
    updated = await db.actions.find_one({"id": action_id})
    if "_id" in updated:
        del updated["_id"]
    
    return updated

@router.put("/actions/{action_id}/status")
async def update_action_status(
    action_id: str,
    data: ActionStatusUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update action status (workflow transition)"""
    ctx = get_tenant_context(current_user)
    
    action = await db.actions.find_one({"id": action_id})
    if not action:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    if not ctx.validate_tenant_access(action):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    current_status = action.get("status")
    new_status = data.status.value
    
    # Validate transition
    valid_transitions = {
        ActionStatus.PLANNED.value: [ActionStatus.IN_PROGRESS.value, ActionStatus.CANCELLED.value],
        ActionStatus.IN_PROGRESS.value: [ActionStatus.COMPLETED.value, ActionStatus.CANCELLED.value],
        ActionStatus.COMPLETED.value: [ActionStatus.VERIFIED.value, ActionStatus.IN_PROGRESS.value],
        ActionStatus.VERIFIED.value: [],  # Final state
        ActionStatus.CANCELLED.value: [ActionStatus.PLANNED.value]  # Can reopen
    }
    
    if new_status not in valid_transitions.get(current_status, []):
        raise HTTPException(
            status_code=400, 
            detail=f"Transição inválida: {current_status} -> {new_status}"
        )
    
    # Build update
    updates = {
        "status": new_status,
        "updated_at": datetime.now(timezone.utc)
    }
    
    if new_status == ActionStatus.IN_PROGRESS.value:
        updates["started_at"] = datetime.now(timezone.utc)
    elif new_status == ActionStatus.COMPLETED.value:
        updates["completed_at"] = datetime.now(timezone.utc)
        updates["completion_notes"] = data.notes
    elif new_status == ActionStatus.VERIFIED.value:
        updates["verified_at"] = datetime.now(timezone.utc)
    
    await db.actions.update_one({"id": action_id}, {"$set": updates})
    
    # Add note if provided
    if data.notes:
        note = ActionNote(
            action_id=action_id,
            tenant_id=action.get("tenant_id"),
            text=data.notes,
            note_type="update",
            created_by_user_id=ctx.user_id,
            created_by_name=current_user.get("name")
        )
        await db.action_notes.insert_one(note.model_dump())
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.ACTION_PLAN_UPDATED,
        "action", action_id,
        {"old_status": current_status, "new_status": new_status}
    )
    
    return {"message": f"Status atualizado para {get_action_status_label(new_status)}"}

@router.post("/actions/{action_id}/complete")
async def complete_action(
    action_id: str,
    data: ActionCompletion,
    current_user: dict = Depends(get_current_user)
):
    """Complete an action with digital signature"""
    ctx = get_tenant_context(current_user)
    
    action = await db.actions.find_one({"id": action_id})
    if not action:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    if not ctx.validate_tenant_access(action):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    if action.get("status") not in [ActionStatus.IN_PROGRESS.value, ActionStatus.COMPLETED.value]:
        raise HTTPException(status_code=400, detail="Ação deve estar em execução ou concluída")
    
    # Generate signature
    now = datetime.now(timezone.utc)
    signature_hash = generate_signature_hash(action, ctx.user_id, now)
    
    updates = {
        "status": ActionStatus.VERIFIED.value,
        "verified_at": now,
        "completion_notes": data.completion_notes,
        "signed_by_user_id": ctx.user_id,
        "signed_by_name": current_user.get("name"),
        "signed_at": now,
        "signature_hash": signature_hash,
        "progress_percent": 100,
        "updated_at": now
    }
    
    await db.actions.update_one({"id": action_id}, {"$set": updates})
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.ACTION_COMPLETED,
        "action", action_id,
        {"signature_hash": signature_hash}
    )
    
    return {
        "message": "Ação verificada e assinada com sucesso",
        "signature_hash": signature_hash,
        "signed_at": now.isoformat()
    }

# =============================================================================
# EVIDENCE ENDPOINTS
# =============================================================================

@router.get("/actions/{action_id}/evidences")
async def list_evidences(
    action_id: str,
    current_user: dict = Depends(get_current_user)
):
    """List all evidences for an action"""
    ctx = get_tenant_context(current_user)
    
    action = await db.actions.find_one({"id": action_id})
    if not action:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    if not ctx.validate_tenant_access(action):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    evidences = await db.evidences.find({"action_id": action_id}).sort("created_at", -1).to_list(100)
    
    for e in evidences:
        if "_id" in e:
            del e["_id"]
    
    return evidences

@router.post("/actions/{action_id}/evidences")
async def add_evidence(
    action_id: str,
    data: EvidenceCreate,
    current_user: dict = Depends(get_current_user)
):
    """Add evidence to an action"""
    ctx = get_tenant_context(current_user)
    
    action = await db.actions.find_one({"id": action_id})
    if not action:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    if not ctx.validate_tenant_access(action):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    evidence = Evidence(
        tenant_id=action.get("tenant_id"),
        action_id=action_id,
        campaign_id=action.get("campaign_id"),
        type=data.type,
        title=data.title,
        description=data.description,
        file_url=data.file_url,
        file_name=data.file_name,
        file_size=data.file_size,
        file_type=data.file_type,
        external_link=data.external_link,
        created_by_user_id=ctx.user_id,
        created_by_name=current_user.get("name")
    )
    
    evidence_dict = evidence.model_dump()
    await db.evidences.insert_one(evidence_dict)
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.EVIDENCE_CREATED,
        "evidence", evidence.id,
        {"action_id": action_id, "type": data.type.value}
    )
    
    if "_id" in evidence_dict:
        del evidence_dict["_id"]
    
    return evidence_dict

@router.delete("/evidences/{evidence_id}")
async def delete_evidence(
    evidence_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete an evidence"""
    ctx = get_tenant_context(current_user)
    
    evidence = await db.evidences.find_one({"id": evidence_id})
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidência não encontrada")
    
    if not ctx.validate_tenant_access(evidence):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Check if action is verified
    action = await db.actions.find_one({"id": evidence.get("action_id")})
    if action and action.get("status") == ActionStatus.VERIFIED.value:
        raise HTTPException(status_code=400, detail="Não é possível excluir evidência de ação verificada")
    
    await db.evidences.delete_one({"id": evidence_id})
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.EVIDENCE_DELETED,
        "evidence", evidence_id,
        {"action_id": evidence.get("action_id")}
    )
    
    return {"message": "Evidência excluída com sucesso"}

# =============================================================================
# ACTION NOTES ENDPOINTS
# =============================================================================

@router.post("/actions/{action_id}/notes")
async def add_note(
    action_id: str,
    data: ActionNoteCreate,
    current_user: dict = Depends(get_current_user)
):
    """Add a note to an action"""
    ctx = get_tenant_context(current_user)
    
    action = await db.actions.find_one({"id": action_id})
    if not action:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    if not ctx.validate_tenant_access(action):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    note = ActionNote(
        action_id=action_id,
        tenant_id=action.get("tenant_id"),
        text=data.text,
        note_type=data.note_type,
        created_by_user_id=ctx.user_id,
        created_by_name=current_user.get("name")
    )
    
    note_dict = note.model_dump()
    await db.action_notes.insert_one(note_dict)
    
    if "_id" in note_dict:
        del note_dict["_id"]
    
    return note_dict

# =============================================================================
# SUMMARY ENDPOINTS
# =============================================================================

@router.get("/campaigns/{campaign_id}/summary")
async def get_action_plan_summary(
    campaign_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get action plan summary for a campaign"""
    ctx = get_tenant_context(current_user)
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if not ctx.validate_tenant_access(campaign):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Get all actions
    actions = await db.actions.find({
        "campaign_id": campaign_id,
        "tenant_id": ctx.tenant_id or campaign.get("company_id")
    }).to_list(500)
    
    # Calculate stats
    by_status = {}
    by_priority = {}
    overdue_count = 0
    due_soon_count = 0
    completed_count = 0
    
    now = datetime.now(timezone.utc)
    week_from_now = now + timedelta(days=7)
    
    for action in actions:
        # Status
        status = action.get("status", "planned")
        by_status[status] = by_status.get(status, 0) + 1
        
        # Priority
        priority = action.get("priority", "medium")
        by_priority[priority] = by_priority.get(priority, 0) + 1
        
        # Deadline checks
        deadline_str = action.get("deadline")
        if deadline_str and status not in [ActionStatus.VERIFIED.value, ActionStatus.CANCELLED.value]:
            try:
                deadline = datetime.fromisoformat(deadline_str.replace("Z", "+00:00"))
                if deadline < now:
                    overdue_count += 1
                elif deadline <= week_from_now:
                    due_soon_count += 1
            except:
                pass
        
        # Completed
        if status in [ActionStatus.COMPLETED.value, ActionStatus.VERIFIED.value]:
            completed_count += 1
    
    total = len(actions)
    completion_rate = (completed_count / total * 100) if total > 0 else 0
    
    return ActionPlanSummary(
        campaign_id=campaign_id,
        campaign_name=campaign.get("name", ""),
        risk_level=campaign.get("overall_risk_level", "medium"),
        total_actions=total,
        by_status=by_status,
        by_priority=by_priority,
        overdue_count=overdue_count,
        due_soon_count=due_soon_count,
        completion_rate=round(completion_rate, 1),
        last_updated=now
    ).model_dump()

# =============================================================================
# HELPER ENDPOINTS
# =============================================================================

@router.get("/meta/statuses")
async def get_statuses():
    """Get all action statuses with labels"""
    return {s.value: get_action_status_label(s.value) for s in ActionStatus}

@router.get("/meta/priorities")
async def get_priorities():
    """Get all priority levels with labels"""
    return {p.value: get_priority_label(p.value) for p in ActionPriority}

@router.get("/meta/action-types")
async def get_action_types():
    """Get all action types with labels"""
    return {t.value: get_action_type_label(t.value) for t in ActionType}
