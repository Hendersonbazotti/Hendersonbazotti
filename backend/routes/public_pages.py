"""
Router de Public Pages - PDFs públicos (LGPD, Relatório Exemplo, etc.)
Migrado do server.py para modularização
"""

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.units import cm
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from datetime import datetime, timezone
import io
import uuid
import hashlib

router = APIRouter(prefix="/public", tags=["Public Pages"])


def set_dependencies(database=None, jwt_secret=None):
    """No dependencies needed for public pages"""
    pass


@router.get("/lgpd-checklist-pdf")
async def generate_lgpd_checklist_pdf():
    """Gera PDF do Checklist LGPD & Segurança (público, sem autenticação)"""
    buffer = io.BytesIO()
    
    doc_id = f"LGPD-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:8].upper()}"
    hash_input = f"{doc_id}{datetime.now(timezone.utc).isoformat()}"
    doc_hash = hashlib.sha256(hash_input.encode()).hexdigest()[:12].upper()
    
    def add_footer(canvas_obj, doc):
        canvas_obj.saveState()
        canvas_obj.setFont('Helvetica', 8)
        canvas_obj.setFillColor(colors.HexColor("#64748b"))
        canvas_obj.drawString(2*cm, 1.5*cm, f"ID: {doc_id} | Hash: {doc_hash}")
        canvas_obj.drawRightString(A4[0] - 2*cm, 1.5*cm, f"Página {doc.page}")
        canvas_obj.drawCentredString(A4[0]/2, 1*cm, "NR-1 SOCIAL — Conformidade Empresarial + Conformidade NR-1 — www.drline.com.br")
        canvas_obj.restoreState()
    
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2.5*cm, leftMargin=2*cm, rightMargin=2*cm)
    
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='DocTitle', fontSize=16, spaceAfter=6, alignment=1, textColor=colors.HexColor("#0d9488"), fontName='Helvetica-Bold'))
    styles.add(ParagraphStyle(name='DocSubtitle', fontSize=10, spaceAfter=15, alignment=1, textColor=colors.HexColor("#64748b")))
    styles.add(ParagraphStyle(name='SectionHeader', fontSize=11, spaceAfter=8, spaceBefore=14, textColor=colors.white, fontName='Helvetica-Bold', backColor=colors.HexColor("#0d9488"), leftIndent=6, rightIndent=6))
    styles.add(ParagraphStyle(name='CheckItem', fontSize=9, spaceAfter=3, leftIndent=12, textColor=colors.HexColor("#334155")))
    styles.add(ParagraphStyle(name='FooterNote', fontSize=8, spaceBefore=15, alignment=1, textColor=colors.HexColor("#94a3b8")))
    
    elements = []
    
    elements.append(Paragraph("CHECKLIST LGPD & SEGURANÇA DE DADOS", styles['DocTitle']))
    elements.append(Paragraph("NR-1 SOCIAL — Telemedicina Empresarial + Conformidade NR-1", styles['DocSubtitle']))
    
    meta_data = [
        [f"ID do Documento: {doc_id}", f"Data Geração: {datetime.now(timezone.utc).strftime('%d/%m/%Y %H:%M')} UTC"],
        [f"Hash de Integridade: {doc_hash}", "Versão: 1.0"]
    ]
    meta_table = Table(meta_data, colWidths=[8.5*cm, 8.5*cm])
    meta_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor("#64748b")),
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#f1f5f9")),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 12))
    
    # Seção 1
    elements.append(Paragraph("1. DADOS COLETADOS E FINALIDADE", styles['SectionHeader']))
    elements.append(Paragraph("✓ <b>Dados mínimos:</b> setor, cargo, turno (sem identificação pessoal nas avaliações)", styles['CheckItem']))
    elements.append(Paragraph("✓ <b>Finalidade:</b> gestão de riscos psicossociais e geração de evidências para NR-1/PGR", styles['CheckItem']))
    elements.append(Paragraph("✓ <b>Base legal:</b> cumprimento de obrigação legal (NR-1) e interesse legítimo", styles['CheckItem']))
    elements.append(Paragraph("✓ <b>Retenção:</b> 24 meses padrão (configurável conforme política da empresa)", styles['CheckItem']))
    elements.append(Paragraph("✓ <b>Direitos do titular:</b> acesso, correção, exclusão, portabilidade quando aplicável", styles['CheckItem']))
    
    # Seção 2
    elements.append(Paragraph("2. SEGURANÇA TÉCNICA E CONTROLES", styles['SectionHeader']))
    elements.append(Paragraph("✓ Controle de acesso por perfil (Admin, RH, Contabilidade, Representante)", styles['CheckItem']))
    elements.append(Paragraph("✓ Logs de acesso e alterações (Audit Trail) com data/hora/IP", styles['CheckItem']))
    elements.append(Paragraph("✓ Tokens com expiração para aceites e links de pesquisa", styles['CheckItem']))
    elements.append(Paragraph("✓ Backup automático com política de retenção e recuperação", styles['CheckItem']))
    elements.append(Paragraph("✓ Criptografia em trânsito (HTTPS/TLS 1.3) e armazenamento seguro", styles['CheckItem']))
    elements.append(Paragraph("✓ Multi-tenant: isolamento de dados entre empresas", styles['CheckItem']))
    
    # Seção 3
    elements.append(Paragraph("3. GOVERNANÇA E MATRIZ DE ACESSO", styles['SectionHeader']))
    access_matrix = [
        ["Perfil", "Dados Próprios", "Outras Empresas", "Exportação", "Auditoria"],
        ["Empresa-RH", "✓ Total", "✗ Bloqueado", "✓ Próprios", "✓ Próprios"],
        ["Contabilidade", "✓ Carteira", "✗ Bloqueado", "✓ Carteira", "✗ Não"],
        ["Representante", "✓ Funil", "✗ Bloqueado", "✓ Próprios", "✗ Não"],
        ["Admin", "✓ Total", "✓ Total", "✓ Total", "✓ Total"],
    ]
    access_table = Table(access_matrix, colWidths=[3.2*cm, 3*cm, 3*cm, 3*cm, 3*cm])
    access_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0d9488")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.HexColor("#334155")),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
    ]))
    elements.append(Spacer(1, 4))
    elements.append(access_table)
    
    # Seção 4-6
    elements.append(Paragraph("4. K-ANONIMATO E PRIVACIDADE", styles['SectionHeader']))
    elements.append(Paragraph("✓ Regra N mínimo: resultados por grupo só exibidos se ≥5 respostas", styles['CheckItem']))
    elements.append(Paragraph("✓ Respostas são 100% anônimas — não vinculadas a colaboradores", styles['CheckItem']))
    elements.append(Paragraph("✓ RH nunca visualiza respostas individuais", styles['CheckItem']))
    
    elements.append(Paragraph("5. PROCEDIMENTO DE INCIDENTES", styles['SectionHeader']))
    elements.append(Paragraph("✓ Canal de contato: suporte@drline.com.br", styles['CheckItem']))
    elements.append(Paragraph("✓ Prazo interno de análise: até 72 horas úteis", styles['CheckItem']))
    elements.append(Paragraph("✓ Comunicação ao titular e ANPD quando aplicável", styles['CheckItem']))
    
    elements.append(Paragraph("6. GERAÇÃO DE EVIDÊNCIAS", styles['SectionHeader']))
    elements.append(Paragraph("✓ Relatórios PDF com ID único, hash de integridade e versionamento", styles['CheckItem']))
    elements.append(Paragraph("✓ Logs de campanha (início, fim, taxa de resposta, responsável)", styles['CheckItem']))
    elements.append(Paragraph("✓ Exportação de dossiê de evidências para PGR/NR-1/Fiscalização", styles['CheckItem']))
    
    elements.append(Spacer(1, 15))
    elements.append(Paragraph("Este documento comprova a adoção de medidas técnicas e organizacionais para proteção de dados pessoais em conformidade com a LGPD.", styles['FooterNote']))
    
    doc.build(elements, onFirstPage=add_footer, onLaterPages=add_footer)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=checklist-lgpd-seguranca-drline.pdf"}
    )


@router.get("/relatorio-exemplo-pdf")
async def generate_relatorio_exemplo_pdf():
    """Gera PDF de Relatório Exemplo para PGR (público, dados fictícios)"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=30, bottomMargin=30)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=16, textColor=HexColor('#0d9488'), alignment=TA_CENTER, spaceAfter=5)
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=11, textColor=HexColor('#64748b'), alignment=TA_CENTER, spaceAfter=20)
    section_style = ParagraphStyle('Section', parent=styles['Heading2'], fontSize=12, textColor=HexColor('#1e293b'), spaceBefore=15, spaceAfter=8, backColor=HexColor('#f1f5f9'))
    normal_style = ParagraphStyle('Normal', parent=styles['Normal'], fontSize=10, spaceAfter=6)
    bullet_style = ParagraphStyle('Bullet', parent=styles['Normal'], fontSize=9, leftIndent=15, spaceBefore=2, spaceAfter=2)
    
    elements = []
    
    elements.append(Paragraph("RELATÓRIO DE AVALIAÇÃO NR-1 PSICOSSOCIAL", title_style))
    elements.append(Paragraph("MODELO DEMONSTRATIVO — EMPRESA FICTÍCIA LTDA", subtitle_style))
    
    elements.append(Paragraph("1. INFORMAÇÕES DA EMPRESA", section_style))
    elements.append(Paragraph("<b>Razão Social:</b> Empresa Demonstrativa de Exemplo LTDA", normal_style))
    elements.append(Paragraph("<b>CNPJ:</b> 00.000.000/0001-00 (fictício)", normal_style))
    elements.append(Paragraph("<b>Total de Colaboradores:</b> 150", normal_style))
    elements.append(Paragraph("<b>Período da Avaliação:</b> Janeiro/2026", normal_style))
    elements.append(Paragraph("<b>Taxa de Participação:</b> 87% (130 respostas)", normal_style))
    
    elements.append(Paragraph("2. CLASSIFICAÇÃO GERAL", section_style))
    elements.append(Paragraph("<b>Pontuação Geral:</b> 42/100", normal_style))
    elements.append(Paragraph("<b>Classificação:</b> RISCO MÉDIO", normal_style))
    elements.append(Paragraph("A empresa apresenta alguns fatores de risco psicossocial que requerem atenção moderada.", normal_style))
    
    elements.append(Paragraph("3. DIMENSÕES AVALIADAS", section_style))
    elements.append(Paragraph("• <b>Carga de Trabalho:</b> 45/100 (Médio)", bullet_style))
    elements.append(Paragraph("• <b>Autonomia:</b> 38/100 (Médio)", bullet_style))
    elements.append(Paragraph("• <b>Relacionamentos:</b> 52/100 (Baixo)", bullet_style))
    elements.append(Paragraph("• <b>Apoio da Liderança:</b> 35/100 (Médio-Alto)", bullet_style))
    elements.append(Paragraph("• <b>Reconhecimento:</b> 40/100 (Médio)", bullet_style))
    
    elements.append(Paragraph("4. PLANO DE AÇÃO RECOMENDADO", section_style))
    elements.append(Paragraph("• Implementar programa de bem-estar e saúde mental", bullet_style))
    elements.append(Paragraph("• Capacitar lideranças em gestão de pessoas", bullet_style))
    elements.append(Paragraph("• Revisar políticas de carga horária e hora extra", bullet_style))
    elements.append(Paragraph("• Criar canal de feedback anônimo", bullet_style))
    elements.append(Paragraph("• Realizar nova avaliação em 6 meses", bullet_style))
    
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("<i>Este é um documento demonstrativo com dados fictícios para fins de exemplo.</i>", 
        ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, textColor=HexColor('#94a3b8'), alignment=TA_CENTER)))
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=relatorio-exemplo-nr1-pgr.pdf"}
    )
