"""
Training Routes for Dr. Line Platform
======================================
Endpoints for training management:
- Training catalog (templates)
- Training sessions
- Attendance tracking
- Certificates
- Reports
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from datetime import datetime, timezone
import uuid
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from training_module import (
    TrainingCatalog, TrainingCatalogCreate, TrainingCatalogUpdate,
    TrainingSession, TrainingSessionCreate, TrainingSessionUpdate,
    TrainingAttendance, AttendanceRegister, AttendanceUpdate,
    TrainingCertificate, TrainingReport,
    TrainingType, TrainingAudience, TrainingMode,
    SessionStatus, AttendanceStatus,
    generate_certificate_number, generate_verification_hash,
    create_default_catalog_items,
    get_type_label, get_audience_label, get_mode_label,
    get_session_status_label, get_attendance_status_label,
    TRAINING_TYPE_LABELS, AUDIENCE_LABELS, MODE_LABELS
)
from rbac_module import (
    TenantContext, get_tenant_context,
    AuditActionType, log_audit_action
)

router = APIRouter(prefix="/training", tags=["Training"])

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
# CATALOG ENDPOINTS
# =============================================================================

@router.get("/catalog")
async def list_catalog(
    training_type: Optional[str] = None,
    audience: Optional[str] = None,
    include_system: bool = True,
    current_user: dict = Depends(get_current_user)
):
    """List training catalog items"""
    ctx = get_tenant_context(current_user)
    
    # Build query
    query = {"$or": []}
    
    if include_system:
        query["$or"].append({"is_system": True})
    
    if ctx.tenant_id:
        query["$or"].append({"tenant_id": ctx.tenant_id})
    
    if not query["$or"]:
        return []
    
    if training_type:
        query["training_type"] = training_type
    if audience:
        query["target_audience"] = audience
    
    query["is_active"] = True
    
    items = await db.training_catalog.find(query).sort("name", 1).to_list(100)
    
    # Ensure system defaults exist
    if include_system:
        system_count = await db.training_catalog.count_documents({"is_system": True})
        if system_count == 0:
            defaults = create_default_catalog_items()
            if defaults:
                await db.training_catalog.insert_many(defaults)
                items = await db.training_catalog.find(query).sort("name", 1).to_list(100)
    
    for item in items:
        if "_id" in item:
            del item["_id"]
        item["type_label"] = get_type_label(item.get("training_type", ""))
        item["audience_label"] = get_audience_label(item.get("target_audience", ""))
    
    return items

@router.get("/catalog/{catalog_id}")
async def get_catalog_item(
    catalog_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get specific catalog item"""
    item = await db.training_catalog.find_one({"id": catalog_id})
    
    if not item:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    
    if "_id" in item:
        del item["_id"]
    
    item["type_label"] = get_type_label(item.get("training_type", ""))
    item["audience_label"] = get_audience_label(item.get("target_audience", ""))
    
    return item

@router.post("/catalog")
async def create_catalog_item(
    data: TrainingCatalogCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create custom catalog item"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    item = TrainingCatalog(
        tenant_id=ctx.tenant_id,
        **data.model_dump(),
        created_by=ctx.user_id
    )
    
    item_dict = item.model_dump()
    await db.training_catalog.insert_one(item_dict)
    
    if "_id" in item_dict:
        del item_dict["_id"]
    
    return item_dict

@router.put("/catalog/{catalog_id}")
async def update_catalog_item(
    catalog_id: str,
    data: TrainingCatalogUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update catalog item"""
    ctx = get_tenant_context(current_user)
    
    item = await db.training_catalog.find_one({"id": catalog_id})
    
    if not item:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    
    if item.get("is_system"):
        raise HTTPException(status_code=403, detail="Não é possível editar item do sistema")
    
    if item.get("tenant_id") != ctx.tenant_id and not ctx.is_admin:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    updates = data.model_dump(exclude_unset=True)
    updates["updated_at"] = datetime.now(timezone.utc)
    
    await db.training_catalog.update_one({"id": catalog_id}, {"$set": updates})
    
    updated = await db.training_catalog.find_one({"id": catalog_id})
    if "_id" in updated:
        del updated["_id"]
    
    return updated

# =============================================================================
# SESSION ENDPOINTS
# =============================================================================

@router.get("/sessions")
async def list_sessions(
    status: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """List training sessions"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    query = {"tenant_id": ctx.tenant_id}
    
    if status:
        query["status"] = status
    
    if from_date:
        query["scheduled_date"] = {"$gte": from_date}
    if to_date:
        if "scheduled_date" in query:
            query["scheduled_date"]["$lte"] = to_date
        else:
            query["scheduled_date"] = {"$lte": to_date}
    
    sessions = await db.training_sessions.find(query).sort("scheduled_date", -1).to_list(100)
    
    for session in sessions:
        if "_id" in session:
            del session["_id"]
        session["status_label"] = get_session_status_label(session.get("status", ""))
        session["mode_label"] = get_mode_label(session.get("mode", ""))
        
        # Get attendance count
        attendance_count = await db.training_attendance.count_documents({
            "session_id": session["id"]
        })
        session["registered_count"] = attendance_count
    
    return sessions

@router.get("/sessions/{session_id}")
async def get_session(
    session_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get session with attendance"""
    ctx = get_tenant_context(current_user)
    
    session = await db.training_sessions.find_one({"id": session_id})
    
    if not session:
        raise HTTPException(status_code=404, detail="Sessão não encontrada")
    
    if not ctx.validate_tenant_access(session):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Get attendance
    attendance = await db.training_attendance.find({"session_id": session_id}).to_list(500)
    for a in attendance:
        if "_id" in a:
            del a["_id"]
        a["status_label"] = get_attendance_status_label(a.get("status", ""))
    
    # Get catalog info
    catalog = await db.training_catalog.find_one({"id": session.get("catalog_id")})
    
    if "_id" in session:
        del session["_id"]
    
    session["attendance"] = attendance
    session["attendance_summary"] = {
        "total": len(attendance),
        "present": sum(1 for a in attendance if a.get("status") == AttendanceStatus.PRESENT.value),
        "absent": sum(1 for a in attendance if a.get("status") == AttendanceStatus.ABSENT.value),
        "confirmed": sum(1 for a in attendance if a.get("status") == AttendanceStatus.CONFIRMED.value)
    }
    session["catalog"] = catalog if catalog else None
    session["status_label"] = get_session_status_label(session.get("status", ""))
    session["mode_label"] = get_mode_label(session.get("mode", ""))
    
    return session

@router.post("/sessions")
async def create_session(
    data: TrainingSessionCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create training session"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    # Verify catalog exists
    catalog = await db.training_catalog.find_one({"id": data.catalog_id})
    if not catalog:
        raise HTTPException(status_code=404, detail="Item de catálogo não encontrado")
    
    session = TrainingSession(
        tenant_id=ctx.tenant_id,
        **data.model_dump(),
        created_by=ctx.user_id
    )
    
    session_dict = session.model_dump()
    await db.training_sessions.insert_one(session_dict)
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.STRUCTURE_UPDATED,
        "training_session", session.id,
        {"action": "created", "title": session.title}
    )
    
    if "_id" in session_dict:
        del session_dict["_id"]
    
    return session_dict

@router.put("/sessions/{session_id}")
async def update_session(
    session_id: str,
    data: TrainingSessionUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update training session"""
    ctx = get_tenant_context(current_user)
    
    session = await db.training_sessions.find_one({"id": session_id})
    
    if not session:
        raise HTTPException(status_code=404, detail="Sessão não encontrada")
    
    if not ctx.validate_tenant_access(session):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    updates = data.model_dump(exclude_unset=True)
    updates["updated_at"] = datetime.now(timezone.utc)
    
    await db.training_sessions.update_one({"id": session_id}, {"$set": updates})
    
    updated = await db.training_sessions.find_one({"id": session_id})
    if "_id" in updated:
        del updated["_id"]
    
    return updated

@router.post("/sessions/{session_id}/start")
async def start_session(
    session_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Start a training session"""
    ctx = get_tenant_context(current_user)
    
    session = await db.training_sessions.find_one({"id": session_id})
    
    if not session:
        raise HTTPException(status_code=404, detail="Sessão não encontrada")
    
    if not ctx.validate_tenant_access(session):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    if session.get("status") != SessionStatus.SCHEDULED.value:
        raise HTTPException(status_code=400, detail="Sessão não está agendada")
    
    await db.training_sessions.update_one(
        {"id": session_id},
        {"$set": {
            "status": SessionStatus.IN_PROGRESS.value,
            "started_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    return {"message": "Sessão iniciada"}

@router.post("/sessions/{session_id}/complete")
async def complete_session(
    session_id: str,
    notes: Optional[str] = None,
    actual_duration: Optional[int] = None,
    current_user: dict = Depends(get_current_user)
):
    """Complete a training session"""
    ctx = get_tenant_context(current_user)
    
    session = await db.training_sessions.find_one({"id": session_id})
    
    if not session:
        raise HTTPException(status_code=404, detail="Sessão não encontrada")
    
    if not ctx.validate_tenant_access(session):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc)
    
    updates = {
        "status": SessionStatus.COMPLETED.value,
        "completed_at": now,
        "updated_at": now
    }
    
    if notes:
        updates["notes"] = notes
    if actual_duration:
        updates["actual_duration_minutes"] = actual_duration
    
    await db.training_sessions.update_one({"id": session_id}, {"$set": updates})
    
    # Mark unconfirmed attendees as absent
    await db.training_attendance.update_many(
        {"session_id": session_id, "status": AttendanceStatus.CONFIRMED.value},
        {"$set": {"status": AttendanceStatus.ABSENT.value}}
    )
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.STRUCTURE_UPDATED,
        "training_session", session_id,
        {"action": "completed"}
    )
    
    return {"message": "Sessão concluída"}

# =============================================================================
# ATTENDANCE ENDPOINTS
# =============================================================================

@router.post("/sessions/{session_id}/attendance")
async def register_attendance(
    session_id: str,
    data: AttendanceRegister,
    current_user: dict = Depends(get_current_user)
):
    """Register attendance for a session"""
    ctx = get_tenant_context(current_user)
    
    session = await db.training_sessions.find_one({"id": session_id})
    
    if not session:
        raise HTTPException(status_code=404, detail="Sessão não encontrada")
    
    if not ctx.validate_tenant_access(session):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    attendance = TrainingAttendance(
        session_id=session_id,
        tenant_id=session.get("tenant_id"),
        **data.model_dump()
    )
    
    attendance_dict = attendance.model_dump()
    await db.training_attendance.insert_one(attendance_dict)
    
    if "_id" in attendance_dict:
        del attendance_dict["_id"]
    
    return attendance_dict

@router.put("/attendance/{attendance_id}")
async def update_attendance(
    attendance_id: str,
    data: AttendanceUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update attendance status"""
    ctx = get_tenant_context(current_user)
    
    attendance = await db.training_attendance.find_one({"id": attendance_id})
    
    if not attendance:
        raise HTTPException(status_code=404, detail="Registro não encontrado")
    
    if not ctx.validate_tenant_access(attendance):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    updates = data.model_dump(exclude_unset=True)
    
    if updates.get("status") == AttendanceStatus.PRESENT.value:
        updates["checked_in_at"] = datetime.now(timezone.utc)
    
    await db.training_attendance.update_one({"id": attendance_id}, {"$set": updates})
    
    updated = await db.training_attendance.find_one({"id": attendance_id})
    if "_id" in updated:
        del updated["_id"]
    
    return updated

@router.post("/sessions/{session_id}/attendance/bulk")
async def bulk_mark_present(
    session_id: str,
    attendance_ids: List[str],
    current_user: dict = Depends(get_current_user)
):
    """Mark multiple attendees as present"""
    ctx = get_tenant_context(current_user)
    
    session = await db.training_sessions.find_one({"id": session_id})
    
    if not session:
        raise HTTPException(status_code=404, detail="Sessão não encontrada")
    
    if not ctx.validate_tenant_access(session):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc)
    
    result = await db.training_attendance.update_many(
        {"id": {"$in": attendance_ids}, "session_id": session_id},
        {"$set": {
            "status": AttendanceStatus.PRESENT.value,
            "checked_in_at": now
        }}
    )
    
    return {"message": f"{result.modified_count} participantes marcados como presentes"}

# =============================================================================
# CERTIFICATE ENDPOINTS
# =============================================================================

@router.post("/attendance/{attendance_id}/certificate")
async def generate_certificate(
    attendance_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Generate certificate for attendee"""
    ctx = get_tenant_context(current_user)
    
    attendance = await db.training_attendance.find_one({"id": attendance_id})
    
    if not attendance:
        raise HTTPException(status_code=404, detail="Registro não encontrado")
    
    if attendance.get("status") != AttendanceStatus.PRESENT.value:
        raise HTTPException(status_code=400, detail="Participante não estava presente")
    
    if attendance.get("certificate_generated"):
        # Return existing certificate
        cert = await db.training_certificates.find_one({"attendance_id": attendance_id})
        if cert:
            if "_id" in cert:
                del cert["_id"]
            return cert
    
    # Get session and catalog
    session = await db.training_sessions.find_one({"id": attendance.get("session_id")})
    catalog = await db.training_catalog.find_one({"id": session.get("catalog_id")}) if session else None
    
    if not session:
        raise HTTPException(status_code=404, detail="Sessão não encontrada")
    
    # Generate certificate
    cert_number = generate_certificate_number(
        attendance.get("tenant_id"),
        session.get("id"),
        attendance_id
    )
    
    duration_hours = (session.get("actual_duration_minutes") or session.get("duration_minutes", 60)) / 60
    
    certificate = TrainingCertificate(
        tenant_id=attendance.get("tenant_id"),
        session_id=session.get("id"),
        attendance_id=attendance_id,
        participant_name=attendance.get("participant_name"),
        participant_cpf=attendance.get("participant_cpf"),
        training_name=session.get("title") or (catalog.get("name") if catalog else "Treinamento"),
        training_date=session.get("scheduled_date"),
        duration_hours=round(duration_hours, 1),
        instructor_name=session.get("instructor_name"),
        certificate_number=cert_number,
        verification_hash=""
    )
    
    cert_dict = certificate.model_dump()
    cert_dict["verification_hash"] = generate_verification_hash(cert_dict)
    
    await db.training_certificates.insert_one(cert_dict)
    
    # Update attendance
    await db.training_attendance.update_one(
        {"id": attendance_id},
        {"$set": {
            "certificate_generated": True,
            "certificate_id": certificate.id
        }}
    )
    
    if "_id" in cert_dict:
        del cert_dict["_id"]
    
    return cert_dict

@router.get("/certificates/{certificate_id}")
async def get_certificate(
    certificate_id: str
):
    """Get certificate for verification (public endpoint)"""
    cert = await db.training_certificates.find_one({"id": certificate_id})
    
    if not cert:
        raise HTTPException(status_code=404, detail="Certificado não encontrado")
    
    if "_id" in cert:
        del cert["_id"]
    
    return cert

@router.get("/certificates/verify/{certificate_number}")
async def verify_certificate(
    certificate_number: str
):
    """Verify certificate by number (public endpoint)"""
    cert = await db.training_certificates.find_one({"certificate_number": certificate_number})
    
    if not cert:
        return {"valid": False, "message": "Certificado não encontrado"}
    
    # Verify hash
    expected_hash = generate_verification_hash(cert)
    if cert.get("verification_hash") != expected_hash:
        return {"valid": False, "message": "Hash de verificação inválido"}
    
    return {
        "valid": True,
        "certificate_number": cert.get("certificate_number"),
        "participant_name": cert.get("participant_name"),
        "training_name": cert.get("training_name"),
        "training_date": cert.get("training_date"),
        "duration_hours": cert.get("duration_hours"),
        "issued_at": cert.get("issued_at")
    }

# =============================================================================
# REPORT ENDPOINTS
# =============================================================================

@router.get("/reports/summary")
async def get_training_summary(
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get training summary report"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    # Default to current year
    now = datetime.now(timezone.utc)
    if not from_date:
        from_date = f"{now.year}-01-01"
    if not to_date:
        to_date = now.strftime("%Y-%m-%d")
    
    # Get completed sessions
    sessions = await db.training_sessions.find({
        "tenant_id": ctx.tenant_id,
        "status": SessionStatus.COMPLETED.value,
        "scheduled_date": {"$gte": from_date, "$lte": to_date}
    }).to_list(500)
    
    # Calculate stats
    total_sessions = len(sessions)
    total_hours = sum(
        (s.get("actual_duration_minutes") or s.get("duration_minutes", 60)) / 60
        for s in sessions
    )
    
    # Get attendance
    session_ids = [s["id"] for s in sessions]
    attendance = await db.training_attendance.find({
        "session_id": {"$in": session_ids},
        "status": AttendanceStatus.PRESENT.value
    }).to_list(5000)
    
    total_participants = len(attendance)
    unique_employees = len(set(
        a.get("employee_id") or a.get("participant_cpf") or a.get("participant_name")
        for a in attendance
    ))
    
    # By type
    sessions_by_type = {}
    for s in sessions:
        catalog = await db.training_catalog.find_one({"id": s.get("catalog_id")})
        t = catalog.get("training_type", "other") if catalog else "other"
        sessions_by_type[t] = sessions_by_type.get(t, 0) + 1
    
    # By department
    participants_by_dept = {}
    for a in attendance:
        dept = a.get("department_name", "Não informado")
        participants_by_dept[dept] = participants_by_dept.get(dept, 0) + 1
    
    # Average rating
    ratings = [a.get("rating") for a in attendance if a.get("rating")]
    avg_rating = round(sum(ratings) / len(ratings), 1) if ratings else None
    
    return TrainingReport(
        tenant_id=ctx.tenant_id,
        period_start=from_date,
        period_end=to_date,
        total_sessions=total_sessions,
        total_participants=total_participants,
        total_hours=round(total_hours, 1),
        unique_employees_trained=unique_employees,
        sessions_by_type=sessions_by_type,
        participants_by_department=participants_by_dept,
        completion_rate=100.0,  # Only counting completed sessions
        average_rating=avg_rating,
        sessions=[{
            "id": s["id"],
            "title": s.get("title"),
            "date": s.get("scheduled_date"),
            "participants": sum(1 for a in attendance if a.get("session_id") == s["id"])
        } for s in sessions]
    ).model_dump()

# =============================================================================
# META ENDPOINTS
# =============================================================================

@router.get("/meta/types")
async def get_training_types():
    """Get training types with labels"""
    return TRAINING_TYPE_LABELS

@router.get("/meta/audiences")
async def get_audiences():
    """Get target audiences with labels"""
    return AUDIENCE_LABELS

@router.get("/meta/modes")
async def get_modes():
    """Get training modes with labels"""
    return MODE_LABELS
