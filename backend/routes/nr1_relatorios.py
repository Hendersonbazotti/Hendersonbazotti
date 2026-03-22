"""
Módulo de Relatórios NR-1
Geração, assinatura e arquivamento de relatórios de campanhas
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from typing import Optional, List
from datetime import datetime, timezone
from pydantic import BaseModel
import uuid
import io

router = APIRouter(prefix="/api/nr1/relatorios", tags=["Relatórios NR-1"])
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


# ============================================================
# MODELOS PYDANTIC
# ============================================================

class RelatorioGerarRequest(BaseModel):
    campaign_id: str
    titulo: Optional[str] = None
    incluir_setores: bool = True
    incluir_acoes: bool = True
    incluir_evidencias: bool = True


class AssinaturaRequest(BaseModel):
    documento_id: str
    signatarios: List[dict]  # [{nome, email, telefone, cargo}]
    enviar_email: bool = True
    enviar_sms: bool = False
    mensagem_personalizada: Optional[str] = None


class ArquivarRequest(BaseModel):
    documento_id: str
    trilha_id: Optional[str] = None


# ============================================================
# ENDPOINTS
# ============================================================

@router.post("/gerar")
async def gerar_relatorio(
    request: RelatorioGerarRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Gera um relatório NR-1 como documento real.
    Salva em evidencias_documentos com status 'pendente'.
    """
    if db is None or get_current_user is None:
        raise HTTPException(status_code=500, detail="Database ou autenticação não inicializado")
    
    # Obter usuário diretamente
    try:
        user = await get_current_user(credentials)
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Erro de autenticação: {str(e)}")
    
    company_id = user.get("empresa_id") or user.get("tenant_id")
    
    # Debug log
    print(f"[RELATORIO] User: {user.get('id')}, empresa_id: {user.get('empresa_id')}, tenant_id: {user.get('tenant_id')}")
    print(f"[RELATORIO] company_id usado: {company_id}")
    print(f"[RELATORIO] campaign_id solicitado: {request.campaign_id}")
    
    # 1. Buscar dados da campanha
    campanha = await db.nr1_campaigns.find_one(
        {"id": request.campaign_id, "company_id": company_id},
        {"_id": 0}
    )
    
    # Debug
    print(f"[RELATORIO] Campanha buscada: {campanha}")
    if not campanha:
        # Listar todas as campanhas para debug
        all_camps = await db.nr1_campaigns.find({}).to_list(10)
        print(f"[RELATORIO] Todas as campanhas: {all_camps}")
    
    if not campanha:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # 2. Buscar empresa
    empresa = await db.empresas.find_one(
        {"id": company_id},
        {"_id": 0, "nome": 1, "cnpj": 1, "cidade": 1, "estado": 1}
    )
    
    # 3. Buscar respostas da campanha
    respostas = await db.nr1_responses.find(
        {"campaign_id": request.campaign_id},
        {"_id": 0}
    ).to_list(1000)
    
    total_respostas = len(respostas)
    
    # 4. Calcular risco por setor
    setores_risco = {}
    for resp in respostas:
        setor = resp.get("department_id") or resp.get("setor") or "Geral"
        if setor not in setores_risco:
            setores_risco[setor] = {"baixo": 0, "medio": 0, "alto": 0, "total": 0}
        
        # Classificar baseado na média das respostas
        answers = resp.get("answers") or {}
        if answers:
            valores = [v for v in answers.values() if isinstance(v, (int, float))]
            if valores:
                media = sum(valores) / len(valores)
                if media <= 2:
                    setores_risco[setor]["baixo"] += 1
                elif media <= 3:
                    setores_risco[setor]["medio"] += 1
                else:
                    setores_risco[setor]["alto"] += 1
                setores_risco[setor]["total"] += 1
    
    # 5. Buscar estrutura de setores para nomes
    estrutura = await db.nr1_company_structure.find_one(
        {"company_id": company_id},
        {"_id": 0, "departments": 1}
    )
    dept_map = {}
    if estrutura and estrutura.get("departments"):
        dept_map = {d["id"]: d.get("name", d["id"]) for d in estrutura["departments"]}
    
    # 6. Gerar conteúdo HTML do relatório
    data_geracao = datetime.now(timezone.utc)
    titulo = request.titulo or f"Relatório NR-1 - {campanha.get('name', 'Campanha')}"
    
    setores_html = ""
    setores_list = []
    for setor_id, dados in setores_risco.items():
        if dados["total"] >= 5:  # Mínimo 5 respostas
            nome_setor = dept_map.get(setor_id, setor_id)
            nivel = "Alto" if dados["alto"] > dados["medio"] and dados["alto"] > dados["baixo"] else \
                    "Médio" if dados["medio"] > dados["baixo"] else "Baixo"
            setores_html += f"""
            <tr>
                <td>{nome_setor}</td>
                <td>{dados['total']}</td>
                <td style="color: {'#ef4444' if nivel == 'Alto' else '#f59e0b' if nivel == 'Médio' else '#22c55e'}">{nivel}</td>
                <td>{dados['alto']}</td>
                <td>{dados['medio']}</td>
                <td>{dados['baixo']}</td>
            </tr>
            """
            setores_list.append({
                "setor_id": setor_id,
                "nome": nome_setor,
                "total_respostas": dados["total"],
                "nivel_risco": nivel.lower(),
                "alto": dados["alto"],
                "medio": dados["medio"],
                "baixo": dados["baixo"]
            })
    
    conteudo_html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>{titulo}</title>
        <style>
            body {{ font-family: Arial, sans-serif; margin: 40px; color: #333; }}
            h1 {{ color: #0d9488; border-bottom: 2px solid #0d9488; padding-bottom: 10px; }}
            h2 {{ color: #334155; margin-top: 30px; }}
            table {{ width: 100%; border-collapse: collapse; margin: 20px 0; }}
            th, td {{ border: 1px solid #ddd; padding: 12px; text-align: left; }}
            th {{ background-color: #f1f5f9; }}
            .info-box {{ background: #f0fdfa; border: 1px solid #99f6e4; padding: 15px; border-radius: 8px; margin: 20px 0; }}
            .assinatura-area {{ margin-top: 60px; display: flex; justify-content: space-between; }}
            .assinatura-box {{ width: 30%; text-align: center; }}
            .assinatura-linha {{ border-top: 1px solid #333; padding-top: 10px; margin-top: 60px; }}
            .footer {{ margin-top: 40px; font-size: 12px; color: #666; border-top: 1px solid #ddd; padding-top: 10px; }}
        </style>
    </head>
    <body>
        <h1>{titulo}</h1>
        
        <div class="info-box">
            <strong>Empresa:</strong> {empresa.get('nome', 'N/A') if empresa else 'N/A'}<br>
            <strong>CNPJ:</strong> {empresa.get('cnpj', 'N/A') if empresa else 'N/A'}<br>
            <strong>Campanha:</strong> {campanha.get('name', 'N/A')}<br>
            <strong>Período:</strong> {campanha.get('start_date', 'N/A')} a {campanha.get('end_date', 'N/A')}<br>
            <strong>Total de Respostas:</strong> {total_respostas}<br>
            <strong>Data de Geração:</strong> {data_geracao.strftime('%d/%m/%Y às %H:%M')}
        </div>
        
        <h2>1. Resumo Executivo</h2>
        <p>
            Este relatório apresenta os resultados da avaliação de riscos psicossociais realizada 
            conforme as exigências da Norma Regulamentadora NR-1. A avaliação foi conduzida de forma 
            anônima, garantindo a confidencialidade das respostas individuais.
        </p>
        
        <h2>2. Análise por Setor</h2>
        <p>Setores com menos de 5 respostas não são exibidos para preservar o anonimato.</p>
        <table>
            <thead>
                <tr>
                    <th>Setor</th>
                    <th>Respostas</th>
                    <th>Nível de Risco</th>
                    <th>Alto</th>
                    <th>Médio</th>
                    <th>Baixo</th>
                </tr>
            </thead>
            <tbody>
                {setores_html if setores_html else '<tr><td colspan="6" style="text-align:center">Nenhum setor com dados suficientes</td></tr>'}
            </tbody>
        </table>
        
        <h2>3. Metodologia</h2>
        <p>
            A avaliação utilizou questionário validado com 15 perguntas abrangendo fatores como 
            carga de trabalho, autonomia, reconhecimento, relações interpessoais, equilíbrio 
            trabalho-vida e segurança no emprego. As respostas foram agregadas por setor para 
            identificar padrões de risco.
        </p>
        
        <h2>4. Recomendações</h2>
        <p>
            Com base nos resultados, recomenda-se a implementação de planos de ação específicos 
            para os setores identificados com risco médio ou alto. As ações devem ser documentadas 
            e acompanhadas com evidências para fins de compliance.
        </p>
        
        <h2>5. Assinaturas</h2>
        <p>Este documento deve ser assinado pelos responsáveis abaixo para validação oficial.</p>
        
        <div class="assinatura-area">
            <div class="assinatura-box">
                <div class="assinatura-linha">RH / Gestão de Pessoas</div>
            </div>
            <div class="assinatura-box">
                <div class="assinatura-linha">SESMT / Segurança</div>
            </div>
            <div class="assinatura-box">
                <div class="assinatura-linha">Direção</div>
            </div>
        </div>
        
        <div class="footer">
            <p>
                <strong>Nota Legal:</strong> Este relatório deve ser arquivado por 20 anos conforme 
                exigências da NR-1 e legislação trabalhista. Documento gerado pela plataforma NR-1 Social.
            </p>
            <p>ID do Documento: [DOC_ID] | Versão: 1.0</p>
        </div>
    </body>
    </html>
    """
    
    # 7. Criar documento em evidencias_documentos
    documento_id = f"rel-{uuid.uuid4().hex[:12]}"
    
    documento = {
        "id": documento_id,
        "tipo": "relatorio_nr1",
        "titulo": titulo,
        "descricao": f"Relatório de avaliação NR-1 da campanha {campanha.get('name', '')}",
        "company_id": company_id,
        "campaign_id": request.campaign_id,
        "campaign_name": campanha.get("name"),
        "conteudo_html": conteudo_html.replace("[DOC_ID]", documento_id),
        "conteudo_texto": None,  # Pode ser gerado se necessário
        "versao": 1,
        "status": "pendente",  # pendente → enviado → assinado → arquivado
        "imutavel": False,
        "dados_relatorio": {
            "total_respostas": total_respostas,
            "setores_analisados": len(setores_list),
            "setores": setores_list,
            "acoes_planejadas": 0  # Atualizado quando ações são vinculadas
        },
        "signatarios": [
            {"cargo": "RH / Gestão de Pessoas", "status": "pendente"},
            {"cargo": "SESMT / Segurança", "status": "pendente"},
            {"cargo": "Direção", "status": "pendente"}
        ],
        "trilha_id": None,
        "trilha_ordem": None,
        "created_at": data_geracao.isoformat(),
        "created_by": user.get("id") or user.get("email"),
        "updated_at": data_geracao.isoformat(),
        "enviado_em": None,
        "assinado_em": None,
        "arquivado_em": None
    }
    
    await db.evidencias_documentos.insert_one(documento)
    
    # Remover _id para resposta
    documento.pop("_id", None)
    
    return {
        "success": True,
        "message": "Relatório gerado com sucesso",
        "documento": documento
    }


@router.get("/{documento_id}")
async def obter_relatorio(
    documento_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Obtém um relatório específico"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    company_id = user.get("empresa_id") or user.get("tenant_id")
    
    documento = await db.evidencias_documentos.find_one(
        {"id": documento_id, "company_id": company_id, "tipo": "relatorio_nr1"},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Relatório não encontrado")
    
    return documento


@router.get("/{documento_id}/pdf")
async def download_pdf(
    documento_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Gera e baixa o PDF do relatório"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    company_id = user.get("empresa_id") or user.get("tenant_id")
    
    documento = await db.evidencias_documentos.find_one(
        {"id": documento_id, "company_id": company_id, "tipo": "relatorio_nr1"},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Relatório não encontrado")
    
    html_content = documento.get("conteudo_html", "")
    
    # Tentar usar weasyprint, senão retorna HTML
    try:
        from weasyprint import HTML
        pdf_bytes = HTML(string=html_content).write_pdf()
        
        return StreamingResponse(
            io.BytesIO(pdf_bytes),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="relatorio-nr1-{documento_id}.pdf"'
            }
        )
    except ImportError:
        # Se weasyprint não estiver instalado, retorna HTML para impressão
        return StreamingResponse(
            io.BytesIO(html_content.encode('utf-8')),
            media_type="text/html",
            headers={
                "Content-Disposition": f'inline; filename="relatorio-nr1-{documento_id}.html"'
            }
        )


@router.get("/campanha/{campaign_id}")
async def listar_relatorios_campanha(
    campaign_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista todos os relatórios de uma campanha"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    company_id = user.get("empresa_id") or user.get("tenant_id")
    
    documentos = await db.evidencias_documentos.find(
        {"campaign_id": campaign_id, "company_id": company_id, "tipo": "relatorio_nr1"},
        {"_id": 0, "conteudo_html": 0}  # Excluir HTML para performance
    ).sort("created_at", -1).to_list(50)
    
    return documentos


@router.put("/{documento_id}/status")
async def atualizar_status(
    documento_id: str,
    status: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Atualiza o status de um relatório"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    status_validos = ["pendente", "enviado", "assinado", "arquivado"]
    if status not in status_validos:
        raise HTTPException(status_code=400, detail=f"Status inválido. Use: {status_validos}")
    
    user = await get_user_from_token(credentials)
    company_id = user.get("empresa_id") or user.get("tenant_id")
    
    documento = await db.evidencias_documentos.find_one(
        {"id": documento_id, "company_id": company_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    if documento.get("imutavel"):
        raise HTTPException(status_code=403, detail="Documento imutável não pode ser alterado")
    
    update_data = {
        "status": status,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Marcar timestamps específicos
    if status == "enviado":
        update_data["enviado_em"] = datetime.now(timezone.utc).isoformat()
    elif status == "assinado":
        update_data["assinado_em"] = datetime.now(timezone.utc).isoformat()
    elif status == "arquivado":
        update_data["arquivado_em"] = datetime.now(timezone.utc).isoformat()
        update_data["imutavel"] = True  # Torna imutável ao arquivar
    
    await db.evidencias_documentos.update_one(
        {"id": documento_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": f"Status atualizado para {status}"}


@router.post("/{documento_id}/arquivar")
async def arquivar_relatorio(
    documento_id: str,
    trilha_id: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Arquiva um relatório assinado"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    company_id = user.get("empresa_id") or user.get("tenant_id")
    
    documento = await db.evidencias_documentos.find_one(
        {"id": documento_id, "company_id": company_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    if documento.get("status") != "assinado":
        raise HTTPException(status_code=400, detail="Documento precisa estar assinado para arquivar")
    
    update_data = {
        "status": "arquivado",
        "arquivado_em": datetime.now(timezone.utc).isoformat(),
        "imutavel": True,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if trilha_id:
        update_data["trilha_id"] = trilha_id
    
    await db.evidencias_documentos.update_one(
        {"id": documento_id},
        {"$set": update_data}
    )
    
    return {
        "success": True,
        "message": "Relatório arquivado com sucesso",
        "imutavel": True
    }


@router.post("/{documento_id}/enviar-assinatura")
async def enviar_para_assinatura(
    documento_id: str,
    signatarios: List[dict],
    enviar_email: bool = True,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Envia o relatório para assinatura dos responsáveis.
    Cria solicitações de assinatura e atualiza status do documento.
    
    signatarios: Lista de dicts com {nome, email, telefone, cargo}
    """
    if db is None or get_current_user is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    try:
        user = await get_current_user(credentials)
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Erro de autenticação: {str(e)}")
    
    company_id = user.get("empresa_id") or user.get("tenant_id")
    
    # Buscar documento
    documento = await db.evidencias_documentos.find_one(
        {"id": documento_id, "company_id": company_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    if documento.get("status") not in ["pendente", "enviado"]:
        raise HTTPException(status_code=400, detail=f"Documento com status '{documento.get('status')}' não pode ser enviado para assinatura")
    
    if documento.get("imutavel"):
        raise HTTPException(status_code=403, detail="Documento imutável não pode ser alterado")
    
    now = datetime.now(timezone.utc)
    solicitacoes_criadas = []
    
    # Criar solicitação para cada signatário
    for sig in signatarios:
        if not sig.get("nome") or not (sig.get("email") or sig.get("telefone")):
            continue
        
        token = uuid.uuid4().hex[:16]
        
        solicitacao = {
            "id": f"sol-{uuid.uuid4().hex[:12]}",
            "token": token,
            "documento_id": documento_id,
            "documento_tipo": "relatorio_nr1",
            "documento_titulo": documento.get("titulo"),
            "company_id": company_id,
            "signatario_nome": sig.get("nome"),
            "signatario_email": sig.get("email"),
            "signatario_telefone": sig.get("telefone"),
            "signatario_cargo": sig.get("cargo"),
            "status": "pendente",
            "created_at": now.isoformat(),
            "assinado_em": None,
            "ip_assinatura": None
        }
        
        await db.solicitacoes_assinatura.insert_one(solicitacao)
        
        # Montar link de assinatura
        link = f"/assinar/{token}"
        
        solicitacoes_criadas.append({
            "nome": sig.get("nome"),
            "cargo": sig.get("cargo"),
            "email": sig.get("email"),
            "link": link,
            "token": token
        })
        
        # TODO: Aqui integraria com serviço de e-mail real (SendGrid, etc)
        # Por enquanto, apenas loga
        print(f"[ASSINATURA] Enviar para {sig.get('email')}: {link}")
    
    # Atualizar documento
    signatarios_atualizados = documento.get("signatarios", [])
    for sol in solicitacoes_criadas:
        for s in signatarios_atualizados:
            if s.get("cargo") == sol.get("cargo"):
                s["status"] = "enviado"
                s["email"] = sol.get("email")
                s["token"] = sol.get("token")
                break
    
    await db.evidencias_documentos.update_one(
        {"id": documento_id},
        {"$set": {
            "status": "enviado",
            "enviado_em": now.isoformat(),
            "signatarios": signatarios_atualizados,
            "updated_at": now.isoformat()
        }}
    )
    
    return {
        "success": True,
        "message": f"Enviado para {len(solicitacoes_criadas)} signatário(s)",
        "solicitacoes": solicitacoes_criadas,
        "documento_status": "enviado"
    }


@router.post("/assinar/{token}")
async def assinar_documento(
    token: str,
    nome_confirmacao: str,
    aceite_termos: bool = True
):
    """
    Endpoint público para assinar um documento.
    Recebe o token único e registra a assinatura.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Buscar solicitação pelo token
    solicitacao = await db.solicitacoes_assinatura.find_one(
        {"token": token},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Link de assinatura inválido ou expirado")
    
    if solicitacao.get("status") == "assinado":
        raise HTTPException(status_code=400, detail="Este documento já foi assinado")
    
    if not aceite_termos:
        raise HTTPException(status_code=400, detail="É necessário aceitar os termos para assinar")
    
    now = datetime.now(timezone.utc)
    
    # Atualizar solicitação
    await db.solicitacoes_assinatura.update_one(
        {"token": token},
        {"$set": {
            "status": "assinado",
            "assinado_em": now.isoformat(),
            "nome_confirmacao": nome_confirmacao
        }}
    )
    
    # Verificar se todos assinaram e atualizar documento
    documento_id = solicitacao.get("documento_id")
    todas_solicitacoes = await db.solicitacoes_assinatura.find(
        {"documento_id": documento_id}
    ).to_list(10)
    
    todas_assinadas = all(s.get("status") == "assinado" for s in todas_solicitacoes)
    
    # Atualizar signatário no documento
    documento = await db.evidencias_documentos.find_one({"id": documento_id})
    if documento:
        signatarios = documento.get("signatarios", [])
        for s in signatarios:
            if s.get("token") == token:
                s["status"] = "assinado"
                s["assinado_em"] = now.isoformat()
                s["nome_confirmacao"] = nome_confirmacao
                break
        
        update_doc = {
            "signatarios": signatarios,
            "updated_at": now.isoformat()
        }
        
        if todas_assinadas:
            update_doc["status"] = "assinado"
            update_doc["assinado_em"] = now.isoformat()
        
        await db.evidencias_documentos.update_one(
            {"id": documento_id},
            {"$set": update_doc}
        )
    
    return {
        "success": True,
        "message": "Documento assinado com sucesso!",
        "todas_assinaturas_completas": todas_assinadas,
        "documento_id": documento_id
    }


@router.get("/status-assinaturas/{documento_id}")
async def verificar_status_assinaturas(
    documento_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Verifica o status das assinaturas de um documento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    try:
        user = await get_current_user(credentials)
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))
    
    company_id = user.get("empresa_id") or user.get("tenant_id")
    
    documento = await db.evidencias_documentos.find_one(
        {"id": documento_id, "company_id": company_id},
        {"_id": 0, "id": 1, "titulo": 1, "status": 1, "signatarios": 1}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    solicitacoes = await db.solicitacoes_assinatura.find(
        {"documento_id": documento_id},
        {"_id": 0}
    ).to_list(10)
    
    return {
        "documento": documento,
        "solicitacoes": solicitacoes,
        "total_pendentes": sum(1 for s in solicitacoes if s.get("status") == "pendente"),
        "total_assinados": sum(1 for s in solicitacoes if s.get("status") == "assinado")
    }
