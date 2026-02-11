"""
Questionnaire Routes for Dr. Line Platform
==========================================
Endpoints for questionnaire management:
- List questionnaires (system + custom)
- Clone questionnaire
- Create/Edit/Delete custom questionnaires
- Manage questions
- Version control
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from datetime import datetime, timezone
import uuid
import sys
import os

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from questionnaire_module import (
    Questionnaire, QuestionnaireCreate, QuestionnaireUpdate,
    QuestionnaireResponse, QuestionnaireStatus,
    Question, QuestionCreate, QuestionUpdate,
    create_default_questionnaire, clone_questionnaire,
    create_version_snapshot, generate_version_hash,
    LIKERT_5_OPTIONS, get_category_label, CATEGORY_LABELS
)
from rbac_module import (
    TenantContext, get_tenant_context, Permission,
    AuditActionType, log_audit_action
)

router = APIRouter(prefix="/questionnaires", tags=["Questionnaires"])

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
# ENDPOINTS
# =============================================================================

@router.get("/", response_model=List[QuestionnaireResponse])
async def list_questionnaires(
    include_system: bool = True,
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    List all questionnaires available to the user.
    - System questionnaires are always visible
    - Custom questionnaires only for the user's tenant
    """
    ctx = get_tenant_context(current_user)
    
    # Build query
    query = {"$or": []}
    
    # System questionnaires
    if include_system:
        query["$or"].append({"is_system": True})
    
    # Tenant questionnaires
    if ctx.tenant_id:
        query["$or"].append({"tenant_id": ctx.tenant_id})
    
    if not query["$or"]:
        return []
    
    # Status filter
    if status:
        query["status"] = status
    
    questionnaires = await db.questionnaires.find(query).sort("created_at", -1).to_list(100)
    
    # Convert to response format
    result = []
    for q in questionnaires:
        questions = q.get("questions", [])
        categories = list(set(qu.get("category") for qu in questions if qu.get("category")))
        
        result.append(QuestionnaireResponse(
            id=q.get("id"),
            tenant_id=q.get("tenant_id"),
            name=q.get("name"),
            description=q.get("description"),
            status=QuestionnaireStatus(q.get("status", "draft")),
            version=q.get("version", 1),
            is_system=q.get("is_system", False),
            question_count=len(questions),
            categories=categories,
            created_at=q.get("created_at", datetime.now(timezone.utc)),
            updated_at=q.get("updated_at", datetime.now(timezone.utc))
        ))
    
    return result

@router.get("/system/default")
async def get_default_questionnaire():
    """Get the default NR-1 system questionnaire"""
    # Check if exists in DB
    existing = await db.questionnaires.find_one({"id": "nr1_default_v1"})
    
    if not existing:
        # Create and insert default
        default = create_default_questionnaire()
        await db.questionnaires.insert_one(default)
        existing = default
    
    # Remove MongoDB _id
    if "_id" in existing:
        del existing["_id"]
    
    return existing

@router.get("/{questionnaire_id}")
async def get_questionnaire(
    questionnaire_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a specific questionnaire with all questions"""
    ctx = get_tenant_context(current_user)
    
    questionnaire = await db.questionnaires.find_one({"id": questionnaire_id})
    
    if not questionnaire:
        raise HTTPException(status_code=404, detail="Questionário não encontrado")
    
    # Check access
    if not questionnaire.get("is_system"):
        if questionnaire.get("tenant_id") != ctx.tenant_id and not ctx.is_admin:
            raise HTTPException(status_code=403, detail="Acesso negado")
    
    if "_id" in questionnaire:
        del questionnaire["_id"]
    
    return questionnaire

@router.post("/clone/{questionnaire_id}")
async def clone_questionnaire_endpoint(
    questionnaire_id: str,
    new_name: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Clone a questionnaire for customization"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário para clonar")
    
    # Get source questionnaire
    source = await db.questionnaires.find_one({"id": questionnaire_id})
    
    if not source:
        raise HTTPException(status_code=404, detail="Questionário fonte não encontrado")
    
    # Clone
    cloned = clone_questionnaire(source, ctx.tenant_id, new_name)
    
    # Insert
    await db.questionnaires.insert_one(cloned)
    
    # Audit log
    await log_audit_action(
        db, ctx, AuditActionType.STRUCTURE_UPDATED,
        "questionnaire", cloned["id"],
        {"action": "cloned", "source_id": questionnaire_id}
    )
    
    if "_id" in cloned:
        del cloned["_id"]
    
    return cloned

@router.post("/")
async def create_questionnaire(
    data: QuestionnaireCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new custom questionnaire"""
    ctx = get_tenant_context(current_user)
    
    if not ctx.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant ID necessário")
    
    # Create questionnaire
    questionnaire = {
        "id": str(uuid.uuid4()),
        "tenant_id": ctx.tenant_id,
        "name": data.name,
        "description": data.description,
        "status": QuestionnaireStatus.DRAFT.value,
        "version": 1,
        "is_system": False,
        "questions": [q.model_dump() for q in data.questions],
        "created_by": ctx.user_id,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    questionnaire["version_hash"] = generate_version_hash(questionnaire)
    
    await db.questionnaires.insert_one(questionnaire)
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.STRUCTURE_UPDATED,
        "questionnaire", questionnaire["id"],
        {"action": "created"}
    )
    
    if "_id" in questionnaire:
        del questionnaire["_id"]
    
    return questionnaire

@router.put("/{questionnaire_id}")
async def update_questionnaire(
    questionnaire_id: str,
    data: QuestionnaireUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a custom questionnaire (creates new version)"""
    ctx = get_tenant_context(current_user)
    
    questionnaire = await db.questionnaires.find_one({"id": questionnaire_id})
    
    if not questionnaire:
        raise HTTPException(status_code=404, detail="Questionário não encontrado")
    
    if questionnaire.get("is_system"):
        raise HTTPException(status_code=403, detail="Não é possível editar questionário do sistema")
    
    if questionnaire.get("tenant_id") != ctx.tenant_id and not ctx.is_admin:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Update fields
    updates = {"updated_at": datetime.now(timezone.utc)}
    
    if data.name:
        updates["name"] = data.name
    if data.description is not None:
        updates["description"] = data.description
    
    # Increment version
    updates["version"] = questionnaire.get("version", 1) + 1
    
    await db.questionnaires.update_one(
        {"id": questionnaire_id},
        {"$set": updates}
    )
    
    # Get updated
    updated = await db.questionnaires.find_one({"id": questionnaire_id})
    
    # Update hash
    new_hash = generate_version_hash(updated)
    await db.questionnaires.update_one(
        {"id": questionnaire_id},
        {"$set": {"version_hash": new_hash}}
    )
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.STRUCTURE_UPDATED,
        "questionnaire", questionnaire_id,
        {"action": "updated", "new_version": updates["version"]}
    )
    
    updated["version_hash"] = new_hash
    if "_id" in updated:
        del updated["_id"]
    
    return updated

@router.post("/{questionnaire_id}/publish")
async def publish_questionnaire(
    questionnaire_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Publish a questionnaire (makes it available for campaigns)"""
    ctx = get_tenant_context(current_user)
    
    questionnaire = await db.questionnaires.find_one({"id": questionnaire_id})
    
    if not questionnaire:
        raise HTTPException(status_code=404, detail="Questionário não encontrado")
    
    if questionnaire.get("is_system"):
        raise HTTPException(status_code=400, detail="Questionário do sistema já está publicado")
    
    if questionnaire.get("tenant_id") != ctx.tenant_id and not ctx.is_admin:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Validate: must have at least 5 questions
    if len(questionnaire.get("questions", [])) < 5:
        raise HTTPException(status_code=400, detail="Questionário deve ter pelo menos 5 perguntas")
    
    # Create version snapshot
    snapshot = create_version_snapshot(questionnaire)
    await db.questionnaire_versions.insert_one(snapshot)
    
    # Update status
    await db.questionnaires.update_one(
        {"id": questionnaire_id},
        {"$set": {
            "status": QuestionnaireStatus.PUBLISHED.value,
            "published_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.STRUCTURE_UPDATED,
        "questionnaire", questionnaire_id,
        {"action": "published", "version": questionnaire.get("version", 1)}
    )
    
    return {"message": "Questionário publicado com sucesso", "version": questionnaire.get("version", 1)}

@router.delete("/{questionnaire_id}")
async def delete_questionnaire(
    questionnaire_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Archive a custom questionnaire"""
    ctx = get_tenant_context(current_user)
    
    questionnaire = await db.questionnaires.find_one({"id": questionnaire_id})
    
    if not questionnaire:
        raise HTTPException(status_code=404, detail="Questionário não encontrado")
    
    if questionnaire.get("is_system"):
        raise HTTPException(status_code=403, detail="Não é possível excluir questionário do sistema")
    
    if questionnaire.get("tenant_id") != ctx.tenant_id and not ctx.is_admin:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Check if used in any campaign
    campaign_count = await db.nr1_campaigns.count_documents({
        "questionnaire_id": questionnaire_id
    })
    
    if campaign_count > 0:
        # Archive instead of delete
        await db.questionnaires.update_one(
            {"id": questionnaire_id},
            {"$set": {
                "status": QuestionnaireStatus.ARCHIVED.value,
                "updated_at": datetime.now(timezone.utc)
            }}
        )
        return {"message": f"Questionário arquivado (usado em {campaign_count} campanha(s))"}
    
    # Delete if not used
    await db.questionnaires.delete_one({"id": questionnaire_id})
    
    # Audit
    await log_audit_action(
        db, ctx, AuditActionType.STRUCTURE_UPDATED,
        "questionnaire", questionnaire_id,
        {"action": "deleted"}
    )
    
    return {"message": "Questionário excluído com sucesso"}

# =============================================================================
# QUESTION MANAGEMENT
# =============================================================================

@router.post("/{questionnaire_id}/questions")
async def add_question(
    questionnaire_id: str,
    data: QuestionCreate,
    current_user: dict = Depends(get_current_user)
):
    """Add a question to a custom questionnaire"""
    ctx = get_tenant_context(current_user)
    
    questionnaire = await db.questionnaires.find_one({"id": questionnaire_id})
    
    if not questionnaire:
        raise HTTPException(status_code=404, detail="Questionário não encontrado")
    
    if questionnaire.get("is_system"):
        raise HTTPException(status_code=403, detail="Não é possível editar questionário do sistema")
    
    if questionnaire.get("tenant_id") != ctx.tenant_id and not ctx.is_admin:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    if questionnaire.get("status") == QuestionnaireStatus.PUBLISHED.value:
        raise HTTPException(status_code=400, detail="Crie uma nova versão para editar um questionário publicado")
    
    # Create question
    question = Question(
        id=str(uuid.uuid4()),
        **data.model_dump()
    )
    
    # Add to questionnaire
    await db.questionnaires.update_one(
        {"id": questionnaire_id},
        {
            "$push": {"questions": question.model_dump()},
            "$set": {"updated_at": datetime.now(timezone.utc)},
            "$inc": {"version": 1}
        }
    )
    
    return question.model_dump()

@router.put("/{questionnaire_id}/questions/{question_id}")
async def update_question(
    questionnaire_id: str,
    question_id: str,
    data: QuestionUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a question in a custom questionnaire"""
    ctx = get_tenant_context(current_user)
    
    questionnaire = await db.questionnaires.find_one({"id": questionnaire_id})
    
    if not questionnaire:
        raise HTTPException(status_code=404, detail="Questionário não encontrado")
    
    if questionnaire.get("is_system"):
        raise HTTPException(status_code=403, detail="Não é possível editar questionário do sistema")
    
    if questionnaire.get("tenant_id") != ctx.tenant_id and not ctx.is_admin:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Find and update question
    questions = questionnaire.get("questions", [])
    found = False
    
    for i, q in enumerate(questions):
        if q.get("id") == question_id:
            for key, value in data.model_dump(exclude_unset=True).items():
                questions[i][key] = value
            found = True
            break
    
    if not found:
        raise HTTPException(status_code=404, detail="Pergunta não encontrada")
    
    await db.questionnaires.update_one(
        {"id": questionnaire_id},
        {
            "$set": {
                "questions": questions,
                "updated_at": datetime.now(timezone.utc)
            },
            "$inc": {"version": 1}
        }
    )
    
    return {"message": "Pergunta atualizada", "question": questions[i]}

@router.delete("/{questionnaire_id}/questions/{question_id}")
async def delete_question(
    questionnaire_id: str,
    question_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a question from a custom questionnaire"""
    ctx = get_tenant_context(current_user)
    
    questionnaire = await db.questionnaires.find_one({"id": questionnaire_id})
    
    if not questionnaire:
        raise HTTPException(status_code=404, detail="Questionário não encontrado")
    
    if questionnaire.get("is_system"):
        raise HTTPException(status_code=403, detail="Não é possível editar questionário do sistema")
    
    if questionnaire.get("tenant_id") != ctx.tenant_id and not ctx.is_admin:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Remove question
    questions = [q for q in questionnaire.get("questions", []) if q.get("id") != question_id]
    
    if len(questions) == len(questionnaire.get("questions", [])):
        raise HTTPException(status_code=404, detail="Pergunta não encontrada")
    
    await db.questionnaires.update_one(
        {"id": questionnaire_id},
        {
            "$set": {
                "questions": questions,
                "updated_at": datetime.now(timezone.utc)
            },
            "$inc": {"version": 1}
        }
    )
    
    return {"message": "Pergunta removida"}

# =============================================================================
# HELPER ENDPOINTS
# =============================================================================

@router.get("/meta/categories")
async def get_categories():
    """Get all available question categories with labels"""
    return CATEGORY_LABELS

@router.get("/meta/options/likert5")
async def get_likert5_options():
    """Get Likert 5-point scale options"""
    return LIKERT_5_OPTIONS
