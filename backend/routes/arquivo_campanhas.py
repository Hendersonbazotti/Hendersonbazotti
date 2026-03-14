"""
Arquivo Central de Campanhas NR-1
Endpoint para agregar todos os documentos por campanha/trilha
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from typing import Optional, List
from datetime import datetime, timezone
import io

router = APIRouter(prefix="/api/arquivo-campanhas", tags=["Arquivo Central NR-1"])
security = HTTPBearer()

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


async def get_user_from_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Wrapper para obter usuário atual"""
    return await get_current_user(credentials)


@router.get("/{company_id}")
async def listar_campanhas_com_documentos(
    company_id: str,
    status: Optional[str] = None,
    periodo_inicio: Optional[str] = None,
    periodo_fim: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Lista todas as campanhas/trilhas com seus documentos agregados.
    Este é o endpoint principal do Arquivo Central.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    # 1. Buscar todas as trilhas da empresa
    filtro_trilhas = {"company_id": company_id}
    if status:
        filtro_trilhas["status"] = status
    
    trilhas = await db.trilhas_evidencias.find(
        filtro_trilhas,
        {"_id": 0}
    ).sort("created_at", -1).to_list(200)
    
    # 2. Buscar também campanhas que podem ter documentos na central de evidências
    campanhas = await db.nr1_campaigns.find(
        {"company_id": company_id},
        {"_id": 0, "id": 1, "name": 1, "status": 1, "created_at": 1, "started_at": 1, "completed_at": 1}
    ).sort("created_at", -1).to_list(200)
    
    # 3. Criar mapa de campanhas para enriquecer dados
    campanhas_map = {c["id"]: c for c in campanhas}
    
    resultado = []
    campanhas_processadas = set()
    
    # 4. Processar trilhas (cada trilha tem documentos associados)
    for trilha in trilhas:
        trilha_id = trilha.get("id")
        campaign_id = trilha.get("campaign_id")
        
        # Buscar todos os documentos desta trilha
        documentos = await db.evidencias_documentos.find(
            {"trilha_id": trilha_id},
            {"_id": 0}
        ).sort("created_at", 1).to_list(100)
        
        # Buscar também documentos associados à campanha mas não à trilha
        if campaign_id:
            docs_campanha = await db.evidencias_documentos.find(
                {"campaign_id": campaign_id, "trilha_id": {"$exists": False}},
                {"_id": 0}
            ).sort("created_at", 1).to_list(100)
            documentos.extend(docs_campanha)
            campanhas_processadas.add(campaign_id)
        
        # Para cada documento, buscar assinaturas
        for doc in documentos:
            assinaturas = await db.evidencias_assinaturas.find(
                {"document_id": doc.get("id")},
                {"_id": 0, "id": 1, "signer_name": 1, "signer_role": 1, "status": 1, "signed_at": 1}
            ).to_list(50)
            doc["assinaturas"] = assinaturas
            doc["total_assinaturas"] = len(assinaturas)
            doc["assinaturas_concluidas"] = len([a for a in assinaturas if a.get("status") == "signed"])
        
        # Dados da campanha associada
        campanha_info = campanhas_map.get(campaign_id, {})
        
        # Filtrar por período se especificado
        if periodo_inicio or periodo_fim:
            trilha_date = trilha.get("created_at", "")[:10]
            if periodo_inicio and trilha_date < periodo_inicio:
                continue
            if periodo_fim and trilha_date > periodo_fim:
                continue
        
        resultado.append({
            "tipo": "trilha",
            "id": trilha_id,
            "nome": trilha.get("nome"),
            "descricao": trilha.get("descricao"),
            "status": trilha.get("status"),
            "progresso": trilha.get("progresso_percentual", 0),
            "etapa_atual": trilha.get("etapa_atual"),
            "total_etapas": trilha.get("total_etapas"),
            "created_at": trilha.get("created_at"),
            "completed_at": trilha.get("completed_at"),
            "campaign_id": campaign_id,
            "campaign_name": campanha_info.get("name", "Campanha"),
            "total_documentos": len(documentos),
            "documentos": documentos
        })
    
    # 5. Processar campanhas que têm documentos mas não têm trilha
    for campanha in campanhas:
        if campanha["id"] in campanhas_processadas:
            continue
        
        # Buscar documentos desta campanha
        documentos = await db.evidencias_documentos.find(
            {"campaign_id": campanha["id"]},
            {"_id": 0}
        ).sort("created_at", 1).to_list(100)
        
        if not documentos:
            continue
        
        # Para cada documento, buscar assinaturas
        for doc in documentos:
            assinaturas = await db.evidencias_assinaturas.find(
                {"document_id": doc.get("id")},
                {"_id": 0, "id": 1, "signer_name": 1, "signer_role": 1, "status": 1, "signed_at": 1}
            ).to_list(50)
            doc["assinaturas"] = assinaturas
            doc["total_assinaturas"] = len(assinaturas)
            doc["assinaturas_concluidas"] = len([a for a in assinaturas if a.get("status") == "signed"])
        
        # Filtrar por período se especificado
        if periodo_inicio or periodo_fim:
            campanha_date = campanha.get("created_at", "")[:10]
            if periodo_inicio and campanha_date < periodo_inicio:
                continue
            if periodo_fim and campanha_date > periodo_fim:
                continue
        
        resultado.append({
            "tipo": "campanha",
            "id": campanha["id"],
            "nome": campanha.get("name", "Campanha NR-1"),
            "descricao": f"Documentos da campanha {campanha.get('name', '')}",
            "status": campanha.get("status", "completed"),
            "progresso": 100 if campanha.get("status") == "completed" else 50,
            "created_at": campanha.get("created_at"),
            "completed_at": campanha.get("completed_at"),
            "campaign_id": campanha["id"],
            "campaign_name": campanha.get("name"),
            "total_documentos": len(documentos),
            "documentos": documentos
        })
    
    # 6. Estatísticas gerais
    total_campanhas = len(resultado)
    total_documentos = sum(r["total_documentos"] for r in resultado)
    campanhas_concluidas = len([r for r in resultado if r.get("status") == "completed"])
    campanhas_ativas = len([r for r in resultado if r.get("status") == "active"])
    
    return {
        "campanhas": resultado,
        "stats": {
            "total_campanhas": total_campanhas,
            "campanhas_concluidas": campanhas_concluidas,
            "campanhas_ativas": campanhas_ativas,
            "total_documentos": total_documentos
        }
    }


@router.get("/{company_id}/documento/{documento_id}/pdf")
async def gerar_pdf_documento(
    company_id: str,
    documento_id: str,
    include_signatures: bool = True,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Gera PDF de um documento específico"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Buscar documento
    doc = await db.evidencias_documentos.find_one(
        {"id": documento_id, "company_id": company_id},
        {"_id": 0}
    )
    
    if not doc:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    # Buscar assinaturas se solicitado
    signatures_html = ""
    if include_signatures:
        signatures = await db.evidencias_assinaturas.find(
            {"document_id": documento_id, "status": "signed"},
            {"_id": 0}
        ).to_list(50)
        
        if signatures:
            signatures_html = """
            <div class="signatures-section">
                <h3>Assinaturas Digitais</h3>
                <div style="display: flex; flex-wrap: wrap; justify-content: space-around;">
            """
            for sig in signatures:
                sig_img = ""
                if sig.get("signature_image_path"):
                    if sig["signature_image_path"].startswith("data:image"):
                        sig_img = f'<img src="{sig["signature_image_path"]}" alt="Assinatura" style="max-width: 150px; max-height: 60px;" />'
                
                signed_at = sig.get("signed_at", "")
                if signed_at:
                    try:
                        dt = datetime.fromisoformat(signed_at.replace("Z", "+00:00"))
                        signed_at = dt.strftime("%d/%m/%Y às %H:%M")
                    except:
                        pass
                
                signatures_html += f"""
                <div class="signature-item" style="text-align: center; margin: 10px; padding: 10px;">
                    {sig_img}
                    <div style="font-weight: bold; font-size: 10pt;">{sig.get('signer_name', 'Assinante')}</div>
                    <div style="font-size: 8pt; color: #666;">Assinado em: {signed_at}</div>
                    <div style="background: #dcfce7; color: #166534; padding: 2px 8px; border-radius: 3px; font-size: 8pt;">ASSINADO</div>
                </div>
                """
            
            signatures_html += "</div></div>"
    
    # CSS para PDF
    pdf_css = """
    @page { size: A4; margin: 2cm; }
    body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 11pt; line-height: 1.5; color: #333; }
    .documento-nr1 { max-width: 100%; }
    .doc-header { text-align: center; border-bottom: 2px solid #0d9488; padding-bottom: 20px; margin-bottom: 30px; }
    .doc-header h1 { color: #0d9488; font-size: 20pt; margin: 0; font-weight: bold; }
    .doc-header h2 { color: #666; font-size: 14pt; margin: 8px 0; font-weight: normal; }
    .doc-header .empresa { font-size: 12pt; color: #999; margin-top: 10px; }
    .doc-body { margin-bottom: 30px; }
    .doc-body h3 { color: #0d9488; font-size: 13pt; border-bottom: 1px solid #ddd; padding-bottom: 5px; margin-top: 25px; margin-bottom: 15px; }
    .doc-body p { text-align: justify; margin: 10px 0; }
    .doc-body ul, .doc-body ol { margin: 10px 0; padding-left: 30px; }
    .doc-body li { margin: 5px 0; }
    .info-table { width: 100%; border-collapse: collapse; margin: 15px 0; }
    .info-table td { padding: 8px 10px; border-bottom: 1px solid #eee; }
    .info-table td:first-child { width: 40%; color: #666; }
    .action-table { width: 100%; border-collapse: collapse; margin: 15px 0; }
    .action-table th, .action-table td { padding: 10px; border: 1px solid #ddd; text-align: left; }
    .action-table th { background: #f5f5f5; font-weight: bold; color: #333; }
    .doc-footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; }
    .doc-footer .timestamp { font-size: 9pt; color: #999; text-align: center; margin-bottom: 30px; }
    .assinatura-area { margin-top: 50px; }
    .assinatura-area p { margin: 30px 0; padding-top: 10px; border-top: 1px solid #333; max-width: 300px; }
    .signatures-section { margin-top: 30px; page-break-inside: avoid; }
    .signatures-section h3 { color: #0d9488; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
    """
    
    # Construir HTML completo
    content = doc.get("content", "<p>Conteúdo não disponível</p>")
    
    html_content = f"""
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
        <meta charset="UTF-8">
        <title>{doc.get('title', 'Documento NR-1')}</title>
        <style>{pdf_css}</style>
    </head>
    <body>
        {content}
        {signatures_html}
    </body>
    </html>
    """
    
    try:
        from weasyprint import HTML
        
        pdf_buffer = io.BytesIO()
        HTML(string=html_content).write_pdf(pdf_buffer)
        pdf_buffer.seek(0)
        
        safe_title = doc.get('title', 'documento').replace(' ', '_').replace('/', '-')[:50]
        filename = f"{safe_title}_{documento_id[:8]}.pdf"
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"'
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar PDF: {str(e)}")


@router.get("/{company_id}/campanha/{campanha_id}/dossie/pdf")
async def gerar_dossie_campanha(
    company_id: str,
    campanha_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Gera PDF do dossiê completo de uma campanha/trilha"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Tentar buscar como trilha primeiro
    trilha = await db.trilhas_evidencias.find_one(
        {"id": campanha_id, "company_id": company_id},
        {"_id": 0}
    )
    
    # Se não for trilha, buscar como campanha em nr1_campaigns (usa company_id)
    campanha = await db.nr1_campaigns.find_one(
        {"id": campanha_id, "company_id": company_id},
        {"_id": 0}
    )
    
    # Se não encontrou, buscar em campanhas_nr1 (usa empresa_id)
    if not campanha:
        campanha = await db.campanhas_nr1.find_one(
            {"id": campanha_id, "empresa_id": company_id},
            {"_id": 0}
        )
    
    # Se ainda não encontrou, tentar buscar sem filtro de empresa (pode haver inconsistência)
    if not trilha and not campanha:
        campanha = await db.nr1_campaigns.find_one({"id": campanha_id}, {"_id": 0})
    if not trilha and not campanha:
        campanha = await db.campanhas_nr1.find_one({"id": campanha_id}, {"_id": 0})
    
    if not trilha and not campanha:
        raise HTTPException(status_code=404, detail="Campanha/Trilha não encontrada")
    
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": company_id}, {"_id": 0})
    if not empresa:
        empresa = await db.empresas.find_one({"empresa_id": company_id}, {"_id": 0})
    empresa_nome = empresa.get("razao_social") or empresa.get("name", "Empresa") if empresa else "Empresa"
    
    # Buscar todos os documentos - tentar múltiplas estratégias
    documentos = []
    nome_campanha = "Campanha NR-1"
    
    if trilha:
        documentos = await db.evidencias_documentos.find(
            {"trilha_id": campanha_id},
            {"_id": 0}
        ).sort("created_at", 1).to_list(100)
        nome_campanha = trilha.get("nome", "Trilha NR-1")
    else:
        # Tentar por campaign_id
        documentos = await db.evidencias_documentos.find(
            {"campaign_id": campanha_id},
            {"_id": 0}
        ).sort("created_at", 1).to_list(100)
        
        # Se não encontrou, buscar por company_id
        if not documentos:
            documentos = await db.evidencias_documentos.find(
                {"company_id": company_id},
                {"_id": 0}
            ).sort("created_at", 1).to_list(100)
        
        nome_campanha = campanha.get("name") or campanha.get("titulo", "Campanha NR-1")
    
    now = datetime.now(timezone.utc)
    data_formatada = now.strftime("%d/%m/%Y")
    
    # CSS
    pdf_css = """
    @page { size: A4; margin: 2cm; }
    body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 11pt; line-height: 1.5; color: #333; }
    .documento-nr1 { max-width: 100%; }
    .doc-header { text-align: center; border-bottom: 2px solid #0d9488; padding-bottom: 20px; margin-bottom: 30px; }
    .doc-header h1 { color: #0d9488; font-size: 20pt; margin: 0; font-weight: bold; }
    .doc-header h2 { color: #666; font-size: 14pt; margin: 8px 0; font-weight: normal; }
    .doc-header .empresa { font-size: 12pt; color: #999; margin-top: 10px; }
    .doc-body h3 { color: #0d9488; font-size: 13pt; border-bottom: 1px solid #ddd; padding-bottom: 5px; margin-top: 25px; margin-bottom: 15px; }
    .doc-body p { text-align: justify; margin: 10px 0; }
    .doc-footer .timestamp { font-size: 9pt; color: #999; text-align: center; margin-bottom: 30px; }
    .signatures-section { margin-top: 30px; page-break-inside: avoid; }
    .signature-item { display: inline-block; width: 45%; margin: 10px 2%; text-align: center; vertical-align: top; }
    .signature-item img { max-width: 150px; max-height: 60px; margin-bottom: 5px; }
    .empty-notice { text-align: center; padding: 50px; margin-top: 100px; border: 2px dashed #ddd; border-radius: 10px; }
    .empty-notice h2 { color: #999; }
    .empty-notice p { color: #666; font-size: 14pt; }
    """
    
    # Capa
    capa_html = f"""
    <div class="documento-nr1">
        <header class="doc-header" style="margin-top: 100px; margin-bottom: 100px;">
            <h1 style="font-size: 28pt;">DOSSIÊ DE EVIDÊNCIAS</h1>
            <h2 style="font-size: 18pt;">Gestão de Riscos Psicossociais - NR-1</h2>
            <p class="empresa" style="font-size: 16pt; margin-top: 30px;">{empresa_nome}</p>
            <p style="margin-top: 50px; font-size: 12pt; color: #666;">
                Campanha: {nome_campanha}<br/>
                Gerado em: {data_formatada}<br/>
                Total de documentos: {len(documentos)}
            </p>
        </header>
    </div>
    <div style="page-break-after: always;"></div>
    """
    
    # Se não há documentos, gerar PDF informativo
    if not documentos:
        empty_html = f"""
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8">
            <title>Dossiê NR-1 - {empresa_nome}</title>
            <style>{pdf_css}</style>
        </head>
        <body>
            {capa_html}
            <div class="empty-notice">
                <h2>Nenhum Documento Encontrado</h2>
                <p>Esta campanha ainda não possui documentos de evidência cadastrados.</p>
                <p style="font-size: 12pt; margin-top: 30px;">
                    Para gerar um dossiê completo, é necessário:<br/>
                    1. Registrar atas de reunião<br/>
                    2. Cadastrar evidências das ações do plano<br/>
                    3. Completar a trilha de gestão NR-1
                </p>
            </div>
        </body>
        </html>
        """
        
        try:
            from weasyprint import HTML
            
            pdf_buffer = io.BytesIO()
            HTML(string=empty_html).write_pdf(pdf_buffer)
            pdf_buffer.seek(0)
            
            safe_name = empresa_nome.replace(' ', '_')[:30]
            filename = f"Dossie_NR1_{safe_name}_{campanha_id[:8]}_vazio.pdf"
            
            return StreamingResponse(
                pdf_buffer,
                media_type="application/pdf",
                headers={
                    "Content-Disposition": f'attachment; filename="{filename}"'
                }
            )
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Erro ao gerar PDF: {str(e)}")
    
    # Sumário
    sumario_html = """
    <div class="documento-nr1">
        <h2 style="text-align: center; color: #0d9488;">SUMÁRIO</h2>
        <ol style="font-size: 12pt; line-height: 2;">
    """
    for i, doc in enumerate(documentos, 1):
        sumario_html += f"<li>{doc.get('title', 'Documento')}</li>"
    sumario_html += "</ol></div><div style='page-break-after: always;'></div>"
    
    # Documentos
    docs_html = ""
    for i, doc in enumerate(documentos, 1):
        # Buscar assinaturas
        signatures = await db.evidencias_assinaturas.find(
            {"document_id": doc.get("id"), "status": "signed"},
            {"_id": 0}
        ).to_list(50)
        
        signatures_html = ""
        if signatures:
            signatures_html = "<div class='signatures-section'><h3>Assinaturas</h3><div style='display: flex; flex-wrap: wrap;'>"
            for sig in signatures:
                sig_img = ""
                if sig.get("signature_image_path") and sig["signature_image_path"].startswith("data:image"):
                    sig_img = f'<img src="{sig["signature_image_path"]}" alt="Assinatura" style="max-width: 150px;" />'
                
                signed_at = sig.get("signed_at", "")
                if signed_at:
                    try:
                        dt = datetime.fromisoformat(signed_at.replace("Z", "+00:00"))
                        signed_at = dt.strftime("%d/%m/%Y às %H:%M")
                    except:
                        pass
                
                signatures_html += f"""
                <div class="signature-item">
                    {sig_img}
                    <div style="font-weight: bold;">{sig.get('signer_name', 'Assinante')}</div>
                    <div style="font-size: 8pt; color: #666;">{signed_at}</div>
                </div>
                """
            signatures_html += "</div></div>"
        
        content = doc.get("content", "<p>Conteúdo não disponível</p>")
        
        docs_html += f"""
        <div style="margin-bottom: 20px;">
            <p style="font-size: 10pt; color: #999;">Documento {i} de {len(documentos)}</p>
        </div>
        {content}
        {signatures_html}
        <div style="page-break-after: always;"></div>
        """
    
    # HTML completo
    html_content = f"""
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
        <meta charset="UTF-8">
        <title>Dossiê NR-1 - {empresa_nome}</title>
        <style>{pdf_css}</style>
    </head>
    <body>
        {capa_html}
        {sumario_html}
        {docs_html}
    </body>
    </html>
    """
    
    try:
        from weasyprint import HTML
        
        pdf_buffer = io.BytesIO()
        HTML(string=html_content).write_pdf(pdf_buffer)
        pdf_buffer.seek(0)
        
        safe_name = empresa_nome.replace(' ', '_')[:30]
        filename = f"Dossie_NR1_{safe_name}_{campanha_id[:8]}.pdf"
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"'
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar PDF: {str(e)}")
