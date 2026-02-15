"""
Gerador de PDFs para NR-1 SOCIAL - VERSÃO CORRIGIDA
- PDF 1: Apresentação para Empresas Indicadas
- PDF 2: Proposta de Parceria para Empresas Parceiras
"""

import os
import requests
from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm, mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, Table, TableStyle, PageBreak
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from pathlib import Path

# Cores da marca
TEAL_PRIMARY = colors.HexColor("#14B8A6")
TEAL_DARK = colors.HexColor("#0D9488")
SLATE_DARK = colors.HexColor("#1E293B")
SLATE_LIGHT = colors.HexColor("#64748B")
WHITE = colors.white

# URLs das imagens
IMAGES = {
    "hero_telemedicina": "https://static.prod-images.emergentagent.com/jobs/7519c3e7-b17a-450d-a535-b5a95a811b0f/images/43cb86ce4b56ce2b17da3124eea642f847a1a93db90afc847e2daf88773b77e4.png",
    "parceria_negocios": "https://static.prod-images.emergentagent.com/jobs/7519c3e7-b17a-450d-a535-b5a95a811b0f/images/74e3a822b9474e64a58574273bb15689adf8ab55f16ffb08bae661363b356ad8.png",
    "documentacao_juridica": "https://static.prod-images.emergentagent.com/jobs/7519c3e7-b17a-450d-a535-b5a95a811b0f/images/b76d15365ce32efe3cf95caf9f5e0c25e010097ea848e2b365f918884f2181ff.png",
    "campanhas_risco": "https://static.prod-images.emergentagent.com/jobs/7519c3e7-b17a-450d-a535-b5a95a811b0f/images/8cbed30478e91dd30b50dc8de7092ede8e05201096d13f325332c6dcaf5ed345.png"
}

def download_image(url, max_width=None, max_height=None):
    """Download image from URL and return as ReportLab Image"""
    try:
        response = requests.get(url, timeout=30)
        img_data = BytesIO(response.content)
        img = Image(img_data)
        
        if max_width and max_height:
            aspect = img.imageWidth / img.imageHeight
            if img.imageWidth > max_width:
                img.drawWidth = max_width
                img.drawHeight = max_width / aspect
            if img.drawHeight > max_height:
                img.drawHeight = max_height
                img.drawWidth = max_height * aspect
        elif max_width:
            aspect = img.imageWidth / img.imageHeight
            img.drawWidth = max_width
            img.drawHeight = max_width / aspect
        
        return img
    except Exception as e:
        print(f"Error downloading image: {e}")
        return None

def get_styles():
    """Create custom styles"""
    styles = getSampleStyleSheet()
    
    styles.add(ParagraphStyle(
        name='TitleMain',
        parent=styles['Heading1'],
        fontSize=26,
        textColor=TEAL_DARK,
        alignment=TA_CENTER,
        spaceAfter=10,
        fontName='Helvetica-Bold'
    ))
    
    styles.add(ParagraphStyle(
        name='Subtitle',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=SLATE_DARK,
        alignment=TA_CENTER,
        spaceAfter=15,
        fontName='Helvetica'
    ))
    
    styles.add(ParagraphStyle(
        name='SectionTitle',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=TEAL_PRIMARY,
        spaceBefore=10,
        spaceAfter=8,
        fontName='Helvetica-Bold'
    ))
    
    styles.add(ParagraphStyle(
        name='BodyTextCustom',
        parent=styles['Normal'],
        fontSize=10,
        textColor=SLATE_DARK,
        alignment=TA_JUSTIFY,
        spaceAfter=8,
        leading=14,
        fontName='Helvetica'
    ))
    
    styles.add(ParagraphStyle(
        name='BulletText',
        parent=styles['Normal'],
        fontSize=10,
        textColor=SLATE_DARK,
        leftIndent=15,
        spaceAfter=4,
        leading=13,
        fontName='Helvetica'
    ))
    
    styles.add(ParagraphStyle(
        name='Highlight',
        parent=styles['Normal'],
        fontSize=11,
        textColor=TEAL_DARK,
        alignment=TA_CENTER,
        spaceBefore=10,
        spaceAfter=10,
        fontName='Helvetica-Bold'
    ))
    
    styles.add(ParagraphStyle(
        name='FooterCustom',
        parent=styles['Normal'],
        fontSize=9,
        textColor=SLATE_LIGHT,
        alignment=TA_CENTER,
        fontName='Helvetica'
    ))
    
    return styles

def create_pdf_empresas_indicadas(output_path):
    """
    PDF 1: Apresentação para Empresas Indicadas
    Conteúdo otimizado para evitar páginas com apenas uma linha
    """
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=1.5*cm,
        leftMargin=1.5*cm,
        topMargin=1.5*cm,
        bottomMargin=1.5*cm
    )
    
    styles = get_styles()
    story = []
    
    # ==================== PÁGINA 1 - CAPA ====================
    story.append(Paragraph("NR-1 SOCIAL", styles['TitleMain']))
    story.append(Paragraph("Telemedicina Empresarial + Conformidade NR-1", styles['Subtitle']))
    
    img = download_image(IMAGES["hero_telemedicina"], max_width=15*cm, max_height=6.5*cm)
    if img:
        img.hAlign = 'CENTER'
        story.append(img)
    
    story.append(Spacer(1, 0.3*cm))
    story.append(Paragraph(
        "<b>Cuide dos seus colaboradores. Proteja sua empresa.</b>",
        styles['Highlight']
    ))
    
    story.append(Paragraph(
        "Uma única plataforma que oferece <b>telemedicina 24 horas</b>, <b>campanhas de avaliação psicossocial</b> "
        "e <b>documentação completa para conformidade com a NR-1</b>. Tudo isso com um investimento "
        "acessível e sem burocracia.",
        styles['BodyTextCustom']
    ))
    
    benefits_data = [
        ["✓ Telemedicina 24h", "✓ Conformidade NR-1", "✓ Psicólogos especializados"],
        ["✓ Sem limite de consultas", "✓ Documentação jurídica", "✓ Relatórios automáticos"]
    ]
    
    benefits_table = Table(benefits_data, colWidths=[5.5*cm, 5.5*cm, 5.5*cm])
    benefits_table.setStyle(TableStyle([
        ('TEXTCOLOR', (0, 0), (-1, -1), TEAL_DARK),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(benefits_table)
    
    story.append(Spacer(1, 0.5*cm))
    story.append(Paragraph(
        "<b>R$ 29,90 por colaborador/mês</b> | <b>14 dias de teste grátis</b>",
        styles['Highlight']
    ))
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 2 - TELEMEDICINA + PSICÓLOGOS ====================
    story.append(Paragraph("Telemedicina 24 Horas", styles['SectionTitle']))
    story.append(Paragraph("Atendimento médico ilimitado para seus colaboradores", styles['Subtitle']))
    
    story.append(Paragraph(
        "Ofereça aos seus colaboradores acesso a médicos <b>clínicos gerais e pediatras 24 horas por dia, "
        "7 dias por semana</b>, sem necessidade de agendamento prévio.",
        styles['BodyTextCustom']
    ))
    
    story.append(Paragraph("<b>O que está incluído:</b>", styles['BodyTextCustom']))
    
    tele_benefits = [
        "• <b>Consultas ilimitadas</b> com clínicos gerais e pediatras",
        "• <b>Atendimento 24/7</b> - incluindo feriados e finais de semana",
        "• <b>Sem agendamento</b> - acesso imediato quando precisar",
        "• <b>Prescrição digital</b> - receitas e atestados eletrônicos",
        "• <b>Cobertura familiar</b> - extensível aos dependentes"
    ]
    
    for benefit in tele_benefits:
        story.append(Paragraph(benefit, styles['BulletText']))
    
    story.append(Spacer(1, 0.4*cm))
    story.append(Paragraph("Suporte Psicológico Especializado", styles['SectionTitle']))
    
    story.append(Paragraph(
        "A plataforma oferece <b>psicólogos especializados em saúde ocupacional</b> "
        "para atender colaboradores em setores de risco:",
        styles['BodyTextCustom']
    ))
    
    psico_benefits = [
        "• <b>2 sessões mensais</b> de teleconsulta por colaborador (incluídas)",
        "• Análise e identificação de <b>fatores de risco psicossocial</b>",
        "• Elaboração de <b>plano de ação individualizado</b>",
        "• Acompanhamento contínuo e preventivo"
    ]
    
    for benefit in psico_benefits:
        story.append(Paragraph(benefit, styles['BulletText']))
    
    story.append(Spacer(1, 0.3*cm))
    story.append(Paragraph(
        "<b>Resultado:</b> Colaboradores mais saudáveis, menos afastamentos e maior produtividade.",
        styles['Highlight']
    ))
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 3 - CONFORMIDADE NR-1 + PROTEÇÃO JURÍDICA ====================
    story.append(Paragraph("Conformidade com a NR-1", styles['SectionTitle']))
    story.append(Paragraph("Campanhas de avaliação psicossocial automatizadas", styles['Subtitle']))
    
    img2 = download_image(IMAGES["campanhas_risco"], max_width=14*cm, max_height=5*cm)
    if img2:
        img2.hAlign = 'CENTER'
        story.append(img2)
    
    story.append(Spacer(1, 0.2*cm))
    
    story.append(Paragraph(
        "A NR-1 exige que as empresas identifiquem e gerenciem riscos psicossociais. "
        "Com a <b>NR-1 SOCIAL</b>, esse processo é <b>automatizado e documentado</b>:",
        styles['BodyTextCustom']
    ))
    
    nr1_features = [
        "• <b>Campanhas de avaliação</b> - questionários validados cientificamente",
        "• <b>Análise automática</b> - identificação de riscos por setor/função",
        "• <b>Planos de ação</b> - recomendações práticas e aplicáveis",
        "• <b>Trilha de evidências</b> - todo histórico documentado",
        "• <b>Relatórios gerenciais</b> - visão completa da saúde organizacional"
    ]
    
    for feature in nr1_features:
        story.append(Paragraph(feature, styles['BulletText']))
    
    story.append(Spacer(1, 0.3*cm))
    story.append(Paragraph("Proteção Jurídica Completa", styles['SectionTitle']))
    
    story.append(Paragraph(
        "Toda documentação gerada serve como <b>evidência</b> para:",
        styles['BodyTextCustom']
    ))
    
    juridico = [
        "• <b>Fiscalizações do Ministério do Trabalho</b> - comprove conformidade",
        "• <b>Ações trabalhistas</b> - demonstre diligência e cuidado",
        "• <b>Auditorias</b> - registros organizados e acessíveis"
    ]
    
    for item in juridico:
        story.append(Paragraph(item, styles['BulletText']))
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 4 - INVESTIMENTO + CTA ====================
    story.append(Paragraph("Investimento Acessível", styles['SectionTitle']))
    story.append(Paragraph("Tudo incluído em um único plano", styles['Subtitle']))
    
    story.append(Paragraph(
        "Por apenas <b>R$ 29,90 por colaborador/mês</b>, sua empresa tem acesso a todos os benefícios:",
        styles['BodyTextCustom']
    ))
    
    incluso_data = [
        ["INCLUÍDO NO PLANO", ""],
        ["Telemedicina 24h (clínicos e pediatras)", "✓ Ilimitado"],
        ["Psicólogos especializados", "✓ 2 sessões/mês"],
        ["Campanhas de avaliação NR-1", "✓ Incluído"],
        ["Relatórios e documentação", "✓ Incluído"],
        ["Trilha de evidências", "✓ Incluído"],
        ["Suporte técnico", "✓ Incluído"]
    ]
    
    incluso_table = Table(incluso_data, colWidths=[11*cm, 4*cm])
    incluso_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), TEAL_PRIMARY),
        ('TEXTCOLOR', (0, 0), (-1, 0), WHITE),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('ALIGN', (0, 0), (0, -1), 'LEFT'),
        ('ALIGN', (1, 0), (1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, SLATE_LIGHT),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor("#F8FAFC")),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor("#F8FAFC"), WHITE]),
    ]))
    story.append(incluso_table)
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph(
        "<b>PERÍODO DE TESTE GRATUITO: 14 DIAS</b>",
        styles['Highlight']
    ))
    
    story.append(Paragraph(
        "Experimente a plataforma completa por 14 dias, sem compromisso. "
        "Não é necessário cartão de crédito para começar.",
        styles['BodyTextCustom']
    ))
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph(
        "<b>Acesse agora e comece seu período de teste gratuito!</b>",
        styles['Highlight']
    ))
    
    story.append(Paragraph(
        "www.nr1social.com.br",
        ParagraphStyle(
            name='URL',
            parent=styles['Highlight'],
            fontSize=14,
            textColor=TEAL_PRIMARY
        )
    ))
    
    story.append(Spacer(1, 0.8*cm))
    
    story.append(Paragraph(
        "NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1<br/>"
        "Cuide dos seus colaboradores. Proteja sua empresa.",
        styles['FooterCustom']
    ))
    
    doc.build(story)
    print(f"PDF criado: {output_path}")

def create_pdf_parceiros(output_path):
    """
    PDF 2: Proposta de Parceria para Empresas Parceiras
    Conteúdo otimizado para evitar páginas com apenas uma linha
    """
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=1.5*cm,
        leftMargin=1.5*cm,
        topMargin=1.5*cm,
        bottomMargin=1.5*cm
    )
    
    styles = get_styles()
    story = []
    
    # ==================== PÁGINA 1 - CAPA ====================
    story.append(Paragraph("PROGRAMA DE PARCEIROS", styles['TitleMain']))
    story.append(Paragraph("NR-1 SOCIAL", styles['Subtitle']))
    
    img = download_image(IMAGES["parceria_negocios"], max_width=15*cm, max_height=6.5*cm)
    if img:
        img.hAlign = 'CENTER'
        story.append(img)
    
    story.append(Spacer(1, 0.3*cm))
    
    story.append(Paragraph("<b>Indique. Acompanhe. Ganhe.</b>", styles['Highlight']))
    
    story.append(Paragraph(
        "Torne-se um parceiro NR-1 SOCIAL e ofereça aos seus clientes uma solução completa de "
        "<b>telemedicina empresarial + conformidade NR-1</b>. Você receberá <b>comissão recorrente mensal</b> "
        "por cada cliente ativo indicado.",
        styles['BodyTextCustom']
    ))
    
    highlights_data = [
        ["25%", "de comissão mensal recorrente"],
        ["R$ 7,47", "por colaborador/mês para você"],
        ["Dia 10", "pagamento garantido via PIX"]
    ]
    
    highlights_table = Table(highlights_data, colWidths=[4*cm, 11*cm])
    highlights_table.setStyle(TableStyle([
        ('TEXTCOLOR', (0, 0), (0, -1), TEAL_PRIMARY),
        ('TEXTCOLOR', (1, 0), (1, -1), SLATE_DARK),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (1, 0), (1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (0, -1), 22),
        ('FONTSIZE', (1, 0), (1, -1), 11),
        ('ALIGN', (0, 0), (0, -1), 'RIGHT'),
        ('ALIGN', (1, 0), (1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('LEFTPADDING', (1, 0), (1, -1), 15),
    ]))
    story.append(highlights_table)
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 2 - OPORTUNIDADE + GANHOS ====================
    story.append(Paragraph("Uma Oportunidade Real", styles['SectionTitle']))
    story.append(Paragraph("Por que se tornar um Parceiro NR-1 SOCIAL?", styles['Subtitle']))
    
    story.append(Paragraph(
        "A <b>NR-1</b> exige que todas as empresas identifiquem e gerenciem riscos psicossociais. "
        "Isso representa um <b>mercado de milhões de empresas</b> que precisam se adequar.",
        styles['BodyTextCustom']
    ))
    
    story.append(Paragraph("<b>Como parceiro, você:</b>", styles['BodyTextCustom']))
    
    parceiro_benefits = [
        "• <b>Agrega valor ao seu portfólio</b> - ofereça uma solução completa",
        "• <b>Gera receita recorrente</b> - 25% de comissão mensal",
        "• <b>Acompanha os resultados</b> - dashboard com métricas em tempo real",
        "• <b>Identifica oportunidades</b> - ofereça seus serviços com base nos dados",
        "• <b>Fortalece relacionamentos</b> - seja o consultor de confiança"
    ]
    
    for benefit in parceiro_benefits:
        story.append(Paragraph(benefit, styles['BulletText']))
    
    story.append(Spacer(1, 0.4*cm))
    story.append(Paragraph("Simulação de Ganhos Mensais", styles['SectionTitle']))
    
    ganhos_data = [
        ["Clientes", "Colaboradores", "Seu Ganho/Mês"],
        ["5 empresas", "50 colab.", "R$ 373,75"],
        ["10 empresas", "100 colab.", "R$ 747,50"],
        ["20 empresas", "200 colab.", "R$ 1.495,00"],
        ["50 empresas", "500 colab.", "R$ 3.737,50"]
    ]
    
    ganhos_table = Table(ganhos_data, colWidths=[5*cm, 5*cm, 5*cm])
    ganhos_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), TEAL_PRIMARY),
        ('TEXTCOLOR', (0, 0), (-1, 0), WHITE),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, SLATE_LIGHT),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (2, 1), (2, -1), colors.HexColor("#D1FAE5")),
        ('TEXTCOLOR', (2, 1), (2, -1), TEAL_DARK),
        ('FONTNAME', (2, 1), (2, -1), 'Helvetica-Bold'),
    ]))
    story.append(ganhos_table)
    
    story.append(Spacer(1, 0.2*cm))
    story.append(Paragraph(
        "* Cálculo: R$ 29,90 x colaboradores x 25% = seu ganho mensal",
        styles['FooterCustom']
    ))
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 3 - COMO FUNCIONA + BENEFÍCIOS CLIENTE ====================
    story.append(Paragraph("Como Funciona", styles['SectionTitle']))
    story.append(Paragraph("Processo simples e transparente", styles['Subtitle']))
    
    story.append(Paragraph("<b>1. Cadastre-se como Parceiro</b>", styles['BodyTextCustom']))
    story.append(Paragraph(
        "Acesse nosso portal e faça seu cadastro. Em até 48h seu acesso será liberado.",
        styles['BulletText']
    ))
    
    story.append(Paragraph("<b>2. Indique seus Clientes</b>", styles['BodyTextCustom']))
    story.append(Paragraph(
        "No painel, cadastre as empresas e envie o link exclusivo por email ou WhatsApp.",
        styles['BulletText']
    ))
    
    story.append(Paragraph("<b>3. Acompanhe as Conversões</b>", styles['BodyTextCustom']))
    story.append(Paragraph(
        "Todas as empresas que se cadastrarem pelo seu link aparecem no seu painel.",
        styles['BulletText']
    ))
    
    story.append(Paragraph("<b>4. Monitore os Resultados</b>", styles['BodyTextCustom']))
    story.append(Paragraph(
        "Acompanhe as campanhas de avaliação e identifique oportunidades.",
        styles['BulletText']
    ))
    
    story.append(Paragraph("<b>5. Receba suas Comissões</b>", styles['BodyTextCustom']))
    story.append(Paragraph(
        "Todo dia 10, o valor das comissões é depositado via PIX na sua conta.",
        styles['BulletText']
    ))
    
    story.append(Spacer(1, 0.4*cm))
    story.append(Paragraph("O que Você Oferece ao Seu Cliente", styles['SectionTitle']))
    
    cliente_benefits = [
        "• <b>Telemedicina 24h</b> - consultas ilimitadas com clínicos e pediatras",
        "• <b>Psicólogos especializados</b> - 2 sessões mensais incluídas",
        "• <b>Conformidade NR-1</b> - campanhas automatizadas de avaliação",
        "• <b>Documentação completa</b> - evidências prontas para fiscalização",
        "• <b>14 dias grátis</b> - período de teste sem compromisso"
    ]
    
    for benefit in cliente_benefits:
        story.append(Paragraph(benefit, styles['BulletText']))
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 4 - SEGMENTOS + CTA ====================
    story.append(Paragraph("Comece Agora", styles['SectionTitle']))
    story.append(Paragraph("Torne-se um Parceiro NR-1 SOCIAL", styles['Subtitle']))
    
    story.append(Paragraph("<b>Segmentos elegíveis:</b>", styles['BodyTextCustom']))
    
    segmentos = [
        "• Consultoria de SST",
        "• Consultoria de RH", 
        "• Treinamento Corporativo",
        "• Seguros Empresariais",
        "• Medicina Ocupacional",
        "• Contabilidade",
        "• Engenheiros de Segurança do Trabalho",
        "• Profissionais Autônomos de Consultoria"
    ]
    
    for seg in segmentos:
        story.append(Paragraph(seg, styles['BulletText']))
    
    story.append(Spacer(1, 0.4*cm))
    
    resumo_data = [
        ["BENEFÍCIOS DO PROGRAMA", ""],
        ["Comissão", "25% recorrente mensal"],
        ["Pagamento", "Todo dia 10 via PIX"],
        ["Dashboard", "Acompanhe indicações e resultados"],
        ["Suporte", "Equipe dedicada a parceiros"],
        ["Material", "Apresentações prontas para envio"]
    ]
    
    resumo_table = Table(resumo_data, colWidths=[6*cm, 9*cm])
    resumo_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), TEAL_PRIMARY),
        ('TEXTCOLOR', (0, 0), (-1, 0), WHITE),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (1, 1), (1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, SLATE_LIGHT),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('SPAN', (0, 0), (1, 0)),
        ('ALIGN', (0, 0), (1, 0), 'CENTER'),
    ]))
    story.append(resumo_table)
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph(
        "<b>Cadastre-se agora e comece a ganhar!</b>",
        styles['Highlight']
    ))
    
    story.append(Paragraph(
        "www.nr1social.com.br/empresas-parceiras",
        ParagraphStyle(
            name='URL2',
            parent=styles['Highlight'],
            fontSize=14,
            textColor=TEAL_PRIMARY
        )
    ))
    
    story.append(Spacer(1, 0.8*cm))
    
    story.append(Paragraph(
        "NR-1 SOCIAL - Programa de Parceiros<br/>"
        "Indique. Acompanhe. Ganhe.",
        styles['FooterCustom']
    ))
    
    doc.build(story)
    print(f"PDF criado: {output_path}")

if __name__ == "__main__":
    os.makedirs("/app/backend/static/pdfs", exist_ok=True)
    
    create_pdf_empresas_indicadas("/app/backend/static/pdfs/nr1_social_apresentacao.pdf")
    create_pdf_parceiros("/app/backend/static/pdfs/nr1_social_programa_parceiros.pdf")
    
    print("\n✅ PDFs gerados com sucesso!")
