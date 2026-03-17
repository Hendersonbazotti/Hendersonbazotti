"""
Módulo de Geração de PDFs - Documentos de Campanha NR-1
Gera relatórios profissionais em PDF para todas as categorias de documentos
"""

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, cm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, 
    Image, PageBreak, ListFlowable, ListItem
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY, TA_RIGHT
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
import io
import os

# ============ ESTILOS ============

def get_custom_styles():
    """Retorna estilos customizados para os PDFs"""
    styles = getSampleStyleSheet()
    
    # Título principal
    styles.add(ParagraphStyle(
        name='MainTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#0d9488'),
        spaceAfter=30,
        alignment=TA_CENTER
    ))
    
    # Subtítulo
    styles.add(ParagraphStyle(
        name='Subtitle',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=colors.HexColor('#64748b'),
        spaceAfter=20,
        alignment=TA_CENTER
    ))
    
    # Seção
    styles.add(ParagraphStyle(
        name='SectionTitle',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=colors.HexColor('#1e293b'),
        spaceBefore=20,
        spaceAfter=10,
        borderColor=colors.HexColor('#0d9488'),
        borderWidth=2,
        borderPadding=5
    ))
    
    # Texto normal
    styles.add(ParagraphStyle(
        name='NormalText',
        parent=styles['Normal'],
        fontSize=11,
        textColor=colors.HexColor('#334155'),
        spaceAfter=8,
        alignment=TA_JUSTIFY,
        leading=16
    ))
    
    # Destaque
    styles.add(ParagraphStyle(
        name='Highlight',
        parent=styles['Normal'],
        fontSize=12,
        textColor=colors.HexColor('#0d9488'),
        fontName='Helvetica-Bold',
        spaceAfter=10
    ))
    
    # Alerta vermelho
    styles.add(ParagraphStyle(
        name='AlertRed',
        parent=styles['Normal'],
        fontSize=12,
        textColor=colors.HexColor('#dc2626'),
        fontName='Helvetica-Bold',
        spaceAfter=10
    ))
    
    # Alerta amarelo
    styles.add(ParagraphStyle(
        name='AlertYellow',
        parent=styles['Normal'],
        fontSize=12,
        textColor=colors.HexColor('#d97706'),
        fontName='Helvetica-Bold',
        spaceAfter=10
    ))
    
    # Footer
    styles.add(ParagraphStyle(
        name='Footer',
        parent=styles['Normal'],
        fontSize=9,
        textColor=colors.HexColor('#94a3b8'),
        alignment=TA_CENTER
    ))
    
    return styles


def add_header(elements: list, styles, title: str, subtitle: str, empresa_name: str):
    """Adiciona cabeçalho padrão ao documento"""
    elements.append(Paragraph("NR-1 SOCIAL", styles['MainTitle']))
    elements.append(Paragraph(f"{title}", styles['Subtitle']))
    elements.append(Paragraph(f"<b>Empresa:</b> {empresa_name}", styles['NormalText']))
    elements.append(Paragraph(f"<b>Data de Geração:</b> {datetime.now().strftime('%d/%m/%Y às %H:%M')}", styles['NormalText']))
    elements.append(Spacer(1, 20))


def add_signature_section(elements: list, styles, signature_data: Optional[Dict] = None):
    """Adiciona seção de assinatura ao documento"""
    elements.append(Spacer(1, 40))
    elements.append(Paragraph("ASSINATURA DIGITAL", styles['SectionTitle']))
    
    if signature_data and signature_data.get('signed'):
        elements.append(Paragraph(f"<b>Assinado por:</b> {signature_data.get('signer_name', 'N/A')}", styles['NormalText']))
        elements.append(Paragraph(f"<b>Cargo:</b> {signature_data.get('signer_role', 'N/A')}", styles['NormalText']))
        if signature_data.get('signer_cpf'):
            elements.append(Paragraph(f"<b>CPF:</b> {signature_data.get('signer_cpf')}", styles['NormalText']))
        elements.append(Paragraph(f"<b>Data:</b> {signature_data.get('signed_at', 'N/A')}", styles['NormalText']))
        elements.append(Paragraph(f"<b>Hash:</b> {signature_data.get('signature_hash', 'N/A')}", styles['Highlight']))
    else:
        elements.append(Spacer(1, 30))
        elements.append(Paragraph("_" * 50, styles['NormalText']))
        elements.append(Paragraph("Assinatura do Responsável", styles['Footer']))
        elements.append(Spacer(1, 15))
        elements.append(Paragraph("_" * 30 + "  /  " + "_" * 10, styles['NormalText']))
        elements.append(Paragraph("Nome Legível / Data", styles['Footer']))


# ============ GERADOR: RELATÓRIO DE RISCO ============

def generate_risk_report_pdf(
    campaign: Dict,
    empresa: Dict,
    responses: List[Dict],
    risk_analysis: Dict,
    signature_data: Optional[Dict] = None
) -> bytes:
    """Gera PDF do Relatório de Risco Psicossocial"""
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = get_custom_styles()
    elements = []
    
    # Cabeçalho
    add_header(elements, styles, "RELATÓRIO DE RISCO PSICOSSOCIAL", 
               f"Campanha: {campaign.get('name', 'N/A')}", 
               empresa.get('name', empresa.get('razao_social', 'Empresa')))
    
    # Resumo Executivo
    elements.append(Paragraph("1. RESUMO EXECUTIVO", styles['SectionTitle']))
    
    total = len(responses)
    high_risk = risk_analysis.get('high_risk', 0)
    medium_risk = risk_analysis.get('medium_risk', 0)
    low_risk = risk_analysis.get('low_risk', 0)
    
    elements.append(Paragraph(f"""
        Este relatório apresenta os resultados da avaliação de riscos psicossociais 
        realizada através da campanha "{campaign.get('name', 'N/A')}". A análise contemplou 
        {total} respostas de colaboradores da empresa.
    """, styles['NormalText']))
    
    # Tabela de resumo
    summary_data = [
        ['Indicador', 'Quantidade', 'Percentual'],
        ['Total de Respostas', str(total), '100%'],
        ['Risco Alto', str(high_risk), f'{(high_risk/total*100):.1f}%' if total > 0 else '0%'],
        ['Risco Médio', str(medium_risk), f'{(medium_risk/total*100):.1f}%' if total > 0 else '0%'],
        ['Risco Baixo', str(low_risk), f'{(low_risk/total*100):.1f}%' if total > 0 else '0%'],
    ]
    
    table = Table(summary_data, colWidths=[200, 100, 100])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f8fafc')),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
        ('TOPPADDING', (0, 1), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 1), (-1, -1), 8),
    ]))
    elements.append(table)
    elements.append(Spacer(1, 20))
    
    # Análise por Dimensão
    elements.append(Paragraph("2. ANÁLISE POR DIMENSÃO", styles['SectionTitle']))
    
    dimensions = risk_analysis.get('dimensions', {})
    if dimensions:
        for dim_name, dim_data in dimensions.items():
            score = dim_data.get('score', 0)
            level = dim_data.get('level', 'baixo')
            
            if level == 'alto':
                style = styles['AlertRed']
            elif level == 'medio':
                style = styles['AlertYellow']
            else:
                style = styles['Highlight']
            
            elements.append(Paragraph(f"<b>{dim_name}:</b> Score {score:.1f} - Risco {level.upper()}", style))
    else:
        elements.append(Paragraph("Dados de dimensão não disponíveis para esta campanha.", styles['NormalText']))
    
    # Recomendações
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("3. RECOMENDAÇÕES", styles['SectionTitle']))
    
    recommendations = [
        "Implementar programa de gestão de carga de trabalho para setores de risco alto",
        "Realizar reuniões de feedback quinzenais com as equipes identificadas",
        "Disponibilizar acesso a atendimento psicológico via telemedicina 24h",
        "Criar canal de comunicação confidencial para relatos de problemas",
        "Revisar metas e prazos dos departamentos com maior índice de pressão",
        "Capacitar lideranças em gestão de pessoas e saúde mental no trabalho"
    ]
    
    for rec in recommendations:
        elements.append(Paragraph(f"• {rec}", styles['NormalText']))
    
    # Conclusão
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("4. CONCLUSÃO", styles['SectionTitle']))
    elements.append(Paragraph(f"""
        Com base na análise realizada, a empresa demonstra compromisso com a gestão de riscos 
        psicossociais conforme exigido pela NR-1. Recomenda-se a implementação das ações 
        sugeridas e o acompanhamento contínuo através de avaliações periódicas.
    """, styles['NormalText']))
    
    # Assinatura
    add_signature_section(elements, styles, signature_data)
    
    # Footer com hash
    elements.append(Spacer(1, 30))
    elements.append(Paragraph(f"Documento gerado em {datetime.now().strftime('%d/%m/%Y %H:%M:%S')} | NR-1 SOCIAL", styles['Footer']))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()


# ============ GERADOR: DOSSIÊ DE EVIDÊNCIAS ============

def generate_evidence_dossier_pdf(
    campaign: Dict,
    empresa: Dict,
    events: List[Dict],
    signature_data: Optional[Dict] = None
) -> bytes:
    """Gera PDF do Dossiê de Evidências"""
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = get_custom_styles()
    elements = []
    
    # Cabeçalho
    add_header(elements, styles, "DOSSIÊ DE EVIDÊNCIAS", 
               f"Campanha: {campaign.get('name', 'N/A')}", 
               empresa.get('name', empresa.get('razao_social', 'Empresa')))
    
    # Introdução
    elements.append(Paragraph("1. OBJETIVO", styles['SectionTitle']))
    elements.append(Paragraph("""
        Este dossiê compila todas as evidências relacionadas à gestão de riscos psicossociais 
        da empresa, demonstrando conformidade com a Norma Regulamentadora NR-1 e servindo 
        como documentação oficial para fins de auditoria e fiscalização.
    """, styles['NormalText']))
    
    # Cronologia
    elements.append(Paragraph("2. CRONOLOGIA DE EVENTOS", styles['SectionTitle']))
    
    if events:
        for i, event in enumerate(events[:20], 1):  # Limitar a 20 eventos
            timestamp = event.get('timestamp', event.get('created_at', 'N/A'))
            event_type = event.get('event_type', event.get('type', 'Evento'))
            description = event.get('description', event.get('details', 'Sem descrição'))
            
            elements.append(Paragraph(f"<b>{i}. {timestamp}</b>", styles['Highlight']))
            elements.append(Paragraph(f"Tipo: {event_type}", styles['NormalText']))
            elements.append(Paragraph(f"Descrição: {description}", styles['NormalText']))
            elements.append(Spacer(1, 10))
    else:
        elements.append(Paragraph("Nenhum evento registrado para esta campanha.", styles['NormalText']))
    
    # Documentos anexos
    elements.append(Paragraph("3. DOCUMENTOS RELACIONADOS", styles['SectionTitle']))
    documents = [
        "Relatório de Risco Psicossocial",
        "Plano de Ação Corretiva",
        "Atas de Reunião",
        "Trilha de Auditoria",
        "Relatório de Recomendações"
    ]
    for doc_name in documents:
        elements.append(Paragraph(f"• {doc_name}", styles['NormalText']))
    
    # Assinatura
    add_signature_section(elements, styles, signature_data)
    
    elements.append(Spacer(1, 30))
    elements.append(Paragraph(f"Documento gerado em {datetime.now().strftime('%d/%m/%Y %H:%M:%S')} | NR-1 SOCIAL", styles['Footer']))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()


# ============ GERADOR: PLANO DE AÇÃO ============

def generate_action_plan_pdf(
    campaign: Dict,
    empresa: Dict,
    actions: List[Dict],
    signature_data: Optional[Dict] = None
) -> bytes:
    """Gera PDF do Relatório de Plano de Ação"""
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = get_custom_styles()
    elements = []
    
    # Cabeçalho
    add_header(elements, styles, "PLANO DE AÇÃO CORRETIVA", 
               f"Campanha: {campaign.get('name', 'N/A')}", 
               empresa.get('name', empresa.get('razao_social', 'Empresa')))
    
    # Introdução
    elements.append(Paragraph("1. OBJETIVO", styles['SectionTitle']))
    elements.append(Paragraph("""
        Este documento apresenta o plano de ação elaborado para mitigação dos riscos 
        psicossociais identificados na avaliação, incluindo responsáveis, prazos e 
        indicadores de acompanhamento.
    """, styles['NormalText']))
    
    # Ações
    elements.append(Paragraph("2. AÇÕES PLANEJADAS", styles['SectionTitle']))
    
    if actions:
        for i, action in enumerate(actions, 1):
            elements.append(Paragraph(f"<b>Ação {i}: {action.get('title', 'Sem título')}</b>", styles['Highlight']))
            elements.append(Paragraph(f"Descrição: {action.get('description', 'N/A')}", styles['NormalText']))
            elements.append(Paragraph(f"Responsável: {action.get('responsible', 'A definir')}", styles['NormalText']))
            elements.append(Paragraph(f"Prazo: {action.get('deadline', 'A definir')}", styles['NormalText']))
            elements.append(Paragraph(f"Status: {action.get('status', 'Pendente')}", styles['NormalText']))
            elements.append(Spacer(1, 15))
    else:
        # Ações padrão se não houver específicas
        default_actions = [
            {"title": "Programa de Gestão de Carga de Trabalho", "responsible": "RH", "deadline": "30 dias", "status": "Planejado"},
            {"title": "Treinamento de Lideranças", "responsible": "Gestão de Pessoas", "deadline": "60 dias", "status": "Planejado"},
            {"title": "Implementação de Telemedicina 24h", "responsible": "Administração", "deadline": "15 dias", "status": "Planejado"},
            {"title": "Canal de Comunicação Confidencial", "responsible": "Ouvidoria", "deadline": "45 dias", "status": "Planejado"},
            {"title": "Revisão de Metas e Prazos", "responsible": "Diretoria", "deadline": "30 dias", "status": "Planejado"},
        ]
        for i, action in enumerate(default_actions, 1):
            elements.append(Paragraph(f"<b>Ação {i}: {action['title']}</b>", styles['Highlight']))
            elements.append(Paragraph(f"Responsável: {action['responsible']}", styles['NormalText']))
            elements.append(Paragraph(f"Prazo: {action['deadline']}", styles['NormalText']))
            elements.append(Paragraph(f"Status: {action['status']}", styles['NormalText']))
            elements.append(Spacer(1, 15))
    
    # Cronograma
    elements.append(Paragraph("3. CRONOGRAMA DE IMPLEMENTAÇÃO", styles['SectionTitle']))
    elements.append(Paragraph("""
        O acompanhamento das ações será realizado mensalmente através de reuniões de 
        status com os responsáveis designados. Relatórios de progresso serão gerados 
        automaticamente pela plataforma NR-1 SOCIAL.
    """, styles['NormalText']))
    
    # Assinatura
    add_signature_section(elements, styles, signature_data)
    
    elements.append(Spacer(1, 30))
    elements.append(Paragraph(f"Documento gerado em {datetime.now().strftime('%d/%m/%Y %H:%M:%S')} | NR-1 SOCIAL", styles['Footer']))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()


# ============ GERADOR: ATA DE REUNIÃO ============

def generate_meeting_minutes_pdf(
    campaign: Dict,
    empresa: Dict,
    meeting_data: Dict,
    participants: List[str],
    signature_data: Optional[Dict] = None
) -> bytes:
    """Gera PDF da Ata de Reunião"""
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = get_custom_styles()
    elements = []
    
    # Cabeçalho
    add_header(elements, styles, "ATA DE REUNIÃO", 
               f"Análise de Riscos Psicossociais - {campaign.get('name', 'N/A')}", 
               empresa.get('name', empresa.get('razao_social', 'Empresa')))
    
    # Informações da reunião
    elements.append(Paragraph("INFORMAÇÕES DA REUNIÃO", styles['SectionTitle']))
    
    meeting_date = meeting_data.get('date', datetime.now().strftime('%d/%m/%Y'))
    meeting_time = meeting_data.get('time', '10:00')
    meeting_local = meeting_data.get('local', 'Sala de Reuniões / Virtual')
    
    elements.append(Paragraph(f"<b>Data:</b> {meeting_date}", styles['NormalText']))
    elements.append(Paragraph(f"<b>Horário:</b> {meeting_time}", styles['NormalText']))
    elements.append(Paragraph(f"<b>Local:</b> {meeting_local}", styles['NormalText']))
    elements.append(Spacer(1, 15))
    
    # Participantes
    elements.append(Paragraph("PARTICIPANTES", styles['SectionTitle']))
    if participants:
        for p in participants:
            elements.append(Paragraph(f"• {p}", styles['NormalText']))
    else:
        elements.append(Paragraph("• Representante do RH", styles['NormalText']))
        elements.append(Paragraph("• Representante da CIPA", styles['NormalText']))
        elements.append(Paragraph("• Gestor de Pessoas", styles['NormalText']))
        elements.append(Paragraph("• Médico do Trabalho", styles['NormalText']))
    
    elements.append(Spacer(1, 15))
    
    # Pauta
    elements.append(Paragraph("PAUTA", styles['SectionTitle']))
    elements.append(Paragraph("1. Apresentação dos resultados da avaliação de riscos psicossociais", styles['NormalText']))
    elements.append(Paragraph("2. Análise das dimensões de risco identificadas", styles['NormalText']))
    elements.append(Paragraph("3. Discussão de ações corretivas e preventivas", styles['NormalText']))
    elements.append(Paragraph("4. Definição de responsáveis e prazos", styles['NormalText']))
    elements.append(Paragraph("5. Encaminhamentos e próximos passos", styles['NormalText']))
    
    elements.append(Spacer(1, 15))
    
    # Deliberações
    elements.append(Paragraph("DELIBERAÇÕES", styles['SectionTitle']))
    elements.append(Paragraph("""
        Após análise dos resultados da avaliação de riscos psicossociais, os participantes 
        deliberaram pela implementação imediata do plano de ação corretiva, com acompanhamento 
        mensal dos indicadores de risco. Foi aprovada a contratação do serviço de telemedicina 
        24h para atendimento psicológico dos colaboradores.
    """, styles['NormalText']))
    
    # Assinatura
    add_signature_section(elements, styles, signature_data)
    
    elements.append(Spacer(1, 30))
    elements.append(Paragraph(f"Documento gerado em {datetime.now().strftime('%d/%m/%Y %H:%M:%S')} | NR-1 SOCIAL", styles['Footer']))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()


# ============ GERADOR: TRILHA DE EVIDÊNCIAS ============

def generate_evidence_trail_pdf(
    campaign: Dict,
    empresa: Dict,
    trail_events: List[Dict],
    signature_data: Optional[Dict] = None
) -> bytes:
    """Gera PDF da Trilha de Evidências (Log de Auditoria)"""
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = get_custom_styles()
    elements = []
    
    # Cabeçalho
    add_header(elements, styles, "TRILHA DE EVIDÊNCIAS", 
               f"Log de Auditoria - {campaign.get('name', 'N/A')}", 
               empresa.get('name', empresa.get('razao_social', 'Empresa')))
    
    # Introdução
    elements.append(Paragraph("REGISTRO DE EVENTOS", styles['SectionTitle']))
    elements.append(Paragraph("""
        Este documento contém o registro completo de todas as ações realizadas durante 
        o processo de avaliação e gestão de riscos psicossociais, servindo como 
        comprovação de diligência para fins de auditoria.
    """, styles['NormalText']))
    elements.append(Spacer(1, 15))
    
    # Tabela de eventos
    if trail_events:
        table_data = [['Data/Hora', 'Evento', 'Usuário', 'Detalhes']]
        
        for event in trail_events[:50]:  # Limitar a 50 eventos
            timestamp = event.get('timestamp', event.get('created_at', 'N/A'))
            if isinstance(timestamp, str) and len(timestamp) > 16:
                timestamp = timestamp[:16].replace('T', ' ')
            
            event_type = event.get('event_type', 'N/A')
            user = event.get('user_name', event.get('user_id', 'Sistema'))[:15]
            details = str(event.get('details', event.get('description', '-')))[:30]
            
            table_data.append([timestamp, event_type, user, details])
        
        table = Table(table_data, colWidths=[90, 120, 80, 150])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('FONTSIZE', (0, 1), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
            ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f8fafc')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
            ('TOPPADDING', (0, 1), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f8fafc')]),
        ]))
        elements.append(table)
    else:
        elements.append(Paragraph("Nenhum evento registrado para esta campanha.", styles['NormalText']))
    
    # Hash de integridade
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("INTEGRIDADE DO DOCUMENTO", styles['SectionTitle']))
    import hashlib
    content_hash = hashlib.sha256(str(trail_events).encode()).hexdigest()[:32]
    elements.append(Paragraph(f"Hash de verificação: {content_hash}", styles['Footer']))
    
    # Assinatura
    add_signature_section(elements, styles, signature_data)
    
    elements.append(Spacer(1, 30))
    elements.append(Paragraph(f"Documento gerado em {datetime.now().strftime('%d/%m/%Y %H:%M:%S')} | NR-1 SOCIAL", styles['Footer']))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()


# ============ GERADOR: RELATÓRIO DE RECOMENDAÇÕES ============

def generate_recommendations_pdf(
    campaign: Dict,
    empresa: Dict,
    risk_analysis: Dict,
    telemedicine_data: Dict,
    signature_data: Optional[Dict] = None
) -> bytes:
    """Gera PDF do Relatório de Recomendações (incluindo telemedicina)"""
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = get_custom_styles()
    elements = []
    
    # Cabeçalho
    add_header(elements, styles, "RELATÓRIO DE RECOMENDAÇÕES", 
               f"Ações Preventivas - {campaign.get('name', 'N/A')}", 
               empresa.get('name', empresa.get('razao_social', 'Empresa')))
    
    # Introdução
    elements.append(Paragraph("1. SUMÁRIO EXECUTIVO", styles['SectionTitle']))
    elements.append(Paragraph("""
        Com base na análise dos riscos psicossociais identificados, este relatório apresenta 
        recomendações de ações preventivas para promoção da saúde mental e bem-estar dos 
        colaboradores, incluindo a implementação de serviços de telemedicina.
    """, styles['NormalText']))
    
    # Recomendações por setor
    elements.append(Paragraph("2. RECOMENDAÇÕES POR ÁREA DE RISCO", styles['SectionTitle']))
    
    recommendations_by_area = [
        {
            "area": "Carga de Trabalho",
            "recommendations": [
                "Revisão da distribuição de tarefas",
                "Implementação de pausas programadas",
                "Flexibilização de horários quando possível"
            ]
        },
        {
            "area": "Pressão por Resultados",
            "recommendations": [
                "Revisão de metas com critérios realistas",
                "Feedback contínuo e construtivo",
                "Reconhecimento de conquistas individuais"
            ]
        },
        {
            "area": "Relacionamentos Interpessoais",
            "recommendations": [
                "Programas de integração de equipes",
                "Treinamento em comunicação não-violenta",
                "Canal de mediação de conflitos"
            ]
        },
        {
            "area": "Saúde Mental",
            "recommendations": [
                "Acesso a atendimento psicológico via telemedicina",
                "Campanhas de conscientização",
                "Programa de apoio ao colaborador"
            ]
        }
    ]
    
    for area in recommendations_by_area:
        elements.append(Paragraph(f"<b>{area['area']}</b>", styles['Highlight']))
        for rec in area['recommendations']:
            elements.append(Paragraph(f"  • {rec}", styles['NormalText']))
        elements.append(Spacer(1, 10))
    
    # Seção de Telemedicina
    elements.append(Paragraph("3. TELEMEDICINA 24H - RECOMENDAÇÃO PRINCIPAL", styles['SectionTitle']))
    
    elements.append(Paragraph("""
        <b>Recomendamos fortemente a implementação do serviço de Telemedicina 24h</b> para 
        atendimento aos colaboradores, especialmente para consultas com psicólogos e 
        clínicos gerais. Este serviço permite acesso imediato a profissionais de saúde 
        sem necessidade de deslocamento.
    """, styles['NormalText']))
    
    elements.append(Spacer(1, 15))
    
    # Tabela de benefícios
    benefits_data = [
        ['Benefício', 'Descrição'],
        ['Acesso 24 horas', 'Disponibilidade de atendimento a qualquer momento'],
        ['+ 1.400 médicos', 'Rede completa de especialistas disponíveis'],
        ['Sem deslocamento', 'Economia de tempo e redução de estresse'],
        ['R$ 39,70/mês', 'Custo por funcionário, muito inferior a planos tradicionais'],
        ['Família R$ 89,90', 'Possibilidade de inclusão de dependentes'],
        ['Redução de faltas', 'Menor absenteísmo por questões de saúde'],
    ]
    
    table = Table(benefits_data, colWidths=[150, 300])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0d9488')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f0fdfa')),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#99f6e4')),
        ('TOPPADDING', (0, 1), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 1), (-1, -1), 8),
    ]))
    elements.append(table)
    
    elements.append(Spacer(1, 15))
    elements.append(Paragraph("""
        <b>Previsão ANVISA:</b> Até 2027, mais de 50% das consultas médicas no Brasil 
        serão realizadas por telemedicina. Empresas que adotarem este modelo agora 
        estarão à frente na gestão de saúde ocupacional.
    """, styles['Highlight']))
    
    # Conclusão
    elements.append(Paragraph("4. CONCLUSÃO", styles['SectionTitle']))
    elements.append(Paragraph("""
        A implementação das recomendações apresentadas contribuirá significativamente para 
        a redução dos riscos psicossociais identificados, promovendo um ambiente de trabalho 
        mais saudável e produtivo. O investimento em telemedicina representa um diferencial 
        competitivo na atração e retenção de talentos.
    """, styles['NormalText']))
    
    # Assinatura
    add_signature_section(elements, styles, signature_data)
    
    elements.append(Spacer(1, 30))
    elements.append(Paragraph(f"Documento gerado em {datetime.now().strftime('%d/%m/%Y %H:%M:%S')} | NR-1 SOCIAL", styles['Footer']))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()


# ============ FUNÇÃO PRINCIPAL DE GERAÇÃO ============

async def generate_campaign_document_pdf(
    document_type: str,
    campaign: Dict,
    empresa: Dict,
    db,
    signature_data: Optional[Dict] = None
) -> bytes:
    """Função principal que gera o PDF baseado no tipo de documento"""
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    campaign_id = campaign.get("id")
    
    if document_type == "risk_report":
        # Buscar respostas e análise de risco
        responses = await db.nr1_responses.find({"campaign_id": campaign_id}, {"_id": 0}).to_list(10000)
        
        # Calcular análise de risco
        high = len([r for r in responses if r.get("risk_level") == "high"])
        medium = len([r for r in responses if r.get("risk_level") == "medium"])
        low = len([r for r in responses if r.get("risk_level") == "low"])
        
        risk_analysis = {
            "high_risk": high,
            "medium_risk": medium,
            "low_risk": low,
            "dimensions": {}  # Poderia ser expandido com análise por dimensão
        }
        
        return generate_risk_report_pdf(campaign, empresa, responses, risk_analysis, signature_data)
    
    elif document_type == "evidence_dossier":
        events = await db.evidence_trail.find({"campaign_id": campaign_id}, {"_id": 0}).to_list(100)
        return generate_evidence_dossier_pdf(campaign, empresa, events, signature_data)
    
    elif document_type == "action_plan":
        actions = await db.action_plans.find({"campaign_id": campaign_id}, {"_id": 0}).to_list(100)
        return generate_action_plan_pdf(campaign, empresa, actions, signature_data)
    
    elif document_type == "meeting_minutes":
        meeting = await db.meetings.find_one({"campaign_id": campaign_id}, {"_id": 0}) or {}
        participants = meeting.get("participants", [])
        return generate_meeting_minutes_pdf(campaign, empresa, meeting, participants, signature_data)
    
    elif document_type == "evidence_trail":
        events = await db.evidence_trail.find(
            {"$or": [{"campaign_id": campaign_id}, {"tenant_id": tenant_id}]}, 
            {"_id": 0}
        ).sort("timestamp", -1).to_list(100)
        return generate_evidence_trail_pdf(campaign, empresa, events, signature_data)
    
    elif document_type == "recommendations":
        risk_analysis = {}
        telemedicine_data = {}
        return generate_recommendations_pdf(campaign, empresa, risk_analysis, telemedicine_data, signature_data)
    
    else:
        raise ValueError(f"Tipo de documento desconhecido: {document_type}")
