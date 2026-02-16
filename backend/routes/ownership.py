"""
Router de Ownership - Sistema de propriedade de 30 dias para leads
Gerencia ownership, expiração, reatribuição e conversão de leads em clientes
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone, timedelta
import uuid
import jwt

router = APIRouter(prefix="/ownership", tags=["Ownership"])
security = HTTPBearer()

# Dependencies
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    """Injeta dependências do módulo"""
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

class OwnershipReassignRequest(BaseModel):
    """Modelo para reatribuição de ownership"""
    new_rep_owner_id: Optional[str] = None
    new_accounting_owner_id: Optional[str] = None
    reason: str  # Motivo da reatribuição (obrigatório para auditoria)


# ============ ENDPOINTS ============

@router.get("/check/{entity_type}/{entity_id}")
async def check_ownership_status(
    entity_type: str, 
    entity_id: str, 
    current_user: dict = Depends(get_current_user)
):
    """Verifica status de ownership de um lead/empresa"""
    now = datetime.now(timezone.utc)
    
    # Buscar entidade
    if entity_type == "empresa":
        entity = await db.empresas.find_one({"id": entity_id}, {"_id": 0})
    elif entity_type == "lead_empresa":
        entity = await db.leads_empresa.find_one({"id": entity_id}, {"_id": 0})
    elif entity_type == "lead_contabilidade":
        entity = await db.leads_contabilidade.find_one({"id": entity_id}, {"_id": 0})
    elif entity_type == "lead_representante":
        entity = await db.leads_representante.find_one({"id": entity_id}, {"_id": 0})
    else:
        raise HTTPException(status_code=400, detail="Tipo de entidade inválido")
    
    if not entity:
        raise HTTPException(status_code=404, detail="Entidade não encontrada")
    
    # Calcular status de ownership
    ownership_status = entity.get("ownership_status", "pending")
    expires_at = entity.get("ownership_expires_at")
    
    is_expired = False
    days_remaining = None
    
    if expires_at:
        expires_datetime = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
        if now > expires_datetime and ownership_status == "active":
            is_expired = True
            days_remaining = 0
        else:
            days_remaining = max(0, (expires_datetime - now).days)
    
    return {
        "entity_id": entity_id,
        "entity_type": entity_type,
        "ownership_status": "expired" if is_expired else ownership_status,
        "rep_owner_id": entity.get("rep_owner_id"),
        "accounting_owner_id": entity.get("accounting_owner_id"),
        "ownership_expires_at": expires_at,
        "days_remaining": days_remaining,
        "is_expired": is_expired,
        "lgpd_consent": entity.get("lgpd_consent", False),
        "lgpd_consent_at": entity.get("lgpd_consent_at")
    }


@router.post("/expire-check")
async def run_ownership_expiration_check(current_user: dict = Depends(get_current_user)):
    """Executa verificação de expiração de ownership (Admin only)"""
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    now_str = now.isoformat()
    
    results = {
        "leads_empresa_expired": 0,
        "leads_contabilidade_expired": 0,
        "leads_representante_expired": 0,
        "empresas_expired": 0,
        "total_expired": 0
    }
    
    # Query para leads/empresas com ownership ativo mas expirado
    expiration_query = {
        "ownership_status": "active",
        "ownership_expires_at": {"$lt": now_str}
    }
    
    # Atualizar leads_empresa
    result = await db.leads_empresa.update_many(
        expiration_query,
        {"$set": {"ownership_status": "expired"}}
    )
    results["leads_empresa_expired"] = result.modified_count
    
    # Atualizar leads_contabilidade
    result = await db.leads_contabilidade.update_many(
        expiration_query,
        {"$set": {"ownership_status": "expired"}}
    )
    results["leads_contabilidade_expired"] = result.modified_count
    
    # Atualizar leads_representante
    result = await db.leads_representante.update_many(
        expiration_query,
        {"$set": {"ownership_status": "expired"}}
    )
    results["leads_representante_expired"] = result.modified_count
    
    # Atualizar empresas
    result = await db.empresas.update_many(
        expiration_query,
        {"$set": {"ownership_status": "expired"}}
    )
    results["empresas_expired"] = result.modified_count
    
    results["total_expired"] = (
        results["leads_empresa_expired"] + 
        results["leads_contabilidade_expired"] + 
        results["leads_representante_expired"] + 
        results["empresas_expired"]
    )
    
    # Log de evento
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "ownership_expiration_check",
        "message": f"Verificação de expiração executada. {results['total_expired']} registros expirados.",
        "details": results,
        "created_at": now.isoformat()
    })
    
    return {
        "message": "Verificação de expiração concluída",
        "results": results,
        "executed_at": now.isoformat()
    }


@router.get("/expiring-soon")
async def get_expiring_ownership(
    days: int = 7,
    current_user: dict = Depends(get_current_user)
):
    """Lista leads/empresas com ownership expirando em X dias"""
    now = datetime.now(timezone.utc)
    future_date = (now + timedelta(days=days)).isoformat()
    now_str = now.isoformat()
    
    user_id = current_user["id"]
    role = current_user["role"]
    
    expiring_query = {
        "ownership_status": "active",
        "ownership_expires_at": {"$gte": now_str, "$lte": future_date}
    }
    
    # Filtrar baseado no role do usuário
    if role == "contabilidade":
        cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
        if cont:
            expiring_query["accounting_owner_id"] = cont["id"]
    elif role == "representante":
        rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
        if rep:
            expiring_query["rep_owner_id"] = rep["id"]
    elif role not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    results = []
    
    # Buscar em todas as collections
    leads_empresa = await db.leads_empresa.find(expiring_query, {"_id": 0}).to_list(1000)
    for lead in leads_empresa:
        lead["entity_type"] = "lead_empresa"
        results.append(lead)
    
    leads_contabilidade = await db.leads_contabilidade.find(expiring_query, {"_id": 0}).to_list(1000)
    for lead in leads_contabilidade:
        lead["entity_type"] = "lead_contabilidade"
        results.append(lead)
    
    leads_representante = await db.leads_representante.find(expiring_query, {"_id": 0}).to_list(1000)
    for lead in leads_representante:
        lead["entity_type"] = "lead_representante"
        results.append(lead)
    
    empresas = await db.empresas.find(expiring_query, {"_id": 0}).to_list(1000)
    for emp in empresas:
        emp["entity_type"] = "empresa"
        results.append(emp)
    
    # Calcular dias restantes
    for item in results:
        expires = item.get("ownership_expires_at")
        if expires:
            expires_dt = datetime.fromisoformat(expires.replace("Z", "+00:00"))
            item["days_remaining"] = max(0, (expires_dt - now).days)
    
    # Ordenar por dias restantes
    results.sort(key=lambda x: x.get("days_remaining", 999))
    
    return {
        "expiring_within_days": days,
        "count": len(results),
        "items": results
    }


@router.post("/reassign/{entity_type}/{entity_id}")
async def reassign_ownership(
    entity_type: str,
    entity_id: str,
    request: OwnershipReassignRequest,
    current_user: dict = Depends(get_current_user)
):
    """Reatribui ownership de um lead/empresa (Admin only)"""
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Apenas admin pode reatribuir ownership")
    
    # Buscar collection
    if entity_type == "empresa":
        collection = db.empresas
    elif entity_type == "lead_empresa":
        collection = db.leads_empresa
    elif entity_type == "lead_contabilidade":
        collection = db.leads_contabilidade
    elif entity_type == "lead_representante":
        collection = db.leads_representante
    else:
        raise HTTPException(status_code=400, detail="Tipo de entidade inválido")
    
    entity = await collection.find_one({"id": entity_id}, {"_id": 0})
    if not entity:
        raise HTTPException(status_code=404, detail="Entidade não encontrada")
    
    # Verificar se é cliente pagante
    if entity_type == "empresa":
        subscription = await db.subscriptions.find_one(
            {"company_id": entity_id, "status": "active"}, 
            {"_id": 0}
        )
        if subscription:
            raise HTTPException(
                status_code=400, 
                detail="Não é possível reatribuir ownership de empresas que já são clientes pagantes"
            )
    
    if entity.get("ownership_status") == "converted":
        raise HTTPException(
            status_code=400, 
            detail="Não é possível reatribuir ownership de leads/empresas já convertidos"
        )
    
    # Guardar valores antigos
    old_rep_owner = entity.get("rep_owner_id")
    old_accounting_owner = entity.get("accounting_owner_id")
    
    # Preparar atualização
    update_fields = {}
    
    if request.new_rep_owner_id is not None:
        if request.new_rep_owner_id:
            rep_exists = await db.representantes.find_one({"id": request.new_rep_owner_id})
            if not rep_exists:
                rep_exists = await db.users.find_one({"id": request.new_rep_owner_id, "role": "representante"})
            if not rep_exists:
                raise HTTPException(status_code=400, detail="Representante não encontrado")
        update_fields["rep_owner_id"] = request.new_rep_owner_id
    
    if request.new_accounting_owner_id is not None:
        if request.new_accounting_owner_id:
            cont_exists = await db.contabilidades.find_one({"id": request.new_accounting_owner_id})
            if not cont_exists:
                cont_exists = await db.users.find_one({"id": request.new_accounting_owner_id, "role": "contabilidade"})
            if not cont_exists:
                raise HTTPException(status_code=400, detail="Contabilidade não encontrada")
        update_fields["accounting_owner_id"] = request.new_accounting_owner_id
    
    if not update_fields:
        raise HTTPException(status_code=400, detail="Nenhum campo para atualizar")
    
    # Aplicar atualização
    await collection.update_one(
        {"id": entity_id},
        {"$set": update_fields}
    )
    
    # Criar log de auditoria
    audit_log = {
        "id": str(uuid.uuid4()),
        "type": "ownership_reassignment",
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity.get("name") or entity.get("empresa") or entity.get("responsavel") or entity.get("nome"),
        "old_rep_owner_id": old_rep_owner,
        "new_rep_owner_id": update_fields.get("rep_owner_id", old_rep_owner),
        "old_accounting_owner_id": old_accounting_owner,
        "new_accounting_owner_id": update_fields.get("accounting_owner_id", old_accounting_owner),
        "reason": request.reason,
        "performed_by": current_user["id"],
        "performed_by_email": current_user["email"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.ownership_audit_logs.insert_one(audit_log)
    
    # Log de evento
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "ownership_reassigned",
        "entity_type": entity_type,
        "entity_id": entity_id,
        "message": f"Ownership reatribuído por {current_user['email']}. Motivo: {request.reason}",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "message": "Ownership reatribuído com sucesso",
        "entity_id": entity_id,
        "entity_type": entity_type,
        "old_rep_owner_id": old_rep_owner,
        "new_rep_owner_id": update_fields.get("rep_owner_id", old_rep_owner),
        "old_accounting_owner_id": old_accounting_owner,
        "new_accounting_owner_id": update_fields.get("accounting_owner_id", old_accounting_owner),
        "audit_log_id": audit_log["id"]
    }


@router.get("/audit-logs")
async def get_ownership_audit_logs(
    limit: int = 50,
    entity_type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista logs de auditoria de reatribuição (Admin only)"""
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    query = {}
    if entity_type:
        query["entity_type"] = entity_type
    
    logs = await db.ownership_audit_logs.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    
    # Enriquecer com nomes dos owners
    for log in logs:
        if log.get("old_rep_owner_id"):
            rep = await db.representantes.find_one({"id": log["old_rep_owner_id"]}, {"name": 1})
            log["old_rep_owner_name"] = rep.get("name") if rep else "N/A"
        
        if log.get("new_rep_owner_id"):
            rep = await db.representantes.find_one({"id": log["new_rep_owner_id"]}, {"name": 1})
            log["new_rep_owner_name"] = rep.get("name") if rep else "N/A"
        
        if log.get("old_accounting_owner_id"):
            cont = await db.contabilidades.find_one({"id": log["old_accounting_owner_id"]}, {"name": 1})
            log["old_accounting_owner_name"] = cont.get("name") if cont else "N/A"
        
        if log.get("new_accounting_owner_id"):
            cont = await db.contabilidades.find_one({"id": log["new_accounting_owner_id"]}, {"name": 1})
            log["new_accounting_owner_name"] = cont.get("name") if cont else "N/A"
    
    return logs


@router.get("/stats")
async def get_ownership_stats(current_user: dict = Depends(get_current_user)):
    """Estatísticas de ownership (Admin only)"""
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    now_str = now.isoformat()
    seven_days = (now + timedelta(days=7)).isoformat()
    
    stats = {
        "leads_empresa": {
            "pending": await db.leads_empresa.count_documents({"ownership_status": "pending"}),
            "active": await db.leads_empresa.count_documents({"ownership_status": "active"}),
            "expired": await db.leads_empresa.count_documents({"ownership_status": "expired"}),
            "converted": await db.leads_empresa.count_documents({"ownership_status": "converted"}),
            "expiring_7_days": await db.leads_empresa.count_documents({
                "ownership_status": "active",
                "ownership_expires_at": {"$gte": now_str, "$lte": seven_days}
            })
        },
        "leads_contabilidade": {
            "pending": await db.leads_contabilidade.count_documents({"ownership_status": "pending"}),
            "active": await db.leads_contabilidade.count_documents({"ownership_status": "active"}),
            "expired": await db.leads_contabilidade.count_documents({"ownership_status": "expired"}),
            "converted": await db.leads_contabilidade.count_documents({"ownership_status": "converted"}),
            "expiring_7_days": await db.leads_contabilidade.count_documents({
                "ownership_status": "active",
                "ownership_expires_at": {"$gte": now_str, "$lte": seven_days}
            })
        },
        "leads_representante": {
            "pending": await db.leads_representante.count_documents({"ownership_status": "pending"}),
            "active": await db.leads_representante.count_documents({"ownership_status": "active"}),
            "expired": await db.leads_representante.count_documents({"ownership_status": "expired"}),
            "converted": await db.leads_representante.count_documents({"ownership_status": "converted"}),
            "expiring_7_days": await db.leads_representante.count_documents({
                "ownership_status": "active",
                "ownership_expires_at": {"$gte": now_str, "$lte": seven_days}
            })
        },
        "empresas": {
            "pending": await db.empresas.count_documents({"ownership_status": "pending"}),
            "active": await db.empresas.count_documents({"ownership_status": "active"}),
            "expired": await db.empresas.count_documents({"ownership_status": "expired"}),
            "converted": await db.empresas.count_documents({"ownership_status": "converted"}),
            "expiring_7_days": await db.empresas.count_documents({
                "ownership_status": "active",
                "ownership_expires_at": {"$gte": now_str, "$lte": seven_days}
            })
        }
    }
    
    # Totais
    stats["totals"] = {
        "pending": sum([stats[k]["pending"] for k in stats if k != "totals"]),
        "active": sum([stats[k]["active"] for k in stats if k != "totals"]),
        "expired": sum([stats[k]["expired"] for k in stats if k != "totals"]),
        "converted": sum([stats[k]["converted"] for k in stats if k != "totals"]),
        "expiring_7_days": sum([stats[k]["expiring_7_days"] for k in stats if k != "totals"])
    }
    
    # Logs de auditoria recentes
    recent_reassignments = await db.ownership_audit_logs.count_documents({
        "created_at": {"$gte": (now - timedelta(days=30)).isoformat()}
    })
    stats["recent_reassignments_30_days"] = recent_reassignments
    
    return stats


@router.post("/convert-to-customer/{entity_type}/{entity_id}")
async def convert_lead_to_customer(
    entity_type: str,
    entity_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Marca lead/empresa como convertido (ownership permanente)"""
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Buscar collection
    if entity_type == "empresa":
        collection = db.empresas
    elif entity_type == "lead_empresa":
        collection = db.leads_empresa
    else:
        raise HTTPException(status_code=400, detail="Apenas empresas podem ser convertidas")
    
    entity = await collection.find_one({"id": entity_id}, {"_id": 0})
    if not entity:
        raise HTTPException(status_code=404, detail="Entidade não encontrada")
    
    # Atualizar status
    await collection.update_one(
        {"id": entity_id},
        {"$set": {
            "ownership_status": "converted",
            "converted_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Log de evento
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "lead_converted",
        "entity_type": entity_type,
        "entity_id": entity_id,
        "message": "Lead/Empresa convertido em cliente. Ownership agora é permanente.",
        "rep_owner_id": entity.get("rep_owner_id"),
        "accounting_owner_id": entity.get("accounting_owner_id"),
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "message": "Lead convertido em cliente. Ownership agora é permanente.",
        "entity_id": entity_id,
        "ownership_status": "converted"
    }


# === Helper function ===
async def check_active_ownership(entity: dict) -> bool:
    """Verifica se o ownership está ativo (não expirado)"""
    if entity.get("ownership_status") == "converted":
        return True
    
    if entity.get("ownership_status") != "active":
        return False
    
    expires_at = entity.get("ownership_expires_at")
    if not expires_at:
        return False
    
    now = datetime.now(timezone.utc)
    expires_datetime = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
    return now <= expires_datetime
