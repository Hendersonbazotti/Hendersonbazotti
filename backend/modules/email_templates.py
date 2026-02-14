"""
Módulo de Templates de Email - Notificações do Centro de Resultados de Campanha NR-1
Templates HTML para notificações de assinatura digital e outras comunicações
"""

from datetime import datetime

def get_signature_request_template(
    recipient_name: str,
    document_name: str,
    campaign_name: str,
    empresa_name: str,
    sender_name: str,
    sign_link: str
) -> tuple:
    """
    Template de solicitação de assinatura digital
    Returns: (subject, html_body, plain_text)
    """
    
    subject = f"Solicitação de Assinatura - {document_name}"
    
    html_body = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #0d9488 0%, #14b8a6 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">NR-1 SOCIAL</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">Sistema de Conformidade NR-1</p>
        </div>
        
        <!-- Content -->
        <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <p style="color: #1e293b; font-size: 16px; margin-bottom: 20px;">
                Olá <strong>{recipient_name}</strong>,
            </p>
            
            <p style="color: #475569; font-size: 15px; line-height: 1.6;">
                Você foi designado(a) como responsável pela assinatura de um documento 
                relacionado à campanha de avaliação de riscos psicossociais.
            </p>
            
            <!-- Document Info Card -->
            <div style="background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 8px; padding: 20px; margin: 25px 0;">
                <h3 style="color: #0d9488; margin: 0 0 15px 0; font-size: 16px;">Detalhes do Documento</h3>
                
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Documento:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px; font-weight: 600;">{document_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Campanha:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{campaign_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Empresa:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{empresa_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Solicitado por:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{sender_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Data:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{datetime.now().strftime('%d/%m/%Y às %H:%M')}</td>
                    </tr>
                </table>
            </div>
            
            <p style="color: #475569; font-size: 15px; line-height: 1.6;">
                Por favor, acesse o link abaixo para revisar e assinar o documento:
            </p>
            
            <!-- CTA Button -->
            <div style="text-align: center; margin: 30px 0;">
                <a href="{sign_link}" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #14b8a6 100%); color: white; padding: 14px 40px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                    Revisar e Assinar Documento
                </a>
            </div>
            
            <p style="color: #64748b; font-size: 13px; line-height: 1.6;">
                Se o botão não funcionar, copie e cole este link no seu navegador:<br>
                <a href="{sign_link}" style="color: #0d9488; word-break: break-all;">{sign_link}</a>
            </p>
            
            <!-- Info Box -->
            <div style="background: #fef3c7; border: 1px solid #fcd34d; border-radius: 8px; padding: 15px; margin-top: 25px;">
                <p style="color: #92400e; font-size: 13px; margin: 0;">
                    <strong>Importante:</strong> Este documento faz parte do processo de conformidade 
                    com a Norma Regulamentadora NR-1. Sua assinatura atesta que você revisou e 
                    concorda com o conteúdo apresentado.
                </p>
            </div>
        </div>
        
        <!-- Footer -->
        <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
            <p style="margin: 0;">© {datetime.now().year} NR-1 SOCIAL - Conformidade NR-1 Psicossocial</p>
            <p style="margin: 5px 0 0 0;">Este é um email automático, não responda.</p>
        </div>
    </div>
</body>
</html>
"""
    
    plain_text = f"""
NR-1 SOCIAL - Solicitação de Assinatura

Olá {recipient_name},

Você foi designado(a) como responsável pela assinatura de um documento relacionado à campanha de avaliação de riscos psicossociais.

DETALHES DO DOCUMENTO:
- Documento: {document_name}
- Campanha: {campaign_name}
- Empresa: {empresa_name}
- Solicitado por: {sender_name}
- Data: {datetime.now().strftime('%d/%m/%Y às %H:%M')}

Para revisar e assinar o documento, acesse:
{sign_link}

IMPORTANTE: Este documento faz parte do processo de conformidade com a Norma Regulamentadora NR-1. Sua assinatura atesta que você revisou e concorda com o conteúdo apresentado.

---
© {datetime.now().year} NR-1 SOCIAL - Conformidade NR-1 Psicossocial
Este é um email automático, não responda.
"""
    
    return subject, html_body, plain_text


def get_signature_reminder_template(
    recipient_name: str,
    document_name: str,
    campaign_name: str,
    empresa_name: str,
    days_pending: int,
    sign_link: str
) -> tuple:
    """
    Template de lembrete de assinatura pendente
    Returns: (subject, html_body, plain_text)
    """
    
    subject = f"Lembrete: Assinatura Pendente - {document_name}"
    
    urgency_color = "#dc2626" if days_pending > 5 else "#d97706"
    urgency_text = "URGENTE" if days_pending > 5 else "PENDENTE"
    
    html_body = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, {urgency_color} 0%, {urgency_color}dd 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">⏰ LEMBRETE DE ASSINATURA</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">{urgency_text} - {days_pending} dias pendente</p>
        </div>
        
        <!-- Content -->
        <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <p style="color: #1e293b; font-size: 16px; margin-bottom: 20px;">
                Olá <strong>{recipient_name}</strong>,
            </p>
            
            <p style="color: #475569; font-size: 15px; line-height: 1.6;">
                Este é um lembrete de que você possui um documento aguardando sua assinatura 
                há <strong>{days_pending} dias</strong>.
            </p>
            
            <!-- Document Info Card -->
            <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 20px; margin: 25px 0;">
                <h3 style="color: #dc2626; margin: 0 0 15px 0; font-size: 16px;">Documento Pendente</h3>
                
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Documento:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px; font-weight: 600;">{document_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Campanha:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{campaign_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Empresa:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{empresa_name}</td>
                    </tr>
                </table>
            </div>
            
            <!-- CTA Button -->
            <div style="text-align: center; margin: 30px 0;">
                <a href="{sign_link}" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #14b8a6 100%); color: white; padding: 14px 40px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                    Assinar Agora
                </a>
            </div>
            
            <p style="color: #64748b; font-size: 13px; text-align: center;">
                <a href="{sign_link}" style="color: #0d9488; word-break: break-all;">{sign_link}</a>
            </p>
        </div>
        
        <!-- Footer -->
        <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
            <p style="margin: 0;">© {datetime.now().year} NR-1 SOCIAL - Conformidade NR-1 Psicossocial</p>
        </div>
    </div>
</body>
</html>
"""
    
    plain_text = f"""
NR-1 SOCIAL - LEMBRETE DE ASSINATURA ({urgency_text})

Olá {recipient_name},

Este é um lembrete de que você possui um documento aguardando sua assinatura há {days_pending} dias.

DOCUMENTO PENDENTE:
- Documento: {document_name}
- Campanha: {campaign_name}
- Empresa: {empresa_name}

Para assinar o documento, acesse:
{sign_link}

---
© {datetime.now().year} NR-1 SOCIAL
"""
    
    return subject, html_body, plain_text


def get_signature_completed_template(
    hr_name: str,
    signer_name: str,
    document_name: str,
    campaign_name: str,
    signed_at: str,
    signature_hash: str
) -> tuple:
    """
    Template de confirmação de assinatura concluída (enviado ao RH)
    Returns: (subject, html_body, plain_text)
    """
    
    subject = f"Documento Assinado - {document_name}"
    
    html_body = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #16a34a 0%, #22c55e 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">✓ DOCUMENTO ASSINADO</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">NR-1 SOCIAL</p>
        </div>
        
        <!-- Content -->
        <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <p style="color: #1e293b; font-size: 16px; margin-bottom: 20px;">
                Olá <strong>{hr_name}</strong>,
            </p>
            
            <p style="color: #475569; font-size: 15px; line-height: 1.6;">
                O documento solicitado foi assinado com sucesso!
            </p>
            
            <!-- Success Card -->
            <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 20px; margin: 25px 0;">
                <h3 style="color: #16a34a; margin: 0 0 15px 0; font-size: 16px;">Detalhes da Assinatura</h3>
                
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Documento:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px; font-weight: 600;">{document_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Campanha:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{campaign_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Assinado por:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px; font-weight: 600;">{signer_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Data/Hora:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{signed_at}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Hash:</td>
                        <td style="color: #0d9488; padding: 8px 0; font-size: 14px; font-family: monospace;">{signature_hash}</td>
                    </tr>
                </table>
            </div>
            
            <p style="color: #475569; font-size: 14px; line-height: 1.6;">
                O documento assinado já está disponível no Centro de Resultados da campanha.
            </p>
        </div>
        
        <!-- Footer -->
        <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
            <p style="margin: 0;">© {datetime.now().year} NR-1 SOCIAL - Conformidade NR-1 Psicossocial</p>
        </div>
    </div>
</body>
</html>
"""
    
    plain_text = f"""
NR-1 SOCIAL - DOCUMENTO ASSINADO

Olá {hr_name},

O documento solicitado foi assinado com sucesso!

DETALHES DA ASSINATURA:
- Documento: {document_name}
- Campanha: {campaign_name}
- Assinado por: {signer_name}
- Data/Hora: {signed_at}
- Hash: {signature_hash}

O documento assinado já está disponível no Centro de Resultados da campanha.

---
© {datetime.now().year} NR-1 SOCIAL
"""
    
    return subject, html_body, plain_text


def get_archive_notification_template(
    recipient_name: str,
    campaign_name: str,
    empresa_name: str,
    documents_count: int,
    archive_date: str,
    is_lawyer: bool = False
) -> tuple:
    """
    Template de notificação de arquivamento de campanha
    Returns: (subject, html_body, plain_text)
    """
    
    if is_lawyer:
        subject = f"Novo Dossiê para Revisão - {empresa_name}"
        header_title = "NOVO DOSSIÊ PARA REVISÃO"
        intro_text = f"Um novo dossiê de conformidade NR-1 foi enviado para sua revisão."
    else:
        subject = f"Campanha Arquivada - {campaign_name}"
        header_title = "CAMPANHA ARQUIVADA"
        intro_text = f"A campanha de avaliação de riscos psicossociais foi arquivada com sucesso."
    
    html_body = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">📁 {header_title}</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">NR-1 SOCIAL</p>
        </div>
        
        <!-- Content -->
        <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <p style="color: #1e293b; font-size: 16px; margin-bottom: 20px;">
                Olá <strong>{recipient_name}</strong>,
            </p>
            
            <p style="color: #475569; font-size: 15px; line-height: 1.6;">
                {intro_text}
            </p>
            
            <!-- Info Card -->
            <div style="background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 8px; padding: 20px; margin: 25px 0;">
                <h3 style="color: #7c3aed; margin: 0 0 15px 0; font-size: 16px;">Detalhes do Arquivamento</h3>
                
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Campanha:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px; font-weight: 600;">{campaign_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Empresa:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{empresa_name}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Documentos:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{documents_count} documentos</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Data:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px;">{archive_date}</td>
                    </tr>
                </table>
            </div>
            
            <p style="color: #475569; font-size: 14px; line-height: 1.6;">
                Os documentos estão disponíveis para download no sistema.
            </p>
        </div>
        
        <!-- Footer -->
        <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
            <p style="margin: 0;">© {datetime.now().year} NR-1 SOCIAL - Conformidade NR-1 Psicossocial</p>
        </div>
    </div>
</body>
</html>
"""
    
    plain_text = f"""
NR-1 SOCIAL - {header_title}

Olá {recipient_name},

{intro_text}

DETALHES DO ARQUIVAMENTO:
- Campanha: {campaign_name}
- Empresa: {empresa_name}
- Documentos: {documents_count} documentos
- Data: {archive_date}

Os documentos estão disponíveis para download no sistema.

---
© {datetime.now().year} NR-1 SOCIAL
"""
    
    return subject, html_body, plain_text



def get_viewer_user_invite_template(
    recipient_name: str,
    empresa_name: str,
    email: str,
    temp_password: str,
    login_link: str,
    role_description: str
) -> tuple:
    """
    Template de convite para sub-usuário de visualização
    Returns: (subject, html_body, plain_text)
    """
    
    subject = f"Convite - Acesso ao Sistema NR-1 SOCIAL - {empresa_name}"
    
    html_body = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #0d9488 0%, #14b8a6 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">🎉 BEM-VINDO(A)!</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">NR-1 SOCIAL</p>
        </div>
        
        <!-- Content -->
        <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <p style="color: #1e293b; font-size: 16px; margin-bottom: 20px;">
                Olá <strong>{recipient_name}</strong>,
            </p>
            
            <p style="color: #475569; font-size: 15px; line-height: 1.6;">
                Você foi adicionado(a) como <strong>sub-usuário</strong> no sistema NR-1 SOCIAL 
                da empresa <strong>{empresa_name}</strong>.
            </p>
            
            <p style="color: #475569; font-size: 15px; line-height: 1.6;">
                Seu acesso permite a <strong>{role_description}</strong>.
            </p>
            
            <!-- Credentials Card -->
            <div style="background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 8px; padding: 20px; margin: 25px 0;">
                <h3 style="color: #0d9488; margin: 0 0 15px 0; font-size: 16px;">🔐 Suas Credenciais de Acesso</h3>
                
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px; width: 100px;">Email:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px; font-weight: 600;">{email}</td>
                    </tr>
                    <tr>
                        <td style="color: #64748b; padding: 8px 0; font-size: 14px;">Senha:</td>
                        <td style="color: #1e293b; padding: 8px 0; font-size: 14px; font-weight: 600; font-family: monospace; background: #fef3c7; padding-left: 10px; border-radius: 4px;">{temp_password}</td>
                    </tr>
                </table>
            </div>
            
            <!-- Warning Box -->
            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
                <p style="color: #92400e; font-size: 13px; margin: 0;">
                    <strong>⚠️ Importante:</strong> Por segurança, recomendamos que você altere sua senha após o primeiro acesso.
                </p>
            </div>
            
            <!-- CTA Button -->
            <div style="text-align: center; margin: 30px 0;">
                <a href="{login_link}" 
                   style="background: #0d9488; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: 600; display: inline-block;">
                    Acessar o Sistema
                </a>
            </div>
            
            <p style="color: #64748b; font-size: 13px; text-align: center;">
                Se o botão não funcionar, copie e cole este link no navegador:<br>
                <a href="{login_link}" style="color: #0d9488; word-break: break-all;">{login_link}</a>
            </p>
        </div>
        
        <!-- Footer -->
        <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
            <p style="margin: 0;">Este é um email automático. Não responda.</p>
            <p style="margin: 5px 0 0 0;">© {datetime.now().year} NR-1 SOCIAL - Conformidade NR-1 Psicossocial</p>
        </div>
    </div>
</body>
</html>
"""
    
    plain_text = f"""
NR-1 SOCIAL - CONVITE DE ACESSO

Olá {recipient_name},

Você foi adicionado(a) como sub-usuário no sistema NR-1 SOCIAL da empresa {empresa_name}.

Seu acesso permite a {role_description}.

SUAS CREDENCIAIS DE ACESSO:
- Email: {email}
- Senha: {temp_password}

IMPORTANTE: Por segurança, recomendamos que você altere sua senha após o primeiro acesso.

Para acessar o sistema, visite: {login_link}

---
Este é um email automático. Não responda.
© {datetime.now().year} NR-1 SOCIAL
"""
    
    return subject, html_body, plain_text

