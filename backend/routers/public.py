"""
Public router for NR-1 Platform
/public/*, /treinamento/* endpoints - No authentication required
TAREFA 10 & 11 - LGPD, Metodologia, Evidências pages
"""
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from datetime import datetime, timezone
import io

from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER

router = APIRouter(tags=["Public"])

# Onboarding training videos
VIDEOS_TREINAMENTO_ONBOARDING = [
    {
        "id": "1",
        "titulo": "Como cadastrar setores, cargos e colaboradores",
        "descricao": "Aprenda a configurar a estrutura da sua empresa para segmentar as avaliações NR-1.",
        "duracao": "5 min",
        "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ",
        "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
    },
    {
        "id": "2",
        "titulo": "Como criar campanha e distribuir via WhatsApp/QR",
        "descricao": "Veja como criar uma rodada de avaliação e distribuir para seus colaboradores.",
        "duracao": "7 min",
        "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ",
        "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
    },
    {
        "id": "3",
        "titulo": "Como ler o dashboard e gerar PDF",
        "descricao": "Entenda os resultados da avaliação e gere relatórios para evidência.",
        "duracao": "6 min",
        "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ",
        "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
    }
]


@router.get("/treinamento/onboarding")
async def get_treinamento_onboarding():
    """Returns onboarding videos (public)"""
    return {
        "videos": VIDEOS_TREINAMENTO_ONBOARDING,
        "total": len(VIDEOS_TREINAMENTO_ONBOARDING)
    }


@router.get("/public/lgpd-checklist-pdf")
async def generate_lgpd_checklist_pdf():
    """Generates LGPD & Security Checklist PDF (public, no auth)"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=40, bottomMargin=40)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=18, textColor=HexColor('#0d9488'), alignment=TA_CENTER, spaceAfter=20)
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=12, textColor=HexColor('#64748b'), alignment=TA_CENTER, spaceAfter=30)
    section_style = ParagraphStyle('Section', parent=styles['Heading2'], fontSize=14, textColor=HexColor('#1e293b'), spaceBefore=20, spaceAfter=10)
    bullet_style = ParagraphStyle('Bullet', parent=styles['Normal'], fontSize=10, leftIndent=20, spaceBefore=4, spaceAfter=4)
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=9, textColor=HexColor('#94a3b8'), alignment=TA_CENTER, spaceBefore=30)
    
    elements = []
    
    # Header
    elements.append(Paragraph("CHECKLIST LGPD & SEGURANÇA DE DADOS", title_style))
    elements.append(Paragraph("Contabilidade Oficial NR-1 — Gestão de Riscos Psicossociais", subtitle_style))
    
    # Section 1
    elements.append(Paragraph("1. DADOS COLETADOS E FINALIDADE", section_style))
    elements.append(Paragraph("✓ Dados mínimos necessários: setor, cargo, turno (sem identificação pessoal nas avaliações)", bullet_style))
    elements.append(Paragraph("✓ Finalidade: gestão de riscos psicossociais e geração de evidências para NR-1/PGR", bullet_style))
    elements.append(Paragraph("✓ Retenção padrão: 24 meses (configurável conforme política da empresa)", bullet_style))
    elements.append(Paragraph("✓ Direitos do titular: acesso, correção e exclusão quando aplicável", bullet_style))
    
    # Section 2
    elements.append(Paragraph("2. SEGURANÇA TÉCNICA", section_style))
    elements.append(Paragraph("✓ Controle de acesso por perfil (Admin, Representante, Contabilidade, Empresa-RH)", bullet_style))
    elements.append(Paragraph("✓ Logs de acesso e alterações (Audit Trail)", bullet_style))
    elements.append(Paragraph("✓ Tokens com expiração para aceites e links de pesquisa", bullet_style))
    elements.append(Paragraph("✓ Backup automático com política de retenção", bullet_style))
    elements.append(Paragraph("✓ Criptografia em trânsito (HTTPS/TLS) e armazenamento seguro", bullet_style))
    elements.append(Paragraph("✓ Política de senha forte e reset seguro por email", bullet_style))
    
    # Section 3
    elements.append(Paragraph("3. GOVERNANÇA E CONTROLE DE ACESSO", section_style))
    elements.append(Paragraph("✓ Empresa-RH: acesso apenas aos dados e dashboards da própria empresa", bullet_style))
    elements.append(Paragraph("✓ Contabilidade: acesso apenas às empresas vinculadas na carteira", bullet_style))
    elements.append(Paragraph("✓ Representante: acesso apenas ao funil e carteira própria", bullet_style))
    elements.append(Paragraph("✓ Admin: gestão completa com auditoria de ações", bullet_style))
    
    # Section 4
    elements.append(Paragraph("4. PROCEDIMENTO DE INCIDENTES", section_style))
    elements.append(Paragraph("✓ Canal de contato: suporte@nr.social.br", bullet_style))
    elements.append(Paragraph("✓ Prazo interno de análise: até 72 horas", bullet_style))
    elements.append(Paragraph("✓ Registro e documentação de todos os incidentes", bullet_style))
    elements.append(Paragraph("✓ Comunicação ao titular quando aplicável (conforme LGPD)", bullet_style))
    
    # Section 5
    elements.append(Paragraph("5. GERAÇÃO DE EVIDÊNCIAS", section_style))
    elements.append(Paragraph("✓ Relatórios PDF com histórico de versões", bullet_style))
    elements.append(Paragraph("✓ Logs de campanha (início, fim, taxa de resposta)", bullet_style))
    elements.append(Paragraph("✓ Trilha de auditoria completa", bullet_style))
    elements.append(Paragraph("✓ Export de pacote de evidências para PGR/NR-1", bullet_style))
    
    # Footer
    elements.append(Spacer(1, 30))
    elements.append(Paragraph(f"Documento gerado em {datetime.now(timezone.utc).strftime('%d/%m/%Y às %H:%M')} UTC", footer_style))
    elements.append(Paragraph("CONTABILIDADE OFICIAL NR-1 — www.nr.social.br — suporte@nr.social.br", footer_style))
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=checklist-lgpd-seguranca.pdf"}
    )


@router.get("/public/relatorio-exemplo-pdf")
async def generate_relatorio_exemplo_pdf():
    """Generates Example Report PDF for PGR (public, fictitious data)"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=30, bottomMargin=30)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=16, textColor=HexColor('#0d9488'), alignment=TA_CENTER, spaceAfter=5)
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=11, textColor=HexColor('#64748b'), alignment=TA_CENTER, spaceAfter=20)
    section_style = ParagraphStyle('Section', parent=styles['Heading2'], fontSize=12, textColor=HexColor('#1e293b'), spaceBefore=15, spaceAfter=8, backColor=HexColor('#f1f5f9'))
    normal_style = ParagraphStyle('Normal', parent=styles['Normal'], fontSize=10, spaceAfter=6)
    bullet_style = ParagraphStyle('Bullet', parent=styles['Normal'], fontSize=9, leftIndent=15, spaceBefore=2, spaceAfter=2)
    highlight_style = ParagraphStyle('Highlight', parent=styles['Normal'], fontSize=11, textColor=HexColor('#0d9488'), spaceBefore=5, spaceAfter=5)
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, textColor=HexColor('#94a3b8'), alignment=TA_CENTER, spaceBefore=20)
    
    elements = []
    
    # Header
    elements.append(Paragraph("RELATÓRIO DE AVALIAÇÃO PSICOSSOCIAL NR-1", title_style))
    elements.append(Paragraph("Anexo para Programa de Gerenciamento de Riscos (PGR)", subtitle_style))
    elements.append(Paragraph("*** DOCUMENTO EXEMPLO - DADOS FICTÍCIOS ***", ParagraphStyle('Warning', parent=styles['Normal'], fontSize=10, textColor=HexColor('#dc2626'), alignment=TA_CENTER, spaceAfter=15)))
    
    # Company Data
    elements.append(Paragraph("1. IDENTIFICAÇÃO", section_style))
    elements.append(Paragraph("<b>Empresa:</b> Empresa Exemplo LTDA", normal_style))
    elements.append(Paragraph("<b>CNPJ:</b> 00.000.000/0001-00", normal_style))
    elements.append(Paragraph("<b>Período da Campanha:</b> 01/01/2026 a 15/01/2026", normal_style))
    elements.append(Paragraph("<b>Responsável RH:</b> Maria Silva", normal_style))
    
    # Participation
    elements.append(Paragraph("2. PARTICIPAÇÃO", section_style))
    elements.append(Paragraph("<b>Total de colaboradores elegíveis:</b> 150", normal_style))
    elements.append(Paragraph("<b>Respostas recebidas:</b> 127 (84,7%)", normal_style))
    elements.append(Paragraph("<b>Meta mínima por grupo:</b> 5 respostas", normal_style))
    
    # Participation table
    participation_data = [
        ['Setor', 'Elegíveis', 'Respostas', 'Taxa'],
        ['Administrativo', '45', '42', '93%'],
        ['Operacional', '80', '65', '81%'],
        ['Comercial', '25', '20', '80%'],
    ]
    participation_table = Table(participation_data, colWidths=[150, 80, 80, 60])
    participation_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), HexColor('#ffffff')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#e2e8f0')),
        ('BACKGROUND', (0, 1), (-1, -1), HexColor('#f8fafc')),
    ]))
    elements.append(participation_table)
    elements.append(Spacer(1, 10))
    
    # General Result
    elements.append(Paragraph("3. RESULTADO GERAL", section_style))
    elements.append(Paragraph("<b>Nível de Risco Geral:</b> <font color='#f59e0b'>MÉDIO</font>", highlight_style))
    elements.append(Paragraph("<b>Score médio:</b> 58/100 pontos", normal_style))
    
    # Risk distribution
    risk_data = [
        ['Nível de Risco', 'Quantidade', 'Percentual'],
        ['Baixo (0-40)', '38', '30%'],
        ['Médio (41-70)', '71', '56%'],
        ['Alto (71-100)', '18', '14%'],
    ]
    risk_table = Table(risk_data, colWidths=[150, 100, 100])
    risk_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), HexColor('#1e293b')),
        ('TEXTCOLOR', (0, 0), (-1, 0), HexColor('#ffffff')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#e2e8f0')),
        ('BACKGROUND', (0, 1), (0, 1), HexColor('#dcfce7')),
        ('BACKGROUND', (0, 2), (0, 2), HexColor('#fef3c7')),
        ('BACKGROUND', (0, 3), (0, 3), HexColor('#fee2e2')),
    ]))
    elements.append(risk_table)
    elements.append(Spacer(1, 10))
    
    # Result by Sector
    elements.append(Paragraph("4. RESULTADO POR SETOR", section_style))
    sector_data = [
        ['Setor', 'Risco', 'Score', 'Ação Prioritária'],
        ['Administrativo', 'Baixo', '35/100', 'Monitoramento'],
        ['Operacional', 'Alto', '72/100', 'Intervenção imediata'],
        ['Comercial', 'Médio', '55/100', 'Plano de melhoria'],
    ]
    sector_table = Table(sector_data, colWidths=[120, 70, 70, 130])
    sector_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), HexColor('#ffffff')),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#e2e8f0')),
        ('BACKGROUND', (1, 1), (1, 1), HexColor('#dcfce7')),
        ('TEXTCOLOR', (1, 1), (1, 1), HexColor('#166534')),
        ('BACKGROUND', (1, 2), (1, 2), HexColor('#fee2e2')),
        ('TEXTCOLOR', (1, 2), (1, 2), HexColor('#dc2626')),
        ('BACKGROUND', (1, 3), (1, 3), HexColor('#fef3c7')),
        ('TEXTCOLOR', (1, 3), (1, 3), HexColor('#d97706')),
    ]))
    elements.append(sector_table)
    elements.append(Spacer(1, 10))
    
    # Action Plan
    elements.append(Paragraph("5. PLANO DE AÇÃO SUGERIDO", section_style))
    elements.append(Paragraph("<b>Setor Operacional (Risco Alto):</b>", normal_style))
    elements.append(Paragraph("• Realizar reuniões de feedback com gestores imediatamente", bullet_style))
    elements.append(Paragraph("• Avaliar carga de trabalho e redistribuição de tarefas", bullet_style))
    elements.append(Paragraph("• Implementar canal de escuta ativa", bullet_style))
    elements.append(Paragraph("• Agendar reavaliação em 30 dias", bullet_style))
    
    elements.append(Paragraph("<b>Setor Comercial (Risco Médio):</b>", normal_style))
    elements.append(Paragraph("• Promover treinamentos de gestão de tempo", bullet_style))
    elements.append(Paragraph("• Revisar metas e pressão por resultados", bullet_style))
    elements.append(Paragraph("• Agendar reavaliação em 60 dias", bullet_style))
    
    elements.append(Paragraph("<b>Setor Administrativo (Risco Baixo):</b>", normal_style))
    elements.append(Paragraph("• Manter práticas atuais", bullet_style))
    elements.append(Paragraph("• Monitoramento contínuo", bullet_style))
    
    # Evidence
    elements.append(Paragraph("6. EVIDÊNCIAS GERADAS", section_style))
    elements.append(Paragraph("✓ Log de criação da campanha: 01/01/2026 09:00", bullet_style))
    elements.append(Paragraph("✓ Log de encerramento: 15/01/2026 18:00", bullet_style))
    elements.append(Paragraph("✓ 127 registros de resposta (anonimizados)", bullet_style))
    elements.append(Paragraph("✓ Versão do relatório: v1.0", bullet_style))
    elements.append(Paragraph("✓ Hash de integridade: sha256:a1b2c3d4e5...", bullet_style))
    
    # Footer
    elements.append(Spacer(1, 15))
    elements.append(Paragraph("*** ESTE É UM DOCUMENTO EXEMPLO COM DADOS FICTÍCIOS ***", ParagraphStyle('Warning', parent=styles['Normal'], fontSize=9, textColor=HexColor('#dc2626'), alignment=TA_CENTER)))
    elements.append(Paragraph(f"Gerado em {datetime.now(timezone.utc).strftime('%d/%m/%Y às %H:%M')} UTC", footer_style))
    elements.append(Paragraph("CONTABILIDADE OFICIAL NR-1 — Gestão de Riscos Psicossociais", footer_style))
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=relatorio-exemplo-pgr.pdf"}
    )
