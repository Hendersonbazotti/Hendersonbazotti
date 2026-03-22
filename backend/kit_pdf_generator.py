"""
Kit PDF Generator - CONTABILIDADE OFICIAL NR-1
Gera PDFs profissionais para kits de marketing
"""

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, cm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, Image, ListFlowable, ListItem, HRFlowable
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY, TA_RIGHT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from io import BytesIO
import os
from datetime import datetime

# Cores corporativas
AZUL_PRIMARIO = colors.HexColor('#1e40af')
AZUL_ESCURO = colors.HexColor('#1e3a5f')
VERDE = colors.HexColor('#10b981')
LARANJA = colors.HexColor('#f59e0b')
CINZA = colors.HexColor('#64748b')
CINZA_CLARO = colors.HexColor('#f1f5f9')
BRANCO = colors.white

# Configurações
DOMINIO = "https://nr1psicossocial.com.br"
NOME_PRODUTO = "CONTABILIDADE OFICIAL NR-1"
SUPORTE_EMAIL = "contato@nr1psicossocial.com.br"
WHATSAPP_SUPORTE = "(11) 99999-9999"

def get_styles():
    """Retorna estilos personalizados para o PDF"""
    styles = getSampleStyleSheet()
    
    styles.add(ParagraphStyle(
        name='TituloCapa',
        fontName='Helvetica-Bold',
        fontSize=28,
        textColor=BRANCO,
        alignment=TA_CENTER,
        spaceAfter=20
    ))
    
    styles.add(ParagraphStyle(
        name='SubtituloCapa',
        fontName='Helvetica',
        fontSize=14,
        textColor=BRANCO,
        alignment=TA_CENTER,
        spaceAfter=30
    ))
    
    styles.add(ParagraphStyle(
        name='TituloPagina',
        fontName='Helvetica-Bold',
        fontSize=20,
        textColor=AZUL_PRIMARIO,
        alignment=TA_LEFT,
        spaceAfter=15,
        spaceBefore=10
    ))
    
    styles.add(ParagraphStyle(
        name='Subtitulo',
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=AZUL_ESCURO,
        alignment=TA_LEFT,
        spaceAfter=10,
        spaceBefore=15
    ))
    
    styles.add(ParagraphStyle(
        name='CorpoTexto',
        fontName='Helvetica',
        fontSize=11,
        textColor=colors.black,
        alignment=TA_JUSTIFY,
        spaceAfter=8,
        leading=14
    ))
    
    styles.add(ParagraphStyle(
        name='Destaque',
        fontName='Helvetica-Bold',
        fontSize=11,
        textColor=AZUL_PRIMARIO,
        alignment=TA_LEFT,
        spaceAfter=8
    ))
    
    styles.add(ParagraphStyle(
        name='CheckItem',
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.black,
        alignment=TA_LEFT,
        leftIndent=20,
        spaceAfter=5
    ))
    
    styles.add(ParagraphStyle(
        name='Rodape',
        fontName='Helvetica',
        fontSize=8,
        textColor=CINZA,
        alignment=TA_CENTER
    ))
    
    styles.add(ParagraphStyle(
        name='CTA',
        fontName='Helvetica-Bold',
        fontSize=12,
        textColor=VERDE,
        alignment=TA_CENTER,
        spaceAfter=10
    ))
    
    return styles


def criar_capa(elements, styles, titulo, subtitulo, cta_demo):
    """Cria página de capa do kit"""
    # Espaço para logo/header
    elements.append(Spacer(1, 2*inch))
    
    # Título principal
    elements.append(Paragraph(titulo, styles['TituloCapa']))
    elements.append(Spacer(1, 0.3*inch))
    
    # Subtítulo
    elements.append(Paragraph(subtitulo, styles['SubtituloCapa']))
    elements.append(Spacer(1, 0.5*inch))
    
    # CTA
    cta_style = ParagraphStyle(
        'CTACapa',
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=VERDE,
        alignment=TA_CENTER,
        backColor=colors.HexColor('#ecfdf5'),
        borderPadding=10
    )
    elements.append(Paragraph(f"Ver demonstração: {cta_demo}", cta_style))
    
    elements.append(PageBreak())


def criar_rodape(canvas, doc):
    """Desenha rodapé em todas as páginas"""
    canvas.saveState()
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(CINZA)
    
    # Linha separadora
    canvas.setStrokeColor(CINZA_CLARO)
    canvas.line(50, 50, A4[0] - 50, 50)
    
    # Texto do rodapé
    footer_text = f"{NOME_PRODUTO} | {SUPORTE_EMAIL} | {WHATSAPP_SUPORTE}"
    canvas.drawCentredString(A4[0]/2, 35, footer_text)
    
    # Número da página
    canvas.drawRightString(A4[0] - 50, 35, f"Página {doc.page}")
    
    canvas.restoreState()


def criar_tabela_precos():
    """Cria tabela de preços por faixa"""
    data = [
        ['Faixa de Colaboradores', 'Valor por Colaborador/Mês'],
        ['1 a 50', 'R$ 8,90'],
        ['51 a 100', 'R$ 7,90'],
        ['101 a 300', 'R$ 6,90'],
        ['301 a 1000', 'R$ 5,90'],
        ['Acima de 1000', 'Sob consulta'],
    ]
    
    table = Table(data, colWidths=[3*inch, 2.5*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), AZUL_PRIMARIO),
        ('TEXTCOLOR', (0, 0), (-1, 0), BRANCO),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 11),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), CINZA_CLARO),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.black),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
        ('GRID', (0, 0), (-1, -1), 1, colors.white),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [BRANCO, CINZA_CLARO]),
        ('TOPPADDING', (0, 1), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 1), (-1, -1), 8),
    ]))
    
    return table


def gerar_kit_contabilidade():
    """Gera PDF do Kit Contabilidade (10-12 páginas)"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=50,
        leftMargin=50,
        topMargin=50,
        bottomMargin=70
    )
    
    styles = get_styles()
    elements = []
    
    # === CAPA ===
    criar_capa(
        elements, styles,
        "KIT PARCEIRA CONTÁBIL",
        "NR-1 Psicossocial 2026 — Uma forma ética e recorrente de ajudar empresas a se adequar e ainda gerar receita.",
        f"{DOMINIO}/demo"
    )
    
    # === PÁGINA 1: O QUE ESTÁ ACONTECENDO ===
    elements.append(Paragraph("1. O que está acontecendo (contexto)", styles['TituloPagina']))
    elements.append(Paragraph(
        "A <b>NR-1</b> exige gestão de riscos ocupacionais e evidências. Em <b>2026</b>, os riscos psicossociais "
        "passam a ser parte crítica do processo.",
        styles['CorpoTexto']
    ))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph("Empresas vão precisar:", styles['Subtitulo']))
    
    items = [
        "Aplicar instrumento de avaliação validado",
        "Consolidar resultados por setor/cargo",
        "Gerar relatório com matriz de risco",
        "Produzir evidências para o PGR (Programa de Gerenciamento de Riscos)"
    ]
    for item in items:
        elements.append(Paragraph(f"✓ {item}", styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 2: A SOLUÇÃO ===
    elements.append(Paragraph("2. A Solução — O que entregamos", styles['TituloPagina']))
    elements.append(Paragraph("Plataforma digital completa para:", styles['CorpoTexto']))
    
    solucoes = [
        "✓ Campanha por link/QR/WhatsApp",
        "✓ Segmentação por setor/cargo/unidade",
        "✓ Dashboard em tempo real",
        "✓ Matriz de risco por setor/cargo",
        "✓ Relatório final em PDF (anexo PGR)",
        "✓ Pacote de evidências (trilha + logs + versões)"
    ]
    for s in solucoes:
        elements.append(Paragraph(s, styles['CheckItem']))
    
    elements.append(Spacer(1, 0.3*inch))
    elements.append(Paragraph(
        "Tudo com acesso por perfil (RH, contabilidade, representante) — cada um vê o que precisa.",
        styles['CorpoTexto']
    ))
    
    elements.append(PageBreak())
    
    # === PÁGINA 3: POR QUE A CONTABILIDADE ENTRA NISSO ===
    elements.append(Paragraph("3. Por que a Contabilidade entra nisso", styles['TituloPagina']))
    elements.append(Paragraph(
        "Você vira <b>ponte de conformidade</b>: identifica a necessidade, oferece a solução e "
        "acompanha com transparência.",
        styles['CorpoTexto']
    ))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph("Benefícios para sua contabilidade:", styles['Subtitulo']))
    
    beneficios = [
        "Fortalecer relacionamento com clientes existentes",
        "Gerar receita recorrente (comissão de 30%)",
        "Abrir portas para novos CNPJs de forma ética",
        "Posicionar-se como parceiro estratégico em compliance"
    ]
    for b in beneficios:
        elements.append(Paragraph(f"• {b}", styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 4: COMO OFERECER ===
    elements.append(Paragraph("4. Como a Contabilidade oferece", styles['TituloPagina']))
    elements.append(Paragraph("Abordagem ética e sutil:", styles['Subtitulo']))
    
    elements.append(Spacer(1, 0.2*inch))
    
    # Roteiro de mensagem
    roteiro_style = ParagraphStyle(
        'Roteiro',
        fontName='Helvetica-Oblique',
        fontSize=10,
        textColor=AZUL_ESCURO,
        alignment=TA_LEFT,
        backColor=CINZA_CLARO,
        borderPadding=15,
        spaceAfter=15
    )
    
    mensagem = (
        '"Olá, [NOME], tudo bem? Estamos ajudando empresas a se organizarem para a NR-1 Psicossocial 2026 '
        'com uma plataforma que gera relatório e evidências para o PGR. Se fizer sentido, te envio um '
        'planner gratuito e uma demonstração. Quer receber?"'
    )
    elements.append(Paragraph(mensagem, roteiro_style))
    
    elements.append(Paragraph(
        "Este roteiro pode ser usado via WhatsApp, email ou ligação. O tom é consultivo, não agressivo.",
        styles['CorpoTexto']
    ))
    
    elements.append(PageBreak())
    
    # === PÁGINA 5: FLUXO EM 7 PASSOS ===
    elements.append(Paragraph("5. Como funciona na prática — Fluxo em 7 passos", styles['TituloPagina']))
    
    passos = [
        ("1", "Empresa entra via seu link de indicação"),
        ("2", "Confirma interesse (aceite LGPD)"),
        ("3", "RH cadastra setores/cargos e total por setor"),
        ("4", "RH cria campanha (início/fim)"),
        ("5", "Colaboradores respondem via link/QR/WhatsApp"),
        ("6", "Dashboard consolida risco por setor/cargo"),
        ("7", "Relatório PDF + evidências são gerados e guardados")
    ]
    
    for num, texto in passos:
        passo_style = ParagraphStyle(
            f'Passo{num}',
            fontName='Helvetica',
            fontSize=11,
            textColor=colors.black,
            leftIndent=10,
            spaceAfter=8
        )
        elements.append(Paragraph(f"<b>Passo {num}:</b> {texto}", passo_style))
    
    elements.append(PageBreak())
    
    # === PÁGINA 6: ENTREGÁVEIS ===
    elements.append(Paragraph("6. O que a empresa recebe (entregáveis)", styles['TituloPagina']))
    
    entregaveis = [
        "📄 Relatório PDF 'Riscos Psicossociais — Anexo PGR'",
        "📊 Matriz de risco por setor/cargo",
        "📈 Participação e taxa de resposta",
        "📋 Recomendações e plano de ação base (customizável)",
        "🔒 Pacote de evidências (logs, aceites, histórico)"
    ]
    for e in entregaveis:
        elements.append(Paragraph(e, styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 7: PLANOS E VALORES ===
    elements.append(Paragraph("7. Planos e Valores", styles['TituloPagina']))
    elements.append(Paragraph("Tabela por faixa de colaboradores:", styles['CorpoTexto']))
    elements.append(Spacer(1, 0.2*inch))
    
    elements.append(criar_tabela_precos())
    
    elements.append(Spacer(1, 0.3*inch))
    elements.append(Paragraph(
        f"<b>Solicitar proposta personalizada:</b> {DOMINIO}/quero-contato",
        styles['CTA']
    ))
    
    elements.append(PageBreak())
    
    # === PÁGINA 8: PROJEÇÃO DE GANHOS ===
    elements.append(Paragraph("8. Projeção de Ganhos (ilustrativa)", styles['TituloPagina']))
    
    elements.append(Paragraph("Cenário exemplo:", styles['Subtitulo']))
    
    projecao_data = [
        ['Parâmetro', 'Valor'],
        ['Carteira', '10 empresas'],
        ['Média de colaboradores', '80 por empresa'],
        ['Preço médio', 'R$ 8,90 por colaborador/mês'],
        ['Receita bruta plataforma', '10 × 80 × 8,90 = R$ 7.120/mês'],
        ['Comissão contabilidade', '30%'],
        ['Comissão estimada', 'R$ 2.136/mês'],
    ]
    
    projecao_table = Table(projecao_data, colWidths=[2.5*inch, 3*inch])
    projecao_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), VERDE),
        ('TEXTCOLOR', (0, 0), (-1, 0), BRANCO),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('GRID', (0, 0), (-1, -1), 0.5, CINZA_CLARO),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [BRANCO, CINZA_CLARO]),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    elements.append(projecao_table)
    
    elements.append(Spacer(1, 0.2*inch))
    nota_style = ParagraphStyle(
        'Nota',
        fontName='Helvetica-Oblique',
        fontSize=9,
        textColor=CINZA,
        alignment=TA_LEFT
    )
    elements.append(Paragraph(
        "* Valores ilustrativos. A comissão real depende do plano e da adesão. "
        "Use o simulador no painel para cenários personalizados.",
        nota_style
    ))
    
    elements.append(PageBreak())
    
    # === PÁGINA 9: FAQ ===
    elements.append(Paragraph("9. Perguntas Frequentes (FAQ)", styles['TituloPagina']))
    
    faqs = [
        ("Isso substitui o PGR?", 
         "É a camada psicossocial com evidências para anexar e apoiar o PGR."),
        ("Como aplico?", 
         "Link/QR/WhatsApp. O RH acompanha em tempo real no dashboard."),
        ("E a LGPD?", 
         f"Aceite, controle de acesso, logs e governança. Ver: {DOMINIO}/lgpd-seguranca"),
        ("Precisa de TI?", 
         "Não. O próprio RH configura em minutos."),
        ("Quanto tempo leva?", 
         "Campanhas típicas: 7 a 21 dias."),
    ]
    
    for pergunta, resposta in faqs:
        elements.append(Paragraph(f"<b>❓ {pergunta}</b>", styles['Destaque']))
        elements.append(Paragraph(f"→ {resposta}", styles['CorpoTexto']))
        elements.append(Spacer(1, 0.1*inch))
    
    elements.append(PageBreak())
    
    # === PÁGINA 10: CTA FINAL ===
    elements.append(Paragraph("10. Próximos Passos", styles['TituloPagina']))
    elements.append(Spacer(1, 0.3*inch))
    
    cta_box_style = ParagraphStyle(
        'CTABox',
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=BRANCO,
        alignment=TA_CENTER,
        backColor=AZUL_PRIMARIO,
        borderPadding=20,
        spaceAfter=20
    )
    
    elements.append(Paragraph(f"🎯 Acessar demonstração: {DOMINIO}/demo", cta_box_style))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(f"💬 Falar com especialista: {DOMINIO}/quero-contato", cta_box_style))
    
    elements.append(Spacer(1, 0.5*inch))
    
    # Contatos
    elements.append(HRFlowable(width="100%", thickness=1, color=CINZA_CLARO))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(f"📧 {SUPORTE_EMAIL}", styles['Rodape']))
    elements.append(Paragraph(f"📱 {WHATSAPP_SUPORTE}", styles['Rodape']))
    elements.append(Paragraph(f"🌐 {DOMINIO}", styles['Rodape']))
    
    # Build PDF
    doc.build(elements, onFirstPage=criar_rodape, onLaterPages=criar_rodape)
    
    buffer.seek(0)
    return buffer


def gerar_kit_representante():
    """Gera PDF do Kit Representante (10-12 páginas)"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=50,
        leftMargin=50,
        topMargin=50,
        bottomMargin=70
    )
    
    styles = get_styles()
    elements = []
    
    # === CAPA ===
    criar_capa(
        elements, styles,
        "KIT REPRESENTANTE COMERCIAL",
        "NR-1 Psicossocial 2026 — Playbook para prospectar contabilidades e empresas com simulação de ganhos.",
        f"{DOMINIO}/demo"
    )
    
    # === PÁGINA 1: O PAPEL DO REPRESENTANTE ===
    elements.append(Paragraph("1. O Papel do Representante", styles['TituloPagina']))
    
    papeis = [
        "Prospectar contabilidades e empresas",
        "Ajudar no onboarding inicial",
        "Acompanhar funil no CRM",
        "Garantir ativação dentro da janela (30 dias)"
    ]
    for p in papeis:
        elements.append(Paragraph(f"• {p}", styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 2: COMO VOCÊ GANHA ===
    elements.append(Paragraph("2. Como você ganha", styles['TituloPagina']))
    
    elements.append(Paragraph("Modelo de comissionamento:", styles['Subtitulo']))
    elements.append(Paragraph("• Comissão recorrente de <b>10%</b> por empresa ativa", styles['CheckItem']))
    elements.append(Paragraph("• Comissão por carteira + crescimento", styles['CheckItem']))
    elements.append(Spacer(1, 0.2*inch))
    
    elements.append(Paragraph("Regras de ownership (resumo):", styles['Subtitulo']))
    elements.append(Paragraph("• Empresas da contabilidade vinculada ficam no seu funil", styles['CheckItem']))
    elements.append(Paragraph("• Janela de 30 dias para ativação", styles['CheckItem']))
    elements.append(Paragraph("• Não prospecção de contas fora da sua contabilidade", styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 3: ESTRATÉGIA 80/20 ===
    elements.append(Paragraph("3. Estratégia 80/20 — Onde focar", styles['TituloPagina']))
    
    elements.append(Paragraph("Público prioritário:", styles['Subtitulo']))
    elements.append(Paragraph("• <b>Contabilidades por cidade</b> (alto potencial, confiança, capilaridade)", styles['CheckItem']))
    
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph("Segmentos com urgência:", styles['Subtitulo']))
    segmentos = ["Construção", "Indústria", "Logística", "Call center", "Varejo"]
    for s in segmentos:
        elements.append(Paragraph(f"✓ {s}", styles['CheckItem']))
    
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph("Abertura recomendada:", styles['Subtitulo']))
    elements.append(Paragraph('"Planner gratuito" + "Demo" + "Diagnóstico rápido"', styles['CorpoTexto']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 4: SCRIPTS PRONTOS ===
    elements.append(Paragraph("4. Scripts prontos", styles['TituloPagina']))
    
    roteiro_style = ParagraphStyle(
        'Roteiro',
        fontName='Helvetica-Oblique',
        fontSize=10,
        textColor=AZUL_ESCURO,
        alignment=TA_LEFT,
        backColor=CINZA_CLARO,
        borderPadding=15,
        spaceAfter=15
    )
    
    elements.append(Paragraph("WhatsApp curto:", styles['Subtitulo']))
    elements.append(Paragraph(
        '"Oi, [NOME]! Tenho um planner gratuito e uma demo que ajuda empresas a se organizarem '
        'para NR-1 psicossocial 2026 com relatório e evidências. Posso te enviar?"',
        roteiro_style
    ))
    
    elements.append(Paragraph("Ligação 30 segundos:", styles['Subtitulo']))
    elements.append(Paragraph(
        '"Eu ajudo contabilidades a oferecerem uma solução de NR-1 psicossocial com dashboard '
        'e relatório para PGR. É recorrente e com kit pronto. Quer ver a demo em 2 minutos?"',
        roteiro_style
    ))
    
    elements.append(PageBreak())
    
    # === PÁGINA 5: FUNIL DE VENDA ===
    elements.append(Paragraph("5. Como conduzir a venda (funil)", styles['TituloPagina']))
    
    funil = [
        ("1", "Lead entra pelo link"),
        ("2", "Aceite LGPD"),
        ("3", "Agendar reunião"),
        ("4", "Proposta"),
        ("5", "Ativação (RH cria campanha)"),
        ("6", "Acompanhar primeira entrega (PDF + evidências)")
    ]
    
    for num, texto in funil:
        elements.append(Paragraph(f"<b>Etapa {num}:</b> {texto}", styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 6: O QUE ENTREGAR ===
    elements.append(Paragraph("6. O que entregar para a contabilidade", styles['TituloPagina']))
    
    entregaveis = [
        "📋 Planner",
        "📄 Proposta",
        "❓ FAQ",
        "🎬 Demo",
        "📝 Contrato",
        "💰 Simulador de ganhos"
    ]
    for e in entregaveis:
        elements.append(Paragraph(e, styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 7: PROJEÇÃO DE GANHOS ===
    elements.append(Paragraph("7. Projeção de Ganhos (ilustrativa)", styles['TituloPagina']))
    
    elements.append(Paragraph("Cenário exemplo:", styles['Subtitulo']))
    
    projecao_data = [
        ['Parâmetro', 'Valor'],
        ['Contabilidades ativas', '5'],
        ['Empresas por contabilidade', '6 em 60 dias'],
        ['Média de colaboradores', '80 por empresa'],
        ['Preço médio', 'R$ 8,90 por colaborador/mês'],
        ['Receita bruta estimada', '5 × 6 × 80 × 8,90 = R$ 21.360/mês'],
        ['Comissão representante (10%)', 'R$ 2.136/mês'],
    ]
    
    projecao_table = Table(projecao_data, colWidths=[2.5*inch, 3*inch])
    projecao_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), VERDE),
        ('TEXTCOLOR', (0, 0), (-1, 0), BRANCO),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('GRID', (0, 0), (-1, -1), 0.5, CINZA_CLARO),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [BRANCO, CINZA_CLARO]),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    elements.append(projecao_table)
    
    elements.append(Spacer(1, 0.2*inch))
    nota_style = ParagraphStyle(
        'Nota',
        fontName='Helvetica-Oblique',
        fontSize=9,
        textColor=CINZA,
        alignment=TA_LEFT
    )
    elements.append(Paragraph(
        "* Exemplo ilustrativo. Use o simulador real no painel para cenários personalizados.",
        nota_style
    ))
    
    elements.append(PageBreak())
    
    # === PÁGINA 8: CHECKLIST ONBOARDING ===
    elements.append(Paragraph("8. Checklist de Onboarding (primeiros 7 dias)", styles['TituloPagina']))
    
    checklist = [
        "☐ Configurar seu painel, link, CRM",
        "☐ Escolher lista de contabilidades por cidade",
        "☐ Enviar 30 mensagens/dia com script",
        "☐ Marcar 10 calls/semana",
        "☐ Fechar 2 ativações piloto"
    ]
    for c in checklist:
        elements.append(Paragraph(c, styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 9: FAQ COMERCIAL ===
    elements.append(Paragraph("9. FAQ Comercial", styles['TituloPagina']))
    
    faqs = [
        ("Tem concorrente grande?", 
         "Sim, mas você tem entrega rápida + evidências + playbook."),
        ("Como provar?", 
         "Demo + relatório exemplo + LGPD."),
        ("Se a empresa enrolar?", 
         "Regra de 30 dias; retomar e reativar via CRM."),
    ]
    
    for pergunta, resposta in faqs:
        elements.append(Paragraph(f"<b>❓ {pergunta}</b>", styles['Destaque']))
        elements.append(Paragraph(f"→ {resposta}", styles['CorpoTexto']))
        elements.append(Spacer(1, 0.1*inch))
    
    elements.append(PageBreak())
    
    # === PÁGINA 10: CTA FINAL ===
    elements.append(Paragraph("10. Próximos Passos", styles['TituloPagina']))
    elements.append(Spacer(1, 0.3*inch))
    
    cta_box_style = ParagraphStyle(
        'CTABox',
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=BRANCO,
        alignment=TA_CENTER,
        backColor=AZUL_PRIMARIO,
        borderPadding=20,
        spaceAfter=20
    )
    
    elements.append(Paragraph(f"🔗 Seu link de indicação: {DOMINIO}/r/[SEU_REF]", cta_box_style))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(f"🎯 Ver demonstração: {DOMINIO}/demo", cta_box_style))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(f"💬 Falar com especialista: {DOMINIO}/quero-contato", cta_box_style))
    
    # Build PDF
    doc.build(elements, onFirstPage=criar_rodape, onLaterPages=criar_rodape)
    
    buffer.seek(0)
    return buffer


def gerar_kit_empresa():
    """Gera PDF do Kit Empresa (8-10 páginas)"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=50,
        leftMargin=50,
        topMargin=50,
        bottomMargin=70
    )
    
    styles = get_styles()
    elements = []
    
    # === CAPA ===
    criar_capa(
        elements, styles,
        "NR-1 PSICOSSOCIAL 2026",
        "Diagnóstico, Dashboard e Evidências para o PGR — Apresentação para Empresas",
        f"{DOMINIO}/quero-contato"
    )
    
    # === PÁGINA 1: PROBLEMA E URGÊNCIA ===
    elements.append(Paragraph("1. Problema e Urgência", styles['TituloPagina']))
    
    elements.append(Paragraph(
        "Com as mudanças na <b>NR-1 em 2026</b>, sua empresa precisará evidenciar:",
        styles['CorpoTexto']
    ))
    
    evidencias = [
        "Avaliação de riscos psicossociais",
        "Gestão e acompanhamento",
        "Plano de ação",
        "Documentação para auditoria"
    ]
    for e in evidencias:
        elements.append(Paragraph(f"✓ {e}", styles['CheckItem']))
    
    elements.append(Spacer(1, 0.2*inch))
    
    risco_style = ParagraphStyle(
        'Risco',
        fontName='Helvetica-Bold',
        fontSize=11,
        textColor=LARANJA,
        alignment=TA_LEFT,
        backColor=colors.HexColor('#fef3c7'),
        borderPadding=10
    )
    elements.append(Paragraph("⚠️ Risco: Não ter evidências organizadas pode gerar problemas em fiscalizações.", risco_style))
    
    elements.append(PageBreak())
    
    # === PÁGINA 2: O QUE ENTREGAMOS ===
    elements.append(Paragraph("2. O que entregamos", styles['TituloPagina']))
    
    entregas = [
        "📱 Campanha digital (link/QR/WhatsApp)",
        "📊 Segmentação por setor/cargo",
        "📈 Dashboard em tempo real",
        "🎯 Matriz de risco",
        "📄 Relatório final PDF (anexo PGR)",
        "🔒 Pacote de evidências (logs, aceites, histórico)"
    ]
    for e in entregas:
        elements.append(Paragraph(e, styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 3: COMO O RH APLICA ===
    elements.append(Paragraph("3. Como o RH aplica (simples)", styles['TituloPagina']))
    
    passos = [
        ("1", "Cadastra setores/cargos"),
        ("2", "Define campanha (início/fim)"),
        ("3", "Compartilha link/QR/WhatsApp"),
        ("4", "Acompanha participação"),
        ("5", "Exporta relatório e evidências")
    ]
    
    for num, texto in passos:
        elements.append(Paragraph(f"<b>Passo {num}:</b> {texto}", styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 4: DASHBOARD ===
    elements.append(Paragraph("4. O que aparece no Dashboard", styles['TituloPagina']))
    
    dashboard_items = [
        "📊 Participação por setor/cargo",
        "🎯 Risco por recorte",
        "📈 Evolução por ciclo (comparativo quando tiver 2ª campanha)"
    ]
    for d in dashboard_items:
        elements.append(Paragraph(d, styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 5: ENTREGÁVEIS FINAIS ===
    elements.append(Paragraph("5. Entregáveis finais", styles['TituloPagina']))
    
    finais = [
        "📄 PDF para PGR",
        "📦 Pacote de evidências",
        "📋 Plano de ação base"
    ]
    for f in finais:
        elements.append(Paragraph(f, styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 6: PLANOS ===
    elements.append(Paragraph("6. Planos", styles['TituloPagina']))
    elements.append(criar_tabela_precos())
    
    elements.append(Spacer(1, 0.3*inch))
    elements.append(Paragraph(
        f"<b>Quero proposta:</b> {DOMINIO}/quero-contato",
        styles['CTA']
    ))
    
    elements.append(PageBreak())
    
    # === PÁGINA 7: LGPD ===
    elements.append(Paragraph("7. LGPD e Segurança", styles['TituloPagina']))
    
    lgpd_items = [
        "🔐 Controle por perfil",
        "📝 Logs de acesso",
        "✅ Aceite de consentimento",
        "🛡️ Dados anonimizados nas avaliações"
    ]
    for l in lgpd_items:
        elements.append(Paragraph(l, styles['CheckItem']))
    
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(
        f"Ver detalhes: {DOMINIO}/lgpd-seguranca",
        styles['CTA']
    ))
    
    elements.append(PageBreak())
    
    # === PÁGINA 8: CTA ===
    elements.append(Paragraph("8. Próximos Passos", styles['TituloPagina']))
    elements.append(Spacer(1, 0.3*inch))
    
    cta_box_style = ParagraphStyle(
        'CTABox',
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=BRANCO,
        alignment=TA_CENTER,
        backColor=AZUL_PRIMARIO,
        borderPadding=20,
        spaceAfter=20
    )
    
    elements.append(Paragraph(f"📅 Agende uma conversa: {DOMINIO}/quero-contato", cta_box_style))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(f"🎬 Veja a demonstração: {DOMINIO}/demo", cta_box_style))
    
    # Build PDF
    doc.build(elements, onFirstPage=criar_rodape, onLaterPages=criar_rodape)
    
    buffer.seek(0)
    return buffer


def gerar_kit_telemedicina(tipo="empresa"):
    """Gera PDF do Kit Telemedicina (4-6 páginas)"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=50,
        leftMargin=50,
        topMargin=50,
        bottomMargin=70
    )
    
    styles = get_styles()
    elements = []
    
    titulos = {
        "empresa": "TELEMEDICINA CORPORATIVA — Para Empresas",
        "contabilidade": "TELEMEDICINA CORPORATIVA — Para Contabilidades",
        "representante": "TELEMEDICINA CORPORATIVA — Para Representantes"
    }
    
    subtitulos = {
        "empresa": "Benefício de saúde para seus colaboradores integrado à gestão NR-1",
        "contabilidade": "Um benefício adicional para oferecer às empresas da sua carteira",
        "representante": "Cross-sell estratégico após primeira entrega do relatório NR-1"
    }
    
    # === CAPA ===
    criar_capa(
        elements, styles,
        titulos.get(tipo, titulos["empresa"]),
        subtitulos.get(tipo, subtitulos["empresa"]),
        f"{DOMINIO}/telemedicina"
    )
    
    # === PÁGINA 1: O QUE É TELEMEDICINA ===
    elements.append(Paragraph("1. O que é Telemedicina Corporativa", styles['TituloPagina']))
    
    beneficios = [
        "🏥 Acesso rápido a médicos 24/7",
        "⏱️ Redução de perda de dia de trabalho",
        "💊 Orientação e suporte imediato",
        "📱 Consultas via app ou telefone"
    ]
    for b in beneficios:
        elements.append(Paragraph(b, styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 2: CONEXÃO COM NR-1 ===
    elements.append(Paragraph("2. Como se conecta com NR-1", styles['TituloPagina']))
    
    elements.append(Paragraph(
        "Quando a empresa identifica riscos psicossociais, a <b>telemedicina</b> reforça a mitigação "
        "e demonstra cuidado com o bem-estar do colaborador.",
        styles['CorpoTexto']
    ))
    
    conexoes = [
        "✓ Empresa identifica risco/necessidade via avaliação NR-1",
        "✓ Oferece apoio e cuidado como benefício",
        "✓ Reforça evidências de mitigação",
        "✓ Melhora clima organizacional"
    ]
    for c in conexoes:
        elements.append(Paragraph(c, styles['CheckItem']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 3: PREÇO ===
    elements.append(Paragraph("3. Investimento", styles['TituloPagina']))
    
    preco_style = ParagraphStyle(
        'Preco',
        fontName='Helvetica-Bold',
        fontSize=24,
        textColor=VERDE,
        alignment=TA_CENTER,
        spaceAfter=10
    )
    elements.append(Paragraph("R$ 24,50", preco_style))
    elements.append(Paragraph("por colaborador/mês", styles['Rodape']))
    
    elements.append(PageBreak())
    
    # === PÁGINA 4: CTA ===
    if tipo == "contabilidade":
        elements.append(Paragraph("4. Para Contabilidades", styles['TituloPagina']))
        elements.append(Paragraph(
            "A telemedicina é um <b>benefício adicional</b> para oferecer às empresas da sua carteira. "
            "Abre conversas e gera comissão extra.",
            styles['CorpoTexto']
        ))
    elif tipo == "representante":
        elements.append(Paragraph("4. Para Representantes", styles['TituloPagina']))
        elements.append(Paragraph(
            "<b>Cross-sell estratégico:</b> Após a primeira entrega do relatório NR-1, ofereça a "
            "telemedicina como complemento para mitigação dos riscos identificados.",
            styles['CorpoTexto']
        ))
    else:
        elements.append(Paragraph("4. Como Contratar", styles['TituloPagina']))
    
    elements.append(Spacer(1, 0.3*inch))
    
    cta_box_style = ParagraphStyle(
        'CTABox',
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=BRANCO,
        alignment=TA_CENTER,
        backColor=VERDE,
        borderPadding=20,
        spaceAfter=20
    )
    
    elements.append(Paragraph(f"📞 Falar com especialista: {DOMINIO}/quero-contato", cta_box_style))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(f"📋 Ver planos: {DOMINIO}/planos", cta_box_style))
    
    # Build PDF
    doc.build(elements, onFirstPage=criar_rodape, onLaterPages=criar_rodape)
    
    buffer.seek(0)
    return buffer


# Função principal para gerar todos os kits
def gerar_todos_os_kits(output_dir="/app/backend/generated_kits"):
    """Gera todos os PDFs dos kits e salva no diretório especificado"""
    os.makedirs(output_dir, exist_ok=True)
    
    kits = [
        ("kit_contabilidade_v1.pdf", gerar_kit_contabilidade),
        ("kit_representante_v1.pdf", gerar_kit_representante),
        ("kit_empresa_v1.pdf", gerar_kit_empresa),
        ("kit_telemedicina_empresa_v1.pdf", lambda: gerar_kit_telemedicina("empresa")),
        ("kit_telemedicina_contabilidade_v1.pdf", lambda: gerar_kit_telemedicina("contabilidade")),
        ("kit_telemedicina_representante_v1.pdf", lambda: gerar_kit_telemedicina("representante")),
    ]
    
    generated = []
    for filename, generator in kits:
        try:
            pdf_buffer = generator()
            filepath = os.path.join(output_dir, filename)
            with open(filepath, 'wb') as f:
                f.write(pdf_buffer.read())
            generated.append(filename)
            print(f"✓ Gerado: {filename}")
        except Exception as e:
            print(f"✗ Erro ao gerar {filename}: {e}")
    
    return generated


if __name__ == "__main__":
    gerar_todos_os_kits()
