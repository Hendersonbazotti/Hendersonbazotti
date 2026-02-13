"""
Módulo de SMS Zenvia - NR-1 SOCIAL
Integração com Zenvia para envio de SMS transacionais
"""

import os
import requests
import logging
from typing import Optional, Dict, Any
from datetime import datetime

logger = logging.getLogger(__name__)

# Configurações Zenvia
ZENVIA_BASE_URL = "https://api.zenvia.com/v2"

def get_sms_config() -> Dict[str, str]:
    """Retorna configuração de SMS do ambiente"""
    return {
        "api_token": os.environ.get("ZENVIA_API_TOKEN", ""),
        "signature_key": os.environ.get("ZENVIA_SIGNATURE_KEY", ""),
        "sender_id": os.environ.get("ZENVIA_SENDER_ID", "NR1SOCIAL"),
    }

def is_sms_configured() -> bool:
    """Verifica se o SMS está configurado"""
    config = get_sms_config()
    return bool(config["api_token"])

def format_phone_brazil(phone: str) -> str:
    """
    Formata número de telefone brasileiro para o padrão E.164
    Entrada: qualquer formato (11999999999, (11) 99999-9999, +5511999999999)
    Saída: +5511999999999
    """
    # Remove tudo que não é dígito
    digits = ''.join(filter(str.isdigit, phone))
    
    # Se já tem código do país (55), não adiciona
    if digits.startswith('55') and len(digits) >= 12:
        return f"+{digits}"
    
    # Adiciona código do Brasil se não tiver
    if len(digits) == 11:  # DDD + 9 dígitos (celular)
        return f"+55{digits}"
    elif len(digits) == 10:  # DDD + 8 dígitos (fixo)
        return f"+55{digits}"
    
    # Se já está no formato correto ou outro formato internacional
    return f"+{digits}" if not digits.startswith('+') else digits


async def send_sms(
    to_phone: str,
    message: str,
    log_to_db: bool = True,
    db = None
) -> Dict[str, Any]:
    """
    Envia SMS usando a API Zenvia
    
    Args:
        to_phone: Número de telefone do destinatário
        message: Mensagem de texto (máximo 160 caracteres recomendado)
        log_to_db: Se deve registrar no banco de dados
        db: Conexão com o banco de dados
    
    Returns:
        Dict com resultado do envio
    """
    config = get_sms_config()
    
    if not config["api_token"]:
        logger.warning("SMS não configurado - simulando envio")
        return {
            "success": True,
            "simulated": True,
            "message": "SMS simulado (Zenvia não configurado)",
            "to": to_phone
        }
    
    # Formatar telefone
    formatted_phone = format_phone_brazil(to_phone)
    
    # Truncar mensagem se necessário (SMS padrão = 160 chars)
    if len(message) > 160:
        logger.warning(f"Mensagem SMS truncada de {len(message)} para 160 caracteres")
        message = message[:157] + "..."
    
    # Headers da API Zenvia
    headers = {
        "X-API-Token": config["api_token"],
        "Content-Type": "application/json",
        "Accept": "application/json"
    }
    
    # Payload da mensagem
    payload = {
        "from": config["sender_id"],
        "to": formatted_phone,
        "contents": [
            {
                "type": "text",
                "text": message
            }
        ]
    }
    
    try:
        response = requests.post(
            f"{ZENVIA_BASE_URL}/channels/sms/messages",
            headers=headers,
            json=payload,
            timeout=15
        )
        
        # Log da resposta
        logger.info(f"Zenvia SMS Response: {response.status_code}")
        
        if response.status_code in [200, 201, 202]:
            response_data = response.json()
            message_id = response_data.get("id", "")
            
            # Registrar no banco de dados
            if log_to_db and db is not None:
                try:
                    await db.sms_logs.insert_one({
                        "to_phone": formatted_phone,
                        "message": message,
                        "message_id": message_id,
                        "status": "sent",
                        "provider": "zenvia",
                        "created_at": datetime.utcnow(),
                        "response": response_data
                    })
                except Exception as e:
                    logger.error(f"Erro ao registrar SMS no banco: {str(e)}")
            
            return {
                "success": True,
                "message_id": message_id,
                "to": formatted_phone,
                "data": response_data
            }
        
        elif response.status_code == 401:
            logger.error("Zenvia: Falha de autenticação - verificar API Token")
            return {
                "success": False,
                "error": "Falha de autenticação",
                "status_code": 401
            }
        
        elif response.status_code == 429:
            logger.warning("Zenvia: Rate limit excedido")
            return {
                "success": False,
                "error": "Limite de requisições excedido",
                "status_code": 429
            }
        
        else:
            logger.error(f"Zenvia: Erro {response.status_code} - {response.text}")
            return {
                "success": False,
                "error": f"Erro da API: {response.status_code}",
                "details": response.text
            }
    
    except requests.Timeout:
        logger.error("Zenvia: Timeout na requisição")
        return {
            "success": False,
            "error": "Timeout - API não respondeu"
        }
    
    except requests.RequestException as e:
        logger.error(f"Zenvia: Erro de rede - {str(e)}")
        return {
            "success": False,
            "error": "Erro de conexão",
            "details": str(e)
        }


# =====================================================
# TEMPLATES DE SMS
# =====================================================

def sms_confirmacao_cadastro(nome: str, codigo: str) -> str:
    """SMS de confirmação de cadastro com código"""
    return f"NR-1 SOCIAL: Ola {nome}! Seu codigo de confirmacao e: {codigo}. Valido por 10 minutos."


def sms_senha_temporaria(nome: str, senha: str) -> str:
    """SMS com senha temporária"""
    return f"NR-1 SOCIAL: {nome}, sua senha temporaria e: {senha}. Altere no primeiro acesso."


def sms_lembrete_campanha(empresa: str, data: str) -> str:
    """SMS de lembrete de campanha NR-1"""
    return f"NR-1 SOCIAL: {empresa}, lembre-se da campanha de avaliacao psicossocial em {data}. Acesse o painel."


def sms_alerta_prazo(empresa: str, dias: int) -> str:
    """SMS de alerta de prazo"""
    return f"NR-1 SOCIAL: {empresa}, faltam {dias} dias para o prazo da conformidade NR-1. Regularize agora!"


def sms_convite_colaborador(nome: str, empresa: str) -> str:
    """SMS de convite para colaborador"""
    return f"Ola {nome}! A {empresa} convida voce para a avaliacao NR-1. Acesse: nr1.social.br/avaliar"


def sms_codigo_otp(codigo: str) -> str:
    """SMS com código OTP para verificação"""
    return f"NR-1 SOCIAL: Seu codigo de verificacao e {codigo}. Valido por 5 minutos. Nao compartilhe."


def sms_notificacao_resultado(nome: str) -> str:
    """SMS notificando disponibilidade de resultado"""
    return f"NR-1 SOCIAL: {nome}, seu resultado da avaliacao ja esta disponivel. Acesse o portal."


# =====================================================
# FUNÇÕES DE ENVIO ESPECÍFICAS
# =====================================================

async def enviar_sms_confirmacao(to_phone: str, nome: str, codigo: str, db=None) -> Dict[str, Any]:
    """Envia SMS de confirmação de cadastro"""
    message = sms_confirmacao_cadastro(nome, codigo)
    return await send_sms(to_phone, message, db=db)


async def enviar_sms_senha(to_phone: str, nome: str, senha: str, db=None) -> Dict[str, Any]:
    """Envia SMS com senha temporária"""
    message = sms_senha_temporaria(nome, senha)
    return await send_sms(to_phone, message, db=db)


async def enviar_sms_otp(to_phone: str, codigo: str, db=None) -> Dict[str, Any]:
    """Envia SMS com código OTP"""
    message = sms_codigo_otp(codigo)
    return await send_sms(to_phone, message, db=db)


async def enviar_sms_convite(to_phone: str, nome: str, empresa: str, db=None) -> Dict[str, Any]:
    """Envia SMS de convite para colaborador"""
    message = sms_convite_colaborador(nome, empresa)
    return await send_sms(to_phone, message, db=db)


async def enviar_sms_lembrete(to_phone: str, empresa: str, data: str, db=None) -> Dict[str, Any]:
    """Envia SMS de lembrete de campanha"""
    message = sms_lembrete_campanha(empresa, data)
    return await send_sms(to_phone, message, db=db)


async def enviar_sms_alerta(to_phone: str, empresa: str, dias: int, db=None) -> Dict[str, Any]:
    """Envia SMS de alerta de prazo"""
    message = sms_alerta_prazo(empresa, dias)
    return await send_sms(to_phone, message, db=db)
