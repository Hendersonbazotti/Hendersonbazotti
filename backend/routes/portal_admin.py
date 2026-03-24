"""
Portal do Colaborador - Admin (Bloco 4)
Gerenciamento de publicações, enquetes, sugestões, ouvidoria e familiares para o Portal do Colaborador
Respostas de enquetes/inscrições geram automaticamente evidências em evidencias_documentos
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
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


class StatusDenuncia(str, Enum):
    NOVA = "nova"
    EM_ANALISE = "em_analise"
    ENCERRADA = "encerrada"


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


# Modelo para enquetes com múltiplas perguntas
class PerguntaEnquete(BaseModel):
    texto: str
    opcoes: List[str]  # Lista de opções de resposta
    obrigatoria: bool = True


class EnqueteCreate(BaseModel):
    tipo: TipoEnquete
    titulo: str
    descricao: Optional[str] = None
    perguntas: List[PerguntaEnquete]  # Lista de perguntas com opções
    data_inicio: Optional[str] = None
    data_fim: Optional[str] = None
    gerar_evidencia: bool = True
    anonima: bool = False


# Modelo legado (retrocompatibilidade)
class OpcaoEnquete(BaseModel):
    texto: str


class EnqueteCreateLegacy(BaseModel):
    tipo: TipoEnquete
    titulo: str
    descricao: Optional[str] = None
    opcoes: List[OpcaoEnquete]
    data_inicio: Optional[str] = None
    data_fim: Optional[str] = None
    gerar_evidencia: bool = True


class RespostaEnquete(BaseModel):
    respostas: Dict[str, str] = {}  # {pergunta_id: opcao_selecionada}
    colaborador_nome: Optional[str] = None
    colaborador_id: Optional[str] = None


class SugestaoCreate(BaseModel):
    titulo: Optional[str] = "Sugestão"
    mensagem: str  # Campo obrigatório - BUG FIX
    anonima: bool = False
    colaborador_nome: Optional[str] = None
    colaborador_id: Optional[str] = None
    request_id: Optional[str] = None  # Para idempotência


class SugestaoResposta(BaseModel):
    status: StatusSugestao
    resposta: Optional[str] = None


class DenunciaUpdate(BaseModel):
    status: StatusDenuncia
    observacao: Optional[str] = None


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
    """
    Cria uma nova enquete com múltiplas perguntas.
    Cada pergunta tem suas próprias opções de resposta.
    """
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Preparar perguntas com IDs e validar opções
    perguntas = []
    total_opcoes = 0
    for i, perg in enumerate(data.perguntas):
        if len(perg.opcoes) < 2:
            raise HTTPException(
                status_code=400, 
                detail=f"Pergunta '{perg.texto}' deve ter pelo menos 2 opções"
            )
        perguntas.append({
            "id": str(uuid.uuid4()),
            "texto": perg.texto,
            "opcoes": perg.opcoes,
            "obrigatoria": perg.obrigatoria,
            "ordem": i,
            "respostas_por_opcao": {opcao: 0 for opcao in perg.opcoes}  # Contador por opção
        })
        total_opcoes += len(perg.opcoes)
    
    enquete = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "tipo": data.tipo.value,
        "titulo": data.titulo,
        "descricao": data.descricao,
        "perguntas": perguntas,  # Novo formato com perguntas
        "total_perguntas": len(perguntas),
        "total_opcoes": total_opcoes,
        "data_inicio": data.data_inicio,
        "data_fim": data.data_fim,
        "gerar_evidencia": data.gerar_evidencia,
        "anonima": data.anonima,
        "ativa": True,
        "total_respostas": 0,  # Contador de submissões únicas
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
    """Busca detalhes de uma enquete com resultados e estatísticas por pergunta"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    enquete = await db.portal_enquetes.find_one(
        {"id": enquete_id, "empresa_id": empresa_id},
        {"_id": 0}
    )
    
    if not enquete:
        raise HTTPException(status_code=404, detail="Enquete não encontrada")
    
    # Buscar respostas únicas (dedup por colaborador_id se não anônima)
    respostas = await db.portal_enquetes_respostas.find(
        {"enquete_id": enquete_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    
    # Contar respostas únicas (por colaborador_id se identificado)
    colaboradores_responderam = set()
    respostas_unicas = []
    for resp in respostas:
        colab_id = resp.get("colaborador_id")
        if colab_id:
            if colab_id not in colaboradores_responderam:
                colaboradores_responderam.add(colab_id)
                respostas_unicas.append(resp)
        else:
            # Respostas anônimas contam individualmente
            respostas_unicas.append(resp)
    
    # Calcular estatísticas por pergunta (novo formato)
    if enquete.get("perguntas"):
        for pergunta in enquete["perguntas"]:
            stats_opcoes = {opcao: 0 for opcao in pergunta.get("opcoes", [])}
            for resp in respostas_unicas:
                respostas_dict = resp.get("respostas", {})
                opcao_escolhida = respostas_dict.get(pergunta["id"])
                if opcao_escolhida and opcao_escolhida in stats_opcoes:
                    stats_opcoes[opcao_escolhida] += 1
            pergunta["respostas_por_opcao"] = stats_opcoes
    
    # Calcular estatísticas legado (formato antigo com opcoes)
    elif enquete.get("opcoes"):
        for opcao in enquete["opcoes"]:
            opcao["votos"] = sum(
                1 for r in respostas_unicas 
                if r.get("opcao_selecionada") == opcao["id"]
            )
    
    enquete["respostas"] = respostas_unicas[:50]  # Limitar para não sobrecarregar
    enquete["total_respostas"] = len(respostas_unicas)
    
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
    Endpoint PÚBLICO - Colaborador responde enquete.
    1 envio = 1 resposta única (não duplica se mesmo colaborador)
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
    
    # Verificar se colaborador já respondeu (se não anônima)
    if data.colaborador_id and not enquete.get("anonima"):
        existing = await db.portal_enquetes_respostas.find_one({
            "enquete_id": enquete_id,
            "colaborador_id": data.colaborador_id
        })
        if existing:
            # Atualizar resposta existente em vez de duplicar
            await db.portal_enquetes_respostas.update_one(
                {"id": existing["id"]},
                {"$set": {
                    "respostas": data.respostas,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            return {"success": True, "message": "Resposta atualizada com sucesso!"}
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Criar resposta
    resposta = {
        "id": str(uuid.uuid4()),
        "enquete_id": enquete_id,
        "empresa_id": enquete["empresa_id"],
        "tipo_enquete": enquete["tipo"],
        "respostas": data.respostas,  # Dict {pergunta_id: opcao_escolhida}
        "colaborador_nome": data.colaborador_nome if not enquete.get("anonima") else None,
        "colaborador_id": data.colaborador_id if not enquete.get("anonima") else None,
        "created_at": now
    }
    
    await db.portal_enquetes_respostas.insert_one(resposta)
    
    # Incrementar contador de respostas da enquete
    await db.portal_enquetes.update_one(
        {"id": enquete_id},
        {"$inc": {"total_respostas": 1}}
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
    Implementa idempotência via request_id para evitar duplicações.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Validar que mensagem não está vazia
    if not data.mensagem or not data.mensagem.strip():
        raise HTTPException(status_code=400, detail="A mensagem da sugestão é obrigatória")
    
    # Idempotência - evitar duplicação por request_id ou mensagem recente do mesmo colaborador
    if data.request_id:
        existing = await db.portal_sugestoes.find_one({"request_id": data.request_id})
        if existing:
            return {"success": True, "message": "Sugestão já registrada (duplicada ignorada)"}
    
    # Verificar duplicação por colaborador + mensagem nos últimos 60 segundos
    if data.colaborador_id:
        from datetime import timedelta
        recent_time = (datetime.now(timezone.utc) - timedelta(seconds=60)).isoformat()
        existing = await db.portal_sugestoes.find_one({
            "colaborador_id": data.colaborador_id,
            "mensagem": data.mensagem.strip(),
            "created_at": {"$gte": recent_time}
        })
        if existing:
            return {"success": True, "message": "Sugestão já registrada (duplicada ignorada)"}
    
    now = datetime.now(timezone.utc).isoformat()
    
    sugestao = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "titulo": data.titulo or "Sugestão",
        "mensagem": data.mensagem.strip(),  # Campo correto - BUG FIX
        "descricao": data.mensagem.strip(),  # Manter retrocompatibilidade
        "anonima": data.anonima,
        "colaborador_nome": data.colaborador_nome if not data.anonima else None,
        "colaborador_id": data.colaborador_id if not data.anonima else None,
        "request_id": data.request_id,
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
    
    # Denúncias/Ouvidoria
    denuncias_novas = await db.complaints.count_documents({"empresa_id": empresa_id, "status": "nova"})
    denuncias_total = await db.complaints.count_documents({"empresa_id": empresa_id})
    
    # Familiares pendentes
    familiares_pendentes = await db.portal_familiares.count_documents({"empresa_id": empresa_id, "status": "pendente"})
    familiares_total = await db.portal_familiares.count_documents({"empresa_id": empresa_id})
    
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
        "denuncias": {
            "total": denuncias_total,
            "novas": denuncias_novas
        },
        "familiares": {
            "total": familiares_total,
            "pendentes": familiares_pendentes
        },
        "evidencias_geradas": evidencias_portal
    }


# ===================== OUVIDORIA / DENÚNCIAS =====================

@router.get("/{empresa_id}/denuncias")
async def listar_denuncias(
    empresa_id: str,
    status: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista denúncias/ouvidoria da empresa"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh", "ouvidor", "ouvidoria"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    filtro = {"empresa_id": empresa_id}
    if status:
        filtro["status"] = status
    
    denuncias = await db.complaints.find(
        filtro,
        {"_id": 0}
    ).sort("created_at", -1).to_list(200)
    
    # Proteger dados em denúncias anônimas
    for d in denuncias:
        if d.get("anonima"):
            d["colaborador_id"] = None
            d["colaborador_nome"] = None
        # Include observacao field from observacao_rh
        if d.get("observacao_rh"):
            d["observacao"] = d["observacao_rh"]
    
    return {"denuncias": denuncias}


@router.put("/{empresa_id}/denuncias/{denuncia_id}")
async def atualizar_denuncia(
    empresa_id: str,
    denuncia_id: str,
    data: DenunciaUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Atualiza status de uma denúncia"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh", "ouvidor", "ouvidoria"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    update_data = {
        "status": data.status.value,
        "updated_at": now,
        "atualizado_por": user["id"],
        "atualizado_por_nome": user.get("name", "")
    }
    
    if data.observacao:
        update_data["observacao_rh"] = data.observacao
        update_data["observacao"] = data.observacao
    
    result = await db.complaints.update_one(
        {"id": denuncia_id, "empresa_id": empresa_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Denúncia não encontrada")
    
    return {"success": True, "message": "Denúncia atualizada"}


# ===================== FAMILIARES TELEMEDICINA =====================

@router.get("/{empresa_id}/familiares-pendentes")
async def listar_familiares_pendentes(
    empresa_id: str,
    status: Optional[str] = "pendente",
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista familiares cadastrados pendentes de aprovação"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    filtro = {"empresa_id": empresa_id}
    if status != "todos":
        filtro["status"] = status
    
    familiares = await db.portal_familiares.find(
        filtro,
        {"_id": 0}
    ).sort("created_at", -1).to_list(200)
    
    # Enriquecer com nome do colaborador
    for fam in familiares:
        if fam.get("colaborador_id"):
            colab = await db.portal_colaboradores.find_one(
                {"id": fam["colaborador_id"]},
                {"nome_completo": 1}
            )
            fam["colaborador_nome"] = colab.get("nome_completo") if colab else "Não encontrado"
    
    return {"familiares": familiares}


@router.put("/{empresa_id}/familiares/{familiar_id}/aprovar")
async def aprovar_familiar(
    empresa_id: str,
    familiar_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Aprova familiar para telemedicina"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    result = await db.portal_familiares.update_one(
        {"id": familiar_id, "empresa_id": empresa_id},
        {"$set": {
            "status": "aprovado",
            "aprovado_em": now,
            "aprovado_por": user["id"]
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Familiar não encontrado")
    
    # Criar notificação para o colaborador
    familiar = await db.portal_familiares.find_one({"id": familiar_id})
    if familiar:
        await db.portal_notificacoes.insert_one({
            "id": str(uuid.uuid4()),
            "colaborador_id": familiar.get("colaborador_id"),
            "tipo": "familiar_aprovado",
            "mensagem": f"O cadastro de {familiar.get('nome_completo')} na telemedicina foi aprovado!",
            "lida": False,
            "created_at": now
        })
    
    return {"success": True, "message": "Familiar aprovado"}


@router.put("/{empresa_id}/familiares/{familiar_id}/rejeitar")
async def rejeitar_familiar(
    empresa_id: str,
    familiar_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Rejeita cadastro de familiar"""
    user = await get_current_user(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    result = await db.portal_familiares.update_one(
        {"id": familiar_id, "empresa_id": empresa_id},
        {"$set": {
            "status": "rejeitado",
            "rejeitado_em": now,
            "rejeitado_por": user["id"]
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Familiar não encontrado")
    
    return {"success": True, "message": "Familiar rejeitado"}
