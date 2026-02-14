"""
Módulo de Sincronização de Contatos Zenvia - NR-1 SOCIAL
Gerencia o cadastro de colaboradores como contatos na Zenvia para envio de SMS
"""

import os
import requests
import logging
import csv
import io
from typing import Optional, Dict, Any, List
from datetime import datetime

logger = logging.getLogger(__name__)

# Configurações Zenvia
ZENVIA_BASE_URL = "https://api.zenvia.com/v1"

def get_zenvia_config() -> Dict[str, str]:
    """Retorna configuração da Zenvia do ambiente"""
    return {
        "api_token": os.environ.get("ZENVIA_API_TOKEN", ""),
        "sender_id": os.environ.get("ZENVIA_SENDER_ID", ""),
    }

def format_phone_for_zenvia(phone: str) -> str:
    """
    Formata número de telefone para Zenvia (apenas dígitos, com código do país)
    """
    # Remove tudo que não é dígito
    digits = ''.join(filter(str.isdigit, phone))
    
    # Se já tem código do país (55), retorna
    if digits.startswith('55') and len(digits) >= 12:
        return digits
    
    # Adiciona código do Brasil se não tiver
    if len(digits) == 11:  # DDD + 9 dígitos (celular)
        return f"55{digits}"
    elif len(digits) == 10:  # DDD + 8 dígitos (fixo)
        return f"55{digits}"
    
    return digits


async def create_zenvia_contact(
    phone: str,
    name: str,
    email: Optional[str] = None,
    empresa_id: Optional[str] = None,
    colaborador_id: Optional[str] = None,
    db = None
) -> Dict[str, Any]:
    """
    Cria um contato na Zenvia
    
    Args:
        phone: Número de telefone do colaborador
        name: Nome do colaborador
        email: Email do colaborador (opcional)
        empresa_id: ID da empresa no NR-1 SOCIAL
        colaborador_id: ID do colaborador no NR-1 SOCIAL
        db: Conexão com banco de dados
    
    Returns:
        Dict com resultado da operação
    """
    config = get_zenvia_config()
    
    if not config["api_token"]:
        logger.warning("Zenvia não configurada - contato não sincronizado")
        return {
            "success": False,
            "error": "Zenvia não configurada",
            "simulated": True
        }
    
    formatted_phone = format_phone_for_zenvia(phone)
    
    headers = {
        "X-API-TOKEN": config["api_token"],
        "Content-Type": "application/json"
    }
    
    # Payload do contato
    payload = {
        "name": name,
        "channels": {
            "mobile": formatted_phone
        }
    }
    
    if email:
        payload["channels"]["email"] = email
    
    # Dados customizados para referência
    payload["customFields"] = {
        "empresa_id": empresa_id or "",
        "colaborador_id": colaborador_id or "",
        "source": "nr1_social"
    }
    
    try:
        response = requests.post(
            f"{ZENVIA_BASE_URL}/contacts",
            headers=headers,
            json=payload,
            timeout=15
        )
        
        logger.info(f"Zenvia Contact Create Response: {response.status_code}")
        
        if response.status_code in [200, 201]:
            response_data = response.json()
            contact_id = response_data.get("id", "")
            
            # Registrar no banco de dados
            if db is not None:
                try:
                    await db.zenvia_contacts.update_one(
                        {"phone": formatted_phone},
                        {
                            "$set": {
                                "phone": formatted_phone,
                                "name": name,
                                "email": email,
                                "zenvia_contact_id": contact_id,
                                "empresa_id": empresa_id,
                                "colaborador_id": colaborador_id,
                                "synced_at": datetime.utcnow(),
                                "status": "active"
                            }
                        },
                        upsert=True
                    )
                except Exception as e:
                    logger.error(f"Erro ao registrar contato no banco: {str(e)}")
            
            return {
                "success": True,
                "contact_id": contact_id,
                "phone": formatted_phone,
                "data": response_data
            }
        
        else:
            logger.error(f"Zenvia Contact Error: {response.status_code} - {response.text}")
            return {
                "success": False,
                "error": f"Erro da API: {response.status_code}",
                "details": response.text
            }
    
    except requests.Timeout:
        logger.error("Zenvia: Timeout na requisição de contato")
        return {"success": False, "error": "Timeout"}
    
    except requests.RequestException as e:
        logger.error(f"Zenvia: Erro de rede - {str(e)}")
        return {"success": False, "error": str(e)}


async def sync_colaboradores_to_zenvia(
    colaboradores: List[Dict],
    empresa_id: str,
    db = None
) -> Dict[str, Any]:
    """
    Sincroniza uma lista de colaboradores com a Zenvia
    
    Args:
        colaboradores: Lista de colaboradores com phone, name, email
        empresa_id: ID da empresa
        db: Conexão com banco de dados
    
    Returns:
        Dict com estatísticas da sincronização
    """
    results = {
        "total": len(colaboradores),
        "success": 0,
        "failed": 0,
        "skipped": 0,
        "details": []
    }
    
    for colab in colaboradores:
        phone = colab.get("telefone") or colab.get("phone") or colab.get("celular")
        name = colab.get("nome") or colab.get("name")
        email = colab.get("email")
        colaborador_id = colab.get("id")
        
        if not phone:
            results["skipped"] += 1
            results["details"].append({
                "name": name,
                "status": "skipped",
                "reason": "Sem telefone"
            })
            continue
        
        result = await create_zenvia_contact(
            phone=phone,
            name=name,
            email=email,
            empresa_id=empresa_id,
            colaborador_id=colaborador_id,
            db=db
        )
        
        if result.get("success"):
            results["success"] += 1
            results["details"].append({
                "name": name,
                "phone": result.get("phone"),
                "status": "synced",
                "zenvia_id": result.get("contact_id")
            })
        else:
            results["failed"] += 1
            results["details"].append({
                "name": name,
                "status": "failed",
                "error": result.get("error")
            })
    
    logger.info(f"Zenvia Sync Complete: {results['success']}/{results['total']} contacts synced")
    
    return results


async def create_contact_batch_csv(
    colaboradores: List[Dict],
    empresa_id: str,
    db = None
) -> Dict[str, Any]:
    """
    Cria um batch de contatos via CSV na Zenvia
    
    Args:
        colaboradores: Lista de colaboradores
        empresa_id: ID da empresa
        db: Conexão com banco de dados
    
    Returns:
        Dict com resultado da operação
    """
    config = get_zenvia_config()
    
    if not config["api_token"]:
        return {"success": False, "error": "Zenvia não configurada"}
    
    # Criar CSV em memória
    csv_buffer = io.StringIO()
    writer = csv.writer(csv_buffer)
    
    # Header do CSV
    writer.writerow(["name", "mobile", "email", "empresa_id", "colaborador_id"])
    
    valid_contacts = 0
    for colab in colaboradores:
        phone = colab.get("telefone") or colab.get("phone") or colab.get("celular")
        name = colab.get("nome") or colab.get("name")
        email = colab.get("email", "")
        colaborador_id = colab.get("id", "")
        
        if phone and name:
            formatted_phone = format_phone_for_zenvia(phone)
            writer.writerow([name, formatted_phone, email, empresa_id, colaborador_id])
            valid_contacts += 1
    
    if valid_contacts == 0:
        return {"success": False, "error": "Nenhum contato válido para importar"}
    
    csv_content = csv_buffer.getvalue()
    
    headers = {
        "X-API-TOKEN": config["api_token"],
    }
    
    try:
        # Upload via multipart
        files = {
            'contacts': ('contacts.csv', csv_content, 'text/csv')
        }
        
        response = requests.post(
            f"{ZENVIA_BASE_URL}/contact-batches",
            headers=headers,
            files=files,
            timeout=30
        )
        
        logger.info(f"Zenvia Contact Batch Response: {response.status_code}")
        
        if response.status_code in [200, 201, 202]:
            response_data = response.json()
            batch_id = response_data.get("id", "")
            
            # Registrar batch no banco
            if db is not None:
                try:
                    await db.zenvia_batches.insert_one({
                        "batch_id": batch_id,
                        "empresa_id": empresa_id,
                        "total_contacts": valid_contacts,
                        "status": "processing",
                        "created_at": datetime.utcnow(),
                        "response": response_data
                    })
                except Exception as e:
                    logger.error(f"Erro ao registrar batch: {str(e)}")
            
            return {
                "success": True,
                "batch_id": batch_id,
                "total_contacts": valid_contacts,
                "data": response_data
            }
        
        else:
            return {
                "success": False,
                "error": f"Erro da API: {response.status_code}",
                "details": response.text
            }
    
    except Exception as e:
        logger.error(f"Zenvia Batch Error: {str(e)}")
        return {"success": False, "error": str(e)}


async def get_zenvia_contacts(
    db = None,
    limit: int = 100
) -> Dict[str, Any]:
    """
    Lista contatos cadastrados na Zenvia
    """
    config = get_zenvia_config()
    
    if not config["api_token"]:
        return {"success": False, "error": "Zenvia não configurada"}
    
    headers = {
        "X-API-TOKEN": config["api_token"],
        "Content-Type": "application/json"
    }
    
    try:
        response = requests.get(
            f"{ZENVIA_BASE_URL}/contacts",
            headers=headers,
            params={"limit": limit},
            timeout=15
        )
        
        if response.status_code == 200:
            return {
                "success": True,
                "contacts": response.json()
            }
        else:
            return {
                "success": False,
                "error": f"Erro: {response.status_code}",
                "details": response.text
            }
    
    except Exception as e:
        return {"success": False, "error": str(e)}
