"""
Lead Magnet router for NR-1 Platform
/leads/planner, /public/planner-pdf endpoints
TAREFA 12 & 13 - Planner NR-1 + Email Sequence Automation
"""
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import io

from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.units import inch
from fastapi.responses import StreamingResponse

from config import db
from email_module import send_email, is_email_configured, get_email_config

router = APIRouter(tags=["Lead Magnet"])


# ============ MODELS ============

class PlannerLeadCreate(BaseModel):
    """Lead capture form for Planner download"""
    nome: str
    email: EmailStr
    whatsapp: str
    perfil: str  # empresa, contabilidade, representante, outro
    empresa: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    aceite_lgpd: bool = False


class EmailSequenceStep(BaseModel):
    """Email sequence step"""
    step: int
    subject: str
    delay_days: int
    content_key: str


# ============ EMAIL SEQUENCE CONFIG ============

EMAIL_SEQUENCE_STEPS = [
    {"step": 0, "subject": "Aqui está seu Planner NR-1 2026", "delay_days": 0, "content_key": "planner_download"},
    {"step": 1, "subject": "Como aplicar em 7 dias (WhatsApp/QR)", "delay_days": 1, "content_key": "aplicacao_7dias"},
    {"step": 2, "subject": "Como fica o Relatório PGR e evidências", "delay_days": 3, "content_key": "relatorio_pgr"},
    {"step": 3, "subject": "LGPD & segurança: o que sua empresa precisa garantir", "delay_days": 5, "content_key": "lgpd_seguranca"},
    {"step": 4, "subject": "Convite: diagnóstico rápido com especialista (15 min)", "delay_days": 7, "content_key": "convite_diagnostico"},
]


# ============ EMAIL TEMPLATES ============

def get_planner_email_template(step: int, nome: str, download_url: str, app_url: str) -> tuple[str, str]:
    """Returns HTML and text content for each email step"""
    
    templates = {
        0: {  # Download imediato
            "html": f"""
                <h2 style="color: #1e293b; margin: 0 0 20px;">Olá, {nome}!</h2>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Obrigado por baixar o <strong>Planner de Adequação à NR-1 Psicossocial 2026</strong>!
                </p>
                <div style="background: #f0fdfa; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
                    <a href="{download_url}" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #fff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                        📥 Baixar Planner (PDF)
                    </a>
                </div>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    <strong>O que você vai encontrar:</strong>
                </p>
                <ul style="color: #475569; font-size: 15px; line-height: 1.8;">
                    <li>Cronograma de adequação até maio/2026</li>
                    <li>Checklists de diagnóstico e preparação</li>
                    <li>Modelo de plano de ação pronto</li>
                    <li>Lista de evidências para auditoria</li>
                </ul>
                <p style="color: #475569; font-size: 16px; line-height: 1.6; margin-top: 20px;">
                    Quer acelerar a adequação da sua empresa?
                </p>
                <div style="text-align: center; margin: 25px 0;">
                    <a href="{app_url}/quero-contato?utm_source=email&utm_campaign=planner_nr1" style="display: inline-block; background: #1e293b; color: #fff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                        Falar com Especialista
                    </a>
                </div>
            """,
            "text": f"""Olá, {nome}!

Obrigado por baixar o Planner de Adequação à NR-1 Psicossocial 2026!

Baixe seu Planner: {download_url}

O que você vai encontrar:
- Cronograma de adequação até maio/2026
- Checklists de diagnóstico e preparação
- Modelo de plano de ação pronto
- Lista de evidências para auditoria

Quer acelerar a adequação? Fale com um especialista: {app_url}/quero-contato"""
        },
        1: {  # +1 dia - Aplicação em 7 dias
            "html": f"""
                <h2 style="color: #1e293b; margin: 0 0 20px;">Como aplicar a NR-1 em 7 dias</h2>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Olá, {nome}! Viu o Planner? Agora vamos ao passo a passo prático:
                </p>
                <ul style="color: #475569; font-size: 15px; line-height: 1.8;">
                    <li><strong>Dia 1-2:</strong> Configure setores, cargos e turnos</li>
                    <li><strong>Dia 3:</strong> Crie a campanha de avaliação</li>
                    <li><strong>Dia 4-5:</strong> Distribua via WhatsApp ou QR Code</li>
                    <li><strong>Dia 6:</strong> Acompanhe respostas em tempo real</li>
                    <li><strong>Dia 7:</strong> Gere o relatório com plano de ação</li>
                </ul>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    <strong>Dica:</strong> Com nossa plataforma, tudo isso é automatizado!
                </p>
                <div style="text-align: center; margin: 25px 0;">
                    <a href="{app_url}/quero-contato?utm_source=email&utm_campaign=planner_nr1&utm_content=dia1" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #fff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                        Quero ver como funciona
                    </a>
                </div>
            """,
            "text": f"""Como aplicar a NR-1 em 7 dias

Olá, {nome}! Viu o Planner? Agora vamos ao passo a passo prático:

- Dia 1-2: Configure setores, cargos e turnos
- Dia 3: Crie a campanha de avaliação
- Dia 4-5: Distribua via WhatsApp ou QR Code
- Dia 6: Acompanhe respostas em tempo real
- Dia 7: Gere o relatório com plano de ação

Dica: Com nossa plataforma, tudo isso é automatizado!

Quero ver como funciona: {app_url}/quero-contato?utm_source=email&utm_campaign=planner_nr1"""
        },
        2: {  # +3 dias - Relatório PGR
            "html": f"""
                <h2 style="color: #1e293b; margin: 0 0 20px;">Como fica o Relatório para o PGR</h2>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Olá, {nome}! Muita gente pergunta: "Como fica a evidência para auditoria?"
                </p>
                <ul style="color: #475569; font-size: 15px; line-height: 1.8;">
                    <li><strong>Relatório PDF completo</strong> com matriz de risco por setor</li>
                    <li><strong>Plano de ação automático</strong> baseado no nível de risco</li>
                    <li><strong>Logs de campanha</strong> (data, hora, participação)</li>
                    <li><strong>Hash de integridade</strong> para comprovar autenticidade</li>
                    <li><strong>Histórico versionado</strong> de todas as avaliações</li>
                </ul>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Tudo pronto para anexar ao seu PGR e apresentar ao auditor.
                </p>
                <div style="text-align: center; margin: 25px 0;">
                    <a href="{app_url}/quero-contato?utm_source=email&utm_campaign=planner_nr1&utm_content=dia3" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #fff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                        Ver exemplo de relatório
                    </a>
                </div>
            """,
            "text": f"""Como fica o Relatório para o PGR

Olá, {nome}! Muita gente pergunta: "Como fica a evidência para auditoria?"

- Relatório PDF completo com matriz de risco por setor
- Plano de ação automático baseado no nível de risco
- Logs de campanha (data, hora, participação)
- Hash de integridade para comprovar autenticidade
- Histórico versionado de todas as avaliações

Tudo pronto para anexar ao seu PGR.

Ver exemplo: {app_url}/quero-contato?utm_source=email&utm_campaign=planner_nr1"""
        },
        3: {  # +5 dias - LGPD & Segurança
            "html": f"""
                <h2 style="color: #1e293b; margin: 0 0 20px;">LGPD & Segurança: o que garantimos</h2>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Olá, {nome}! Preocupado com dados sensíveis? Nós também!
                </p>
                <ul style="color: #475569; font-size: 15px; line-height: 1.8;">
                    <li><strong>Anonimato total:</strong> Nenhum dado pessoal é coletado na avaliação</li>
                    <li><strong>Mínimo de 5 respostas</strong> por grupo (privacidade estatística)</li>
                    <li><strong>Criptografia em trânsito</strong> (HTTPS/TLS)</li>
                    <li><strong>Logs de auditoria</strong> completos</li>
                    <li><strong>Retenção configurável</strong> (padrão 24 meses)</li>
                </ul>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Sua empresa segura, seus colaboradores protegidos.
                </p>
                <div style="text-align: center; margin: 25px 0;">
                    <a href="{app_url}/quero-contato?utm_source=email&utm_campaign=planner_nr1&utm_content=dia5" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #fff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                        Tirar dúvidas sobre segurança
                    </a>
                </div>
            """,
            "text": f"""LGPD & Segurança: o que garantimos

Olá, {nome}! Preocupado com dados sensíveis? Nós também!

- Anonimato total: Nenhum dado pessoal é coletado
- Mínimo de 5 respostas por grupo (privacidade)
- Criptografia em trânsito (HTTPS/TLS)
- Logs de auditoria completos
- Retenção configurável (padrão 24 meses)

Sua empresa segura, seus colaboradores protegidos.

Tirar dúvidas: {app_url}/quero-contato?utm_source=email&utm_campaign=planner_nr1"""
        },
        4: {  # +7 dias - Convite diagnóstico
            "html": f"""
                <h2 style="color: #1e293b; margin: 0 0 20px;">Convite: diagnóstico gratuito (15 min)</h2>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Olá, {nome}! Gostou do Planner?
                </p>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Que tal um <strong>diagnóstico rápido e gratuito</strong> da sua situação?
                </p>
                <div style="background: #f0fdfa; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <p style="color: #0f766e; font-size: 15px; margin: 0;">
                        <strong>Em 15 minutos, vamos:</strong><br>
                        ✅ Avaliar o cenário atual da sua empresa<br>
                        ✅ Identificar gaps na adequação NR-1<br>
                        ✅ Sugerir próximos passos personalizados<br>
                        ✅ Responder todas as suas dúvidas
                    </p>
                </div>
                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    <strong>Sem compromisso. Sem enrolação.</strong>
                </p>
                <div style="text-align: center; margin: 25px 0;">
                    <a href="{app_url}/quero-contato?utm_source=email&utm_campaign=planner_nr1&utm_content=dia7" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); color: #fff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                        Agendar diagnóstico gratuito
                    </a>
                </div>
            """,
            "text": f"""Convite: diagnóstico gratuito (15 min)

Olá, {nome}! Gostou do Planner?

Que tal um diagnóstico rápido e gratuito da sua situação?

Em 15 minutos, vamos:
- Avaliar o cenário atual da sua empresa
- Identificar gaps na adequação NR-1
- Sugerir próximos passos personalizados
- Responder todas as suas dúvidas

Sem compromisso. Sem enrolação.

Agendar: {app_url}/quero-contato?utm_source=email&utm_campaign=planner_nr1"""
        }
    }
    
    return templates.get(step, {"html": "", "text": ""})


# ============ PDF GENERATOR ============

def generate_planner_pdf() -> io.BytesIO:
    """Generate the Planner NR-1 PDF (6 pages)"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=40, bottomMargin=40, leftMargin=50, rightMargin=50)
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=22, textColor=HexColor('#0d9488'), alignment=TA_CENTER, spaceAfter=20)
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=12, textColor=HexColor('#64748b'), alignment=TA_CENTER, spaceAfter=30)
    h2_style = ParagraphStyle('H2', parent=styles['Heading2'], fontSize=16, textColor=HexColor('#1e293b'), spaceBefore=20, spaceAfter=12)
    h3_style = ParagraphStyle('H3', parent=styles['Heading3'], fontSize=13, textColor=HexColor('#0d9488'), spaceBefore=15, spaceAfter=8)
    normal_style = ParagraphStyle('Normal', parent=styles['Normal'], fontSize=11, textColor=HexColor('#334155'), spaceAfter=8, leading=16)
    bullet_style = ParagraphStyle('Bullet', parent=styles['Normal'], fontSize=10, textColor=HexColor('#475569'), leftIndent=20, spaceBefore=4, spaceAfter=4)
    check_style = ParagraphStyle('Check', parent=styles['Normal'], fontSize=10, textColor=HexColor('#475569'), leftIndent=25, spaceBefore=3, spaceAfter=3)
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=9, textColor=HexColor('#94a3b8'), alignment=TA_CENTER, spaceBefore=30)
    page_title_style = ParagraphStyle('PageTitle', parent=styles['Heading1'], fontSize=18, textColor=HexColor('#0d9488'), alignment=TA_CENTER, spaceBefore=0, spaceAfter=25)
    
    elements = []
    
    # ============ PAGE 1: COVER ============
    elements.append(Spacer(1, 80))
    elements.append(Paragraph("PLANNER DE ADEQUAÇÃO", title_style))
    elements.append(Paragraph("NR-1 PSICOSSOCIAL 2026", title_style))
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("Um passo a passo visual para sua empresa sair do zero<br/>até o relatório de evidências", subtitle_style))
    elements.append(Spacer(1, 40))
    
    cover_content = """
    <para align="center" fontSize="12" textColor="#475569">
    <b>O que você vai encontrar neste Planner:</b><br/><br/>
    ✅ Cronograma completo até maio/2026<br/>
    ✅ Checklists de diagnóstico e preparação<br/>
    ✅ Como aplicar a campanha (WhatsApp/QR)<br/>
    ✅ Como ler o dashboard de riscos<br/>
    ✅ Modelo de plano de ação<br/>
    ✅ Lista de evidências para auditoria
    </para>
    """
    elements.append(Paragraph(cover_content, normal_style))
    elements.append(Spacer(1, 60))
    elements.append(Paragraph("CONTABILIDADE OFICIAL NR-1", ParagraphStyle('Brand', parent=styles['Normal'], fontSize=14, textColor=HexColor('#0d9488'), alignment=TA_CENTER, fontName='Helvetica-Bold')))
    elements.append(Paragraph("www.contabilidadenr1.com.br", footer_style))
    elements.append(PageBreak())
    
    # ============ PAGE 2: CRONOGRAMA ============
    elements.append(Paragraph("1. CRONOGRAMA ATÉ MAIO/2026", page_title_style))
    elements.append(Paragraph("Marcos importantes para adequação à NR-1 Psicossocial", subtitle_style))
    
    timeline_data = [
        ['Período', 'Marco', 'Ações Necessárias'],
        ['Jan/2026', 'Diagnóstico', '• Mapear setores e cargos\n• Identificar fatores de risco\n• Definir responsável RH'],
        ['Fev/2026', 'Preparação', '• Configurar plataforma\n• Treinar gestores\n• Comunicar colaboradores'],
        ['Mar/2026', '1ª Campanha', '• Aplicar avaliação\n• Coletar respostas\n• Acompanhar adesão'],
        ['Abr/2026', 'Análise', '• Gerar relatório\n• Criar plano de ação\n• Definir intervenções'],
        ['Mai/2026', 'Evidência', '• Documentar no PGR\n• Implementar ações\n• Preparar para auditoria'],
    ]
    timeline_table = Table(timeline_data, colWidths=[70, 90, 280])
    timeline_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), HexColor('#ffffff')),
        ('FONTSIZE', (0, 0), (-1, 0), 11),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('ALIGN', (0, 1), (1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#e2e8f0')),
        ('BACKGROUND', (0, 1), (-1, -1), HexColor('#f8fafc')),
        ('TOPPADDING', (0, 1), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 1), (-1, -1), 8),
    ]))
    elements.append(timeline_table)
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("⚠️ <b>Atenção:</b> A fiscalização da NR-1 Psicossocial começa em maio/2026. Empresas sem evidências documentadas estão sujeitas a multas.", ParagraphStyle('Warning', parent=normal_style, textColor=HexColor('#dc2626'), backColor=HexColor('#fef2f2'), borderPadding=10)))
    elements.append(PageBreak())
    
    # ============ PAGE 3: DIAGNÓSTICO E PREPARAÇÃO ============
    elements.append(Paragraph("2. DIAGNÓSTICO E PREPARAÇÃO", page_title_style))
    
    elements.append(Paragraph("Checklist de Diagnóstico Inicial", h3_style))
    diag_checks = [
        "☐ Identificar todos os setores/departamentos da empresa",
        "☐ Listar cargos macro (operacional, administrativo, gestão, etc.)",
        "☐ Mapear turnos de trabalho (manhã, tarde, noite, etc.)",
        "☐ Definir responsável pelo projeto NR-1 (RH/SESMT)",
        "☐ Levantar quantidade de colaboradores por grupo",
        "☐ Identificar fatores de risco já conhecidos",
    ]
    for check in diag_checks:
        elements.append(Paragraph(check, check_style))
    
    elements.append(Spacer(1, 15))
    elements.append(Paragraph("Checklist de Preparação", h3_style))
    prep_checks = [
        "☐ Comunicar a diretoria sobre o projeto",
        "☐ Alinhar com gestores de cada setor",
        "☐ Preparar comunicação interna para colaboradores",
        "☐ Definir período da campanha (mínimo 7 dias)",
        "☐ Escolher método de coleta (WhatsApp, QR Code, Link)",
        "☐ Garantir anonimato dos respondentes",
    ]
    for check in prep_checks:
        elements.append(Paragraph(check, check_style))
    
    elements.append(Spacer(1, 15))
    elements.append(Paragraph("💡 <b>Dica:</b> Mínimo de 5 respostas por grupo é necessário para garantir o anonimato estatístico.", ParagraphStyle('Tip', parent=normal_style, textColor=HexColor('#0f766e'), backColor=HexColor('#f0fdfa'), borderPadding=10)))
    elements.append(PageBreak())
    
    # ============ PAGE 4: APLICAÇÃO DA CAMPANHA ============
    elements.append(Paragraph("3. APLICAÇÃO DA CAMPANHA", page_title_style))
    
    elements.append(Paragraph("Métodos de Coleta", h3_style))
    elements.append(Paragraph("<b>WhatsApp/Link Direto:</b> Envie o link da pesquisa diretamente para os colaboradores. Ideal para equipes com celular corporativo.", bullet_style))
    elements.append(Paragraph("<b>QR Code:</b> Imprima e coloque em áreas comuns (refeitório, entrada). Ideal para operações sem acesso a email.", bullet_style))
    elements.append(Paragraph("<b>Modo Kiosk:</b> Configure um computador/tablet para coleta presencial. Ideal para fábricas e obras.", bullet_style))
    
    elements.append(Spacer(1, 15))
    elements.append(Paragraph("Checklist de Aplicação", h3_style))
    app_checks = [
        "☐ Criar campanha na plataforma",
        "☐ Gerar links/QR codes por grupo",
        "☐ Enviar comunicação inicial aos colaboradores",
        "☐ Acompanhar taxa de resposta em tempo real",
        "☐ Enviar lembretes (dia 3 e dia 5)",
        "☐ Encerrar campanha após período definido",
    ]
    for check in app_checks:
        elements.append(Paragraph(check, check_style))
    
    elements.append(Spacer(1, 15))
    elements.append(Paragraph("Taxa de Adesão Recomendada", h3_style))
    adesao_data = [
        ['Taxa', 'Status', 'Ação'],
        ['> 80%', 'Excelente', 'Prosseguir com análise'],
        ['60-80%', 'Bom', 'Enviar mais um lembrete'],
        ['40-60%', 'Regular', 'Estender prazo em 3 dias'],
        ['< 40%', 'Baixo', 'Revisar comunicação e método'],
    ]
    adesao_table = Table(adesao_data, colWidths=[80, 100, 200])
    adesao_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), HexColor('#1e293b')),
        ('TEXTCOLOR', (0, 0), (-1, 0), HexColor('#ffffff')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#e2e8f0')),
        ('BACKGROUND', (1, 1), (1, 1), HexColor('#dcfce7')),
        ('BACKGROUND', (1, 2), (1, 2), HexColor('#fef3c7')),
        ('BACKGROUND', (1, 3), (1, 3), HexColor('#fed7aa')),
        ('BACKGROUND', (1, 4), (1, 4), HexColor('#fee2e2')),
    ]))
    elements.append(adesao_table)
    elements.append(PageBreak())
    
    # ============ PAGE 5: DASHBOARD E PLANO DE AÇÃO ============
    elements.append(Paragraph("4. DASHBOARD E PLANO DE AÇÃO", page_title_style))
    
    elements.append(Paragraph("Como Ler o Dashboard de Riscos", h3_style))
    elements.append(Paragraph("O dashboard mostra resultados segmentados por setor, cargo e turno:", normal_style))
    
    risk_data = [
        ['Nível', 'Score', 'Significado', 'Ação'],
        ['BAIXO', '0-40', 'Ambiente saudável', 'Monitorar periodicamente'],
        ['MÉDIO', '41-70', 'Atenção necessária', 'Plano de melhoria em 60 dias'],
        ['ALTO', '71-100', 'Risco significativo', 'Intervenção imediata'],
    ]
    risk_table = Table(risk_data, colWidths=[70, 60, 140, 170])
    risk_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), HexColor('#ffffff')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#e2e8f0')),
        ('BACKGROUND', (0, 1), (0, 1), HexColor('#dcfce7')),
        ('BACKGROUND', (0, 2), (0, 2), HexColor('#fef3c7')),
        ('BACKGROUND', (0, 3), (0, 3), HexColor('#fee2e2')),
    ]))
    elements.append(risk_table)
    
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("Modelo de Plano de Ação", h3_style))
    elements.append(Paragraph("Para cada grupo com risco MÉDIO ou ALTO, defina:", normal_style))
    
    plano_data = [
        ['Item', 'Exemplo'],
        ['Setor/Grupo', 'Operacional - Turno Noite'],
        ['Nível de Risco', 'ALTO (Score 75)'],
        ['Ação Proposta', 'Reunião de feedback com gestores'],
        ['Responsável', 'Gerente de Produção'],
        ['Prazo', '15 dias'],
        ['Evidência', 'Ata de reunião assinada'],
    ]
    plano_table = Table(plano_data, colWidths=[120, 320])
    plano_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), HexColor('#f1f5f9')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (0, 0), (0, -1), 'RIGHT'),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#e2e8f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(plano_table)
    elements.append(PageBreak())
    
    # ============ PAGE 6: EVIDÊNCIAS PARA AUDITORIA ============
    elements.append(Paragraph("5. EVIDÊNCIAS PARA AUDITORIA", page_title_style))
    
    elements.append(Paragraph("O que o auditor vai exigir?", h3_style))
    elements.append(Paragraph("A NR-1 exige que riscos psicossociais sejam documentados no PGR. Você precisará:", normal_style))
    
    evidencias = [
        "✅ Relatório de avaliação com data e período da campanha",
        "✅ Matriz de risco por setor/cargo/turno",
        "✅ Taxa de participação (mínimo recomendado: 70%)",
        "✅ Plano de ação com responsáveis e prazos",
        "✅ Evidência de implementação das ações",
        "✅ Histórico de avaliações anteriores (se houver)",
    ]
    for ev in evidencias:
        elements.append(Paragraph(ev, check_style))
    
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("Checklist Final", h3_style))
    final_checks = [
        "☐ Relatório PDF gerado e arquivado",
        "☐ Plano de ação documentado",
        "☐ Ações implementadas com evidência",
        "☐ PGR atualizado com seção de riscos psicossociais",
        "☐ Próxima avaliação agendada (recomendado: semestral)",
    ]
    for check in final_checks:
        elements.append(Paragraph(check, check_style))
    
    elements.append(Spacer(1, 30))
    elements.append(Paragraph("Precisa de ajuda para implementar?", h2_style))
    elements.append(Paragraph("Nossa plataforma automatiza todo esse processo:", normal_style))
    elements.append(Paragraph("• Configuração de setores, cargos e turnos", bullet_style))
    elements.append(Paragraph("• Distribuição via WhatsApp, QR Code ou Link", bullet_style))
    elements.append(Paragraph("• Dashboard em tempo real com alertas", bullet_style))
    elements.append(Paragraph("• Relatório PDF pronto para o PGR", bullet_style))
    elements.append(Paragraph("• Plano de ação automático por nível de risco", bullet_style))
    
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("🌐 www.contabilidadenr1.com.br", ParagraphStyle('CTA', parent=normal_style, fontSize=14, textColor=HexColor('#0d9488'), alignment=TA_CENTER, fontName='Helvetica-Bold')))
    elements.append(Paragraph(f"Documento gerado em {datetime.now(timezone.utc).strftime('%d/%m/%Y')}", footer_style))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer


# ============ ENDPOINTS ============

@router.post("/leads/planner")
async def create_planner_lead(data: PlannerLeadCreate, background_tasks: BackgroundTasks):
    """
    Create lead from Planner download form
    - Creates lead in CRM
    - Sends immediate email with download link
    - Creates email sequence if LGPD accepted
    """
    config = get_email_config()
    app_url = config["app_url"]
    
    # Create lead
    lead_id = str(uuid.uuid4())
    lead = {
        "id": lead_id,
        "tipo": "LEAD_PLANNER",
        "nome": data.nome,
        "email": data.email,
        "whatsapp": data.whatsapp,
        "perfil": data.perfil,
        "empresa": data.empresa,
        "cidade": data.cidade,
        "uf": data.uf,
        "aceite_lgpd": data.aceite_lgpd,
        "origem": "PLANNER",
        "stage": "novo",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "source_url": "/planner-nr1"
    }
    await db.leads_planner.insert_one(lead)
    
    # Also add to general CRM leads
    crm_lead = {
        **lead,
        "collection_origin": "leads_planner"
    }
    await db.leads_empresa.insert_one(crm_lead)
    
    # Download URL
    download_url = f"{app_url}/api/public/planner-pdf"
    
    # Send immediate email (step 0)
    template = get_planner_email_template(0, data.nome, download_url, app_url)
    
    background_tasks.add_task(
        send_email,
        to_email=data.email,
        to_name=data.nome,
        subject="Aqui está seu Planner NR-1 2026",
        html_content=template["html"],
        text_content=template["text"],
        template_type="planner_download",
        metadata={"lead_id": lead_id, "step": 0},
        db=db
    )
    
    # Create email sequence if LGPD accepted
    if data.aceite_lgpd:
        now = datetime.now(timezone.utc)
        for step_config in EMAIL_SEQUENCE_STEPS[1:]:  # Skip step 0 (already sent)
            scheduled_at = now + timedelta(days=step_config["delay_days"])
            sequence_entry = {
                "id": str(uuid.uuid4()),
                "lead_id": lead_id,
                "lead_email": data.email,
                "lead_nome": data.nome,
                "step": step_config["step"],
                "subject": step_config["subject"],
                "content_key": step_config["content_key"],
                "scheduled_at": scheduled_at.isoformat(),
                "sent_at": None,
                "status": "pending",  # pending, sent, cancelled
                "created_at": now.isoformat()
            }
            await db.email_sequences.insert_one(sequence_entry)
    
    return {
        "success": True,
        "message": "Lead criado com sucesso! Verifique seu email.",
        "lead_id": lead_id,
        "download_url": download_url
    }


@router.get("/public/planner-pdf")
async def download_planner_pdf():
    """
    Download Planner NR-1 PDF (public, no auth required)
    """
    buffer = generate_planner_pdf()
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=planner-nr1-2026.pdf"}
    )


@router.get("/leads/planner/list")
async def list_planner_leads(current_user: dict = None):
    """List all planner leads (admin only)"""
    # Note: In production, add proper auth check
    leads = await db.leads_planner.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"leads": leads, "total": len(leads)}


@router.get("/automation/email-sequences")
async def get_email_sequences(status: str = None, current_user: dict = None):
    """Get email sequences (admin only)"""
    query = {}
    if status:
        query["status"] = status
    
    sequences = await db.email_sequences.find(query, {"_id": 0}).sort("scheduled_at", 1).to_list(1000)
    
    # Stats
    total = len(sequences)
    pending = sum(1 for s in sequences if s.get("status") == "pending")
    sent = sum(1 for s in sequences if s.get("status") == "sent")
    cancelled = sum(1 for s in sequences if s.get("status") == "cancelled")
    
    return {
        "sequences": sequences,
        "stats": {
            "total": total,
            "pending": pending,
            "sent": sent,
            "cancelled": cancelled
        }
    }


@router.post("/automation/process-email-sequences")
async def process_email_sequences(background_tasks: BackgroundTasks):
    """
    Process pending email sequences - Called by scheduler
    Sends all emails that are due and not cancelled
    """
    config = get_email_config()
    app_url = config["app_url"]
    download_url = f"{app_url}/api/public/planner-pdf"
    
    now = datetime.now(timezone.utc)
    
    # Find pending sequences that are due
    pending = await db.email_sequences.find({
        "status": "pending",
        "scheduled_at": {"$lte": now.isoformat()}
    }, {"_id": 0}).to_list(100)
    
    sent_count = 0
    cancelled_count = 0
    
    for seq in pending:
        lead_id = seq["lead_id"]
        
        # Check if lead stage should cancel sequence
        lead = await db.leads_planner.find_one({"id": lead_id}, {"_id": 0})
        if lead and lead.get("stage") in ["reuniao_marcada", "cliente", "perdido"]:
            # Cancel this and all future emails
            await db.email_sequences.update_many(
                {"lead_id": lead_id, "status": "pending"},
                {"$set": {"status": "cancelled", "cancelled_at": now.isoformat()}}
            )
            cancelled_count += 1
            continue
        
        # Get email template
        step = seq["step"]
        template = get_planner_email_template(step, seq["lead_nome"], download_url, app_url)
        
        # Send email
        background_tasks.add_task(
            send_email,
            to_email=seq["lead_email"],
            to_name=seq["lead_nome"],
            subject=seq["subject"],
            html_content=template["html"],
            text_content=template["text"],
            template_type=f"planner_sequence_{step}",
            metadata={"lead_id": lead_id, "step": step, "sequence_id": seq["id"]},
            db=db
        )
        
        # Mark as sent
        await db.email_sequences.update_one(
            {"id": seq["id"]},
            {"$set": {"status": "sent", "sent_at": now.isoformat()}}
        )
        sent_count += 1
    
    return {
        "processed": len(pending),
        "sent": sent_count,
        "cancelled": cancelled_count,
        "timestamp": now.isoformat()
    }


@router.post("/automation/cancel-sequence/{lead_id}")
async def cancel_lead_sequence(lead_id: str):
    """Cancel all pending emails for a specific lead"""
    now = datetime.now(timezone.utc)
    
    result = await db.email_sequences.update_many(
        {"lead_id": lead_id, "status": "pending"},
        {"$set": {"status": "cancelled", "cancelled_at": now.isoformat()}}
    )
    
    return {
        "success": True,
        "cancelled_count": result.modified_count
    }
