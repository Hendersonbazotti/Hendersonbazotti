"""
Módulo de Documentos em Trânsito - Bloco 8
Hub central de documentos pendentes de assinatura/arquivamento
"""

from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from typing import Optional, List, Dict
from datetime import datetime, timezone
from pydantic import BaseModel
import uuid
import copy

router = APIRouter(prefix="/api/documentos-transito", tags=["Documentos em Trânsito"])

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============================================================
# MODELOS PYDANTIC
# ============================================================

class Destinatario(BaseModel):
    id: str
    nome: str
    email: Optional[str] = None
    telefone: Optional[str] = None
    cargo: Optional[str] = None
    status: str = "pendente"  # pendente | enviado | visualizado | assinado
    enviado_em: Optional[str] = None
    visualizado_em: Optional[str] = None
    assinado_em: Optional[str] = None


class DocumentoTransitoCreate(BaseModel):
    titulo: str
    descricao: Optional[str] = None
    origem_tipo: str  # campanha | portal | biblioteca | manual
    origem_id: Optional[str] = None
    documento_html: Optional[str] = None
    documento_texto: Optional[str] = None
    campaign_id: Optional[str] = None
    setor_id: Optional[str] = None
    acao_id: Optional[str] = None
    codigo_template: Optional[str] = None
    trilha_ordem: Optional[int] = None
    destinatarios: Optional[List[dict]] = []


class DocumentoTransitoUpdate(BaseModel):
    titulo: Optional[str] = None
    descricao: Optional[str] = None
    documento_html: Optional[str] = None
    documento_texto: Optional[str] = None


class AssinaturaRequest(BaseModel):
    destinatario_id: str
    nome_assinante: str
    email_assinante: Optional[str] = None
    aceite_termos: bool = False


# ============================================================
# CONSTANTES
# ============================================================

STATUS_DOCUMENTO = ["rascunho", "pendente", "enviado", "assinado", "arquivado"]

ORIGEM_TIPOS = ["campanha", "portal", "biblioteca", "manual"]

# Ordem da trilha de documentos
TRILHA_ORDEM = {
    "ata_abertura": 1,
    "comunicado_envio": 2,
    "comprovante_participacao": 3,
    "relatorio_risco": 4,
    "plano_acao": 5,
    "ata_execucao": 6,
    "ata_comite": 7,
    "dossie_final": 8
}


# ============================================================
# ENDPOINTS
# ============================================================

@router.get("")
async def listar_documentos(
    empresa_id: Optional[str] = None,
    status: Optional[str] = None,
    origem_tipo: Optional[str] = None,
    campaign_id: Optional[str] = None
):
    """Lista todos os documentos em trânsito com filtros opcionais."""
    filtro = {}
    
    if empresa_id:
        filtro["empresa_id"] = empresa_id
    if status:
        filtro["status_geral"] = status
    if origem_tipo:
        filtro["origem_tipo"] = origem_tipo
    if campaign_id:
        filtro["campaign_id"] = campaign_id
    
    documentos = await db.documentos_transito.find(
        filtro,
        {"_id": 0}
    ).sort("criado_em", -1).to_list(500)
    
    return {
        "total": len(documentos),
        "documentos": documentos
    }


@router.get("/{documento_id}")
async def get_documento(documento_id: str):
    """Retorna um documento específico."""
    documento = await db.documentos_transito.find_one(
        {"id": documento_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    return documento


@router.post("")
async def criar_documento(doc: DocumentoTransitoCreate):
    """Cria um novo documento em trânsito."""
    agora = datetime.now(timezone.utc).isoformat()
    
    # Preparar destinatários
    destinatarios_preparados = []
    for dest in (doc.destinatarios or []):
        destinatarios_preparados.append({
            "id": str(uuid.uuid4()),
            "nome": dest.get("nome", ""),
            "email": dest.get("email"),
            "telefone": dest.get("telefone"),
            "cargo": dest.get("cargo"),
            "status": "pendente",
            "enviado_em": None,
            "visualizado_em": None,
            "assinado_em": None
        })
    
    novo_documento = {
        "id": str(uuid.uuid4()),
        "empresa_id": doc.origem_id,  # Será sobrescrito se vier da campanha
        "origem_tipo": doc.origem_tipo,
        "origem_id": doc.origem_id,
        "titulo": doc.titulo,
        "descricao": doc.descricao,
        "documento_html": doc.documento_html,
        "documento_texto": doc.documento_texto,
        "anexos": [],
        "destinatarios": destinatarios_preparados,
        "status_geral": "rascunho",
        "campaign_id": doc.campaign_id,
        "setor_id": doc.setor_id,
        "acao_id": doc.acao_id,
        "codigo_template": doc.codigo_template,
        "trilha_ordem": doc.trilha_ordem or TRILHA_ORDEM.get(doc.codigo_template, 99),
        "criado_por": None,
        "criado_em": agora,
        "enviado_em": None,
        "assinado_em": None,
        "arquivado_em": None,
        "atualizado_em": agora,
        "historico": [{
            "acao": "criado",
            "data": agora,
            "usuario": None,
            "detalhes": f"Documento criado - origem: {doc.origem_tipo}"
        }]
    }
    
    # Se vier de uma campanha, buscar empresa_id
    if doc.campaign_id:
        campaign = await db.nr1_campaigns.find_one({"id": doc.campaign_id}, {"_id": 0})
        if campaign:
            novo_documento["empresa_id"] = campaign.get("company_id") or campaign.get("tenant_id")
    
    await db.documentos_transito.insert_one(copy.deepcopy(novo_documento))
    
    return novo_documento


# ============================================================
# CRIAR DOCUMENTO A PARTIR DE ATA DE REUNIÃO
# ============================================================

class CriarDocumentoDeAtaRequest(BaseModel):
    ata_id: str
    titulo: str
    tipo: Optional[str] = "reuniao"
    conteudo: Optional[str] = None
    data_reuniao: Optional[str] = None
    participantes: Optional[List[dict]] = []
    setor: Optional[str] = None


@router.post("/criar-de-ata")
async def criar_documento_de_ata(data: CriarDocumentoDeAtaRequest):
    """
    Cria um documento em Documentos em Trânsito a partir de uma Ata de Reunião.
    Este documento ficará pendente de assinatura.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurada")
    
    # Verificar se já existe documento para esta ata
    existente = await db.documentos_transito.find_one({
        "origem_id": data.ata_id,
        "origem_tipo": "ata_reuniao"
    })
    
    if existente:
        return {
            "message": "Documento já existe para esta ata",
            "documento_id": existente.get("id"),
            "status": existente.get("status_geral")
        }
    
    agora = datetime.now(timezone.utc).isoformat()
    doc_id = str(uuid.uuid4())
    
    # Criar destinatários a partir dos participantes
    destinatarios = []
    for p in data.participantes or []:
        destinatarios.append({
            "id": str(uuid.uuid4()),
            "nome": p.get("name") or p.get("nome") or "Participante",
            "email": p.get("email"),
            "telefone": p.get("phone") or p.get("telefone"),
            "cargo": p.get("role") or p.get("cargo"),
            "status": "pendente",
            "enviado_em": None,
            "assinado_em": None
        })
    
    # Gerar nome do arquivo padrão
    data_doc = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    tipo_upper = (data.tipo or "REUNIAO").upper().replace("_", "-")
    setor_nome = (data.setor or "GERAL").upper().replace(" ", "-")
    nome_arquivo = f"{data_doc}__ATA-{tipo_upper}__{setor_nome}__{doc_id[:8]}.pdf"
    
    novo_documento = {
        "id": doc_id,
        "titulo": data.titulo,
        "descricao": f"Ata de {data.tipo or 'Reunião'} - {data.setor or 'Geral'}",
        "tipo": "ATA",
        "origem_tipo": "ata_reuniao",
        "origem_id": data.ata_id,
        "documento_texto": data.conteudo,
        "destinatarios": destinatarios,
        "status_geral": "pendente",
        "exige_assinatura": True,
        "setor_nome": data.setor,
        "data_referencia": data.data_reuniao,
        "nome_arquivo": nome_arquivo,
        "criado_em": agora,
        "atualizado_em": agora,
        "enviado_em": None,
        "assinado_em": None,
        "arquivado_em": None,
        "historico": [{
            "acao": "criado",
            "data": agora,
            "usuario": None,
            "detalhes": f"Documento criado a partir de Ata de Reunião: {data.titulo}"
        }]
    }
    
    await db.documentos_transito.insert_one(copy.deepcopy(novo_documento))
    
    # Atualizar a ata original com referência ao documento
    await db.atas.update_one(
        {"id": data.ata_id},
        {"$set": {
            "documento_transito_id": doc_id,
            "documento_transito_status": "pendente",
            "updated_at": agora
        }}
    )
    
    return {
        "success": True,
        "message": "Documento criado em Documentos em Trânsito",
        "documento_id": doc_id,
        "nome_arquivo": nome_arquivo,
        "destinatarios_count": len(destinatarios)
    }


# ============================================================
# CRIAR DOCUMENTO A PARTIR DE PLANO DE AÇÃO
# ============================================================

class CriarDocumentoDePlanoAcaoRequest(BaseModel):
    plano_id: str
    titulo: str
    setor_id: Optional[str] = None
    setor_nome: Optional[str] = None
    empresa_id: Optional[str] = None
    campanha_id: Optional[str] = None
    acoes: Optional[List[dict]] = []
    funcionarios: Optional[List[dict]] = []


@router.post("/criar-de-plano-acao")
async def criar_documento_de_plano_acao(data: CriarDocumentoDePlanoAcaoRequest):
    """
    Cria um documento em Documentos em Trânsito a partir de um Plano de Ação.
    Este documento ficará pendente de assinatura pelos funcionários do setor.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurada")
    
    # Verificar se já existe documento para este plano
    existente = await db.documentos_transito.find_one({
        "origem_id": data.plano_id,
        "origem_tipo": "plano_acao"
    })
    
    if existente:
        return {
            "message": "Documento já existe para este plano de ação",
            "documento_id": existente.get("id"),
            "status": existente.get("status_geral")
        }
    
    agora = datetime.now(timezone.utc).isoformat()
    doc_id = str(uuid.uuid4())
    
    # Criar destinatários a partir dos funcionários
    destinatarios = []
    for f in data.funcionarios or []:
        destinatarios.append({
            "id": str(uuid.uuid4()),
            "nome": f.get("nome") or f.get("name") or "Funcionário",
            "email": f.get("email"),
            "telefone": f.get("telefone") or f.get("phone"),
            "cargo": f.get("cargo") or f.get("role"),
            "status": "pendente",
            "enviado_em": None,
            "assinado_em": None
        })
    
    # Gerar nome do arquivo padrão
    data_doc = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    setor_nome = (data.setor_nome or "GERAL").upper().replace(" ", "-")
    nome_arquivo = f"{data_doc}__PLANO-ACAO__{setor_nome}__{doc_id[:8]}.pdf"
    
    # Criar descrição com resumo das ações
    acoes_resumo = []
    for acao in (data.acoes or [])[:5]:
        titulo_acao = acao.get("titulo") or acao.get("name") or acao.get("descricao", "")[:50]
        acoes_resumo.append(f"• {titulo_acao}")
    
    descricao = f"Plano de Ação para {data.setor_nome or 'Setor'}\n" + "\n".join(acoes_resumo)
    if len(data.acoes or []) > 5:
        descricao += f"\n... e mais {len(data.acoes) - 5} ações"
    
    novo_documento = {
        "id": doc_id,
        "titulo": data.titulo,
        "descricao": descricao,
        "tipo": "PLANO",
        "origem_tipo": "plano_acao",
        "origem_id": data.plano_id,
        "destinatarios": destinatarios,
        "status_geral": "pendente",
        "exige_assinatura": True,
        "empresa_id": data.empresa_id,
        "campaign_id": data.campanha_id,
        "setor_id": data.setor_id,
        "setor_nome": data.setor_nome,
        "nome_arquivo": nome_arquivo,
        "conteudo": {
            "acoes": data.acoes,
            "total_acoes": len(data.acoes or []),
            "funcionarios_notificados": len(destinatarios)
        },
        "criado_em": agora,
        "atualizado_em": agora,
        "enviado_em": None,
        "assinado_em": None,
        "arquivado_em": None,
        "historico": [{
            "acao": "criado",
            "data": agora,
            "usuario": None,
            "detalhes": f"Documento criado a partir de Plano de Ação: {data.titulo}"
        }]
    }
    
    await db.documentos_transito.insert_one(copy.deepcopy(novo_documento))
    
    # Atualizar o plano original com referência ao documento
    if data.plano_id:
        await db.planos_acao.update_one(
            {"id": data.plano_id},
            {"$set": {
                "documento_transito_id": doc_id,
                "documento_transito_status": "pendente",
                "updated_at": agora
            }}
        )
    
    return {
        "success": True,
        "message": "Plano de Ação registrado em Documentos em Trânsito",
        "documento_id": doc_id,
        "nome_arquivo": nome_arquivo,
        "destinatarios_count": len(destinatarios)
    }


@router.put("/{documento_id}")
async def atualizar_documento(documento_id: str, doc: DocumentoTransitoUpdate):
    """Atualiza um documento (apenas se não estiver assinado/arquivado)."""
    documento = await db.documentos_transito.find_one(
        {"id": documento_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    # Verificar imutabilidade
    if documento.get("status_geral") in ["assinado", "arquivado"]:
        raise HTTPException(
            status_code=403,
            detail="Documento assinado ou arquivado não pode ser editado. Apenas adendos podem ser anexados."
        )
    
    agora = datetime.now(timezone.utc).isoformat()
    
    atualizacoes = {"atualizado_em": agora}
    if doc.titulo:
        atualizacoes["titulo"] = doc.titulo
    if doc.descricao is not None:
        atualizacoes["descricao"] = doc.descricao
    if doc.documento_html is not None:
        atualizacoes["documento_html"] = doc.documento_html
    if doc.documento_texto is not None:
        atualizacoes["documento_texto"] = doc.documento_texto
    
    # Adicionar ao histórico
    await db.documentos_transito.update_one(
        {"id": documento_id},
        {
            "$set": atualizacoes,
            "$push": {
                "historico": {
                    "acao": "editado",
                    "data": agora,
                    "usuario": None,
                    "detalhes": "Documento atualizado"
                }
            }
        }
    )
    
    documento_atualizado = await db.documentos_transito.find_one(
        {"id": documento_id},
        {"_id": 0}
    )
    
    return documento_atualizado


@router.post("/{documento_id}/enviar")
async def enviar_para_assinatura(documento_id: str):
    """Envia documento para assinatura dos destinatários."""
    documento = await db.documentos_transito.find_one(
        {"id": documento_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    if documento.get("status_geral") in ["assinado", "arquivado"]:
        raise HTTPException(status_code=400, detail="Documento já está assinado ou arquivado")
    
    if not documento.get("destinatarios"):
        raise HTTPException(status_code=400, detail="Documento não possui destinatários")
    
    agora = datetime.now(timezone.utc).isoformat()
    
    # Atualizar status dos destinatários para "enviado"
    destinatarios_atualizados = []
    for dest in documento.get("destinatarios", []):
        dest["status"] = "enviado"
        dest["enviado_em"] = agora
        destinatarios_atualizados.append(dest)
    
    await db.documentos_transito.update_one(
        {"id": documento_id},
        {
            "$set": {
                "status_geral": "enviado",
                "destinatarios": destinatarios_atualizados,
                "enviado_em": agora,
                "atualizado_em": agora
            },
            "$push": {
                "historico": {
                    "acao": "enviado",
                    "data": agora,
                    "usuario": None,
                    "detalhes": f"Documento enviado para {len(destinatarios_atualizados)} destinatário(s)"
                }
            }
        }
    )
    
    return {
        "success": True,
        "message": f"Documento enviado para {len(destinatarios_atualizados)} destinatário(s)",
        "status": "enviado"
    }


@router.post("/{documento_id}/assinar")
async def assinar_documento(documento_id: str, assinatura: AssinaturaRequest):
    """Registra assinatura de um destinatário."""
    documento = await db.documentos_transito.find_one(
        {"id": documento_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    if documento.get("status_geral") == "arquivado":
        raise HTTPException(status_code=400, detail="Documento já está arquivado")
    
    if not assinatura.aceite_termos:
        raise HTTPException(status_code=400, detail="É necessário aceitar os termos para assinar")
    
    agora = datetime.now(timezone.utc).isoformat()
    
    # Atualizar destinatário específico
    destinatarios = documento.get("destinatarios", [])
    destinatario_encontrado = False
    todos_assinados = True
    
    for dest in destinatarios:
        if dest.get("id") == assinatura.destinatario_id:
            dest["status"] = "assinado"
            dest["assinado_em"] = agora
            dest["nome_assinatura"] = assinatura.nome_assinante
            dest["email_assinatura"] = assinatura.email_assinante
            destinatario_encontrado = True
        
        if dest.get("status") != "assinado":
            todos_assinados = False
    
    if not destinatario_encontrado:
        raise HTTPException(status_code=404, detail="Destinatário não encontrado")
    
    # Se todos assinaram, atualizar status geral
    novo_status = "assinado" if todos_assinados else documento.get("status_geral")
    
    atualizacoes = {
        "destinatarios": destinatarios,
        "atualizado_em": agora
    }
    
    if todos_assinados:
        atualizacoes["status_geral"] = "assinado"
        atualizacoes["assinado_em"] = agora
    
    await db.documentos_transito.update_one(
        {"id": documento_id},
        {
            "$set": atualizacoes,
            "$push": {
                "historico": {
                    "acao": "assinado",
                    "data": agora,
                    "usuario": assinatura.nome_assinante,
                    "detalhes": f"Assinatura registrada por {assinatura.nome_assinante}"
                }
            }
        }
    )
    
    return {
        "success": True,
        "message": "Assinatura registrada com sucesso",
        "status_geral": novo_status,
        "todos_assinaram": todos_assinados
    }


@router.post("/{documento_id}/arquivar")
async def arquivar_documento(documento_id: str):
    """Arquiva documento e envia para a trilha da campanha."""
    documento = await db.documentos_transito.find_one(
        {"id": documento_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    if documento.get("status_geral") == "arquivado":
        raise HTTPException(status_code=400, detail="Documento já está arquivado")
    
    agora = datetime.now(timezone.utc).isoformat()
    
    # Atualizar status para arquivado
    await db.documentos_transito.update_one(
        {"id": documento_id},
        {
            "$set": {
                "status_geral": "arquivado",
                "arquivado_em": agora,
                "atualizado_em": agora
            },
            "$push": {
                "historico": {
                    "acao": "arquivado",
                    "data": agora,
                    "usuario": None,
                    "detalhes": "Documento arquivado na trilha da campanha"
                }
            }
        }
    )
    
    # Se houver campaign_id, registrar na trilha de evidências
    if documento.get("campaign_id"):
        evidencia_registro = {
            "id": str(uuid.uuid4()),
            "empresa_id": documento.get("empresa_id"),
            "campaign_id": documento.get("campaign_id"),
            "origem": "documentos_transito",
            "origem_id": documento_id,
            "titulo": documento.get("titulo"),
            "descricao": documento.get("descricao"),
            "codigo_template": documento.get("codigo_template"),
            "trilha_ordem": documento.get("trilha_ordem", 99),
            "status": "arquivado",
            "documento_texto": documento.get("documento_texto"),
            "documento_html": documento.get("documento_html"),
            "anexos": documento.get("anexos", []),
            "assinaturas": [
                {
                    "nome": d.get("nome_assinatura") or d.get("nome"),
                    "data": d.get("assinado_em")
                }
                for d in documento.get("destinatarios", [])
                if d.get("status") == "assinado"
            ],
            "criado_em": agora
        }
        
        await db.trilha_evidencias.insert_one(copy.deepcopy(evidencia_registro))
    
    return {
        "success": True,
        "message": "Documento arquivado com sucesso",
        "status": "arquivado",
        "enviado_para_trilha": bool(documento.get("campaign_id"))
    }


@router.post("/{documento_id}/anexar")
async def anexar_adendo(documento_id: str, titulo: str = Form(...), descricao: str = Form(None)):
    """Anexa um adendo/anexo ao documento (permitido mesmo após assinatura)."""
    documento = await db.documentos_transito.find_one(
        {"id": documento_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    agora = datetime.now(timezone.utc).isoformat()
    
    novo_anexo = {
        "id": str(uuid.uuid4()),
        "titulo": titulo,
        "descricao": descricao,
        "tipo": "adendo",
        "criado_em": agora
    }
    
    await db.documentos_transito.update_one(
        {"id": documento_id},
        {
            "$push": {
                "anexos": novo_anexo,
                "historico": {
                    "acao": "anexo_adicionado",
                    "data": agora,
                    "usuario": None,
                    "detalhes": f"Adendo anexado: {titulo}"
                }
            },
            "$set": {"atualizado_em": agora}
        }
    )
    
    return {
        "success": True,
        "message": "Adendo anexado com sucesso",
        "anexo": novo_anexo
    }


@router.post("/{documento_id}/destinatario")
async def adicionar_destinatario(documento_id: str, nome: str, email: str = None, telefone: str = None, cargo: str = None):
    """Adiciona um novo destinatário ao documento."""
    documento = await db.documentos_transito.find_one(
        {"id": documento_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    if documento.get("status_geral") in ["assinado", "arquivado"]:
        raise HTTPException(status_code=400, detail="Não é possível adicionar destinatários a documento assinado/arquivado")
    
    agora = datetime.now(timezone.utc).isoformat()
    
    novo_destinatario = {
        "id": str(uuid.uuid4()),
        "nome": nome,
        "email": email,
        "telefone": telefone,
        "cargo": cargo,
        "status": "pendente",
        "enviado_em": None,
        "visualizado_em": None,
        "assinado_em": None
    }
    
    await db.documentos_transito.update_one(
        {"id": documento_id},
        {
            "$push": {
                "destinatarios": novo_destinatario,
                "historico": {
                    "acao": "destinatario_adicionado",
                    "data": agora,
                    "usuario": None,
                    "detalhes": f"Destinatário adicionado: {nome}"
                }
            },
            "$set": {"atualizado_em": agora}
        }
    )
    
    return {
        "success": True,
        "message": "Destinatário adicionado",
        "destinatario": novo_destinatario
    }


@router.delete("/{documento_id}")
async def excluir_documento(documento_id: str):
    """Exclui um documento (apenas rascunho ou pendente)."""
    documento = await db.documentos_transito.find_one(
        {"id": documento_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    if documento.get("status_geral") not in ["rascunho", "pendente"]:
        raise HTTPException(
            status_code=400,
            detail="Apenas documentos em rascunho ou pendente podem ser excluídos"
        )
    
    await db.documentos_transito.delete_one({"id": documento_id})
    
    return {"success": True, "message": "Documento excluído"}


# ============================================================
# GERAÇÃO AUTOMÁTICA DE DOCUMENTOS
# ============================================================

@router.post("/gerar/ata-abertura/{campaign_id}")
async def gerar_ata_abertura(campaign_id: str):
    """Gera Ata de Abertura de Campanha automaticamente."""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    agora = datetime.now(timezone.utc)
    
    documento_texto = f"""
ATA DE ABERTURA DE CAMPANHA NR-1
================================

IDENTIFICAÇÃO
- Campanha: {campaign.get('name', 'Avaliação NR-1')}
- ID: {campaign_id}
- Data de Início: {campaign.get('start_date', agora.strftime('%d/%m/%Y'))}
- Data de Término Prevista: {campaign.get('end_date', 'A definir')}

OBJETIVO
Realizar avaliação de riscos psicossociais conforme Norma Regulamentadora NR-1,
identificando fatores de risco e propondo ações preventivas e corretivas.

ESCOPO
- Total de colaboradores contemplados: {campaign.get('total_employees', 0)}
- Método de coleta: Questionário eletrônico anônimo
- Período de coleta: {campaign.get('start_date', '')} a {campaign.get('end_date', '')}

RESPONSABILIDADES
- Coordenação: RH / SESMT
- Análise técnica: Profissional de SST
- Implementação de ações: Gestores de área

COMPROMISSOS
1. Garantir sigilo das respostas individuais
2. Comunicar resultados de forma transparente
3. Elaborar plano de ação para riscos identificados
4. Acompanhar implementação das ações

Data de geração: {agora.strftime('%d/%m/%Y %H:%M')}

_________________________________
Responsável pela Campanha

_________________________________
Direção / RH
""".strip()
    
    novo_doc = {
        "id": str(uuid.uuid4()),
        "empresa_id": campaign.get("company_id") or campaign.get("tenant_id"),
        "origem_tipo": "campanha",
        "origem_id": campaign_id,
        "titulo": f"Ata de Abertura - {campaign.get('name', 'Campanha NR-1')}",
        "descricao": "Ata de abertura da campanha de avaliação de riscos psicossociais",
        "documento_html": None,
        "documento_texto": documento_texto,
        "anexos": [],
        "destinatarios": [
            {
                "id": str(uuid.uuid4()),
                "nome": "Responsável RH",
                "email": None,
                "cargo": "RH",
                "status": "pendente",
                "enviado_em": None,
                "assinado_em": None
            },
            {
                "id": str(uuid.uuid4()),
                "nome": "Direção",
                "email": None,
                "cargo": "Diretor",
                "status": "pendente",
                "enviado_em": None,
                "assinado_em": None
            }
        ],
        "status_geral": "pendente",
        "campaign_id": campaign_id,
        "setor_id": None,
        "acao_id": None,
        "codigo_template": "ata_abertura",
        "trilha_ordem": TRILHA_ORDEM["ata_abertura"],
        "criado_por": "sistema",
        "criado_em": agora.isoformat(),
        "enviado_em": None,
        "assinado_em": None,
        "arquivado_em": None,
        "atualizado_em": agora.isoformat(),
        "historico": [{
            "acao": "criado",
            "data": agora.isoformat(),
            "usuario": "sistema",
            "detalhes": "Ata de Abertura gerada automaticamente"
        }]
    }
    
    await db.documentos_transito.insert_one(copy.deepcopy(novo_doc))
    
    return {
        "success": True,
        "message": "Ata de Abertura gerada com sucesso",
        "documento": novo_doc
    }


@router.post("/gerar/relatorio-risco/{campaign_id}")
async def gerar_relatorio_risco(campaign_id: str):
    """Gera Relatório de Risco por Setor automaticamente."""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Buscar resultados de risco
    company_result = await db.nr1_company_results.find_one(
        {"campaign_id": campaign_id},
        {"_id": 0}
    )
    
    sector_results = await db.nr1_sector_results.find(
        {"campaign_id": campaign_id},
        {"_id": 0}
    ).to_list(100)
    
    if not company_result:
        raise HTTPException(status_code=400, detail="Resultados de risco não calculados. Execute calculate-risk primeiro.")
    
    agora = datetime.now(timezone.utc)
    
    # Montar texto do relatório
    setores_texto = ""
    for setor in sorted(sector_results, key=lambda x: x.get("score_setor") or 0, reverse=True):
        if setor.get("anonimato_ok"):
            setores_texto += f"""
  - {setor.get('setor_nome')}:
    * Colaboradores: {setor.get('total_colaboradores_setor')}
    * Respondentes: {setor.get('total_respondentes_setor')}
    * Participação: {setor.get('taxa_participacao_setor')}%
    * Risco: {setor.get('score_setor')}% ({setor.get('faixa_risco_setor')})
    * Fatores críticos: {', '.join(setor.get('fatores_criticos', [])) or 'Nenhum'}
"""
        else:
            setores_texto += f"""
  - {setor.get('setor_nome')}:
    * Colaboradores: {setor.get('total_colaboradores_setor')}
    * Respondentes: {setor.get('total_respondentes_setor')}
    * Participação: {setor.get('taxa_participacao_setor')}%
    * Risco: NÃO CALCULADO (mínimo 5 respostas para anonimato)
"""
    
    documento_texto = f"""
RELATÓRIO DE RISCO PSICOSSOCIAL - NR-1
======================================

CAMPANHA: {campaign.get('name', 'Avaliação NR-1')}
DATA DO RELATÓRIO: {agora.strftime('%d/%m/%Y')}

RESUMO EXECUTIVO
----------------
- Média de Risco da Empresa: {company_result.get('media_risco_empresa')}%
- Faixa de Risco: {company_result.get('faixa_risco_empresa', 'N/A').upper()}
- Taxa de Participação Geral: {company_result.get('taxa_participacao_geral')}%
- Total de Setores Avaliados: {company_result.get('total_setores')}
- Setores com Anonimato OK: {company_result.get('setores_com_anonimato_ok', 0)}
- Setores Insuficientes: {company_result.get('setores_insuficientes_anonimato', 0)}

DISTRIBUIÇÃO POR FAIXA DE RISCO
-------------------------------
- Alto Risco: {company_result.get('setores_alto_risco', 0)} setor(es)
- Médio Risco: {company_result.get('setores_medio_risco', 0)} setor(es)
- Baixo Risco: {company_result.get('setores_baixo_risco', 0)} setor(es)

RESULTADOS POR SETOR (ordenado por risco)
-----------------------------------------
{setores_texto}

METODOLOGIA
-----------
- Critério de Anonimato: Mínimo {company_result.get('min_respostas_anonimato', 5)} respostas por setor
- Escala de Risco: 0-39% (Baixo), 40-69% (Médio), 70-100% (Alto)
- Questionário: 15 perguntas sobre fatores psicossociais

RECOMENDAÇÕES
-------------
1. Priorizar ações nos setores de alto risco
2. Implementar plano de ação em até 30 dias
3. Realizar reavaliação em 6 meses

_________________________________
Responsável Técnico

_________________________________
RH / SESMT

Data: {agora.strftime('%d/%m/%Y')}
""".strip()
    
    novo_doc = {
        "id": str(uuid.uuid4()),
        "empresa_id": campaign.get("company_id") or campaign.get("tenant_id"),
        "origem_tipo": "campanha",
        "origem_id": campaign_id,
        "titulo": f"Relatório de Risco - {campaign.get('name', 'Campanha NR-1')}",
        "descricao": "Relatório consolidado de riscos psicossociais por setor",
        "documento_html": None,
        "documento_texto": documento_texto,
        "anexos": [],
        "destinatarios": [
            {
                "id": str(uuid.uuid4()),
                "nome": "Responsável Técnico",
                "cargo": "SST",
                "status": "pendente"
            },
            {
                "id": str(uuid.uuid4()),
                "nome": "RH / SESMT",
                "cargo": "RH",
                "status": "pendente"
            }
        ],
        "status_geral": "pendente",
        "campaign_id": campaign_id,
        "codigo_template": "relatorio_risco",
        "trilha_ordem": TRILHA_ORDEM["relatorio_risco"],
        "criado_por": "sistema",
        "criado_em": agora.isoformat(),
        "atualizado_em": agora.isoformat(),
        "historico": [{
            "acao": "criado",
            "data": agora.isoformat(),
            "usuario": "sistema",
            "detalhes": "Relatório de Risco gerado automaticamente"
        }]
    }
    
    await db.documentos_transito.insert_one(copy.deepcopy(novo_doc))
    
    return {
        "success": True,
        "message": "Relatório de Risco gerado com sucesso",
        "documento": novo_doc
    }


@router.post("/gerar/plano-acao/{campaign_id}")
async def gerar_plano_acao(campaign_id: str):
    """Gera Plano de Ação automaticamente baseado nos resultados de risco."""
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Buscar setores com risco alto/médio
    sector_results = await db.nr1_sector_results.find(
        {"campaign_id": campaign_id, "anonimato_ok": True},
        {"_id": 0}
    ).to_list(100)
    
    setores_criticos = [s for s in sector_results if s.get("faixa_risco_setor") in ["alto", "médio"]]
    
    agora = datetime.now(timezone.utc)
    
    # Montar ações por setor
    acoes_texto = ""
    for i, setor in enumerate(setores_criticos, 1):
        acoes_texto += f"""
{i}. SETOR: {setor.get('setor_nome')} (Risco: {setor.get('faixa_risco_setor')})
   Fatores: {', '.join(setor.get('fatores_criticos', [])) or 'A identificar'}
   
   Ações Recomendadas:
   [ ] Ação 1: _________________ | Prazo: ___/___/___ | Responsável: _________
   [ ] Ação 2: _________________ | Prazo: ___/___/___ | Responsável: _________
   [ ] Ação 3: _________________ | Prazo: ___/___/___ | Responsável: _________
"""
    
    documento_texto = f"""
PLANO DE AÇÃO - RISCOS PSICOSSOCIAIS
====================================

CAMPANHA: {campaign.get('name', 'Avaliação NR-1')}
DATA DE ELABORAÇÃO: {agora.strftime('%d/%m/%Y')}
PRAZO GERAL DE IMPLEMENTAÇÃO: 90 dias

SETORES PRIORITÁRIOS
--------------------
Total de setores com risco alto/médio: {len(setores_criticos)}

AÇÕES POR SETOR
---------------
{acoes_texto if acoes_texto else "Nenhum setor com risco alto/médio identificado."}

CRONOGRAMA GERAL
----------------
Semanas 1-2: Detalhamento das ações
Semanas 3-8: Implementação inicial
Semanas 9-12: Acompanhamento e ajustes

INDICADORES DE ACOMPANHAMENTO
-----------------------------
- % de ações iniciadas
- % de ações concluídas
- Feedback dos colaboradores
- Próxima avaliação prevista: ___/___/___

APROVAÇÕES
----------

_________________________________
Coordenador do Plano

_________________________________
RH / SESMT

_________________________________
Direção

Data: {agora.strftime('%d/%m/%Y')}
""".strip()
    
    novo_doc = {
        "id": str(uuid.uuid4()),
        "empresa_id": campaign.get("company_id") or campaign.get("tenant_id"),
        "origem_tipo": "campanha",
        "origem_id": campaign_id,
        "titulo": f"Plano de Ação - {campaign.get('name', 'Campanha NR-1')}",
        "descricao": "Plano de ação para tratamento dos riscos psicossociais identificados",
        "documento_html": None,
        "documento_texto": documento_texto,
        "anexos": [],
        "destinatarios": [
            {"id": str(uuid.uuid4()), "nome": "Coordenador do Plano", "status": "pendente"},
            {"id": str(uuid.uuid4()), "nome": "RH / SESMT", "status": "pendente"},
            {"id": str(uuid.uuid4()), "nome": "Direção", "status": "pendente"}
        ],
        "status_geral": "pendente",
        "campaign_id": campaign_id,
        "codigo_template": "plano_acao",
        "trilha_ordem": TRILHA_ORDEM["plano_acao"],
        "criado_por": "sistema",
        "criado_em": agora.isoformat(),
        "atualizado_em": agora.isoformat(),
        "historico": [{
            "acao": "criado",
            "data": agora.isoformat(),
            "usuario": "sistema",
            "detalhes": "Plano de Ação gerado automaticamente"
        }]
    }
    
    await db.documentos_transito.insert_one(copy.deepcopy(novo_doc))
    
    return {
        "success": True,
        "message": "Plano de Ação gerado com sucesso",
        "documento": novo_doc
    }


@router.get("/trilha/{campaign_id}")
async def get_trilha_campanha(campaign_id: str):
    """Retorna a trilha de documentos de uma campanha (ordenada)."""
    documentos = await db.documentos_transito.find(
        {"campaign_id": campaign_id},
        {"_id": 0}
    ).sort("trilha_ordem", 1).to_list(100)
    
    return {
        "campaign_id": campaign_id,
        "total": len(documentos),
        "trilha": [
            {
                "ordem": d.get("trilha_ordem"),
                "codigo": d.get("codigo_template"),
                "titulo": d.get("titulo"),
                "status": d.get("status_geral"),
                "criado_em": d.get("criado_em"),
                "assinado_em": d.get("assinado_em"),
                "arquivado_em": d.get("arquivado_em")
            }
            for d in documentos
        ]
    }
