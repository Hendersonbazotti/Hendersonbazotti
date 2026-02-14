"""
Módulo de Email Transacional - NR-1 SOCIAL
Sistema de envio de emails com templates HTML/texto
"""

import os
import smtplib
import ssl
import uuid
import hashlib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field, EmailStr, ConfigDict
import logging

logger = logging.getLogger(__name__)

# ============ CONFIGURAÇÕES ============

def get_email_config() -> Dict[str, Any]:
    """Retorna configurações de email do ambiente"""
    return {
        "smtp_host": os.environ.get("SMTP_HOST", ""),
        "smtp_port": int(os.environ.get("SMTP_PORT", "587")),
        "smtp_user": os.environ.get("SMTP_USER", ""),
        "smtp_pass": os.environ.get("SMTP_PASS", ""),
        "from_name": os.environ.get("EMAIL_FROM_NAME", "NR-1 SOCIAL"),
        "from_address": os.environ.get("EMAIL_FROM_ADDRESS", ""),
        "support_email": os.environ.get("SUPPORT_EMAIL", "suporte@nr.social.br"),
        "app_url": os.environ.get("APP_URL", os.environ.get("FRONTEND_URL", "http://localhost:3000"))
    }

def is_email_configured() -> bool:
    """Verifica se o email está configurado"""
    config = get_email_config()
    return bool(config["smtp_host"] and config["smtp_user"] and config["smtp_pass"] and config["from_address"])

# ============ MODELOS ============

class EmailLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    to_email: str
    to_name: Optional[str] = None
    subject: str
    template_type: str
    status: str = "pending"  # pending, sent, failed
    error_message: Optional[str] = None
    metadata: Dict[str, Any] = {}
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    sent_at: Optional[datetime] = None


class AcceptanceToken(BaseModel):
    """Token de aceite para contratos e LGPD"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    token: str = Field(default_factory=lambda: hashlib.sha256(uuid.uuid4().bytes).hexdigest()[:48])
    token_type: str  # lgpd_consent, contract_contabilidade, contract_representante, invite_empresa
    entity_type: str  # lead, contabilidade, representante, empresa
    entity_id: str
    email: str
    expires_at: datetime
    used: bool = False
    used_at: Optional[datetime] = None
    used_ip: Optional[str] = None
    used_user_agent: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class InviteToken(BaseModel):
    """Token de convite com senha temporária"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    token: str = Field(default_factory=lambda: hashlib.sha256(uuid.uuid4().bytes).hexdigest()[:32])
    email: str
    empresa_id: str
    temp_password: str
    expires_at: datetime
    used: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ TEMPLATES DE EMAIL ============

def get_base_template(content: str, preview_text: str = "") -> str:
    """Template base HTML para todos os emails"""
    config = get_email_config()
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>NR-1 SOCIAL</title>
    <!--[if mso]>
    <style type="text/css">
        body, table, td {{font-family: Arial, Helvetica, sans-serif !important;}}
    </style>
    <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
    <!-- Preview text -->
    <div style="display: none; max-height: 0; overflow: hidden;">
        {preview_text}
    </div>
    
    <!-- Email container -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
                            <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: bold;">NR-1 SOCIAL</h1>
                            <p style="color: rgba(255,255,255,0.8); margin: 5px 0 0; font-size: 14px;">Gestao de Riscos Psicossociais</p>
                        </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px 30px;">
                            {content}
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 25px 30px; border-radius: 0 0 8px 8px; border-top: 1px solid #e2e8f0;">
                            <p style="color: #64748b; font-size: 12px; margin: 0 0 10px; text-align: center;">
                                Este email foi enviado por NR-1 SOCIAL.<br>
                                Duvidas? Entre em contato: <a href="mailto:{config['support_email']}" style="color: #0d9488;">{config['support_email']}</a>
                            </p>
                            <p style="color: #94a3b8; font-size: 11px; margin: 0; text-align: center;">
                                &copy; {datetime.now().year} NR-1 SOCIAL. Todos os direitos reservados.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>"""


# ============ TEMPLATE A: CONFIRMACAO DE LEAD EMPRESA ============

def template_lead_empresa_confirmacao(nome: str, empresa: str) -> tuple[str, str]:
    """Template A: Confirmação de lead empresa - Recebemos seu pedido"""
    config = get_email_config()
    
    html_content = f"""
        <h2 style="color: #1e293b; margin: 0 0 20px; font-size: 22px;">Ola, {nome}!</h2>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Recebemos sua solicitacao de contato para a empresa <strong>{empresa}</strong>.
        </p>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Nossa equipe comercial entrara em contato em ate <strong>24 horas uteis</strong> para apresentar nossa solucao de gestao de riscos psicossociais conforme a NR-1.
        </p>
        
        <div style="background-color: #f0fdfa; border-left: 4px solid #0d9488; padding: 15px 20px; margin: 25px 0;">
            <p style="color: #0f766e; font-size: 14px; margin: 0;">
                <strong>O que voce pode esperar:</strong><br>
                • Apresentacao da plataforma<br>
                • Esclarecimento de duvidas sobre NR-1<br>
                • Proposta personalizada para sua empresa
            </p>
        </div>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Enquanto isso, que tal conhecer nossa demonstracao interativa?
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="{config['app_url']}/demo" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                Ver Demonstracao
            </a>
        </div>
        
        <p style="color: #64748b; font-size: 14px; margin: 20px 0 0;">
            Atenciosamente,<br>
            <strong>Equipe NR-1 SOCIAL</strong>
        </p>
    """
    
    text_content = f"""Ola, {nome}!

Recebemos sua solicitacao de contato para a empresa {empresa}.

Nossa equipe comercial entrara em contato em ate 24 horas uteis para apresentar nossa solucao de gestao de riscos psicossociais conforme a NR-1.

O que voce pode esperar:
- Apresentacao da plataforma
- Esclarecimento de duvidas sobre NR-1
- Proposta personalizada para sua empresa

Enquanto isso, conheca nossa demo: {config['app_url']}/demo

Atenciosamente,
Equipe NR-1 SOCIAL
"""
    
    return get_base_template(html_content, f"Recebemos sua solicitacao para {empresa}"), text_content


# ============ TEMPLATE B: LINK ACEITE LGPD ============

def template_lgpd_consent(nome: str, token: str) -> tuple[str, str]:
    """Template B: Link de aceite LGPD - Confirmar que deseja contato"""
    config = get_email_config()
    link = f"{config['app_url']}/aceite/lgpd/{token}"
    
    html_content = f"""
        <h2 style="color: #1e293b; margin: 0 0 20px; font-size: 22px;">Ola, {nome}!</h2>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Voce solicitou contato sobre nossa plataforma de gestao NR-1 Psicossocial.
        </p>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Para darmos continuidade, precisamos que voce <strong>confirme seu consentimento</strong> para que possamos entrar em contato, conforme a Lei Geral de Protecao de Dados (LGPD).
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="{link}" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                Confirmar Consentimento
            </a>
        </div>
        
        <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px 20px; margin: 25px 0;">
            <p style="color: #92400e; font-size: 14px; margin: 0;">
                <strong>Importante:</strong> Este link expira em <strong>7 dias</strong>. Se voce nao solicitou este contato, ignore este email.
            </p>
        </div>
        
        <p style="color: #64748b; font-size: 13px; margin: 20px 0 0;">
            Se o botao nao funcionar, copie e cole este link no navegador:<br>
            <a href="{link}" style="color: #0d9488; word-break: break-all;">{link}</a>
        </p>
    """
    
    text_content = f"""Ola, {nome}!

Voce solicitou contato sobre nossa plataforma de gestao NR-1 Psicossocial.

Para darmos continuidade, precisamos que voce confirme seu consentimento para que possamos entrar em contato, conforme a LGPD.

Clique no link abaixo para confirmar:
{link}

IMPORTANTE: Este link expira em 7 dias. Se voce nao solicitou este contato, ignore este email.

Atenciosamente,
Equipe NR-1 SOCIAL
"""
    
    return get_base_template(html_content, "Confirme seu consentimento para contato - LGPD"), text_content


# ============ TEMPLATE C: ACEITE CONTRATO CONTABILIDADE ============

def template_contrato_contabilidade(nome: str, nome_contabilidade: str, token: str) -> tuple[str, str]:
    """Template C: Aceite de contrato contabilidade parceira"""
    config = get_email_config()
    link = f"{config['app_url']}/aceite/contrato/contabilidade/{token}"
    
    html_content = f"""
        <h2 style="color: #1e293b; margin: 0 0 20px; font-size: 22px;">Ola, {nome}!</h2>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Parabens! A <strong>{nome_contabilidade}</strong> foi aprovada para participar do nosso <strong>Programa de Parceiros</strong>.
        </p>
        
        <div style="background-color: #f0fdf4; border-radius: 8px; padding: 20px; margin: 25px 0;">
            <h3 style="color: #166534; margin: 0 0 15px; font-size: 16px;">Beneficios do Programa:</h3>
            <ul style="color: #166534; font-size: 14px; margin: 0; padding-left: 20px;">
                <li style="margin-bottom: 8px;"><strong>30% de comissao recorrente</strong> por empresa ativa indicada</li>
                <li style="margin-bottom: 8px;">Dashboard exclusivo para acompanhar sua carteira</li>
                <li style="margin-bottom: 8px;">Saque mensal das comissoes</li>
                <li style="margin-bottom: 8px;">Sem mensalidade ou taxa de adesao</li>
            </ul>
        </div>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Para ativar sua conta de parceiro, clique no botao abaixo e aceite os termos do contrato:
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="{link}" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                Aceitar Contrato de Parceria
            </a>
        </div>
        
        <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px 20px; margin: 25px 0;">
            <p style="color: #92400e; font-size: 14px; margin: 0;">
                <strong>Importante:</strong> Este link expira em <strong>7 dias</strong> e so pode ser usado uma vez.
            </p>
        </div>
        
        <p style="color: #64748b; font-size: 13px; margin: 20px 0 0;">
            Link alternativo:<br>
            <a href="{link}" style="color: #0d9488; word-break: break-all;">{link}</a>
        </p>
    """
    
    text_content = f"""Ola, {nome}!

Parabens! A {nome_contabilidade} foi aprovada para participar do nosso Programa de Parceiros.

Beneficios do Programa:
- 30% de comissao recorrente por empresa ativa indicada
- Dashboard exclusivo para acompanhar sua carteira
- Saque mensal das comissoes
- Sem mensalidade ou taxa de adesao

Para ativar sua conta de parceiro, acesse o link abaixo e aceite os termos do contrato:
{link}

IMPORTANTE: Este link expira em 7 dias e so pode ser usado uma vez.

Atenciosamente,
Equipe NR-1 SOCIAL
"""
    
    return get_base_template(html_content, f"Contrato de Parceria - {nome_contabilidade}"), text_content


# ============ TEMPLATE D: ACEITE CONTRATO REPRESENTANTE ============

def template_contrato_representante(nome: str, token: str) -> tuple[str, str]:
    """Template D: Aceite de contrato representante"""
    config = get_email_config()
    link = f"{config['app_url']}/aceite/contrato/representante/{token}"
    
    html_content = f"""
        <h2 style="color: #1e293b; margin: 0 0 20px; font-size: 22px;">Ola, {nome}!</h2>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Voce foi selecionado(a) para se tornar um <strong>Representante Comercial</strong> da plataforma NR-1 SOCIAL.
        </p>
        
        <div style="background-color: #eff6ff; border-radius: 8px; padding: 20px; margin: 25px 0;">
            <h3 style="color: #1e40af; margin: 0 0 15px; font-size: 16px;">Como Representante voce tera:</h3>
            <ul style="color: #1e40af; font-size: 14px; margin: 0; padding-left: 20px;">
                <li style="margin-bottom: 8px;"><strong>10% de comissao</strong> sobre vendas das contabilidades que voce captar</li>
                <li style="margin-bottom: 8px;">Acesso ao painel de gestao de contabilidades</li>
                <li style="margin-bottom: 8px;">Relatorios de performance e comissoes</li>
                <li style="margin-bottom: 8px;">Suporte dedicado da equipe comercial</li>
            </ul>
        </div>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Para aceitar e ativar sua conta de representante, clique no botao abaixo:
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="{link}" style="display: inline-block; background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                Aceitar Contrato de Representante
            </a>
        </div>
        
        <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px 20px; margin: 25px 0;">
            <p style="color: #92400e; font-size: 14px; margin: 0;">
                <strong>Importante:</strong> Este link expira em <strong>7 dias</strong> e so pode ser usado uma vez.
            </p>
        </div>
        
        <p style="color: #64748b; font-size: 13px; margin: 20px 0 0;">
            Link alternativo:<br>
            <a href="{link}" style="color: #1e40af; word-break: break-all;">{link}</a>
        </p>
    """
    
    text_content = f"""Ola, {nome}!

Voce foi selecionado(a) para se tornar um Representante Comercial da plataforma NR-1 SOCIAL.

Como Representante voce tera:
- 10% de comissao sobre vendas das contabilidades que voce captar
- Acesso ao painel de gestao de contabilidades
- Relatorios de performance e comissoes
- Suporte dedicado da equipe comercial

Para aceitar e ativar sua conta, acesse:
{link}

IMPORTANTE: Este link expira em 7 dias e so pode ser usado uma vez.

Atenciosamente,
Equipe NR-1 SOCIAL
"""
    
    return get_base_template(html_content, f"Convite Representante Comercial - {nome}"), text_content


# ============ TEMPLATE E: CONVITE ACESSO EMPRESA-RH ============

def template_convite_empresa_rh(nome: str, empresa: str, email: str, senha_temp: str, token: str) -> tuple[str, str]:
    """Template E: Convite de acesso para Empresa-RH com senha temporária"""
    config = get_email_config()
    link = f"{config['app_url']}/login?invite={token}"
    
    html_content = f"""
        <h2 style="color: #1e293b; margin: 0 0 20px; font-size: 22px;">Bem-vindo(a), {nome}!</h2>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Sua conta de acesso a plataforma NR-1 SOCIAL foi criada para a empresa <strong>{empresa}</strong>.
        </p>
        
        <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 25px 0; border: 1px solid #e2e8f0;">
            <h3 style="color: #1e293b; margin: 0 0 15px; font-size: 16px;">Seus dados de acesso:</h3>
            <table role="presentation" style="width: 100%;">
                <tr>
                    <td style="color: #64748b; font-size: 14px; padding: 5px 0;">Email:</td>
                    <td style="color: #1e293b; font-size: 14px; padding: 5px 0; font-weight: bold;">{email}</td>
                </tr>
                <tr>
                    <td style="color: #64748b; font-size: 14px; padding: 5px 0;">Senha temporaria:</td>
                    <td style="color: #1e293b; font-size: 14px; padding: 5px 0; font-weight: bold; font-family: monospace; background-color: #fef3c7; padding: 5px 10px; border-radius: 4px;">{senha_temp}</td>
                </tr>
            </table>
        </div>
        
        <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 15px 20px; margin: 25px 0;">
            <p style="color: #991b1b; font-size: 14px; margin: 0;">
                <strong>Importante:</strong> Por seguranca, voce devera alterar sua senha no primeiro acesso.
            </p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="{link}" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                Acessar Plataforma
            </a>
        </div>
        
        <div style="background-color: #f0fdfa; border-radius: 8px; padding: 20px; margin: 25px 0;">
            <h3 style="color: #0f766e; margin: 0 0 15px; font-size: 16px;">O que voce pode fazer na plataforma:</h3>
            <ul style="color: #0f766e; font-size: 14px; margin: 0; padding-left: 20px;">
                <li style="margin-bottom: 8px;">Configurar estrutura da empresa (setores, turnos, cargos)</li>
                <li style="margin-bottom: 8px;">Criar campanhas de avaliacao NR-1</li>
                <li style="margin-bottom: 8px;">Acompanhar respostas em tempo real</li>
                <li style="margin-bottom: 8px;">Gerar relatorios e planos de acao</li>
                <li style="margin-bottom: 8px;">Acessar treinamentos</li>
            </ul>
        </div>
        
        <p style="color: #64748b; font-size: 13px; margin: 20px 0 0;">
            Link de acesso direto:<br>
            <a href="{link}" style="color: #0d9488; word-break: break-all;">{link}</a>
        </p>
    """
    
    text_content = f"""Bem-vindo(a), {nome}!

Sua conta de acesso a plataforma NR-1 SOCIAL foi criada para a empresa {empresa}.

SEUS DADOS DE ACESSO:
Email: {email}
Senha temporaria: {senha_temp}

IMPORTANTE: Por seguranca, voce devera alterar sua senha no primeiro acesso.

Acesse a plataforma: {link}

O que voce pode fazer:
- Configurar estrutura da empresa (setores, turnos, cargos)
- Criar campanhas de avaliacao NR-1
- Acompanhar respostas em tempo real
- Gerar relatorios e planos de acao
- Acessar treinamentos

Atenciosamente,
Equipe NR-1 SOCIAL
"""
    
    return get_base_template(html_content, f"Seu acesso a plataforma NR-1 - {empresa}"), text_content


# ============ TEMPLATE F: FOLLOW-UP AUTOMATICO ============

def template_followup(nome: str, empresa: str, mensagem_personalizada: str = "") -> tuple[str, str]:
    """Template F: Follow-up automático - Lembrete de retorno"""
    config = get_email_config()
    
    msg_custom = mensagem_personalizada or "Gostaríamos de saber se você ainda tem interesse em nossa solução de gestão NR-1 Psicossocial."
    
    html_content = f"""
        <h2 style="color: #1e293b; margin: 0 0 20px; font-size: 22px;">Ola, {nome}!</h2>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            {msg_custom}
        </p>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Sabemos que a agenda pode estar corrida, mas queremos lembrar que estamos a disposicao para esclarecer qualquer duvida sobre a <strong>NR-1 Psicossocial</strong> e como nossa plataforma pode ajudar a <strong>{empresa}</strong>.
        </p>
        
        <div style="background-color: #f0fdfa; border-radius: 8px; padding: 20px; margin: 25px 0;">
            <h3 style="color: #0f766e; margin: 0 0 15px; font-size: 16px;">Lembre-se dos beneficios:</h3>
            <ul style="color: #0f766e; font-size: 14px; margin: 0; padding-left: 20px;">
                <li style="margin-bottom: 8px;">Conformidade total com a NR-1 atualizada</li>
                <li style="margin-bottom: 8px;">Avaliacoes anonimas e seguras (LGPD)</li>
                <li style="margin-bottom: 8px;">Relatorios automaticos para fiscalizacao</li>
                <li style="margin-bottom: 8px;">Planos de acao gerados automaticamente</li>
            </ul>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="{config['app_url']}/contato" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                Agendar uma Conversa
            </a>
        </div>
        
        <p style="color: #64748b; font-size: 14px; margin: 20px 0;">
            Ou se preferir, responda este email diretamente que entraremos em contato.
        </p>
        
        <p style="color: #64748b; font-size: 14px; margin: 20px 0 0;">
            Atenciosamente,<br>
            <strong>Equipe Comercial<br>NR-1 SOCIAL</strong>
        </p>
    """
    
    text_content = f"""Ola, {nome}!

{msg_custom}

Sabemos que a agenda pode estar corrida, mas queremos lembrar que estamos a disposicao para esclarecer qualquer duvida sobre a NR-1 Psicossocial e como nossa plataforma pode ajudar a {empresa}.

Lembre-se dos beneficios:
- Conformidade total com a NR-1 atualizada
- Avaliacoes anonimas e seguras (LGPD)
- Relatorios automaticos para fiscalizacao
- Planos de acao gerados automaticamente

Agende uma conversa: {config['app_url']}/contato

Ou responda este email diretamente.

Atenciosamente,
Equipe Comercial
NR-1 SOCIAL
"""
    
    return get_base_template(html_content, f"Ainda podemos ajudar a {empresa}?"), text_content


# ============ TEMPLATE: SOLICITAÇÃO DE ASSINATURA ============

def template_signature_request(
    responsible_name: str,
    document_name: str,
    campaign_name: str,
    empresa_name: str,
    sender_name: str,
    signature_link: str
) -> tuple[str, str]:
    """Template para solicitação de assinatura de documento"""
    config = get_email_config()
    
    html_content = f"""
        <h2 style="color: #1e293b; margin: 0 0 20px; font-size: 22px;">Olá, {responsible_name}!</h2>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Você foi designado(a) para assinar um documento importante relacionado à gestão de riscos psicossociais da empresa <strong>{empresa_name}</strong>.
        </p>
        
        <div style="background-color: #f0fdf4; border-radius: 8px; padding: 20px; margin: 25px 0; border-left: 4px solid #0d9488;">
            <p style="color: #1e293b; font-size: 15px; margin: 0 0 10px;">
                <strong>Documento:</strong> {document_name}
            </p>
            <p style="color: #1e293b; font-size: 15px; margin: 0 0 10px;">
                <strong>Campanha:</strong> {campaign_name}
            </p>
            <p style="color: #1e293b; font-size: 15px; margin: 0;">
                <strong>Solicitado por:</strong> {sender_name}
            </p>
        </div>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Por favor, acesse o link abaixo para revisar e assinar o documento:
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="{signature_link}" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                Revisar e Assinar Documento
            </a>
        </div>
        
        <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px 20px; margin: 25px 0;">
            <p style="color: #92400e; font-size: 14px; margin: 0;">
                <strong>Importante:</strong> Este documento faz parte do processo de conformidade com a NR-1 e deve ser assinado o mais breve possível.
            </p>
        </div>
        
        <p style="color: #64748b; font-size: 13px; margin: 20px 0 0;">
            Se o botão não funcionar, copie e cole este link no navegador:<br>
            <a href="{signature_link}" style="color: #0d9488; word-break: break-all;">{signature_link}</a>
        </p>
    """
    
    text_content = f"""Olá, {responsible_name}!

Você foi designado(a) para assinar um documento importante relacionado à gestão de riscos psicossociais da empresa {empresa_name}.

Documento: {document_name}
Campanha: {campaign_name}
Solicitado por: {sender_name}

Por favor, acesse o link abaixo para revisar e assinar o documento:
{signature_link}

IMPORTANTE: Este documento faz parte do processo de conformidade com a NR-1 e deve ser assinado o mais breve possível.

Atenciosamente,
Equipe NR-1 SOCIAL
"""
    
    return get_base_template(html_content, f"Documento aguardando sua assinatura - {document_name}"), text_content


def template_signature_reminder(
    responsible_name: str,
    document_name: str,
    campaign_name: str,
    empresa_name: str,
    days_pending: int,
    signature_link: str
) -> tuple[str, str]:
    """Template de lembrete para assinatura pendente"""
    config = get_email_config()
    
    html_content = f"""
        <h2 style="color: #1e293b; margin: 0 0 20px; font-size: 22px;">Lembrete: Documento aguardando assinatura</h2>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Olá, {responsible_name}! Este é um lembrete de que você tem um documento pendente de assinatura há <strong>{days_pending} dia(s)</strong>.
        </p>
        
        <div style="background-color: #fef2f2; border-radius: 8px; padding: 20px; margin: 25px 0; border-left: 4px solid #dc2626;">
            <p style="color: #1e293b; font-size: 15px; margin: 0 0 10px;">
                <strong>Documento:</strong> {document_name}
            </p>
            <p style="color: #1e293b; font-size: 15px; margin: 0 0 10px;">
                <strong>Campanha:</strong> {campaign_name}
            </p>
            <p style="color: #1e293b; font-size: 15px; margin: 0;">
                <strong>Empresa:</strong> {empresa_name}
            </p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="{signature_link}" style="display: inline-block; background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                Assinar Agora
            </a>
        </div>
        
        <p style="color: #64748b; font-size: 13px; margin: 20px 0 0;">
            Se o botão não funcionar, copie e cole este link no navegador:<br>
            <a href="{signature_link}" style="color: #dc2626; word-break: break-all;">{signature_link}</a>
        </p>
    """
    
    text_content = f"""Lembrete: Documento aguardando assinatura

Olá, {responsible_name}! Este é um lembrete de que você tem um documento pendente de assinatura há {days_pending} dia(s).

Documento: {document_name}
Campanha: {campaign_name}
Empresa: {empresa_name}

Acesse o link para assinar: {signature_link}

Atenciosamente,
Equipe NR-1 SOCIAL
"""
    
    return get_base_template(html_content, f"LEMBRETE: Assinatura pendente - {document_name}"), text_content


# ============ FUNCAO DE ENVIO ============

async def send_email(
    to_email: str,
    to_name: str,
    subject: str,
    html_content: str,
    text_content: str,
    template_type: str,
    metadata: Dict[str, Any] = {},
    db = None
) -> Dict[str, Any]:
    """
    Envia email usando SMTP e registra no log
    """
    config = get_email_config()
    
    # Criar registro de log
    email_log = EmailLog(
        to_email=to_email,
        to_name=to_name,
        subject=subject,
        template_type=template_type,
        metadata=metadata
    )
    
    # Verificar se email está configurado
    if not is_email_configured():
        email_log.status = "failed"
        email_log.error_message = "Email SMTP nao configurado"
        logger.warning(f"Email nao enviado (SMTP nao configurado): {to_email} - {subject}")
        
        # Salvar log mesmo se falhou
        if db is not None:
            log_dict = email_log.model_dump()
            log_dict["created_at"] = log_dict["created_at"].isoformat()
            await db.email_logs.insert_one(log_dict)
        
        return {"success": False, "error": "SMTP nao configurado", "log_id": email_log.id}
    
    try:
        # Criar mensagem
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{config['from_name']} <{config['from_address']}>"
        msg["To"] = f"{to_name} <{to_email}>" if to_name else to_email
        msg["Reply-To"] = config["support_email"]
        
        # Adicionar versão texto e HTML
        part_text = MIMEText(text_content, "plain", "utf-8")
        part_html = MIMEText(html_content, "html", "utf-8")
        msg.attach(part_text)
        msg.attach(part_html)
        
        # Conectar e enviar
        context = ssl.create_default_context()
        
        with smtplib.SMTP(config["smtp_host"], config["smtp_port"]) as server:
            server.starttls(context=context)
            server.login(config["smtp_user"], config["smtp_pass"])
            server.sendmail(config["from_address"], to_email, msg.as_string())
        
        # Atualizar log de sucesso
        email_log.status = "sent"
        email_log.sent_at = datetime.now(timezone.utc)
        
        logger.info(f"Email enviado com sucesso: {to_email} - {subject}")
        
    except Exception as e:
        email_log.status = "failed"
        email_log.error_message = str(e)
        logger.error(f"Erro ao enviar email para {to_email}: {str(e)}")
    
    # Salvar log
    if db is not None:
        log_dict = email_log.model_dump()
        log_dict["created_at"] = log_dict["created_at"].isoformat()
        if log_dict.get("sent_at"):
            log_dict["sent_at"] = log_dict["sent_at"].isoformat()
        await db.email_logs.insert_one(log_dict)
    
    return {
        "success": email_log.status == "sent",
        "error": email_log.error_message,
        "log_id": email_log.id
    }


# ============ FUNCOES AUXILIARES DE TOKEN ============

# ============ TEMPLATE G: ENVIO DE KIT DE MARKETING ============

def template_kit_boas_vindas(nome: str, role: str, link_dashboard: str, link_kit: str) -> tuple[str, str]:
    """Template G: Email de boas-vindas com link para kit de marketing"""
    config = get_email_config()
    
    role_titles = {
        "contabilidade": "Contabilidade Parceira",
        "representante": "Representante Comercial",
        "empresa": "Empresa"
    }
    
    role_benefits = {
        "contabilidade": """
            <li style="margin-bottom: 8px;"><strong>30% de comissão recorrente</strong> por empresa ativa</li>
            <li style="margin-bottom: 8px;">Dashboard exclusivo para acompanhar sua carteira</li>
            <li style="margin-bottom: 8px;">Kits de marketing prontos para uso</li>
            <li style="margin-bottom: 8px;">Scripts de WhatsApp, email e ligação</li>
        """,
        "representante": """
            <li style="margin-bottom: 8px;"><strong>10% de comissão recorrente</strong> por empresa ativa</li>
            <li style="margin-bottom: 8px;">Playbook completo de prospecção</li>
            <li style="margin-bottom: 8px;">Materiais para contabilidades e empresas</li>
            <li style="margin-bottom: 8px;">Simulador de ganhos</li>
        """,
        "empresa": """
            <li style="margin-bottom: 8px;">Avaliação NR-1 Psicossocial completa</li>
            <li style="margin-bottom: 8px;">Dashboard em tempo real</li>
            <li style="margin-bottom: 8px;">Relatórios prontos para o PGR</li>
            <li style="margin-bottom: 8px;">Templates de comunicação para colaboradores</li>
        """
    }
    
    kit_descriptions = {
        "contabilidade": "Kit Parceiro Contabilidade com PDFs, scripts de WhatsApp, templates de email e roteiros de ligação",
        "representante": "Kit Representante Comercial com playbook, estratégias de prospecção e simulador de ganhos",
        "empresa": "Kit RH com templates de comunicação, checklist de aplicação e modelos de plano de ação"
    }
    
    role_title = role_titles.get(role, "Usuário")
    benefits = role_benefits.get(role, "")
    kit_desc = kit_descriptions.get(role, "materiais exclusivos")
    
    html_content = f"""
        <h2 style="color: #1e293b; margin: 0 0 20px; font-size: 22px;">Bem-vindo(a), {nome}!</h2>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
            Seu cadastro como <strong>{role_title}</strong> na plataforma NR-1 SOCIAL foi realizado com sucesso!
        </p>
        
        <div style="background-color: #f0fdf4; border-radius: 8px; padding: 20px; margin: 25px 0;">
            <h3 style="color: #166534; margin: 0 0 15px; font-size: 16px;">O que você tem acesso:</h3>
            <ul style="color: #166534; font-size: 14px; margin: 0; padding-left: 20px;">
                {benefits}
            </ul>
        </div>
        
        <div style="background-color: #eff6ff; border-radius: 8px; padding: 20px; margin: 25px 0; border-left: 4px solid #3b82f6;">
            <h3 style="color: #1e40af; margin: 0 0 10px; font-size: 16px;">📦 Seu Kit de Marketing</h3>
            <p style="color: #1e40af; font-size: 14px; margin: 0;">
                Preparamos um {kit_desc} para você começar imediatamente.
            </p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="{link_kit}" style="display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px; margin-bottom: 15px;">
                📥 Acessar Meu Kit
            </a>
            <br><br>
            <a href="{link_dashboard}" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                Acessar Dashboard
            </a>
        </div>
        
        <p style="color: #64748b; font-size: 14px; margin: 20px 0;">
            Se precisar de ajuda, estamos à disposição pelo email {config['support_email']}
        </p>
    """
    
    text_content = f"""Bem-vindo(a), {nome}!

Seu cadastro como {role_title} na plataforma NR-1 SOCIAL foi realizado com sucesso!

SEU KIT DE MARKETING:
Preparamos um {kit_desc} para você começar imediatamente.

Acesse seu kit: {link_kit}
Acesse seu dashboard: {link_dashboard}

Se precisar de ajuda, estamos à disposição pelo email {config['support_email']}

Atenciosamente,
Equipe NR-1 SOCIAL
"""
    
    return get_base_template(html_content, f"Bem-vindo(a)! Seu kit de marketing está pronto - {role_title}"), text_content


async def send_welcome_kit_email(
    db,
    to_email: str,
    to_name: str,
    role: str
) -> dict:
    """
    Envia email de boas-vindas com kit de marketing baseado no role do usuário
    """
    config = get_email_config()
    
    # Definir links baseados no role
    dashboard_links = {
        "contabilidade": f"{config['app_url']}/dashboard/contabilidade",
        "representante": f"{config['app_url']}/dashboard/representante",
        "empresa": f"{config['app_url']}/dashboard/empresa"
    }
    
    kit_links = {
        "contabilidade": f"{config['app_url']}/kits/contabilidade",
        "representante": f"{config['app_url']}/kits/representante",
        "empresa": f"{config['app_url']}/kits/empresa"
    }
    
    link_dashboard = dashboard_links.get(role, f"{config['app_url']}/login")
    link_kit = kit_links.get(role, f"{config['app_url']}/login")
    
    # Gerar conteúdo do email
    html_content, text_content = template_kit_boas_vindas(
        nome=to_name,
        role=role,
        link_dashboard=link_dashboard,
        link_kit=link_kit
    )
    
    # Enviar email
    result = await send_email(
        db=db,
        to_email=to_email,
        to_name=to_name,
        subject=f"Bem-vindo(a)! Seu Kit de Marketing está pronto 📦",
        html_content=html_content,
        text_content=text_content,
        template_type="welcome_kit",
        metadata={"role": role, "kit_link": link_kit}
    )
    
    return result


def create_acceptance_token(
    token_type: str,
    entity_type: str,
    entity_id: str,
    email: str,
    days_valid: int = 7
) -> AcceptanceToken:
    """Cria um token de aceite com expiração"""
    return AcceptanceToken(
        token_type=token_type,
        entity_type=entity_type,
        entity_id=entity_id,
        email=email,
        expires_at=datetime.now(timezone.utc) + timedelta(days=days_valid)
    )


def generate_temp_password(length: int = 12) -> str:
    """Gera uma senha temporária segura"""
    import secrets
    import string
    alphabet = string.ascii_letters + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(length))
