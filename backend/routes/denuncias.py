"""
Router de Denúncias/Ouvidoria - Canal de Denúncias (Complaints Channel)
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import secrets
import jwt

# Import do complaints_module
from complaints_module import (
    ComplaintCategory, ComplaintUrgency, ComplaintStatus, ComplaintType,
    ContactPreference,
    ComplaintCreate, ComplaintStatusUpdate, ComplaintMessageCreate, ComplaintSupplementCreate,
    ComplaintCreatedResponse,
    generate_protocol, generate_tracking_password, hash_tracking_password, verify_tracking_password,
    encrypt_sensitive_data, decrypt_sensitive_data,
    RateLimitTracker, CATEGORY_LABELS, STATUS_LABELS
)

router = APIRouter(tags=["Denúncias/Ouvidoria"])
security = HTTPBearer()

# Database e dependências - injetadas via set_dependencies
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    """Injeta dependências do banco de dados e JWT"""
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current authenticated user from JWT token"""
    try:
        token = credentials.credentials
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
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")


async def get_next_complaint_sequence(tenant_id: str) -> int:
    """Get next complaint sequence number for a tenant"""
    result = await db.complaint_sequences.find_one_and_update(
        {"tenant_id": tenant_id},
        {"$inc": {"sequence": 1}},
        upsert=True,
        return_document=True
    )
    return result.get("sequence", 1)


async def log_complaint_audit(complaint_id: str, action: str, user_id: str = None, user_email: str = None, details: str = None):
    """Log an audit entry for a complaint"""
    entry = {
        "id": secrets.token_hex(16),
        "action": action,
        "user_id": user_id,
        "user_email": user_email,
        "details": details,
        "created_at": datetime.now(timezone.utc)
    }
    await db.complaints.update_one(
        {"_id": complaint_id},
        {"$push": {"audit_log": entry}}
    )


# ============ PUBLIC ENDPOINTS ============

@router.post("/complaints/create", response_model=ComplaintCreatedResponse)
async def create_complaint(data: ComplaintCreate, request: Request):
    """Create a new complaint - can be anonymous or identified"""
    
    tenant_id = request.headers.get("X-Tenant-ID") or request.query_params.get("tenant_id")
    if not tenant_id:
        raise HTTPException(status_code=400, detail="tenant_id é obrigatório")
    
    tenant = await db.tenants.find_one({"id": tenant_id}, {"_id": 0})
    if not tenant:
        tenant = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    if not tenant:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    if data.complaint_type == ComplaintType.ANONIMO:
        session_id = request.headers.get("X-Session-ID", "anonymous")
        if not RateLimitTracker.check_rate_limit(f"{tenant_id}:{session_id}"):
            remaining = RateLimitTracker.get_remaining(f"{tenant_id}:{session_id}")
            raise HTTPException(
                status_code=429, 
                detail=f"Limite de envios atingido. Tente novamente em 1 hora. Restantes: {remaining}"
            )
    
    if len(data.description) < 50:
        raise HTTPException(status_code=400, detail="Descrição deve ter pelo menos 50 caracteres")
    
    if not data.declaration_accepted:
        raise HTTPException(status_code=400, detail="Você deve aceitar a declaração de responsabilidade")
    
    if data.complaint_type == ComplaintType.IDENTIFICADO:
        if not data.name or not data.email:
            raise HTTPException(status_code=400, detail="Nome e email são obrigatórios para denúncia identificada")
    
    year = datetime.now(timezone.utc).year
    sequence = await get_next_complaint_sequence(tenant_id)
    protocol = generate_protocol(year, sequence)
    tracking_password = generate_tracking_password(10)
    password_hash = hash_tracking_password(tracking_password)
    
    encrypted_description = encrypt_sensitive_data(data.description)
    encrypted_involved = encrypt_sensitive_data(data.involved_parties) if data.involved_parties else None
    
    import uuid
    complaint_id = str(uuid.uuid4())
    complaint = {
        "_id": complaint_id,
        "protocol": protocol,
        "tracking_password_hash": password_hash,
        "tenant_id": tenant_id,
        "complaint_type": data.complaint_type.value,
        "category": data.category.value,
        "sector": data.sector,
        "description_encrypted": encrypted_description,
        "incident_date": data.incident_date,
        "incident_date_unknown": data.incident_date_unknown,
        "urgency": data.urgency.value,
        "involved_parties_encrypted": encrypted_involved,
        "status": ComplaintStatus.RECEBIDA.value,
        "attachments": [],
        "messages": [],
        "audit_log": [{
            "id": secrets.token_hex(16),
            "action": "criada",
            "details": f"Denúncia {data.complaint_type.value} criada",
            "created_at": datetime.now(timezone.utc)
        }],
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
        "has_unread_supplements": False
    }
    
    if data.complaint_type == ComplaintType.IDENTIFICADO:
        complaint["name"] = data.name
        complaint["email"] = data.email
        complaint["phone"] = data.phone
        complaint["contact_preference"] = data.contact_preference.value if data.contact_preference else None
    
    await db.complaints.insert_one(complaint)
    
    return ComplaintCreatedResponse(
        success=True,
        protocol=protocol,
        tracking_password=tracking_password,
        message="Denúncia registrada com sucesso. Guarde o protocolo e a senha para acompanhamento."
    )


@router.post("/complaints/track")
async def track_complaint(protocol: str, password: str):
    """Track a complaint using protocol and password"""
    
    complaint = await db.complaints.find_one({"protocol": protocol.upper()})
    if not complaint:
        raise HTTPException(status_code=404, detail="Protocolo não encontrado")
    
    if not verify_tracking_password(password.upper(), complaint.get("tracking_password_hash", "")):
        raise HTTPException(status_code=401, detail="Senha de acompanhamento inválida")
    
    public_messages = [
        {
            "id": msg.get("id"),
            "sender_type": msg.get("sender_type"),
            "content": msg.get("content"),
            "created_at": msg.get("created_at"),
            "attachments": msg.get("attachments", [])
        }
        for msg in complaint.get("messages", [])
        if not msg.get("is_internal", False)
    ]
    
    return {
        "protocol": complaint["protocol"],
        "status": complaint["status"],
        "status_label": STATUS_LABELS.get(ComplaintStatus(complaint["status"]), complaint["status"]),
        "category": complaint["category"],
        "category_label": CATEGORY_LABELS.get(ComplaintCategory(complaint["category"]), complaint["category"]),
        "urgency": complaint["urgency"],
        "created_at": complaint["created_at"],
        "messages": public_messages,
        "can_add_supplement": complaint["status"] != ComplaintStatus.CONCLUIDA.value
    }


@router.post("/complaints/supplement")
async def add_complaint_supplement(protocol: str, password: str, data: ComplaintSupplementCreate):
    """Add a supplement/update to an existing complaint"""
    
    complaint = await db.complaints.find_one({"protocol": protocol.upper()})
    if not complaint:
        raise HTTPException(status_code=404, detail="Protocolo não encontrado")
    
    if not verify_tracking_password(password.upper(), complaint.get("tracking_password_hash", "")):
        raise HTTPException(status_code=401, detail="Senha de acompanhamento inválida")
    
    if complaint["status"] == ComplaintStatus.CONCLUIDA.value:
        raise HTTPException(status_code=400, detail="Não é possível adicionar informações a uma denúncia concluída")
    
    message = {
        "id": secrets.token_hex(16),
        "sender_type": "denunciante",
        "content": data.content,
        "attachments": [],
        "created_at": datetime.now(timezone.utc),
        "is_internal": False
    }
    
    await db.complaints.update_one(
        {"_id": complaint["_id"]},
        {
            "$push": {"messages": message},
            "$set": {
                "has_unread_supplements": True,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )
    
    return {"success": True, "message": "Informação adicional registrada com sucesso"}


@router.get("/complaints/tenant-info/{tenant_id}")
async def get_complaint_tenant_info(tenant_id: str):
    """Get basic tenant info for complaint form"""
    tenant = await db.tenants.find_one({"id": tenant_id}, {"_id": 0})
    if not tenant:
        tenant = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    
    if not tenant:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    return {
        "id": tenant.get("id"),
        "name": tenant.get("name") or tenant.get("razao_social", "Empresa"),
        "has_complaints_enabled": tenant.get("complaints_enabled", True)
    }


# ============ OUVIDORIA ENDPOINTS ============

@router.get("/ouvidoria/complaints")
async def list_complaints(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    status: Optional[str] = None,
    category: Optional[str] = None,
    urgency: Optional[str] = None,
    tenant_id: Optional[str] = None
):
    """List all complaints - OUVIDORIA only"""
    user = await get_current_user(credentials)
    
    if user.get("role") != "ouvidoria":
        raise HTTPException(status_code=403, detail="Acesso restrito à Ouvidoria")
    
    user_tenant_id = user.get("tenant_id")
    if not user_tenant_id:
        raise HTTPException(status_code=403, detail="Usuário não associado a uma empresa")
    
    query = {"tenant_id": user_tenant_id}
    
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if urgency:
        query["urgency"] = urgency
    
    complaints = await db.complaints.find(query).sort("created_at", -1).to_list(500)
    
    for c in complaints[:1]:
        await log_complaint_audit(c["_id"], "visualizou_lista", user.get("id"), user.get("email"))
    
    return [
        {
            "id": c["_id"],
            "protocol": c["protocol"],
            "complaint_type": c["complaint_type"],
            "category": c["category"],
            "category_label": CATEGORY_LABELS.get(ComplaintCategory(c["category"]), c["category"]),
            "sector": c["sector"],
            "urgency": c["urgency"],
            "status": c["status"],
            "status_label": STATUS_LABELS.get(ComplaintStatus(c["status"]), c["status"]),
            "created_at": c["created_at"],
            "has_unread_supplements": c.get("has_unread_supplements", False)
        }
        for c in complaints
    ]


@router.get("/ouvidoria/complaints/{complaint_id}")
async def get_complaint_detail(
    complaint_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get full complaint detail - OUVIDORIA only"""
    user = await get_current_user(credentials)
    
    if user.get("role") != "ouvidoria":
        raise HTTPException(status_code=403, detail="Acesso restrito à Ouvidoria")
    
    complaint = await db.complaints.find_one({"_id": complaint_id})
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    if complaint.get("tenant_id") != user.get("tenant_id"):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    await log_complaint_audit(complaint_id, "visualizou", user.get("id"), user.get("email"))
    
    await db.complaints.update_one(
        {"_id": complaint_id},
        {"$set": {"has_unread_supplements": False}}
    )
    
    description = decrypt_sensitive_data(complaint.get("description_encrypted", ""))
    involved = decrypt_sensitive_data(complaint.get("involved_parties_encrypted", "")) if complaint.get("involved_parties_encrypted") else None
    
    return {
        "id": complaint["_id"],
        "protocol": complaint["protocol"],
        "tenant_id": complaint["tenant_id"],
        "complaint_type": complaint["complaint_type"],
        "category": complaint["category"],
        "category_label": CATEGORY_LABELS.get(ComplaintCategory(complaint["category"]), complaint["category"]),
        "sector": complaint["sector"],
        "description": description,
        "incident_date": complaint.get("incident_date"),
        "incident_date_unknown": complaint.get("incident_date_unknown", False),
        "urgency": complaint["urgency"],
        "involved_parties": involved,
        "status": complaint["status"],
        "status_label": STATUS_LABELS.get(ComplaintStatus(complaint["status"]), complaint["status"]),
        "name": complaint.get("name"),
        "email": complaint.get("email"),
        "phone": complaint.get("phone"),
        "contact_preference": complaint.get("contact_preference"),
        "attachments": complaint.get("attachments", []),
        "messages": complaint.get("messages", []),
        "audit_log": complaint.get("audit_log", []),
        "created_at": complaint["created_at"],
        "updated_at": complaint.get("updated_at")
    }


@router.put("/ouvidoria/complaints/{complaint_id}/status")
async def update_complaint_status(
    complaint_id: str,
    data: ComplaintStatusUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update complaint status - OUVIDORIA only"""
    user = await get_current_user(credentials)
    
    if user.get("role") != "ouvidoria":
        raise HTTPException(status_code=403, detail="Acesso restrito à Ouvidoria")
    
    complaint = await db.complaints.find_one({"_id": complaint_id})
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    if complaint.get("tenant_id") != user.get("tenant_id"):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    old_status = complaint["status"]
    new_status = data.status.value
    
    update_data = {
        "status": new_status,
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.complaints.update_one({"_id": complaint_id}, {"$set": update_data})
    
    await log_complaint_audit(
        complaint_id, 
        "mudou_status", 
        user.get("id"), 
        user.get("email"),
        f"De {old_status} para {new_status}" + (f" - {data.note}" if data.note else "")
    )
    
    return {"success": True, "message": "Status atualizado com sucesso"}


@router.post("/ouvidoria/complaints/{complaint_id}/message")
async def add_complaint_message(
    complaint_id: str,
    data: ComplaintMessageCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Add a message or internal note to complaint - OUVIDORIA only"""
    user = await get_current_user(credentials)
    
    if user.get("role") != "ouvidoria":
        raise HTTPException(status_code=403, detail="Acesso restrito à Ouvidoria")
    
    complaint = await db.complaints.find_one({"_id": complaint_id})
    if not complaint:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    if complaint.get("tenant_id") != user.get("tenant_id"):
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    message = {
        "id": secrets.token_hex(16),
        "sender_type": "ouvidoria",
        "content": data.content,
        "attachments": [],
        "created_at": datetime.now(timezone.utc),
        "is_internal": data.is_internal,
        "author_email": user.get("email")
    }
    
    await db.complaints.update_one(
        {"_id": complaint_id},
        {
            "$push": {"messages": message},
            "$set": {"updated_at": datetime.now(timezone.utc)}
        }
    )
    
    action = "adicionou_nota" if data.is_internal else "enviou_resposta"
    await log_complaint_audit(complaint_id, action, user.get("id"), user.get("email"))
    
    return {"success": True, "message": "Mensagem adicionada com sucesso"}


@router.get("/ouvidoria/stats")
async def get_ouvidoria_stats(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get complaint statistics - OUVIDORIA only"""
    user = await get_current_user(credentials)
    
    if user.get("role") != "ouvidoria":
        raise HTTPException(status_code=403, detail="Acesso restrito à Ouvidoria")
    
    tenant_id = user.get("tenant_id")
    if not tenant_id:
        raise HTTPException(status_code=403, detail="Usuário não associado a uma empresa")
    
    total = await db.complaints.count_documents({"tenant_id": tenant_id})
    
    pipeline_status = [
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]
    status_results = await db.complaints.aggregate(pipeline_status).to_list(10)
    by_status = {r["_id"]: r["count"] for r in status_results}
    
    pipeline_category = [
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}}
    ]
    category_results = await db.complaints.aggregate(pipeline_category).to_list(10)
    by_category = {r["_id"]: r["count"] for r in category_results}
    
    pipeline_urgency = [
        {"$match": {"tenant_id": tenant_id}},
        {"$group": {"_id": "$urgency", "count": {"$sum": 1}}}
    ]
    urgency_results = await db.complaints.aggregate(pipeline_urgency).to_list(10)
    by_urgency = {r["_id"]: r["count"] for r in urgency_results}
    
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    recent_count = await db.complaints.count_documents({
        "tenant_id": tenant_id,
        "created_at": {"$gte": week_ago}
    })
    
    return {
        "total": total,
        "by_status": by_status,
        "by_category": by_category,
        "by_urgency": by_urgency,
        "recent_count": recent_count
    }
