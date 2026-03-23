"""
Router de Planner NR-1 - Download do Planner PDF
Migrado do server.py para modularização
"""

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from io import BytesIO

router = APIRouter(prefix="/planner-nr1", tags=["Planner NR-1"])


def set_dependencies(database=None, jwt_secret=None):
    """No dependencies needed for this router"""
    pass


@router.get("/download")
async def download_planner_nr1():
    """Download do Planner NR-1 (alias para /public/planner-pdf)"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=50, bottomMargin=50)
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=24, textColor=colors.HexColor('#0d9488'), alignment=1, spaceAfter=30)
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Heading2'], fontSize=14, textColor=colors.HexColor('#64748b'), alignment=1, spaceAfter=20)
    heading_style = ParagraphStyle('Heading', parent=styles['Heading2'], fontSize=16, textColor=colors.HexColor('#1e293b'), spaceBefore=20, spaceAfter=10)
    body_style = ParagraphStyle('Body', parent=styles['Normal'], fontSize=11, textColor=colors.HexColor('#334155'), spaceAfter=8, leading=14)
    
    elements = []
    
    # Capa
    elements.append(Spacer(1, 100))
    elements.append(Paragraph("PLANNER DE ADEQUAÇÃO", title_style))
    elements.append(Paragraph("NR-1 PSICOSSOCIAL 2026", title_style))
    elements.append(Spacer(1, 30))
    elements.append(Paragraph("Cronograma, Checklists e Modelo de Plano de Ação", subtitle_style))
    elements.append(Paragraph("para adequação à nova norma até maio/2026", subtitle_style))
    elements.append(Spacer(1, 50))
    elements.append(Paragraph("CONTABILIDADE OFICIAL NR-1", ParagraphStyle('Footer', parent=styles['Normal'], fontSize=12, textColor=colors.HexColor('#0d9488'), alignment=1)))
    elements.append(PageBreak())
    
    # Página 2 - Cronograma
    elements.append(Paragraph("CRONOGRAMA ATÉ MAIO/2026", heading_style))
    cronograma_data = [
        ["Mês", "Atividade Principal"],
        ["Jan/2026", "Diagnóstico inicial e mapeamento de riscos"],
        ["Fev/2026", "Definição de setores e aplicação piloto"],
        ["Mar/2026", "Campanha completa de avaliação"],
        ["Abr/2026", "Análise de resultados e plano de ação"],
        ["Mai/2026", "Implementação e documentação final"]
    ]
    t = Table(cronograma_data, colWidths=[80, 350])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 10),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0'))
    ]))
    elements.append(t)
    elements.append(PageBreak())
    
    # Página 3 - Checklist
    elements.append(Paragraph("CHECKLIST DE PREPARAÇÃO", heading_style))
    checklist_items = [
        "□ Definir responsável interno pelo projeto NR-1",
        "□ Mapear todos os setores e departamentos da empresa",
        "□ Identificar turnos de trabalho",
        "□ Definir método de coleta (QR Code, WhatsApp, Link)",
        "□ Comunicar colaboradores sobre a avaliação",
        "□ Garantir anonimato e confidencialidade",
        "□ Preparar infraestrutura para coleta (totems, celulares)",
        "□ Definir meta de participação (recomendado: 80%+)"
    ]
    for item in checklist_items:
        elements.append(Paragraph(item, body_style))
    elements.append(PageBreak())
    
    # Página 4 - Contato
    elements.append(Paragraph("PRÓXIMOS PASSOS", heading_style))
    elements.append(Paragraph("Para iniciar a adequação da sua empresa à NR-1 Psicossocial:", body_style))
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("1. Acesse: riscopsico.emergent.host", body_style))
    elements.append(Paragraph("2. Faça o Diagnóstico Rápido gratuito", body_style))
    elements.append(Paragraph("3. Agende uma conversa com nosso especialista", body_style))
    elements.append(Spacer(1, 30))
    elements.append(Paragraph("Dúvidas? Entre em contato:", body_style))
    elements.append(Paragraph("riscopsico.emergent.host/quero-contato", ParagraphStyle('Link', parent=body_style, textColor=colors.HexColor('#0d9488'))))
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=planner_nr1_2026.pdf"}
    )
