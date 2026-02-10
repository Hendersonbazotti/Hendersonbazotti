"""
Router de Library - Biblioteca de Ações e Evidências Customizadas
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import jwt

router = APIRouter(tags=["Library"])
security = HTTPBearer()

db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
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


# ============ MODELS ============

class CustomActionCreate(BaseModel):
    action: str
    description: Optional[str] = None
    responsible: str
    deadline: str
    evidence: Optional[str] = None
    category: str = "organizacional"
    risk_level: str = "medium"
    tips: Optional[str] = None


class CustomEvidenceCreate(BaseModel):
    name: str
    description: str
    category: str = "documentos"
    requirements: Optional[List[str]] = None
    format: Optional[str] = None
    retention: Optional[str] = None
    mandatory: bool = False
    tips: Optional[str] = None


# ============ ACTION LIBRARY ============

@router.get("/action-library/custom")
async def list_custom_actions(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista ações customizadas da empresa"""
    current_user = await get_current_user(credentials)
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    actions = await db.action_library.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return actions


@router.post("/action-library/custom")
async def create_custom_action(action_data: CustomActionCreate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Cria uma nova ação customizada na biblioteca"""
    current_user = await get_current_user(credentials)
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    action = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "action": action_data.action,
        "description": action_data.description,
        "responsible": action_data.responsible,
        "deadline": action_data.deadline,
        "evidence": action_data.evidence,
        "category": action_data.category,
        "risk_level": action_data.risk_level,
        "tips": action_data.tips,
        "is_active": True,
        "created_by": current_user.get("email"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.action_library.insert_one(action.copy())
    
    return {"message": "Ação adicionada à biblioteca", "action": action}


@router.put("/action-library/custom/{action_id}")
async def update_custom_action(action_id: str, action_data: CustomActionCreate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Atualiza uma ação customizada"""
    current_user = await get_current_user(credentials)
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    result = await db.action_library.update_one(
        {"id": action_id, "company_id": company_id},
        {"$set": {
            "action": action_data.action,
            "description": action_data.description,
            "responsible": action_data.responsible,
            "deadline": action_data.deadline,
            "evidence": action_data.evidence,
            "category": action_data.category,
            "risk_level": action_data.risk_level,
            "tips": action_data.tips,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    return {"message": "Ação atualizada"}


@router.delete("/action-library/custom/{action_id}")
async def delete_custom_action(action_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Remove uma ação customizada (soft delete)"""
    current_user = await get_current_user(credentials)
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    result = await db.action_library.update_one(
        {"id": action_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ação não encontrada")
    
    return {"message": "Ação removida"}


# ============ EVIDENCE LIBRARY ============

@router.get("/evidence-library/custom")
async def list_custom_evidences(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista evidências customizadas da empresa"""
    current_user = await get_current_user(credentials)
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    evidences = await db.evidence_library.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return evidences


@router.post("/evidence-library/custom")
async def create_custom_evidence(evidence_data: CustomEvidenceCreate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Cria uma nova evidência customizada na biblioteca"""
    current_user = await get_current_user(credentials)
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    evidence = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": evidence_data.name,
        "description": evidence_data.description,
        "category": evidence_data.category,
        "requirements": evidence_data.requirements or [],
        "format": evidence_data.format,
        "retention": evidence_data.retention,
        "mandatory": evidence_data.mandatory,
        "tips": evidence_data.tips,
        "is_active": True,
        "created_by": current_user.get("email"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.evidence_library.insert_one(evidence.copy())
    
    return {"message": "Evidência adicionada à biblioteca", "evidence": evidence}


@router.put("/evidence-library/custom/{evidence_id}")
async def update_custom_evidence(evidence_id: str, evidence_data: CustomEvidenceCreate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Atualiza uma evidência customizada"""
    current_user = await get_current_user(credentials)
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    result = await db.evidence_library.update_one(
        {"id": evidence_id, "company_id": company_id},
        {"$set": {
            "name": evidence_data.name,
            "description": evidence_data.description,
            "category": evidence_data.category,
            "requirements": evidence_data.requirements or [],
            "format": evidence_data.format,
            "retention": evidence_data.retention,
            "mandatory": evidence_data.mandatory,
            "tips": evidence_data.tips,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Evidência não encontrada")
    
    return {"message": "Evidência atualizada"}


@router.delete("/evidence-library/custom/{evidence_id}")
async def delete_custom_evidence(evidence_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Remove uma evidência customizada (soft delete)"""
    current_user = await get_current_user(credentials)
    company_id = current_user.get("empresa_id") or current_user.get("tenant_id")
    if not company_id:
        raise HTTPException(status_code=400, detail="Empresa não identificada")
    
    result = await db.evidence_library.update_one(
        {"id": evidence_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Evidência não encontrada")
    
    return {"message": "Evidência removida"}
