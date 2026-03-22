"""
Módulo de Assinatura Digital NR-1
Permite enviar links de assinatura por SMS/WhatsApp e coletar assinaturas digitais
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timezone
import uuid
import base64
import os
from pathlib import Path

router = APIRouter(prefix="/api/assinaturas", tags=["assinatura-digital"])

# Diretório para salvar assinaturas
SIGNATURES_DIR = Path("/app/backend/static/assinaturas")
SIGNATURES_DIR.mkdir(parents=True, exist_ok=True)

# Variável global para injeção de dependência
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============ MODELOS ============

class SolicitacaoAssinatura(BaseModel):
    """Modelo para solicitar assinatura de um funcionário"""
    funcionario_id: str
    funcionario_nome: str
    funcionario_telefone: str
    documento_tipo: str  # plano_acao, ata_reuniao, treinamento, etc
    documento_id: str
    documento_titulo: str
    empresa_id: str
    setor_id: Optional[str] = None
    mensagem_personalizada: Optional[str] = None


class AssinaturaSubmit(BaseModel):
    """Modelo para submeter uma assinatura"""
    assinatura_base64: str  # Imagem da assinatura em base64
    nome_confirmacao: str
    aceite_termos: bool


class EnvioLoteAssinatura(BaseModel):
    """Modelo para envio em lote de solicitações de assinatura"""
    funcionarios_ids: List[str]
    documento_tipo: str
    documento_id: str
    documento_titulo: str
    empresa_id: str


# ============ ENDPOINTS DE GESTÃO (RH/GESTOR) ============

@router.post("/solicitar")
async def solicitar_assinatura(dados: SolicitacaoAssinatura):
    """
    Cria uma solicitação de assinatura e retorna o link único.
    O RH/Gestor pode então enviar este link via WhatsApp/SMS.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Gerar token único para o link
    token_assinatura = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Criar documento de solicitação
    solicitacao = {
        "id": str(uuid.uuid4()),
        "token": token_assinatura,
        "funcionario_id": dados.funcionario_id,
        "funcionario_nome": dados.funcionario_nome,
        "funcionario_telefone": dados.funcionario_telefone,
        "documento_tipo": dados.documento_tipo,
        "documento_id": dados.documento_id,
        "documento_titulo": dados.documento_titulo,
        "empresa_id": dados.empresa_id,
        "setor_id": dados.setor_id,
        "mensagem_personalizada": dados.mensagem_personalizada,
        "status": "pendente",  # pendente, assinado, expirado, cancelado
        "created_at": now,
        "expires_at": None,  # Pode adicionar expiração se necessário
        "assinado_em": None,
        "assinatura_url": None,
        "ip_assinatura": None,
        "user_agent": None
    }
    
    await db.solicitacoes_assinatura.insert_one(solicitacao)
    
    # Montar link de assinatura (será uma página pública)
    # O REACT_APP_BACKEND_URL deve ser usado no frontend para montar o link completo
    link_assinatura = f"/assinar/{token_assinatura}"
    
    # Montar mensagem para WhatsApp/SMS
    mensagem_whatsapp = f"""Olá {dados.funcionario_nome}!

Você tem um documento para assinar: *{dados.documento_titulo}*

Acesse o link abaixo para assinar digitalmente:
{{BASE_URL}}{link_assinatura}

Atenciosamente,
Equipe de RH"""

    if dados.mensagem_personalizada:
        mensagem_whatsapp = dados.mensagem_personalizada.replace("{LINK}", f"{{BASE_URL}}{link_assinatura}")
    
    return {
        "success": True,
        "token": token_assinatura,
        "link_assinatura": link_assinatura,
        "mensagem_whatsapp": mensagem_whatsapp,
        "funcionario_nome": dados.funcionario_nome,
        "funcionario_telefone": dados.funcionario_telefone
    }


@router.post("/solicitar-lote")
async def solicitar_assinatura_lote(dados: EnvioLoteAssinatura):
    """
    Cria solicitações de assinatura para múltiplos funcionários.
    Retorna a lista de links gerados.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Buscar dados dos funcionários
    funcionarios = await db.employees.find(
        {"id": {"$in": dados.funcionarios_ids}},
        {"_id": 0, "id": 1, "name": 1, "telefone": 1, "celular": 1}
    ).to_list(100)
    
    resultados = []
    now = datetime.now(timezone.utc).isoformat()
    
    for func in funcionarios:
        telefone = func.get("celular") or func.get("telefone") or ""
        token_assinatura = str(uuid.uuid4())
        
        solicitacao = {
            "id": str(uuid.uuid4()),
            "token": token_assinatura,
            "funcionario_id": func["id"],
            "funcionario_nome": func.get("name", ""),
            "funcionario_telefone": telefone,
            "documento_tipo": dados.documento_tipo,
            "documento_id": dados.documento_id,
            "documento_titulo": dados.documento_titulo,
            "empresa_id": dados.empresa_id,
            "setor_id": None,
            "status": "pendente",
            "created_at": now,
            "assinado_em": None,
            "assinatura_url": None
        }
        
        await db.solicitacoes_assinatura.insert_one(solicitacao)
        
        resultados.append({
            "funcionario_id": func["id"],
            "funcionario_nome": func.get("name", ""),
            "telefone": telefone,
            "token": token_assinatura,
            "link": f"/assinar/{token_assinatura}"
        })
    
    return {
        "success": True,
        "total_enviados": len(resultados),
        "solicitacoes": resultados
    }


@router.get("/empresa/{empresa_id}")
async def listar_solicitacoes(empresa_id: str, status: Optional[str] = None):
    """Lista todas as solicitações de assinatura de uma empresa"""
    if db is None:
        return {"solicitacoes": []}
    
    filtro = {"empresa_id": empresa_id}
    if status:
        filtro["status"] = status
    
    solicitacoes = await db.solicitacoes_assinatura.find(
        filtro,
        {"_id": 0}
    ).sort("created_at", -1).to_list(200)
    
    # Estatísticas
    total = len(solicitacoes)
    pendentes = len([s for s in solicitacoes if s.get("status") == "pendente"])
    assinados = len([s for s in solicitacoes if s.get("status") == "assinado"])
    
    return {
        "solicitacoes": solicitacoes,
        "estatisticas": {
            "total": total,
            "pendentes": pendentes,
            "assinados": assinados,
            "taxa_assinatura": round(assinados / total * 100, 1) if total > 0 else 0
        }
    }


@router.get("/documento/{documento_tipo}/{documento_id}")
async def listar_assinaturas_documento(documento_tipo: str, documento_id: str):
    """Lista todas as assinaturas de um documento específico"""
    if db is None:
        return {"assinaturas": []}
    
    solicitacoes = await db.solicitacoes_assinatura.find(
        {"documento_tipo": documento_tipo, "documento_id": documento_id},
        {"_id": 0}
    ).to_list(100)
    
    return {
        "documento_tipo": documento_tipo,
        "documento_id": documento_id,
        "total": len(solicitacoes),
        "assinados": len([s for s in solicitacoes if s.get("status") == "assinado"]),
        "assinaturas": solicitacoes
    }


# ============ ENDPOINTS PÚBLICOS (FUNCIONÁRIO) ============

@router.get("/verificar/{token}")
async def verificar_solicitacao(token: str):
    """
    Endpoint público para verificar uma solicitação de assinatura.
    O funcionário acessa este endpoint pelo link recebido.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Serviço indisponível")
    
    solicitacao = await db.solicitacoes_assinatura.find_one(
        {"token": token},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Link de assinatura inválido ou expirado")
    
    if solicitacao.get("status") == "assinado":
        return {
            "status": "ja_assinado",
            "mensagem": "Este documento já foi assinado.",
            "assinado_em": solicitacao.get("assinado_em"),
            "documento_titulo": solicitacao.get("documento_titulo")
        }
    
    if solicitacao.get("status") == "cancelado":
        raise HTTPException(status_code=410, detail="Esta solicitação foi cancelada")
    
    # Buscar detalhes do documento se necessário
    documento_detalhes = None
    if solicitacao.get("documento_tipo") == "plano_acao":
        plano = await db.planos_acao.find_one(
            {"id": solicitacao.get("documento_id")},
            {"_id": 0, "setor_name": 1, "nivel_risco": 1, "acoes": 1}
        )
        if plano:
            documento_detalhes = {
                "setor": plano.get("setor_name"),
                "nivel_risco": plano.get("nivel_risco"),
                "total_acoes": len(plano.get("acoes", []))
            }
    
    return {
        "status": "pendente",
        "funcionario_nome": solicitacao.get("funcionario_nome"),
        "documento_titulo": solicitacao.get("documento_titulo"),
        "documento_tipo": solicitacao.get("documento_tipo"),
        "documento_detalhes": documento_detalhes,
        "empresa_id": solicitacao.get("empresa_id")
    }


@router.post("/assinar/{token}")
async def submeter_assinatura(token: str, dados: AssinaturaSubmit, request: Request):
    """
    Endpoint público para submeter a assinatura digital.
    Recebe a imagem da assinatura em base64 e registra.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Serviço indisponível")
    
    # Verificar solicitação
    solicitacao = await db.solicitacoes_assinatura.find_one({"token": token})
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Link de assinatura inválido")
    
    if solicitacao.get("status") == "assinado":
        raise HTTPException(status_code=400, detail="Este documento já foi assinado")
    
    if not dados.aceite_termos:
        raise HTTPException(status_code=400, detail="Você deve aceitar os termos para assinar")
    
    if not dados.assinatura_base64:
        raise HTTPException(status_code=400, detail="Assinatura não fornecida")
    
    # Processar e salvar a imagem da assinatura
    try:
        # Remover prefixo data:image/png;base64, se existir
        img_data = dados.assinatura_base64
        if "base64," in img_data:
            img_data = img_data.split("base64,")[1]
        
        img_bytes = base64.b64decode(img_data)
        
        # Salvar arquivo
        filename = f"assinatura_{token}.png"
        filepath = SIGNATURES_DIR / filename
        
        with open(filepath, "wb") as f:
            f.write(img_bytes)
        
        assinatura_url = f"/static/assinaturas/{filename}"
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Erro ao processar assinatura: {str(e)}")
    
    # Capturar informações do request
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    now = datetime.now(timezone.utc).isoformat()
    
    # Atualizar solicitação
    await db.solicitacoes_assinatura.update_one(
        {"token": token},
        {
            "$set": {
                "status": "assinado",
                "assinado_em": now,
                "assinatura_url": assinatura_url,
                "nome_confirmacao": dados.nome_confirmacao,
                "ip_assinatura": client_ip,
                "user_agent": user_agent
            }
        }
    )
    
    # Se for assinatura de plano de ação, atualizar o plano também
    if solicitacao.get("documento_tipo") == "plano_acao":
        await db.planos_acao.update_one(
            {"id": solicitacao.get("documento_id")},
            {
                "$push": {
                    "assinaturas": {
                        "funcionario_id": solicitacao.get("funcionario_id"),
                        "funcionario_nome": solicitacao.get("funcionario_nome"),
                        "assinado_em": now,
                        "assinatura_url": assinatura_url
                    }
                },
                "$set": {"updated_at": now}
            }
        )
    
    return {
        "success": True,
        "mensagem": "Assinatura registrada com sucesso!",
        "assinado_em": now,
        "documento_titulo": solicitacao.get("documento_titulo")
    }


@router.delete("/cancelar/{solicitacao_id}")
async def cancelar_solicitacao(solicitacao_id: str):
    """Cancela uma solicitação de assinatura pendente"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    result = await db.solicitacoes_assinatura.update_one(
        {"id": solicitacao_id, "status": "pendente"},
        {"$set": {"status": "cancelado"}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada ou já processada")
    
    return {"success": True, "message": "Solicitação cancelada"}


@router.post("/reenviar/{solicitacao_id}")
async def reenviar_solicitacao(solicitacao_id: str):
    """Reenvia uma solicitação de assinatura (gera novo token)"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    solicitacao = await db.solicitacoes_assinatura.find_one(
        {"id": solicitacao_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if solicitacao.get("status") == "assinado":
        raise HTTPException(status_code=400, detail="Documento já assinado")
    
    # Gerar novo token
    novo_token = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    await db.solicitacoes_assinatura.update_one(
        {"id": solicitacao_id},
        {
            "$set": {
                "token": novo_token,
                "status": "pendente",
                "updated_at": now
            }
        }
    )
    
    link_assinatura = f"/assinar/{novo_token}"
    
    mensagem_whatsapp = f"""Olá {solicitacao.get('funcionario_nome')}!

Lembrete: Você tem um documento para assinar: *{solicitacao.get('documento_titulo')}*

Acesse o link abaixo para assinar digitalmente:
{{BASE_URL}}{link_assinatura}

Atenciosamente,
Equipe de RH"""
    
    return {
        "success": True,
        "novo_token": novo_token,
        "link_assinatura": link_assinatura,
        "mensagem_whatsapp": mensagem_whatsapp
    }
