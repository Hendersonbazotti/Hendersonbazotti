"""
Portal do Colaborador - Admin (Bloco 4)
Gerenciamento de publicações, enquetes, sugestões para o Portal do Colaborador
Respostas de enquetes/inscrições geram automaticamente evidências em evidencias_documentos
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from enum import Enum
import uuid
import jwt

router = APIRouter(prefix="/api/portal-admin", tags=["Portal Admin"])
security = HTTPBearer()

# Dependências injetadas
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token inválido")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")


# ===================== ENUMS =====================

class TipoPublicacao(str, Enum):
    COMUNICADO = "comunicado"
    NOTICIA = "noticia"
    AVISO = "aviso"
    EVENTO = "evento"


class TipoEnquete(str, Enum):
    ENQUETE = "enquete"          # Múltipla escolha
    INSCRICAO = "inscricao"      # Formulário de inscrição


class StatusSugestao(str, Enum):
    NOVA = "nova"
    EM_ANALISE = "em_analise"
    RESPONDIDA = "respondida"
    ARQUIVADA = "arquivada"


# ===================== MODELS =====================

class PublicacaoCreate(BaseModel):
    tipo: TipoPublicacao
    titulo: str
    conteudo: str
    imagem_url: Optional[str] = None
    data_evento: Optional[str] = None  # Para tipo 'evento'
    local_evento: Optional[str] = None
    publicado: bool = True


class PublicacaoUpdate(BaseModel):
    titulo: Optional[str] = None
    conteudo: Optional[str] = None
    imagem_url: Optional[str] = None
    data_evento: Optional[str] = None
    local_evento: Optional[str] = None
    publicado: Optional[bool] = None


class OpcaoEnquete(BaseModel):
    texto: str


class EnqueteCreate(BaseModel):
    tipo: TipoEnquete
    titulo: str
    descricao: Optional[str] = None
    opcoes: List[OpcaoEnquete]  # Para enquete: opções de resposta; Para inscrição: campos do form
    data_inicio: Optional[str] = None
    data_fim: Optional[str] = None
    gerar_evidencia: bool = True  # Se deve gerar evidência automática


class RespostaEnquete(BaseModel):
    opcao_selecionada: Optional[str] = None  # Para enquete
    dados_inscricao: Optional[Dict[str, Any]] = None  # Para inscrição
    colaborador_nome: Optional[str] = None
    colaborador_id: Optional[str] = None


class SugestaoCreate(BaseModel):
    titulo: str
    descricao: str
    anonima: bool = False
    colaborador_nome: Optional[str] = None
    colaborador_id: Optional[str] = None


class SugestaoResposta(BaseModel):
    status: StatusSugestao
    resposta: Optional[str] = None


# ===================== PUBLICAÇÕES =====================

@router.get("/{empresa_id}/publicacoes")
async def listar_publicacoes(
    empresa_id: str,
    tipo: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista todas as publicações do portal da empresa"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    filtro = {"empresa_id": empresa_id}
    if tipo:
        filtro["tipo"] = tipo
    
    publicacoes = await db.portal_publicacoes.find(
        filtro,
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"publicacoes": publicacoes}


@router.post("/{empresa_id}/publicacoes")
async def criar_publicacao(
    empresa_id: str,
    data: PublicacaoCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Cria uma nova publicação no portal"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    publicacao = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "tipo": data.tipo.value,
        "titulo": data.titulo,
        "conteudo": data.conteudo,
        "imagem_url": data.imagem_url,
        "data_evento": data.data_evento,
        "local_evento": data.local_evento,
        "publicado": data.publicado,
        "visualizacoes": 0,
        "criado_por": user["id"],
        "criado_por_nome": user.get("name", ""),
        "created_at": now,
        "updated_at": now
    }
    
    await db.portal_publicacoes.insert_one(publicacao)
    
    # Remover _id antes de retornar
    publicacao.pop("_id", None)
    
    return {"success": True, "publicacao": publicacao}


@router.put("/{empresa_id}/publicacoes/{publicacao_id}")
async def atualizar_publicacao(
    empresa_id: str,
    publicacao_id: str,
    data: PublicacaoUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Atualiza uma publicação"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    
    if data.titulo is not None:
        update_data["titulo"] = data.titulo
    if data.conteudo is not None:
        update_data["conteudo"] = data.conteudo
    if data.imagem_url is not None:
        update_data["imagem_url"] = data.imagem_url
    if data.data_evento is not None:
        update_data["data_evento"] = data.data_evento
    if data.local_evento is not None:
        update_data["local_evento"] = data.local_evento
    if data.publicado is not None:
        update_data["publicado"] = data.publicado
    
    result = await db.portal_publicacoes.update_one(
        {"id": publicacao_id, "empresa_id": empresa_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Publicação não encontrada")
    
    return {"success": True, "message": "Publicação atualizada"}


@router.delete("/{empresa_id}/publicacoes/{publicacao_id}")
async def excluir_publicacao(
    empresa_id: str,
    publicacao_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Exclui uma publicação"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    result = await db.portal_publicacoes.delete_one(
        {"id": publicacao_id, "empresa_id": empresa_id}
    )
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Publicação não encontrada")
    
    return {"success": True, "message": "Publicação excluída"}


# ===================== ENQUETES/INSCRIÇÕES =====================

@router.get("/{empresa_id}/enquetes")
async def listar_enquetes(
    empresa_id: str,
    tipo: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista todas as enquetes/inscrições da empresa"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    filtro = {"empresa_id": empresa_id}
    if tipo:
        filtro["tipo"] = tipo
    
    enquetes = await db.portal_enquetes.find(
        filtro,
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Enriquecer com contagem de respostas
    for enq in enquetes:
        count = await db.portal_enquetes_respostas.count_documents({"enquete_id": enq["id"]})
        enq["total_respostas"] = count
    
    return {"enquetes": enquetes}


@router.post("/{empresa_id}/enquetes")
async def criar_enquete(
    empresa_id: str,
    data: EnqueteCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Cria uma nova enquete ou formulário de inscrição"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Preparar opções com IDs
    opcoes = []
    for i, opt in enumerate(data.opcoes):
        opcoes.append({
            "id": str(uuid.uuid4()),
            "texto": opt.texto,
            "ordem": i,
            "votos": 0
        })
    
    enquete = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "tipo": data.tipo.value,
        "titulo": data.titulo,
        "descricao": data.descricao,
        "opcoes": opcoes,
        "data_inicio": data.data_inicio,
        "data_fim": data.data_fim,
        "gerar_evidencia": data.gerar_evidencia,
        "ativa": True,
        "criado_por": user["id"],
        "criado_por_nome": user.get("name", ""),
        "created_at": now,
        "updated_at": now
    }
    
    await db.portal_enquetes.insert_one(enquete)
    
    # Remover _id antes de retornar
    enquete.pop("_id", None)
    
    return {"success": True, "enquete": enquete}


@router.get("/{empresa_id}/enquetes/{enquete_id}")
async def get_enquete_detalhes(
    empresa_id: str,
    enquete_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Busca detalhes de uma enquete com resultados"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    enquete = await db.portal_enquetes.find_one(
        {"id": enquete_id, "empresa_id": empresa_id},
        {"_id": 0}
    )
    
    if not enquete:
        raise HTTPException(status_code=404, detail="Enquete não encontrada")
    
    # Buscar respostas
    respostas = await db.portal_enquetes_respostas.find(
        {"enquete_id": enquete_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    
    enquete["respostas"] = respostas
    enquete["total_respostas"] = len(respostas)
    
    return enquete


@router.put("/{empresa_id}/enquetes/{enquete_id}/encerrar")
async def encerrar_enquete(
    empresa_id: str,
    enquete_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Encerra uma enquete"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    result = await db.portal_enquetes.update_one(
        {"id": enquete_id, "empresa_id": empresa_id},
        {"$set": {
            "ativa": False,
            "encerrada_em": datetime.now(timezone.utc).isoformat(),
            "encerrada_por": user["id"]
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Enquete não encontrada")
    
    return {"success": True, "message": "Enquete encerrada"}


@router.delete("/{empresa_id}/enquetes/{enquete_id}")
async def excluir_enquete(
    empresa_id: str,
    enquete_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Exclui uma enquete e suas respostas"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Excluir enquete
    result = await db.portal_enquetes.delete_one(
        {"id": enquete_id, "empresa_id": empresa_id}
    )
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Enquete não encontrada")
    
    # Excluir respostas
    await db.portal_enquetes_respostas.delete_many({"enquete_id": enquete_id})
    
    return {"success": True, "message": "Enquete excluída"}


# ===================== RESPOSTAS DE ENQUETES (PÚBLICO/PORTAL) =====================

@router.post("/responder-enquete/{enquete_id}")
async def responder_enquete(
    enquete_id: str,
    data: RespostaEnquete
):
    """
    Endpoint PÚBLICO - Colaborador responde enquete/inscrição.
    Gera automaticamente evidência se configurado.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Buscar enquete
    enquete = await db.portal_enquetes.find_one({"id": enquete_id}, {"_id": 0})
    
    if not enquete:
        raise HTTPException(status_code=404, detail="Enquete não encontrada")
    
    if not enquete.get("ativa"):
        raise HTTPException(status_code=400, detail="Esta enquete já foi encerrada")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Criar resposta
    resposta = {
        "id": str(uuid.uuid4()),
        "enquete_id": enquete_id,
        "empresa_id": enquete["empresa_id"],
        "tipo_enquete": enquete["tipo"],
        "opcao_selecionada": data.opcao_selecionada,
        "dados_inscricao": data.dados_inscricao,
        "colaborador_nome": data.colaborador_nome,
        "colaborador_id": data.colaborador_id,
        "created_at": now
    }
    
    await db.portal_enquetes_respostas.insert_one(resposta)
    
    # Atualizar contagem de votos na opção (se for enquete)
    if data.opcao_selecionada and enquete["tipo"] == "enquete":
        await db.portal_enquetes.update_one(
            {"id": enquete_id, "opcoes.id": data.opcao_selecionada},
            {"$inc": {"opcoes.$.votos": 1}}
        )
    
    # GERAR EVIDÊNCIA AUTOMÁTICA se configurado
    if enquete.get("gerar_evidencia"):
        await _gerar_evidencia_resposta(enquete, resposta)
    
    return {"success": True, "message": "Resposta registrada com sucesso!"}


async def _gerar_evidencia_resposta(enquete: dict, resposta: dict):
    """Gera um registro em evidencias_documentos para a resposta"""
    global db
    
    if db is None:
        print("[WARN] Database não disponível para gerar evidência")
        return
    
    try:
        now = datetime.now(timezone.utc).isoformat()
        
        tipo_doc = "resposta_enquete" if enquete["tipo"] == "enquete" else "inscricao_evento"
        
        # Preparar descrição
        if enquete["tipo"] == "enquete":
            descricao = f"Resposta na enquete: {enquete['titulo']}"
            if resposta.get("colaborador_nome"):
                descricao += f" | Colaborador: {resposta['colaborador_nome']}"
        else:
            descricao = f"Inscrição em: {enquete['titulo']}"
            if resposta.get("colaborador_nome"):
                descricao += f" | Participante: {resposta['colaborador_nome']}"
        
        evidencia = {
            "id": str(uuid.uuid4()),
            "company_id": enquete["empresa_id"],  # Usar company_id para compatibilidade
            "empresa_id": enquete["empresa_id"],  # Manter para referência
            "tipo": tipo_doc,
            "type": tipo_doc,  # Usar type para compatibilidade
            "titulo": f"{'Enquete' if enquete['tipo'] == 'enquete' else 'Inscrição'}: {enquete['titulo']}",
            "title": f"{'Enquete' if enquete['tipo'] == 'enquete' else 'Inscrição'}: {enquete['titulo']}",
            "descricao": descricao,
            "description": descricao,
            "origem": "portal_colaborador",
            "origem_id": resposta["id"],
            "enquete_id": enquete["id"],
            "dados": {
                "enquete_titulo": enquete["titulo"],
                "enquete_tipo": enquete["tipo"],
                "resposta_id": resposta["id"],
                "colaborador_nome": resposta.get("colaborador_nome"),
                "colaborador_id": resposta.get("colaborador_id"),
                "opcao_selecionada": resposta.get("opcao_selecionada"),
                "dados_inscricao": resposta.get("dados_inscricao")
            },
            "status": "ativo",
            "created_at": now,
            "updated_at": now
        }
        
        await db.evidencias_documentos.insert_one(evidencia)
        print(f"[INFO] Evidência criada: {evidencia['id']}")
    except Exception as e:
        print(f"[ERROR] Falha ao criar evidência: {e}")


# ===================== SUGESTÕES/PERGUNTAS =====================

@router.get("/{empresa_id}/sugestoes")
async def listar_sugestoes(
    empresa_id: str,
    status: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista todas as sugestões/perguntas da empresa"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    filtro = {"empresa_id": empresa_id}
    if status:
        filtro["status"] = status
    
    sugestoes = await db.portal_sugestoes.find(
        filtro,
        {"_id": 0}
    ).sort("created_at", -1).to_list(200)
    
    return {"sugestoes": sugestoes}


@router.post("/sugestao/{empresa_id}")
async def criar_sugestao(
    empresa_id: str,
    data: SugestaoCreate
):
    """
    Endpoint PÚBLICO - Colaborador envia sugestão/pergunta.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    sugestao = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "titulo": data.titulo,
        "descricao": data.descricao,
        "anonima": data.anonima,
        "colaborador_nome": data.colaborador_nome if not data.anonima else None,
        "colaborador_id": data.colaborador_id if not data.anonima else None,
        "status": StatusSugestao.NOVA.value,
        "resposta": None,
        "respondido_por": None,
        "respondido_em": None,
        "created_at": now,
        "updated_at": now
    }
    
    await db.portal_sugestoes.insert_one(sugestao)
    
    return {"success": True, "message": "Sugestão enviada com sucesso!"}


@router.put("/{empresa_id}/sugestoes/{sugestao_id}")
async def responder_sugestao(
    empresa_id: str,
    sugestao_id: str,
    data: SugestaoResposta,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """RH responde ou atualiza status de uma sugestão"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    update_data = {
        "status": data.status.value,
        "updated_at": now
    }
    
    if data.resposta:
        update_data["resposta"] = data.resposta
        update_data["respondido_por"] = user["id"]
        update_data["respondido_por_nome"] = user.get("name", "")
        update_data["respondido_em"] = now
    
    result = await db.portal_sugestoes.update_one(
        {"id": sugestao_id, "empresa_id": empresa_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Sugestão não encontrada")
    
    return {"success": True, "message": "Sugestão atualizada"}


@router.delete("/{empresa_id}/sugestoes/{sugestao_id}")
async def excluir_sugestao(
    empresa_id: str,
    sugestao_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Exclui uma sugestão"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    result = await db.portal_sugestoes.delete_one(
        {"id": sugestao_id, "empresa_id": empresa_id}
    )
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Sugestão não encontrada")
    
    return {"success": True, "message": "Sugestão excluída"}


# ===================== ESTATÍSTICAS =====================

@router.get("/{empresa_id}/stats")
async def get_portal_stats(
    empresa_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Retorna estatísticas do portal"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Contagens
    total_publicacoes = await db.portal_publicacoes.count_documents({"empresa_id": empresa_id})
    publicacoes_publicadas = await db.portal_publicacoes.count_documents({"empresa_id": empresa_id, "publicado": True})
    
    total_enquetes = await db.portal_enquetes.count_documents({"empresa_id": empresa_id})
    enquetes_ativas = await db.portal_enquetes.count_documents({"empresa_id": empresa_id, "ativa": True})
    
    total_respostas = await db.portal_enquetes_respostas.count_documents({"empresa_id": empresa_id})
    
    sugestoes_novas = await db.portal_sugestoes.count_documents({"empresa_id": empresa_id, "status": "nova"})
    sugestoes_total = await db.portal_sugestoes.count_documents({"empresa_id": empresa_id})
    
    # Evidências geradas pelo portal
    evidencias_portal = await db.evidencias_documentos.count_documents({
        "empresa_id": empresa_id,
        "origem": "portal_colaborador"
    })
    
    return {
        "publicacoes": {
            "total": total_publicacoes,
            "publicadas": publicacoes_publicadas
        },
        "enquetes": {
            "total": total_enquetes,
            "ativas": enquetes_ativas,
            "total_respostas": total_respostas
        },
        "sugestoes": {
            "total": sugestoes_total,
            "novas": sugestoes_novas
        },
        "evidencias_geradas": evidencias_portal
    }
