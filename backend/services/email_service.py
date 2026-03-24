"""
Serviço de envio de emails usando Resend API.
Para ativar, adicione RESEND_API_KEY no .env

Templates de email para:
- Notificação de novo documento
- Reset de senha
- Boas-vindas ao portal
"""

import os
import asyncio
import logging
from typing import Optional, List
from datetime import datetime
from dotenv import load_dotenv

# Carregar variáveis de ambiente
load_dotenv()

logger = logging.getLogger(__name__)

# Verificar se Resend está disponível
try:
    import resend
    RESEND_AVAILABLE = True
except ImportError:
    RESEND_AVAILABLE = False
    logger.warning("Resend não instalado. Emails serão apenas logados.")

# Configuração
RESEND_API_KEY = os.environ.get("RESEND_API_KEY")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
SENDER_NAME = os.environ.get("EMAIL_FROM_NAME", "NR-1 SOCIAL")

if RESEND_API_KEY and RESEND_AVAILABLE:
    resend.api_key = RESEND_API_KEY
    EMAIL_ENABLED = True
    logger.info("Serviço de email Resend configurado com sucesso")
else:
    EMAIL_ENABLED = False
    logger.warning("RESEND_API_KEY não configurada. Emails serão apenas logados.")


# ============ TEMPLATES DE EMAIL ============

def get_document_notification_template(
    colaborador_nome: str,
    documento_titulo: str,
    setor_nome: str,
    prazo_dias: int,
    portal_url: str
) -> str:
    """Template de notificação de novo documento para assinatura"""
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
            <tr>
                <td align="center">
                    <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden;">
                        <!-- Header -->
                        <tr>
                            <td style="background: linear-gradient(135deg, #0d9488 0%, #14b8a6 100%); padding: 30px; text-align: center;">
                                <h1 style="color: #ffffff; margin: 0; font-size: 24px;">NR-1 SOCIAL</h1>
                                <p style="color: #99f6e4; margin: 10px 0 0 0; font-size: 14px;">Portal do Colaborador</p>
                            </td>
                        </tr>
                        
                        <!-- Content -->
                        <tr>
                            <td style="padding: 40px 30px;">
                                <h2 style="color: #1e293b; margin: 0 0 20px 0; font-size: 20px;">
                                    Olá, {colaborador_nome}!
                                </h2>
                                
                                <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                                    Você tem um novo documento aguardando sua assinatura:
                                </p>
                                
                                <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0;">
                                    <tr>
                                        <td>
                                            <p style="color: #92400e; font-weight: bold; margin: 0 0 10px 0; font-size: 16px;">
                                                📄 {documento_titulo}
                                            </p>
                                            <p style="color: #78350f; margin: 0; font-size: 14px;">
                                                Setor: {setor_nome}<br>
                                                Prazo: <strong>{prazo_dias} dias</strong>
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                                
                                <p style="color: #475569; font-size: 14px; line-height: 1.6; margin: 20px 0;">
                                    Por favor, acesse o portal para revisar e assinar o documento dentro do prazo estabelecido.
                                </p>
                                
                                <table width="100%" cellpadding="0" cellspacing="0">
                                    <tr>
                                        <td align="center" style="padding: 20px 0;">
                                            <a href="{portal_url}/portal-colaborador/documentos" 
                                               style="display: inline-block; background-color: #0d9488; color: #ffffff; 
                                                      text-decoration: none; padding: 14px 30px; border-radius: 6px; 
                                                      font-weight: bold; font-size: 16px;">
                                                Acessar Documentos
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                        
                        <!-- Footer -->
                        <tr>
                            <td style="background-color: #f1f5f9; padding: 20px 30px; text-align: center;">
                                <p style="color: #64748b; font-size: 12px; margin: 0;">
                                    Este é um email automático do sistema NR-1 SOCIAL.<br>
                                    Em conformidade com a NR-1 e LGPD.
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    """


def get_welcome_template(colaborador_nome: str, empresa_nome: str, portal_url: str) -> str:
    """Template de boas-vindas ao portal"""
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
            <tr>
                <td align="center">
                    <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px;">
                        <tr>
                            <td style="background: linear-gradient(135deg, #0d9488 0%, #14b8a6 100%); padding: 30px; text-align: center;">
                                <h1 style="color: #ffffff; margin: 0;">🎉 Bem-vindo(a)!</h1>
                            </td>
                        </tr>
                        <tr>
                            <td style="padding: 40px 30px;">
                                <h2 style="color: #1e293b; margin: 0 0 20px 0;">Olá, {colaborador_nome}!</h2>
                                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                                    Seu cadastro no Portal do Colaborador da <strong>{empresa_nome}</strong> foi aprovado!
                                </p>
                                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                                    Agora você pode acessar todos os serviços disponíveis:
                                </p>
                                <ul style="color: #475569; font-size: 14px; line-height: 2;">
                                    <li>Telemedicina 24h</li>
                                    <li>Documentos e Assinaturas</li>
                                    <li>Certificados de Treinamento</li>
                                    <li>Cadastro de Familiares</li>
                                </ul>
                                <table width="100%">
                                    <tr>
                                        <td align="center" style="padding: 20px 0;">
                                            <a href="{portal_url}/portal-colaborador" 
                                               style="display: inline-block; background-color: #0d9488; color: #ffffff; 
                                                      text-decoration: none; padding: 14px 30px; border-radius: 6px; 
                                                      font-weight: bold;">
                                                Acessar o Portal
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                        <tr>
                            <td style="background-color: #f1f5f9; padding: 20px; text-align: center;">
                                <p style="color: #64748b; font-size: 12px; margin: 0;">
                                    NR-1 SOCIAL - Em conformidade com a NR-1 e LGPD
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    """


def get_password_reset_template(colaborador_nome: str, reset_link: str) -> str:
    """Template de reset de senha"""
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
            <tr>
                <td align="center">
                    <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px;">
                        <tr>
                            <td style="background-color: #0d9488; padding: 30px; text-align: center;">
                                <h1 style="color: #ffffff; margin: 0;">🔐 Redefinição de Senha</h1>
                            </td>
                        </tr>
                        <tr>
                            <td style="padding: 40px 30px;">
                                <p style="color: #475569; font-size: 16px;">Olá, {colaborador_nome}!</p>
                                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                                    Recebemos uma solicitação para redefinir sua senha. 
                                    Clique no botão abaixo para criar uma nova senha:
                                </p>
                                <table width="100%">
                                    <tr>
                                        <td align="center" style="padding: 20px 0;">
                                            <a href="{reset_link}" 
                                               style="display: inline-block; background-color: #0d9488; color: #ffffff; 
                                                      text-decoration: none; padding: 14px 30px; border-radius: 6px; 
                                                      font-weight: bold;">
                                                Redefinir Senha
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                                <p style="color: #94a3b8; font-size: 14px;">
                                    Este link expira em 24 horas.<br>
                                    Se você não solicitou esta redefinição, ignore este email.
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <td style="background-color: #f1f5f9; padding: 20px; text-align: center;">
                                <p style="color: #64748b; font-size: 12px; margin: 0;">
                                    NR-1 SOCIAL - Segurança e Conformidade
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    """


# ============ FUNÇÕES DE ENVIO ============

async def send_email(
    to_email: str,
    subject: str,
    html_content: str,
    to_name: Optional[str] = None
) -> dict:
    """
    Envia email usando Resend API.
    Se RESEND_API_KEY não configurada, apenas loga o email.
    """
    recipient = f"{to_name} <{to_email}>" if to_name else to_email
    
    if not EMAIL_ENABLED:
        logger.info(f"[EMAIL MOCK] Para: {recipient} | Assunto: {subject}")
        return {
            "success": True,
            "mocked": True,
            "message": f"Email logado (Resend não configurado): {subject}"
        }
    
    try:
        params = {
            "from": f"{SENDER_NAME} <{SENDER_EMAIL}>",
            "to": [to_email],
            "subject": subject,
            "html": html_content
        }
        
        # Executar em thread para não bloquear
        result = await asyncio.to_thread(resend.Emails.send, params)
        
        logger.info(f"[EMAIL SENT] Para: {recipient} | Assunto: {subject} | ID: {result.get('id')}")
        return {
            "success": True,
            "mocked": False,
            "email_id": result.get("id"),
            "message": f"Email enviado para {to_email}"
        }
    except Exception as e:
        logger.error(f"[EMAIL ERROR] Falha ao enviar para {to_email}: {str(e)}")
        return {
            "success": False,
            "error": str(e),
            "message": f"Falha ao enviar email: {str(e)}"
        }


async def send_document_notification(
    to_email: str,
    colaborador_nome: str,
    documento_titulo: str,
    setor_nome: str,
    prazo_dias: int,
    portal_url: str = "https://social-platform-65.preview.emergentagent.com"
) -> dict:
    """Envia notificação de novo documento para assinatura"""
    html = get_document_notification_template(
        colaborador_nome=colaborador_nome,
        documento_titulo=documento_titulo,
        setor_nome=setor_nome,
        prazo_dias=prazo_dias,
        portal_url=portal_url
    )
    return await send_email(
        to_email=to_email,
        subject=f"📄 Novo documento para assinatura: {documento_titulo}",
        html_content=html,
        to_name=colaborador_nome
    )


async def send_welcome_email(
    to_email: str,
    colaborador_nome: str,
    empresa_nome: str,
    portal_url: str = "https://social-platform-65.preview.emergentagent.com"
) -> dict:
    """Envia email de boas-vindas ao portal"""
    html = get_welcome_template(
        colaborador_nome=colaborador_nome,
        empresa_nome=empresa_nome,
        portal_url=portal_url
    )
    return await send_email(
        to_email=to_email,
        subject=f"🎉 Bem-vindo(a) ao Portal do Colaborador - {empresa_nome}",
        html_content=html,
        to_name=colaborador_nome
    )


async def send_password_reset_email(
    to_email: str,
    colaborador_nome: str,
    reset_token: str,
    portal_url: str = "https://social-platform-65.preview.emergentagent.com"
) -> dict:
    """Envia email de reset de senha"""
    reset_link = f"{portal_url}/portal-colaborador/reset-senha?token={reset_token}"
    html = get_password_reset_template(
        colaborador_nome=colaborador_nome,
        reset_link=reset_link
    )
    return await send_email(
        to_email=to_email,
        subject="🔐 Redefinição de Senha - NR-1 SOCIAL",
        html_content=html,
        to_name=colaborador_nome
    )


# ============ ENVIO EM MASSA ============

async def send_bulk_document_notifications(
    colaboradores: List[dict],
    documento_titulo: str,
    setor_nome: str,
    prazo_dias: int,
    portal_url: str = "https://social-platform-65.preview.emergentagent.com"
) -> dict:
    """
    Envia notificação de documento para múltiplos colaboradores.
    Processa em batches para não sobrecarregar.
    """
    results = {
        "total": len(colaboradores),
        "success": 0,
        "failed": 0,
        "mocked": 0,
        "errors": []
    }
    
    for colab in colaboradores:
        try:
            result = await send_document_notification(
                to_email=colab.get("email"),
                colaborador_nome=colab.get("nome_completo", colab.get("nome", "Colaborador")),
                documento_titulo=documento_titulo,
                setor_nome=setor_nome,
                prazo_dias=prazo_dias,
                portal_url=portal_url
            )
            
            if result.get("success"):
                if result.get("mocked"):
                    results["mocked"] += 1
                else:
                    results["success"] += 1
            else:
                results["failed"] += 1
                results["errors"].append({
                    "email": colab.get("email"),
                    "error": result.get("error")
                })
                
            # Pequeno delay entre envios
            await asyncio.sleep(0.1)
            
        except Exception as e:
            results["failed"] += 1
            results["errors"].append({
                "email": colab.get("email"),
                "error": str(e)
            })
    
    return results
