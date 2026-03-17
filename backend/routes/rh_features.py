"""
Router de RH Features - Bank Data e Family Requests
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import uuid

router = APIRouter(tags=["RH Features"])
security = HTTPBearer()

# Dependencies container
class Dependencies:
    db = None
    get_current_user = None

deps = Dependencies()

def set_dependencies(database, get_user_func):
    """Set database and auth dependencies"""
    deps.db = database
    deps.get_current_user = get_user_func

# Wrapper for dependency injection
async def get_current_user_wrapper(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Wrapper for get_current_user that uses injected dependency"""
    return await deps.get_current_user(credentials)

# Models
class BankDataUpdate(BaseModel):
    bank_name: str
    agency: str
    account: str
    account_type: str  # corrente ou poupanca
    pix_key: Optional[str] = None
    pix_type: Optional[str] = None  # cpf, cnpj, email, phone, random

# ============ BANK DATA ENDPOINTS ============

@router.put("/users/bank-data")
async def update_bank_data(data: BankDataUpdate, current_user: dict = Depends(get_current_user_wrapper)):
    """Atualizar dados bancários do usuário"""
    if current_user["role"] not in ["representante", "contabilidade"]:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    bank_data = {
        "bank_name": data.bank_name,
        "agency": data.agency,
        "account": data.account,
        "account_type": data.account_type,
        "pix_key": data.pix_key,
        "pix_type": data.pix_type,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if current_user["role"] == "representante":
        await deps.db.representantes.update_one(
            {"email": current_user["email"]},
            {"$set": {"bank_data": bank_data}}
        )
    else:
        await deps.db.contabilidades.update_one(
            {"email": current_user["email"]},
            {"$set": {"bank_data": bank_data}}
        )
    
    return {"message": "Dados bancários atualizados"}

@router.get("/users/bank-data")
async def get_bank_data(current_user: dict = Depends(get_current_user_wrapper)):
    """Buscar dados bancários do usuário"""
    if current_user["role"] == "representante":
        entity = await deps.db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    elif current_user["role"] == "contabilidade":
        entity = await deps.db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    else:
        return {"bank_data": None}
    
    return {"bank_data": entity.get("bank_data") if entity else None}

# ============ FAMILY REQUESTS ENDPOINTS ============

@router.get("/rh/family-requests")
async def list_family_requests_rh(current_user: dict = Depends(get_current_user_wrapper)):
    """List all pending family requests for RH approval"""
    if current_user.get("role") not in ["rh_admin", "company_admin", "admin", "super_admin", "empresa", "empresa_admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
    
    query = {"status": "pending"}
    if tenant_id:
        query["tenant_id"] = tenant_id
    
    requests = await deps.db.family_requests.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Add employee info
    for req in requests:
        user = await deps.db.users.find_one({"id": req.get("employee_user_id")}, {"_id": 0, "name": 1, "email": 1})
        if user:
            req["employee_name"] = user.get("name")
            req["employee_email"] = user.get("email")
    
    return requests

@router.post("/rh/family-requests/{request_id}/approve")
async def approve_family_request(request_id: str, current_user: dict = Depends(get_current_user_wrapper)):
    """Approve a family member request"""
    if current_user.get("role") not in ["rh_admin", "company_admin", "admin", "super_admin", "empresa", "empresa_admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    request = await deps.db.family_requests.find_one({"id": request_id}, {"_id": 0})
    if not request:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if request.get("status") != "pending":
        raise HTTPException(status_code=400, detail="Solicitação já processada")
    
    now = datetime.now(timezone.utc)
    
    # Create family member
    member_id = str(uuid.uuid4())
    member_doc = {
        "id": member_id,
        "employee_user_id": request.get("employee_user_id"),
        "tenant_id": request.get("tenant_id"),
        "nome_completo": request.get("nome_completo"),
        "cpf": request.get("cpf"),
        "data_nascimento": request.get("data_nascimento"),
        "parentesco": request.get("parentesco"),
        "telefone": request.get("telefone"),
        "email": request.get("email"),
        "status": "active",
        "monthly_cost": request.get("monthly_cost", 39.70),
        "approved_by": current_user.get("id"),
        "approved_at": now,
        "created_at": now
    }
    
    await deps.db.family_members.insert_one(member_doc)
    
    # Update request status
    await deps.db.family_requests.update_one(
        {"id": request_id},
        {"$set": {"status": "approved", "processed_at": now, "processed_by": current_user.get("id")}}
    )
    
    return {"message": "Familiar aprovado com sucesso", "member_id": member_id}

@router.post("/rh/family-requests/{request_id}/reject")
async def reject_family_request(request_id: str, current_user: dict = Depends(get_current_user_wrapper)):
    """Reject a family member request"""
    if current_user.get("role") not in ["rh_admin", "company_admin", "admin", "super_admin", "empresa", "empresa_admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    result = await deps.db.family_requests.update_one(
        {"id": request_id, "status": "pending"},
        {"$set": {"status": "rejected", "processed_at": datetime.now(timezone.utc), "processed_by": current_user.get("id")}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    return {"message": "Solicitação rejeitada"}
