"""
Router de Automation - Automação de Follow-up e Email Sequences
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from datetime import datetime, timezone, timedelta
import uuid
import jwt

router = APIRouter(prefix="/automation", tags=["Automation"])
security = HTTPBearer()

db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"

# Import functions from server.py (these will be set via set_dependencies)
send_followup_email_3_days = None
send_followup_email_7_days_discount = None


def set_dependencies(database, jwt_secret, followup_3_days_fn=None, followup_7_days_fn=None):
    global db, JWT_SECRET, send_followup_email_3_days, send_followup_email_7_days_discount
    db = database
    JWT_SECRET = jwt_secret
    send_followup_email_3_days = followup_3_days_fn
    send_followup_email_7_days_discount = followup_7_days_fn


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


# ============ ENDPOINTS ============

@router.post("/run-followups")
async def run_followup_automation(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Executa automação de follow-up sequencial (Admin only)"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    three_days_ago = (now - timedelta(days=3)).isoformat()
    seven_days_ago = (now - timedelta(days=7)).isoformat()
    
    results = {
        "followup_3_days": {"sent": 0, "skipped": 0},
        "followup_7_days_discount": {"sent": 0, "skipped": 0},
        "leads_processed": 0
    }
    
    collections = [
        ("empresa", db.leads_empresa),
        ("contabilidade", db.leads_contabilidade),
        ("representante", db.leads_representante)
    ]
    
    for lead_type, collection in collections:
        # Buscar leads que precisam de follow-up de 3 dias
        leads_3_days = await collection.find({
            "created_at": {"$lte": three_days_ago},
            "followup_3_days_sent_at": {"$exists": False},
            "stage": {"$in": ["novo", None]},
            "lgpd_consent": {"$ne": True}
        }, {"_id": 0}).to_list(100)
        
        for lead in leads_3_days:
            results["leads_processed"] += 1
            try:
                if send_followup_email_3_days:
                    sent = await send_followup_email_3_days(lead, lead_type, collection)
                    if sent:
                        results["followup_3_days"]["sent"] += 1
                    else:
                        results["followup_3_days"]["skipped"] += 1
                else:
                    results["followup_3_days"]["skipped"] += 1
            except Exception as e:
                print(f"Error sending 3-day followup to {lead.get('email')}: {e}")
                results["followup_3_days"]["skipped"] += 1
        
        # Buscar leads que precisam de follow-up de 7 dias com desconto
        leads_7_days = await collection.find({
            "created_at": {"$lte": seven_days_ago},
            "followup_3_days_sent_at": {"$exists": True},
            "followup_7_days_sent_at": {"$exists": False},
            "stage": {"$in": ["novo", None]},
            "lgpd_consent": {"$ne": True}
        }, {"_id": 0}).to_list(100)
        
        for lead in leads_7_days:
            results["leads_processed"] += 1
            try:
                if send_followup_email_7_days_discount:
                    sent = await send_followup_email_7_days_discount(lead, lead_type, collection)
                    if sent:
                        results["followup_7_days_discount"]["sent"] += 1
                    else:
                        results["followup_7_days_discount"]["skipped"] += 1
                else:
                    results["followup_7_days_discount"]["skipped"] += 1
            except Exception as e:
                print(f"Error sending 7-day discount to {lead.get('email')}: {e}")
                results["followup_7_days_discount"]["skipped"] += 1
    
    # Registrar execução
    await db.automation_logs.insert_one({
        "id": str(uuid.uuid4()),
        "type": "followup_sequence",
        "results": results,
        "executed_by": current_user["id"],
        "executed_at": now.isoformat()
    })
    
    return {
        "message": "Automação de follow-up executada",
        "results": results
    }


@router.get("/status")
async def get_automation_status(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Retorna status da automação de follow-up"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    now = datetime.now(timezone.utc)
    three_days_ago = (now - timedelta(days=3)).isoformat()
    seven_days_ago = (now - timedelta(days=7)).isoformat()
    
    # Contar leads pendentes de follow-up
    pending_3_days = 0
    pending_7_days = 0
    
    for collection in [db.leads_empresa, db.leads_contabilidade, db.leads_representante]:
        pending_3_days += await collection.count_documents({
            "created_at": {"$lte": three_days_ago},
            "followup_3_days_sent_at": {"$exists": False},
            "stage": {"$in": ["novo", None]},
            "lgpd_consent": {"$ne": True}
        })
        
        pending_7_days += await collection.count_documents({
            "created_at": {"$lte": seven_days_ago},
            "followup_3_days_sent_at": {"$exists": True},
            "followup_7_days_sent_at": {"$exists": False},
            "stage": {"$in": ["novo", None]},
            "lgpd_consent": {"$ne": True}
        })
    
    # Última execução
    last_run = await db.automation_logs.find_one(
        {"type": "followup_sequence"},
        {"_id": 0},
        sort=[("executed_at", -1)]
    )
    
    # Cupons ativos
    active_coupons = await db.discount_coupons.count_documents({
        "used": False,
        "valid_until": {"$gte": now.isoformat()}
    })
    
    # Cupons utilizados
    used_coupons = await db.discount_coupons.count_documents({"used": True})
    
    return {
        "pending_followups": {
            "3_days": pending_3_days,
            "7_days_discount": pending_7_days
        },
        "last_execution": last_run,
        "coupons": {
            "active": active_coupons,
            "used": used_coupons
        }
    }


@router.get("/history")
async def get_automation_history(
    limit: int = 20,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Retorna histórico de execuções da automação"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Buscar últimas execuções
    history = await db.automation_logs.find(
        {"type": "followup_sequence"},
        {"_id": 0}
    ).sort("executed_at", -1).limit(limit).to_list(limit)
    
    return {
        "total": len(history),
        "executions": history
    }
