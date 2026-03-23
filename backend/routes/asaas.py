"""
Router Asaas - Integração com gateway de pagamento Asaas
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import uuid
import jwt
import httpx
import os

router = APIRouter(prefix="/asaas", tags=["Asaas/Pagamentos"])
security = HTTPBearer()

# Database e dependências
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"

# Asaas Config
ASAAS_API_URL = os.environ.get("ASAAS_API_URL", "https://sandbox.asaas.com/api/v3")
ASAAS_API_KEY = os.environ.get("ASAAS_API_KEY", "")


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

class AsaasConfigCreate(BaseModel):
    api_key: str
    environment: str = "sandbox"  # sandbox ou production
    webhook_url: Optional[str] = None


class ChargeCreate(BaseModel):
    customer_id: Optional[str] = None
    value: float
    due_date: str
    description: str
    billing_type: str = "PIX"  # BOLETO, PIX, CREDIT_CARD


# ============ ENDPOINTS ============

@router.get("/config")
async def get_asaas_config(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Obtém configuração do Asaas (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    config = await db.asaas_config.find_one({}, {"_id": 0})
    
    if not config:
        return {
            "configured": False,
            "environment": None,
            "api_key_masked": None
        }
    
    api_key = config.get("api_key", "")
    masked_key = f"{api_key[:8]}...{api_key[-4:]}" if len(api_key) > 12 else "****"
    
    return {
        "configured": True,
        "environment": config.get("environment", "sandbox"),
        "api_key_masked": masked_key,
        "webhook_url": config.get("webhook_url"),
        "updated_at": config.get("updated_at")
    }


@router.post("/config")
async def save_asaas_config(data: AsaasConfigCreate, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Salva configuração do Asaas (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    config = {
        "api_key": data.api_key,
        "environment": data.environment,
        "webhook_url": data.webhook_url,
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "updated_by": current_user["id"]
    }
    
    await db.asaas_config.update_one({}, {"$set": config}, upsert=True)
    
    return {"success": True, "message": "Configuração salva"}


@router.delete("/config")
async def delete_asaas_config(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Remove configuração do Asaas (Admin only)"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    await db.asaas_config.delete_many({})
    return {"success": True, "message": "Configuração removida"}


@router.post("/generate-charge/{payment_id}")
async def generate_charge(payment_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Gera cobrança no Asaas para um pagamento"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Buscar pagamento
    payment = await db.payment_records.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Pagamento não encontrado")
    
    # Buscar config Asaas
    config = await db.asaas_config.find_one({}, {"_id": 0})
    if not config or not config.get("api_key"):
        raise HTTPException(status_code=400, detail="Asaas não configurado")
    
    api_key = config["api_key"]
    environment = config.get("environment", "sandbox")
    base_url = "https://sandbox.asaas.com/api/v3" if environment == "sandbox" else "https://www.asaas.com/api/v3"
    
    # Buscar ou criar customer
    empresa_id = payment.get("empresa_id")
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    customer_id = empresa.get("asaas_customer_id")
    
    if not customer_id:
        # Criar customer no Asaas
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.post(
                    f"{base_url}/customers",
                    headers={"access_token": api_key},
                    json={
                        "name": empresa.get("name") or empresa.get("razao_social"),
                        "cpfCnpj": empresa.get("cnpj", "").replace(".", "").replace("/", "").replace("-", ""),
                        "email": empresa.get("email"),
                        "phone": empresa.get("phone")
                    },
                    timeout=30
                )
                
                if resp.status_code == 200:
                    customer_data = resp.json()
                    customer_id = customer_data.get("id")
                    await db.empresas.update_one(
                        {"id": empresa_id},
                        {"$set": {"asaas_customer_id": customer_id}}
                    )
                else:
                    raise HTTPException(status_code=400, detail=f"Erro ao criar customer: {resp.text}")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Erro de conexão com Asaas: {str(e)}")
    
    # Criar cobrança
    try:
        async with httpx.AsyncClient() as client:
            charge_data = {
                "customer": customer_id,
                "billingType": payment.get("billing_type", "PIX"),
                "value": payment.get("amount", 0),
                "dueDate": payment.get("due_date", datetime.now(timezone.utc).strftime("%Y-%m-%d")),
                "description": payment.get("description", f"Pagamento NR-1 SOCIAL - {empresa.get('name')}")
            }
            
            resp = await client.post(
                f"{base_url}/payments",
                headers={"access_token": api_key},
                json=charge_data,
                timeout=30
            )
            
            if resp.status_code == 200:
                charge = resp.json()
                
                # Atualizar pagamento com dados do Asaas
                await db.payment_records.update_one(
                    {"id": payment_id},
                    {"$set": {
                        "asaas_payment_id": charge.get("id"),
                        "asaas_status": charge.get("status"),
                        "asaas_invoice_url": charge.get("invoiceUrl"),
                        "asaas_pix_qrcode": charge.get("pixQrCodeUrl"),
                        "asaas_boleto_url": charge.get("bankSlipUrl"),
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
                
                return {
                    "success": True,
                    "asaas_payment_id": charge.get("id"),
                    "status": charge.get("status"),
                    "invoice_url": charge.get("invoiceUrl"),
                    "pix_qrcode": charge.get("pixQrCodeUrl"),
                    "boleto_url": charge.get("bankSlipUrl")
                }
            else:
                raise HTTPException(status_code=400, detail=f"Erro ao criar cobrança: {resp.text}")
                
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="Timeout ao conectar com Asaas")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")


@router.get("/payment-details/{payment_id}")
async def get_payment_details(payment_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Obtém detalhes de um pagamento no Asaas"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    payment = await db.payment_records.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Pagamento não encontrado")
    
    asaas_payment_id = payment.get("asaas_payment_id")
    if not asaas_payment_id:
        return {
            "local_data": payment,
            "asaas_data": None,
            "message": "Pagamento ainda não sincronizado com Asaas"
        }
    
    config = await db.asaas_config.find_one({}, {"_id": 0})
    if not config or not config.get("api_key"):
        return {
            "local_data": payment,
            "asaas_data": None,
            "message": "Asaas não configurado"
        }
    
    api_key = config["api_key"]
    environment = config.get("environment", "sandbox")
    base_url = "https://sandbox.asaas.com/api/v3" if environment == "sandbox" else "https://www.asaas.com/api/v3"
    
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{base_url}/payments/{asaas_payment_id}",
                headers={"access_token": api_key},
                timeout=30
            )
            
            if resp.status_code == 200:
                asaas_data = resp.json()
                
                # Atualizar status local
                await db.payment_records.update_one(
                    {"id": payment_id},
                    {"$set": {
                        "asaas_status": asaas_data.get("status"),
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
                
                return {
                    "local_data": payment,
                    "asaas_data": asaas_data
                }
            else:
                return {
                    "local_data": payment,
                    "asaas_data": None,
                    "error": resp.text
                }
    except Exception as e:
        return {
            "local_data": payment,
            "asaas_data": None,
            "error": str(e)
        }
