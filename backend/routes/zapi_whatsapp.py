"""
Integração com Z-API para WhatsApp Business
Endpoints de webhook e envio de mensagens

Configuração necessária no .env:
- ZAPI_INSTANCE_ID: ID da instância Z-API
- ZAPI_TOKEN: Token da instância
- ZAPI_CLIENT_TOKEN: Token de segurança da conta
"""

from fastapi import APIRouter, HTTPException, Request, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import os
import httpx
import logging
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/zapi", tags=["WhatsApp Z-API"])

# Configuração Z-API
ZAPI_INSTANCE_ID = os.environ.get("ZAPI_INSTANCE_ID")
ZAPI_TOKEN = os.environ.get("ZAPI_TOKEN")
ZAPI_CLIENT_TOKEN = os.environ.get("ZAPI_CLIENT_TOKEN")
ZAPI_BASE_URL = f"https://api.z-api.io/instances/{ZAPI_INSTANCE_ID}/token/{ZAPI_TOKEN}"

# Database será injetado
db = None

def set_db(database):
    global db
    db = database


# ============ MODELOS ============

class WebhookPayload(BaseModel):
    """Payload genérico de webhook da Z-API"""
    type: Optional[str] = None
    phone: Optional[str] = None
    momment: Optional[str] = None
    status: Optional[str] = None
    id: Optional[str] = None
    error: Optional[str] = None
    disconnected: Optional[bool] = None
    isGroup: Optional[bool] = None
    text: Optional[dict] = None
    image: Optional[dict] = None
    audio: Optional[dict] = None
    document: Optional[dict] = None
    
    class Config:
        extra = "allow"  # Aceitar campos extras


class SendMessageRequest(BaseModel):
    phone: str  # Número com DDI (ex: 5511999999999)
    message: str


class SendTemplateRequest(BaseModel):
    phone: str
    template_type: str  # 'documento_novo', 'lembrete', 'boas_vindas'
    data: dict  # Dados para preencher o template


# ============ WEBHOOKS (URLs para configurar na Z-API) ============

@router.post("/webhook/connected")
async def webhook_connected(request: Request):
    """
    Webhook: Instância conectada ao WhatsApp
    URL para configurar: {sua_url}/api/zapi/webhook/connected
    """
    try:
        payload = await request.json()
        logger.info(f"[Z-API] WhatsApp conectado: {payload}")
        
        # Salvar status de conexão
        if db:
            await db.zapi_status.update_one(
                {"type": "connection"},
                {"$set": {
                    "connected": True,
                    "last_connected": datetime.now(timezone.utc).isoformat(),
                    "payload": payload
                }},
                upsert=True
            )
        
        return {"status": "ok", "message": "Webhook de conexão recebido"}
    except Exception as e:
        logger.error(f"[Z-API] Erro no webhook connected: {e}")
        return {"status": "error", "message": str(e)}


@router.post("/webhook/disconnected")
async def webhook_disconnected(request: Request):
    """
    Webhook: Instância desconectada do WhatsApp
    URL para configurar: {sua_url}/api/zapi/webhook/disconnected
    """
    try:
        payload = await request.json()
        logger.warning(f"[Z-API] WhatsApp desconectado: {payload}")
        
        # Salvar status de desconexão
        if db:
            await db.zapi_status.update_one(
                {"type": "connection"},
                {"$set": {
                    "connected": False,
                    "last_disconnected": datetime.now(timezone.utc).isoformat(),
                    "error": payload.get("error"),
                    "payload": payload
                }},
                upsert=True
            )
        
        return {"status": "ok", "message": "Webhook de desconexão recebido"}
    except Exception as e:
        logger.error(f"[Z-API] Erro no webhook disconnected: {e}")
        return {"status": "error", "message": str(e)}


@router.post("/webhook/message-status")
async def webhook_message_status(request: Request):
    """
    Webhook: Status de mensagem alterado (SENT, RECEIVED, READ, PLAYED)
    URL para configurar: {sua_url}/api/zapi/webhook/message-status
    """
    try:
        payload = await request.json()
        logger.info(f"[Z-API] Status de mensagem: {payload.get('status')} - {payload.get('id')}")
        
        # Atualizar status da mensagem no banco
        if db and payload.get("id"):
            await db.zapi_messages.update_one(
                {"message_id": payload.get("id")},
                {"$set": {
                    "status": payload.get("status"),
                    "status_updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
        
        return {"status": "ok"}
    except Exception as e:
        logger.error(f"[Z-API] Erro no webhook message-status: {e}")
        return {"status": "error", "message": str(e)}


@router.post("/webhook/receive")
async def webhook_receive_message(request: Request, background_tasks: BackgroundTasks):
    """
    Webhook: Mensagem recebida
    URL para configurar: {sua_url}/api/zapi/webhook/receive
    """
    try:
        payload = await request.json()
        logger.info(f"[Z-API] Mensagem recebida de {payload.get('phone')}: {payload}")
        
        # Extrair texto da mensagem
        text = None
        if payload.get("text"):
            text = payload["text"].get("message")
        
        # Salvar mensagem recebida
        if db:
            message_doc = {
                "direction": "incoming",
                "phone": payload.get("phone"),
                "message_id": payload.get("id") or payload.get("messageId"),
                "text": text,
                "is_group": payload.get("isGroup", False),
                "raw_payload": payload,
                "received_at": datetime.now(timezone.utc).isoformat()
            }
            await db.zapi_messages.insert_one(message_doc)
            
            # Processar resposta automática em background se necessário
            if text:
                background_tasks.add_task(process_incoming_message, payload.get("phone"), text)
        
        return {"status": "ok"}
    except Exception as e:
        logger.error(f"[Z-API] Erro no webhook receive: {e}")
        return {"status": "error", "message": str(e)}


async def process_incoming_message(phone: str, text: str):
    """Processa mensagem recebida e envia resposta automática se necessário"""
    text_lower = text.lower().strip()
    
    # Respostas automáticas simples
    if text_lower in ["oi", "olá", "ola", "bom dia", "boa tarde", "boa noite"]:
        await send_text_message(
            phone, 
            "Olá! 👋 Sou o assistente do NR-1 SOCIAL.\n\n"
            "Como posso ajudar?\n"
            "1️⃣ Verificar documentos pendentes\n"
            "2️⃣ Acessar o portal\n"
            "3️⃣ Falar com suporte"
        )
    elif text_lower == "1":
        await send_text_message(
            phone,
            "📄 Para verificar seus documentos pendentes, acesse:\n"
            "https://social-platform-65.preview.emergentagent.com/portal-colaborador/documentos"
        )
    elif text_lower == "2":
        await send_text_message(
            phone,
            "🌐 Acesse o Portal do Colaborador:\n"
            "https://social-platform-65.preview.emergentagent.com/portal-colaborador"
        )


# ============ ENVIO DE MENSAGENS ============

async def send_text_message(phone: str, message: str) -> dict:
    """
    Envia mensagem de texto via Z-API
    """
    if not all([ZAPI_INSTANCE_ID, ZAPI_TOKEN]):
        logger.warning("[Z-API] Credenciais não configuradas. Mensagem não enviada.")
        return {"success": False, "mocked": True, "message": "Z-API não configurado"}
    
    url = f"{ZAPI_BASE_URL}/send-text"
    headers = {
        "Content-Type": "application/json",
        "Client-Token": ZAPI_CLIENT_TOKEN or ""
    }
    payload = {
        "phone": phone.replace("+", "").replace("-", "").replace(" ", ""),
        "message": message
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(url, json=payload, headers=headers, timeout=30)
            result = response.json()
            
            # Salvar mensagem enviada
            if db:
                await db.zapi_messages.insert_one({
                    "direction": "outgoing",
                    "phone": phone,
                    "message_id": result.get("messageId"),
                    "text": message,
                    "status": "SENT",
                    "sent_at": datetime.now(timezone.utc).isoformat()
                })
            
            logger.info(f"[Z-API] Mensagem enviada para {phone}: {result}")
            return {"success": True, "message_id": result.get("messageId"), "result": result}
    except Exception as e:
        logger.error(f"[Z-API] Erro ao enviar mensagem: {e}")
        return {"success": False, "error": str(e)}


async def send_document_notification_whatsapp(
    phone: str,
    colaborador_nome: str,
    documento_titulo: str,
    prazo_dias: int
) -> dict:
    """Envia notificação de documento pendente via WhatsApp"""
    message = (
        f"📄 *Novo Documento para Assinatura*\n\n"
        f"Olá, {colaborador_nome}!\n\n"
        f"Você tem um novo documento aguardando sua assinatura:\n\n"
        f"📋 *{documento_titulo}*\n"
        f"⏰ Prazo: {prazo_dias} dias\n\n"
        f"Acesse o portal para assinar:\n"
        f"https://social-platform-65.preview.emergentagent.com/portal-colaborador/documentos\n\n"
        f"_NR-1 SOCIAL - Conformidade e Segurança_"
    )
    return await send_text_message(phone, message)


# ============ ENDPOINTS DA API ============

@router.post("/send-message")
async def api_send_message(data: SendMessageRequest):
    """Endpoint para enviar mensagem de texto"""
    result = await send_text_message(data.phone, data.message)
    if not result.get("success"):
        raise HTTPException(status_code=500, detail=result.get("error", "Erro ao enviar"))
    return result


@router.post("/send-document-notification")
async def api_send_document_notification(data: SendTemplateRequest):
    """Endpoint para enviar notificação de documento"""
    result = await send_document_notification_whatsapp(
        phone=data.phone,
        colaborador_nome=data.data.get("colaborador_nome", "Colaborador"),
        documento_titulo=data.data.get("documento_titulo", "Documento"),
        prazo_dias=data.data.get("prazo_dias", 10)
    )
    if not result.get("success"):
        raise HTTPException(status_code=500, detail=result.get("error", "Erro ao enviar"))
    return result


@router.get("/status")
async def get_connection_status():
    """Verifica status da conexão com WhatsApp"""
    if db:
        status = await db.zapi_status.find_one({"type": "connection"}, {"_id": 0})
        return status or {"connected": False, "message": "Nunca conectado"}
    return {"connected": False, "message": "Database não disponível"}


@router.get("/messages")
async def get_recent_messages(limit: int = 50):
    """Lista mensagens recentes"""
    if db:
        messages = await db.zapi_messages.find(
            {}, {"_id": 0}
        ).sort("received_at", -1).limit(limit).to_list(limit)
        return {"messages": messages}
    return {"messages": []}
