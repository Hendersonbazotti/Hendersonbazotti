"""
Gerador de PDFs para NR-1 SOCIAL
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
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, Table, TableStyle, PageBreak, ListFlowable, ListItem
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from reportlab.pdfgen import canvas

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
        
        # Scale image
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
        fontSize=28,
        textColor=TEAL_DARK,
        alignment=TA_CENTER,
        spaceAfter=20,
        fontName='Helvetica-Bold'
    ))
    
    styles.add(ParagraphStyle(
        name='Subtitle',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=SLATE_DARK,
        alignment=TA_CENTER,
        spaceAfter=30,
        fontName='Helvetica'
    ))
    
    styles.add(ParagraphStyle(
        name='SectionTitle',
        parent=styles['Heading2'],
        fontSize=18,
        textColor=TEAL_PRIMARY,
        spaceBefore=20,
        spaceAfter=10,
        fontName='Helvetica-Bold'
    ))
    
    styles.add(ParagraphStyle(
        name='BodyTextCustom',
        parent=styles['Normal'],
        fontSize=11,
        textColor=SLATE_DARK,
        alignment=TA_JUSTIFY,
        spaceAfter=10,
        leading=16,
        fontName='Helvetica'
    ))
    
    styles.add(ParagraphStyle(
        name='BulletText',
        parent=styles['Normal'],
        fontSize=11,
        textColor=SLATE_DARK,
        leftIndent=20,
        spaceAfter=6,
        leading=14,
        fontName='Helvetica'
    ))
    
    styles.add(ParagraphStyle(
        name='Highlight',
        parent=styles['Normal'],
        fontSize=12,
        textColor=TEAL_DARK,
        alignment=TA_CENTER,
        spaceBefore=15,
        spaceAfter=15,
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
    4 páginas com foco em benefícios da plataforma
    """
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=2*cm,
        leftMargin=2*cm,
        topMargin=2*cm,
        bottomMargin=2*cm
    )
    
    styles = get_styles()
    story = []
    
    # ==================== PÁGINA 1 - CAPA ====================
    story.append(Spacer(1, 1*cm))
    
    # Logo/Título
    story.append(Paragraph("NR-1 SOCIAL", styles['TitleMain']))
    story.append(Paragraph("Telemedicina Empresarial + Conformidade NR-1", styles['Subtitle']))
    
    # Imagem Hero
    img = download_image(IMAGES["hero_telemedicina"], max_width=16*cm, max_height=8*cm)
    if img:
        img.hAlign = 'CENTER'
        story.append(img)
    
    story.append(Spacer(1, 1*cm))
    
    story.append(Paragraph(
        "<b>Cuide dos seus colaboradores.</b><br/><b>Proteja sua empresa.</b>",
        styles['Highlight']
    ))
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph(
        "Uma única plataforma que oferece <b>telemedicina 24 horas</b>, <b>campanhas de avaliação psicossocial</b> "
        "e <b>documentação completa para conformidade com a NR-1</b>. Tudo isso com um investimento "
        "acessível e sem burocracia.",
        styles['BodyTextCustom']
    ))
    
    story.append(Spacer(1, 1*cm))
    
    # Benefícios principais em tabela
    benefits_data = [
        ["✓ Telemedicina 24h", "✓ Conformidade NR-1"],
        ["✓ Psicólogos especializados", "✓ Documentação jurídica"],
        ["✓ Sem limite de consultas", "✓ Relatórios automáticos"]
    ]
    
    benefits_table = Table(benefits_data, colWidths=[8*cm, 8*cm])
    benefits_table.setStyle(TableStyle([
        ('TEXTCOLOR', (0, 0), (-1, -1), TEAL_DARK),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 12),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
    ]))
    story.append(benefits_table)
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 2 - TELEMEDICINA ====================
    story.append(Paragraph("Telemedicina 24 Horas", styles['SectionTitle']))
    story.append(Paragraph("Atendimento médico ilimitado para seus colaboradores e dependentes", styles['Subtitle']))
    
    story.append(Paragraph(
        "Ofereça aos seus colaboradores acesso a médicos <b>clínicos gerais e pediatras 24 horas por dia, "
        "7 dias por semana</b>, sem necessidade de agendamento prévio. Um benefício de saúde real que "
        "demonstra o cuidado da empresa com sua equipe.",
        styles['BodyTextCustom']
    ))
    
    story.append(Spacer(1, 0.5*cm))
    
    # Benefícios da telemedicina
    story.append(Paragraph("<b>O que está incluído:</b>", styles['BodyTextCustom']))
    
    tele_benefits = [
        "• <b>Consultas ilimitadas</b> com clínicos gerais e pediatras",
        "• <b>Atendimento 24/7</b> - incluindo feriados e finais de semana",
        "• <b>Sem agendamento</b> - acesso imediato quando precisar",
        "• <b>Prescrição digital</b> - receitas e atestados eletrônicos",
        "• <b>Cobertura familiar</b> - extensível aos dependentes",
        "• <b>Atendimento humanizado</b> - médicos brasileiros qualificados"
    ]
    
    for benefit in tele_benefits:
        story.append(Paragraph(benefit, styles['BulletText']))
    
    story.append(Spacer(1, 0.5*cm))
    
    # Destaque psicólogos
    story.append(Paragraph("Suporte Psicológico Especializado", styles['SectionTitle']))
    
    story.append(Paragraph(
        "Além da telemedicina, a plataforma oferece <b>psicólogos especializados em saúde ocupacional</b> "
        "para atender principalmente colaboradores em setores de risco. O serviço inclui:",
        styles['BodyTextCustom']
    ))
    
    psico_benefits = [
        "• <b>2 sessões mensais</b> de teleconsulta por colaborador (incluídas no plano)",
        "• Análise e identificação de <b>fatores de risco psicossocial</b>",
        "• Elaboração de <b>plano de ação individualizado</b>",
        "• Acompanhamento contínuo e preventivo",
        "• Relatórios para gestão de RH"
    ]
    
    for benefit in psico_benefits:
        story.append(Paragraph(benefit, styles['BulletText']))
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph(
        "<b>Resultado:</b> Colaboradores mais saudáveis, menos afastamentos e maior produtividade.",
        styles['Highlight']
    ))
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 3 - CONFORMIDADE NR-1 ====================
    story.append(Paragraph("Conformidade com a NR-1", styles['SectionTitle']))
    story.append(Paragraph("Campanhas de avaliação psicossocial automatizadas", styles['Subtitle']))
    
    img2 = download_image(IMAGES["campanhas_risco"], max_width=14*cm, max_height=6*cm)
    if img2:
        img2.hAlign = 'CENTER'
        story.append(img2)
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph(
        "A Norma Regulamentadora NR-1 exige que as empresas identifiquem e gerenciem riscos psicossociais "
        "no ambiente de trabalho. Com a <b>NR-1 SOCIAL</b>, esse processo é <b>automatizado e documentado</b>:",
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
    
    story.append(Spacer(1, 0.5*cm))
    
    # Documentação Jurídica
    story.append(Paragraph("Proteção Jurídica Completa", styles['SectionTitle']))
    
    img3 = download_image(IMAGES["documentacao_juridica"], max_width=12*cm, max_height=5*cm)
    if img3:
        img3.hAlign = 'CENTER'
        story.append(img3)
    
    story.append(Spacer(1, 0.3*cm))
    
    story.append(Paragraph(
        "Toda documentação gerada pela plataforma serve como <b>evidência documentada</b> para:",
        styles['BodyTextCustom']
    ))
    
    juridico = [
        "• <b>Fiscalizações do Ministério do Trabalho</b> - comprove conformidade",
        "• <b>Ações trabalhistas</b> - demonstre diligência e cuidado",
        "• <b>Auditorias internas e externas</b> - registros organizados",
        "• <b>Certificações</b> - ISO, GPTW e outras"
    ]
    
    for item in juridico:
        story.append(Paragraph(item, styles['BulletText']))
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 4 - INVESTIMENTO ====================
    story.append(Paragraph("Investimento Acessível", styles['SectionTitle']))
    story.append(Paragraph("Tudo incluído em um único plano", styles['Subtitle']))
    
    story.append(Paragraph(
        "Por apenas <b>R$ 29,90 por colaborador/mês</b>, sua empresa tem acesso a todos os benefícios:",
        styles['BodyTextCustom']
    ))
    
    story.append(Spacer(1, 0.5*cm))
    
    # Tabela de inclusões
    incluso_data = [
        ["INCLUÍDO NO PLANO", ""],
        ["Telemedicina 24h (clínicos e pediatras)", "✓ Ilimitado"],
        ["Psicólogos especializados", "✓ 2 sessões/mês"],
        ["Campanhas de avaliação NR-1", "✓ Incluído"],
        ["Relatórios e documentação", "✓ Incluído"],
        ["Trilha de evidências", "✓ Incluído"],
        ["Suporte técnico", "✓ Incluído"],
        ["Plataforma completa", "✓ Incluído"]
    ]
    
    incluso_table = Table(incluso_data, colWidths=[11*cm, 4*cm])
    incluso_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), TEAL_PRIMARY),
        ('TEXTCOLOR', (0, 0), (-1, 0), WHITE),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('ALIGN', (0, 0), (0, -1), 'LEFT'),
        ('ALIGN', (1, 0), (1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, SLATE_LIGHT),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor("#F8FAFC")),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor("#F8FAFC"), WHITE]),
    ]))
    story.append(incluso_table)
    
    story.append(Spacer(1, 1*cm))
    
    story.append(Paragraph(
        "<b>PERÍODO DE TESTE GRATUITO: 14 DIAS</b>",
        styles['Highlight']
    ))
    
    story.append(Paragraph(
        "Experimente a plataforma completa por 14 dias, sem compromisso. "
        "Cancele a qualquer momento se não ficar satisfeito.",
        styles['BodyTextCustom']
    ))
    
    story.append(Spacer(1, 1*cm))
    
    # CTA
    story.append(Paragraph(
        "Acesse agora e comece seu período de teste gratuito!",
        styles['Highlight']
    ))
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph(
        "www.nr1social.com.br",
        ParagraphStyle(
            name='URL',
            parent=styles['Highlight'],
            fontSize=14,
            textColor=TEAL_PRIMARY
        )
    ))
    
    story.append(Spacer(1, 2*cm))
    
    story.append(Paragraph(
        "NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1<br/>"
        "Cuide dos seus colaboradores. Proteja sua empresa.",
        styles['FooterCustom']
    ))
    
    # Build PDF
    doc.build(story)
    print(f"PDF criado: {output_path}")

def create_pdf_parceiros(output_path):
    """
    PDF 2: Proposta de Parceria para Empresas Parceiras
    4 páginas com foco em oportunidade de negócio
    """
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=2*cm,
        leftMargin=2*cm,
        topMargin=2*cm,
        bottomMargin=2*cm
    )
    
    styles = get_styles()
    story = []
    
    # ==================== PÁGINA 1 - CAPA ====================
    story.append(Spacer(1, 1*cm))
    
    story.append(Paragraph("PROGRAMA DE PARCEIROS", styles['TitleMain']))
    story.append(Paragraph("NR-1 SOCIAL", styles['Subtitle']))
    
    img = download_image(IMAGES["parceria_negocios"], max_width=16*cm, max_height=8*cm)
    if img:
        img.hAlign = 'CENTER'
        story.append(img)
    
    story.append(Spacer(1, 1*cm))
    
    story.append(Paragraph(
        "<b>Indique. Acompanhe. Ganhe.</b>",
        styles['Highlight']
    ))
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph(
        "Torne-se um parceiro NR-1 SOCIAL e ofereça aos seus clientes uma solução completa de "
        "<b>telemedicina empresarial + conformidade NR-1</b>. Além de agregar valor ao seu portfólio, "
        "você receberá <b>comissão recorrente mensal</b> por cada cliente ativo indicado.",
        styles['BodyTextCustom']
    ))
    
    story.append(Spacer(1, 1*cm))
    
    # Destaques
    highlights_data = [
        ["25%", "de comissão mensal"],
        ["R$ 7,47", "por colaborador/mês"],
        ["Recorrente", "enquanto o cliente estiver ativo"]
    ]
    
    highlights_table = Table(highlights_data, colWidths=[5*cm, 10*cm])
    highlights_table.setStyle(TableStyle([
        ('TEXTCOLOR', (0, 0), (0, -1), TEAL_PRIMARY),
        ('TEXTCOLOR', (1, 0), (1, -1), SLATE_DARK),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (1, 0), (1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (0, -1), 24),
        ('FONTSIZE', (1, 0), (1, -1), 12),
        ('ALIGN', (0, 0), (0, -1), 'RIGHT'),
        ('ALIGN', (1, 0), (1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 15),
        ('LEFTPADDING', (1, 0), (1, -1), 15),
    ]))
    story.append(highlights_table)
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 2 - OPORTUNIDADE ====================
    story.append(Paragraph("Uma Oportunidade Real", styles['SectionTitle']))
    story.append(Paragraph("Por que se tornar um Parceiro NR-1 SOCIAL?", styles['Subtitle']))
    
    story.append(Paragraph(
        "A <b>NR-1</b> exige que todas as empresas brasileiras identifiquem e gerenciem riscos psicossociais "
        "no ambiente de trabalho. Isso representa um <b>mercado de milhões de empresas</b> que precisam se adequar.",
        styles['BodyTextCustom']
    ))
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph("<b>Como parceiro, você:</b>", styles['BodyTextCustom']))
    
    parceiro_benefits = [
        "• <b>Agrega valor ao seu portfólio</b> - ofereça uma solução completa aos seus clientes",
        "• <b>Gera receita recorrente</b> - 25% de comissão mensal por cliente ativo",
        "• <b>Acompanha os resultados</b> - acesso ao dashboard com métricas das campanhas",
        "• <b>Identifica oportunidades</b> - com base nos resultados, ofereça seus serviços",
        "• <b>Fortalece relacionamentos</b> - seja o consultor de confiança do seu cliente"
    ]
    
    for benefit in parceiro_benefits:
        story.append(Paragraph(benefit, styles['BulletText']))
    
    story.append(Spacer(1, 1*cm))
    
    # Simulação de ganhos
    story.append(Paragraph("Simulação de Ganhos", styles['SectionTitle']))
    
    ganhos_data = [
        ["Clientes Indicados", "Colaboradores (média)", "Seu Ganho Mensal"],
        ["5 empresas", "50 colaboradores", "R$ 373,75"],
        ["10 empresas", "100 colaboradores", "R$ 747,50"],
        ["20 empresas", "200 colaboradores", "R$ 1.495,00"],
        ["50 empresas", "500 colaboradores", "R$ 3.737,50"]
    ]
    
    ganhos_table = Table(ganhos_data, colWidths=[5*cm, 5.5*cm, 4.5*cm])
    ganhos_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), TEAL_PRIMARY),
        ('TEXTCOLOR', (0, 0), (-1, 0), WHITE),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, SLATE_LIGHT),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 10),
        ('BACKGROUND', (2, 1), (2, -1), colors.HexColor("#D1FAE5")),
        ('TEXTCOLOR', (2, 1), (2, -1), TEAL_DARK),
        ('FONTNAME', (2, 1), (2, -1), 'Helvetica-Bold'),
    ]))
    story.append(ganhos_table)
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph(
        "* Cálculo: R$ 29,90 x colaboradores x 25% = seu ganho mensal",
        styles['FooterCustom']
    ))
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 3 - COMO FUNCIONA ====================
    story.append(Paragraph("Como Funciona", styles['SectionTitle']))
    story.append(Paragraph("Processo simples e transparente", styles['Subtitle']))
    
    story.append(Paragraph("<b>1. Cadastre-se como Parceiro</b>", styles['BodyTextCustom']))
    story.append(Paragraph(
        "Acesse nosso portal e faça seu cadastro. Em até 48h seu acesso será liberado "
        "e você receberá suas credenciais para o painel de parceiros.",
        styles['BulletText']
    ))
    
    story.append(Spacer(1, 0.3*cm))
    
    story.append(Paragraph("<b>2. Indique seus Clientes</b>", styles['BodyTextCustom']))
    story.append(Paragraph(
        "No painel de parceiros, cadastre as empresas que deseja indicar. Um link exclusivo "
        "será gerado e você poderá enviar por email ou WhatsApp junto com nossa apresentação.",
        styles['BulletText']
    ))
    
    story.append(Spacer(1, 0.3*cm))
    
    story.append(Paragraph("<b>3. Acompanhe as Conversões</b>", styles['BodyTextCustom']))
    story.append(Paragraph(
        "Todas as empresas que se cadastrarem através do seu link aparecerão no seu painel. "
        "Acompanhe o status de cada indicação em tempo real.",
        styles['BulletText']
    ))
    
    story.append(Spacer(1, 0.3*cm))
    
    story.append(Paragraph("<b>4. Monitore os Resultados</b>", styles['BodyTextCustom']))
    story.append(Paragraph(
        "Com autorização do cliente, você pode acompanhar os resultados das campanhas de "
        "avaliação psicossocial e identificar oportunidades para oferecer seus serviços.",
        styles['BulletText']
    ))
    
    story.append(Spacer(1, 0.3*cm))
    
    story.append(Paragraph("<b>5. Receba suas Comissões</b>", styles['BodyTextCustom']))
    story.append(Paragraph(
        "Todo dia 10, o valor das comissões referente aos pagamentos já efetivados pelos clientes "
        "indicados é depositado na sua conta via PIX.",
        styles['BulletText']
    ))
    
    story.append(Spacer(1, 1*cm))
    
    # O que você oferece ao cliente
    story.append(Paragraph("O que Você Oferece ao Seu Cliente", styles['SectionTitle']))
    
    cliente_benefits = [
        "• <b>Telemedicina 24h</b> - consultas ilimitadas com clínicos e pediatras",
        "• <b>Psicólogos especializados</b> - 2 sessões mensais incluídas",
        "• <b>Conformidade NR-1</b> - campanhas automatizadas de avaliação",
        "• <b>Documentação completa</b> - evidências para fiscalização",
        "• <b>Proteção jurídica</b> - respaldo em ações trabalhistas",
        "• <b>14 dias grátis</b> - período de teste sem compromisso"
    ]
    
    for benefit in cliente_benefits:
        story.append(Paragraph(benefit, styles['BulletText']))
    
    story.append(PageBreak())
    
    # ==================== PÁGINA 4 - CTA ====================
    story.append(Paragraph("Comece Agora", styles['SectionTitle']))
    story.append(Paragraph("Torne-se um Parceiro NR-1 SOCIAL", styles['Subtitle']))
    
    story.append(Spacer(1, 0.5*cm))
    
    # Quem pode ser parceiro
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
    
    story.append(Spacer(1, 1*cm))
    
    # Resumo benefícios
    resumo_data = [
        ["BENEFÍCIOS DO PROGRAMA DE PARCEIROS", ""],
        ["Comissão", "25% recorrente mensal"],
        ["Pagamento", "Todo dia 10 via PIX"],
        ["Dashboard", "Acompanhe indicações e resultados"],
        ["Suporte", "Equipe dedicada a parceiros"],
        ["Material", "Apresentações e conteúdos prontos"],
        ["Treinamento", "Capacitação sobre a plataforma"]
    ]
    
    resumo_table = Table(resumo_data, colWidths=[7*cm, 8*cm])
    resumo_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), TEAL_PRIMARY),
        ('TEXTCOLOR', (0, 0), (-1, 0), WHITE),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (1, 1), (1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, SLATE_LIGHT),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 10),
        ('SPAN', (0, 0), (1, 0)),
        ('ALIGN', (0, 0), (1, 0), 'CENTER'),
    ]))
    story.append(resumo_table)
    
    story.append(Spacer(1, 1.5*cm))
    
    story.append(Paragraph(
        "<b>Cadastre-se agora e comece a ganhar!</b>",
        styles['Highlight']
    ))
    
    story.append(Spacer(1, 0.5*cm))
    
    story.append(Paragraph(
        "www.nr1social.com.br/empresas-parceiras",
        ParagraphStyle(
            name='URL',
            parent=styles['Highlight'],
            fontSize=14,
            textColor=TEAL_PRIMARY
        )
    ))
    
    story.append(Spacer(1, 2*cm))
    
    story.append(Paragraph(
        "NR-1 SOCIAL - Programa de Parceiros<br/>"
        "Indique. Acompanhe. Ganhe.",
        styles['FooterCustom']
    ))
    
    # Build PDF
    doc.build(story)
    print(f"PDF criado: {output_path}")

if __name__ == "__main__":
    # Criar diretório para PDFs
    os.makedirs("/app/backend/static/pdfs", exist_ok=True)
    
    # Gerar PDFs
    create_pdf_empresas_indicadas("/app/backend/static/pdfs/nr1_social_apresentacao.pdf")
    create_pdf_parceiros("/app/backend/static/pdfs/nr1_social_programa_parceiros.pdf")
    
    print("\n✅ PDFs gerados com sucesso!")
    print("- /app/backend/static/pdfs/nr1_social_apresentacao.pdf")
    print("- /app/backend/static/pdfs/nr1_social_programa_parceiros.pdf")
