"""
BLOCO 14 — CAMPANHAS, AVALIAÇÕES, NOTÍCIAS, GALERIA E ESPAÇO SOCIAL
Rotas para a camada de comunicação, engajamento e conteúdo do NR-1 SOCIAL.

Este módulo implementa:
- Campanhas internas corporativas
- Avaliações e pesquisas
- Notícias e comunicados
- Galeria de fotos/mídias
- Espaço social (mural/feed)
"""
from fastapi import APIRouter, HTTPException, Request, UploadFile, File
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import uuid
import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/api/nr1-social", tags=["NR1 Social - Bloco 14"])

# MongoDB connection
client = MongoClient(os.environ.get("MONGO_URL"))
db = client[os.environ.get("DB_NAME", "nr1_social")]

# ============================================================================
# MÓDULO 1: CAMPANHAS
# ============================================================================

TIPOS_CAMPANHA = [
    "saude", "compliance", "bem_estar", "engajamento", 
    "comunicacao", "seguranca", "diversidade", "sustentabilidade", "outro"
]

STATUS_CAMPANHA = ["rascunho", "publicada", "encerrada", "cancelada"]

class CampanhaCreate(BaseModel):
    empresa_id: str
    titulo: str
    descricao: str
    tipo: str = "comunicacao"
    publico_alvo: Optional[List[str]] = None  # setores, cargos, etc
    data_inicio: Optional[str] = None
    data_fim: Optional[str] = None
    imagem_capa: Optional[str] = None
    anexos: Optional[List[str]] = None
    solicita_ciencia: bool = False
    ativa_no_feed: bool = True
    criado_por: Optional[str] = None


class CampanhaUpdate(BaseModel):
    titulo: Optional[str] = None
    descricao: Optional[str] = None
    tipo: Optional[str] = None
    publico_alvo: Optional[List[str]] = None
    data_inicio: Optional[str] = None
    data_fim: Optional[str] = None
    imagem_capa: Optional[str] = None
    anexos: Optional[List[str]] = None
    solicita_ciencia: Optional[bool] = None
    ativa_no_feed: Optional[bool] = None


@router.post("/campanhas/criar")
async def criar_campanha(data: CampanhaCreate):
    """Cria uma nova campanha interna."""
    if data.tipo not in TIPOS_CAMPANHA:
        raise HTTPException(status_code=400, detail=f"Tipo inválido. Tipos: {TIPOS_CAMPANHA}")
    
    now = datetime.now(timezone.utc)
    campanha = {
        "id": str(uuid.uuid4()),
        "empresa_id": data.empresa_id,
        "titulo": data.titulo,
        "descricao": data.descricao,
        "tipo": data.tipo,
        "publico_alvo": data.publico_alvo or [],
        "status": "rascunho",
        "data_inicio": data.data_inicio,
        "data_fim": data.data_fim,
        "imagem_capa": data.imagem_capa,
        "anexos": data.anexos or [],
        "solicita_ciencia": data.solicita_ciencia,
        "ativa_no_feed": data.ativa_no_feed,
        "criado_por": data.criado_por,
        "visualizacoes": 0,
        "ciencias_registradas": 0,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
        "publicada_em": None,
        "encerrada_em": None
    }
    
    db.campanhas_nr1.insert_one(campanha)
    campanha.pop("_id", None)
    
    return {"success": True, "message": "Campanha criada!", "campanha": campanha}


@router.get("/campanhas/empresa/{empresa_id}")
async def listar_campanhas_empresa(
    empresa_id: str, 
    status: Optional[str] = None,
    tipo: Optional[str] = None,
    limit: int = 50
):
    """Lista campanhas de uma empresa."""
    filtro = {"empresa_id": empresa_id}
    if status:
        filtro["status"] = status
    if tipo:
        filtro["tipo"] = tipo
    
    campanhas = list(db.campanhas_nr1.find(
        filtro, {"_id": 0}
    ).sort("created_at", -1).limit(limit))
    
    return {
        "campanhas": campanhas,
        "total": len(campanhas),
        "tipos_disponiveis": TIPOS_CAMPANHA
    }


@router.get("/campanhas/colaborador/{colaborador_id}")
async def listar_campanhas_colaborador(colaborador_id: str, limit: int = 20):
    """Lista campanhas visíveis para um colaborador (apenas publicadas)."""
    # Buscar empresa do colaborador
    colaborador = db.portal_colaboradores.find_one(
        {"id": colaborador_id}, 
        {"_id": 0, "empresa_id": 1, "setor": 1, "cargo": 1}
    )
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    filtro = {
        "empresa_id": colaborador.get("empresa_id"),
        "status": "publicada",
        "ativa_no_feed": True
    }
    
    campanhas = list(db.campanhas_nr1.find(
        filtro, {"_id": 0}
    ).sort("publicada_em", -1).limit(limit))
    
    # Verificar ciência para cada campanha
    for c in campanhas:
        if c.get("solicita_ciencia"):
            ciencia = db.telemedicina_aceites.find_one({
                "colaborador_id": colaborador_id,
                "tipo_aceite": "campanha",
                "referencia_id": c["id"],
                "revogado": False
            })
            c["ciencia_registrada"] = ciencia is not None
            c["data_ciencia"] = ciencia.get("data_hora_aceite") if ciencia else None
    
    return {"campanhas": campanhas, "total": len(campanhas)}


@router.get("/campanhas/{campanha_id}")
async def obter_campanha(campanha_id: str):
    """Retorna detalhes de uma campanha."""
    campanha = db.campanhas_nr1.find_one({"id": campanha_id}, {"_id": 0})
    if not campanha:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    return {"campanha": campanha}


@router.put("/campanhas/{campanha_id}")
async def atualizar_campanha(campanha_id: str, data: CampanhaUpdate):
    """Atualiza uma campanha (apenas se em rascunho)."""
    campanha = db.campanhas_nr1.find_one({"id": campanha_id})
    if not campanha:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campanha.get("status") not in ["rascunho"]:
        raise HTTPException(status_code=400, detail="Apenas campanhas em rascunho podem ser editadas")
    
    updates = {k: v for k, v in data.dict().items() if v is not None}
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    db.campanhas_nr1.update_one({"id": campanha_id}, {"$set": updates})
    
    return {"success": True, "message": "Campanha atualizada!"}


@router.post("/campanhas/{campanha_id}/publicar")
async def publicar_campanha(campanha_id: str):
    """Publica uma campanha."""
    campanha = db.campanhas_nr1.find_one({"id": campanha_id})
    if not campanha:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campanha.get("status") != "rascunho":
        raise HTTPException(status_code=400, detail="Apenas campanhas em rascunho podem ser publicadas")
    
    now = datetime.now(timezone.utc)
    db.campanhas_nr1.update_one(
        {"id": campanha_id},
        {"$set": {
            "status": "publicada",
            "publicada_em": now.isoformat(),
            "updated_at": now.isoformat()
        }}
    )
    
    return {"success": True, "message": "Campanha publicada!"}


@router.post("/campanhas/{campanha_id}/encerrar")
async def encerrar_campanha(campanha_id: str):
    """Encerra uma campanha."""
    campanha = db.campanhas_nr1.find_one({"id": campanha_id})
    if not campanha:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    now = datetime.now(timezone.utc)
    db.campanhas_nr1.update_one(
        {"id": campanha_id},
        {"$set": {
            "status": "encerrada",
            "encerrada_em": now.isoformat(),
            "updated_at": now.isoformat()
        }}
    )
    
    return {"success": True, "message": "Campanha encerrada!"}


@router.post("/campanhas/{campanha_id}/registrar-ciencia")
async def registrar_ciencia_campanha(campanha_id: str, colaborador_id: str):
    """Registra ciência de campanha via Bloco 12."""
    campanha = db.campanhas_nr1.find_one({"id": campanha_id}, {"_id": 0})
    if not campanha:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Verificar se já registrou
    existente = db.telemedicina_aceites.find_one({
        "colaborador_id": colaborador_id,
        "tipo_aceite": "campanha",
        "referencia_id": campanha_id,
        "revogado": False
    })
    
    if existente:
        return {"success": True, "message": "Ciência já registrada anteriormente"}
    
    # Buscar dados do colaborador
    colaborador = db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0, "nome_completo": 1, "email": 1, "empresa_id": 1, "empresa": 1}
    )
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    now = datetime.now(timezone.utc)
    
    # Registrar aceite/ciência
    aceite = {
        "id": str(uuid.uuid4()),
        "colaborador_id": colaborador_id,
        "colaborador_nome": colaborador.get("nome_completo"),
        "colaborador_email": colaborador.get("email"),
        "empresa_id": colaborador.get("empresa_id"),
        "empresa_nome": colaborador.get("empresa"),
        "tipo_aceite": "campanha",
        "tipo_aceite_nome": "Ciência de Campanha",
        "categoria": "comunicacao",
        "titulo_termo": campanha["titulo"],
        "versao_termo": "1.0.0",
        "texto_snapshot": campanha["descricao"],
        "aceito": True,
        "data_hora_aceite": now.isoformat(),
        "ip": "sistema",
        "user_agent": "portal_colaborador",
        "origem": "portal_colaborador",
        "hash_documento": "",
        "metadados": {"campanha_tipo": campanha["tipo"]},
        "referencia_id": campanha_id,
        "revogado": False,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    
    db.telemedicina_aceites.insert_one(aceite)
    
    # Incrementar contador
    db.campanhas_nr1.update_one(
        {"id": campanha_id},
        {"$inc": {"ciencias_registradas": 1}}
    )
    
    return {"success": True, "message": "Ciência registrada com sucesso!"}


# ============================================================================
# MÓDULO 2: AVALIAÇÕES
# ============================================================================

TIPOS_AVALIACAO = [
    "clima_organizacional", "satisfacao", "feedback_campanha", 
    "avaliacao_treinamento", "checkin_psicossocial", "enquete_rapida", "outro"
]

STATUS_AVALIACAO = ["rascunho", "publicada", "encerrada", "cancelada"]


class PerguntaAvaliacao(BaseModel):
    id: Optional[str] = None
    texto: str
    tipo: str = "multipla_escolha"  # multipla_escolha, escala, texto_livre, sim_nao
    opcoes: Optional[List[str]] = None
    obrigatoria: bool = True
    ordem: int = 0


class AvaliacaoCreate(BaseModel):
    empresa_id: str
    titulo: str
    descricao: str
    tipo: str = "enquete_rapida"
    anonima: bool = True
    perguntas: List[PerguntaAvaliacao]
    data_inicio: Optional[str] = None
    data_fim: Optional[str] = None
    publico_alvo: Optional[List[str]] = None
    criado_por: Optional[str] = None


class RespostaAvaliacao(BaseModel):
    colaborador_id: str
    respostas: Dict[str, Any]  # {pergunta_id: resposta}


@router.post("/avaliacoes/criar")
async def criar_avaliacao(data: AvaliacaoCreate):
    """Cria uma nova avaliação/pesquisa."""
    if data.tipo not in TIPOS_AVALIACAO:
        raise HTTPException(status_code=400, detail=f"Tipo inválido. Tipos: {TIPOS_AVALIACAO}")
    
    now = datetime.now(timezone.utc)
    
    # Processar perguntas
    perguntas = []
    for i, p in enumerate(data.perguntas):
        perguntas.append({
            "id": p.id or str(uuid.uuid4()),
            "texto": p.texto,
            "tipo": p.tipo,
            "opcoes": p.opcoes or [],
            "obrigatoria": p.obrigatoria,
            "ordem": p.ordem or i
        })
    
    avaliacao = {
        "id": str(uuid.uuid4()),
        "empresa_id": data.empresa_id,
        "titulo": data.titulo,
        "descricao": data.descricao,
        "tipo": data.tipo,
        "anonima": data.anonima,
        "perguntas": perguntas,
        "status": "rascunho",
        "data_inicio": data.data_inicio,
        "data_fim": data.data_fim,
        "publico_alvo": data.publico_alvo or [],
        "criado_por": data.criado_por,
        "total_respostas": 0,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
        "publicada_em": None,
        "encerrada_em": None
    }
    
    db.avaliacoes_nr1.insert_one(avaliacao)
    avaliacao.pop("_id", None)
    
    return {"success": True, "message": "Avaliação criada!", "avaliacao": avaliacao}


@router.get("/avaliacoes/empresa/{empresa_id}")
async def listar_avaliacoes_empresa(
    empresa_id: str,
    status: Optional[str] = None,
    tipo: Optional[str] = None,
    limit: int = 50
):
    """Lista avaliações de uma empresa."""
    filtro = {"empresa_id": empresa_id}
    if status:
        filtro["status"] = status
    if tipo:
        filtro["tipo"] = tipo
    
    avaliacoes = list(db.avaliacoes_nr1.find(
        filtro, {"_id": 0}
    ).sort("created_at", -1).limit(limit))
    
    return {
        "avaliacoes": avaliacoes,
        "total": len(avaliacoes),
        "tipos_disponiveis": TIPOS_AVALIACAO
    }


@router.get("/avaliacoes/colaborador/{colaborador_id}")
async def listar_avaliacoes_colaborador(colaborador_id: str, limit: int = 20):
    """Lista avaliações disponíveis para um colaborador."""
    colaborador = db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0, "empresa_id": 1}
    )
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    filtro = {
        "empresa_id": colaborador.get("empresa_id"),
        "status": "publicada"
    }
    
    avaliacoes = list(db.avaliacoes_nr1.find(
        filtro, {"_id": 0}
    ).sort("publicada_em", -1).limit(limit))
    
    # Verificar se já respondeu cada uma
    for a in avaliacoes:
        resposta = db.respostas_avaliacoes_nr1.find_one({
            "avaliacao_id": a["id"],
            "colaborador_id": colaborador_id
        })
        a["ja_respondeu"] = resposta is not None
        a["data_resposta"] = resposta.get("created_at") if resposta else None
    
    return {"avaliacoes": avaliacoes, "total": len(avaliacoes)}


@router.get("/avaliacoes/{avaliacao_id}")
async def obter_avaliacao(avaliacao_id: str):
    """Retorna detalhes de uma avaliação."""
    avaliacao = db.avaliacoes_nr1.find_one({"id": avaliacao_id}, {"_id": 0})
    if not avaliacao:
        raise HTTPException(status_code=404, detail="Avaliação não encontrada")
    return {"avaliacao": avaliacao}


@router.post("/avaliacoes/{avaliacao_id}/publicar")
async def publicar_avaliacao(avaliacao_id: str):
    """Publica uma avaliação."""
    avaliacao = db.avaliacoes_nr1.find_one({"id": avaliacao_id})
    if not avaliacao:
        raise HTTPException(status_code=404, detail="Avaliação não encontrada")
    
    if avaliacao.get("status") != "rascunho":
        raise HTTPException(status_code=400, detail="Apenas avaliações em rascunho podem ser publicadas")
    
    now = datetime.now(timezone.utc)
    db.avaliacoes_nr1.update_one(
        {"id": avaliacao_id},
        {"$set": {
            "status": "publicada",
            "publicada_em": now.isoformat(),
            "updated_at": now.isoformat()
        }}
    )
    
    return {"success": True, "message": "Avaliação publicada!"}


@router.post("/avaliacoes/{avaliacao_id}/responder")
async def responder_avaliacao(avaliacao_id: str, data: RespostaAvaliacao):
    """Registra resposta de um colaborador."""
    avaliacao = db.avaliacoes_nr1.find_one({"id": avaliacao_id}, {"_id": 0})
    if not avaliacao:
        raise HTTPException(status_code=404, detail="Avaliação não encontrada")
    
    if avaliacao.get("status") != "publicada":
        raise HTTPException(status_code=400, detail="Avaliação não está aberta para respostas")
    
    # Verificar se já respondeu
    existente = db.respostas_avaliacoes_nr1.find_one({
        "avaliacao_id": avaliacao_id,
        "colaborador_id": data.colaborador_id
    })
    
    if existente:
        raise HTTPException(status_code=400, detail="Você já respondeu esta avaliação")
    
    now = datetime.now(timezone.utc)
    
    # Se anônima, não salvar dados do colaborador
    resposta = {
        "id": str(uuid.uuid4()),
        "avaliacao_id": avaliacao_id,
        "empresa_id": avaliacao["empresa_id"],
        "colaborador_id": data.colaborador_id if not avaliacao.get("anonima") else "anonimo",
        "respostas": data.respostas,
        "anonima": avaliacao.get("anonima", True),
        "created_at": now.isoformat()
    }
    
    db.respostas_avaliacoes_nr1.insert_one(resposta)
    
    # Incrementar contador
    db.avaliacoes_nr1.update_one(
        {"id": avaliacao_id},
        {"$inc": {"total_respostas": 1}}
    )
    
    return {"success": True, "message": "Resposta registrada com sucesso!"}


@router.get("/avaliacoes/{avaliacao_id}/resultado")
async def resultado_avaliacao(avaliacao_id: str):
    """Retorna resultados agregados de uma avaliação."""
    avaliacao = db.avaliacoes_nr1.find_one({"id": avaliacao_id}, {"_id": 0})
    if not avaliacao:
        raise HTTPException(status_code=404, detail="Avaliação não encontrada")
    
    respostas = list(db.respostas_avaliacoes_nr1.find(
        {"avaliacao_id": avaliacao_id},
        {"_id": 0}
    ))
    
    # Agregar resultados por pergunta
    resultados = {}
    for pergunta in avaliacao.get("perguntas", []):
        pid = pergunta["id"]
        resultados[pid] = {
            "pergunta": pergunta["texto"],
            "tipo": pergunta["tipo"],
            "total_respostas": 0,
            "distribuicao": {}
        }
    
    for r in respostas:
        for pid, valor in r.get("respostas", {}).items():
            if pid in resultados:
                resultados[pid]["total_respostas"] += 1
                if resultados[pid]["tipo"] in ["multipla_escolha", "sim_nao", "escala"]:
                    valor_str = str(valor)
                    resultados[pid]["distribuicao"][valor_str] = resultados[pid]["distribuicao"].get(valor_str, 0) + 1
    
    return {
        "avaliacao": avaliacao,
        "total_respostas": len(respostas),
        "resultados": resultados
    }


@router.post("/avaliacoes/{avaliacao_id}/encerrar")
async def encerrar_avaliacao(avaliacao_id: str):
    """Encerra uma avaliação."""
    avaliacao = db.avaliacoes_nr1.find_one({"id": avaliacao_id})
    if not avaliacao:
        raise HTTPException(status_code=404, detail="Avaliação não encontrada")
    
    now = datetime.now(timezone.utc)
    db.avaliacoes_nr1.update_one(
        {"id": avaliacao_id},
        {"$set": {
            "status": "encerrada",
            "encerrada_em": now.isoformat(),
            "updated_at": now.isoformat()
        }}
    )
    
    return {"success": True, "message": "Avaliação encerrada!"}


# ============================================================================
# MÓDULO 3: NOTÍCIAS
# ============================================================================

CATEGORIAS_NOTICIA = [
    "institucional", "rh", "saude", "seguranca", "eventos", 
    "reconhecimento", "comunicado", "outro"
]

STATUS_NOTICIA = ["rascunho", "publicada", "arquivada"]


class NoticiaCreate(BaseModel):
    empresa_id: str
    titulo: str
    resumo: str
    conteudo: str
    categoria: str = "comunicado"
    imagem_capa: Optional[str] = None
    autor: Optional[str] = None
    destaque: bool = False
    solicita_ciencia: bool = False
    criado_por: Optional[str] = None


class NoticiaUpdate(BaseModel):
    titulo: Optional[str] = None
    resumo: Optional[str] = None
    conteudo: Optional[str] = None
    categoria: Optional[str] = None
    imagem_capa: Optional[str] = None
    autor: Optional[str] = None
    destaque: Optional[bool] = None
    solicita_ciencia: Optional[bool] = None


@router.post("/noticias/criar")
async def criar_noticia(data: NoticiaCreate):
    """Cria uma nova notícia."""
    if data.categoria not in CATEGORIAS_NOTICIA:
        raise HTTPException(status_code=400, detail=f"Categoria inválida. Categorias: {CATEGORIAS_NOTICIA}")
    
    now = datetime.now(timezone.utc)
    noticia = {
        "id": str(uuid.uuid4()),
        "empresa_id": data.empresa_id,
        "titulo": data.titulo,
        "resumo": data.resumo,
        "conteudo": data.conteudo,
        "categoria": data.categoria,
        "imagem_capa": data.imagem_capa,
        "autor": data.autor,
        "destaque": data.destaque,
        "solicita_ciencia": data.solicita_ciencia,
        "status": "rascunho",
        "visualizacoes": 0,
        "ciencias_registradas": 0,
        "criado_por": data.criado_por,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
        "publicada_em": None
    }
    
    db.noticias_nr1.insert_one(noticia)
    noticia.pop("_id", None)
    
    return {"success": True, "message": "Notícia criada!", "noticia": noticia}


@router.get("/noticias/empresa/{empresa_id}")
async def listar_noticias_empresa(
    empresa_id: str,
    status: Optional[str] = None,
    categoria: Optional[str] = None,
    destaque: Optional[bool] = None,
    limit: int = 50
):
    """Lista notícias de uma empresa."""
    filtro = {"empresa_id": empresa_id}
    if status:
        filtro["status"] = status
    if categoria:
        filtro["categoria"] = categoria
    if destaque is not None:
        filtro["destaque"] = destaque
    
    noticias = list(db.noticias_nr1.find(
        filtro, {"_id": 0}
    ).sort("publicada_em", -1).limit(limit))
    
    return {
        "noticias": noticias,
        "total": len(noticias),
        "categorias_disponiveis": CATEGORIAS_NOTICIA
    }


@router.get("/noticias/colaborador/{colaborador_id}")
async def listar_noticias_colaborador(colaborador_id: str, limit: int = 20):
    """Lista notícias para um colaborador (apenas publicadas)."""
    colaborador = db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0, "empresa_id": 1}
    )
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    filtro = {
        "empresa_id": colaborador.get("empresa_id"),
        "status": "publicada"
    }
    
    noticias = list(db.noticias_nr1.find(
        filtro, {"_id": 0}
    ).sort("publicada_em", -1).limit(limit))
    
    # Verificar ciência
    for n in noticias:
        if n.get("solicita_ciencia"):
            ciencia = db.telemedicina_aceites.find_one({
                "colaborador_id": colaborador_id,
                "tipo_aceite": "documento_interno",
                "referencia_id": n["id"],
                "revogado": False
            })
            n["ciencia_registrada"] = ciencia is not None
    
    return {"noticias": noticias, "total": len(noticias)}


@router.get("/noticias/{noticia_id}")
async def obter_noticia(noticia_id: str, colaborador_id: Optional[str] = None):
    """Retorna detalhes de uma notícia."""
    noticia = db.noticias_nr1.find_one({"id": noticia_id}, {"_id": 0})
    if not noticia:
        raise HTTPException(status_code=404, detail="Notícia não encontrada")
    
    # Incrementar visualizações
    if colaborador_id:
        db.noticias_nr1.update_one(
            {"id": noticia_id},
            {"$inc": {"visualizacoes": 1}}
        )
    
    return {"noticia": noticia}


@router.put("/noticias/{noticia_id}")
async def atualizar_noticia(noticia_id: str, data: NoticiaUpdate):
    """Atualiza uma notícia."""
    noticia = db.noticias_nr1.find_one({"id": noticia_id})
    if not noticia:
        raise HTTPException(status_code=404, detail="Notícia não encontrada")
    
    updates = {k: v for k, v in data.dict().items() if v is not None}
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    db.noticias_nr1.update_one({"id": noticia_id}, {"$set": updates})
    
    return {"success": True, "message": "Notícia atualizada!"}


@router.post("/noticias/{noticia_id}/publicar")
async def publicar_noticia(noticia_id: str):
    """Publica uma notícia."""
    noticia = db.noticias_nr1.find_one({"id": noticia_id})
    if not noticia:
        raise HTTPException(status_code=404, detail="Notícia não encontrada")
    
    now = datetime.now(timezone.utc)
    db.noticias_nr1.update_one(
        {"id": noticia_id},
        {"$set": {
            "status": "publicada",
            "publicada_em": now.isoformat(),
            "updated_at": now.isoformat()
        }}
    )
    
    return {"success": True, "message": "Notícia publicada!"}


@router.post("/noticias/{noticia_id}/arquivar")
async def arquivar_noticia(noticia_id: str):
    """Arquiva uma notícia."""
    noticia = db.noticias_nr1.find_one({"id": noticia_id})
    if not noticia:
        raise HTTPException(status_code=404, detail="Notícia não encontrada")
    
    now = datetime.now(timezone.utc)
    db.noticias_nr1.update_one(
        {"id": noticia_id},
        {"$set": {
            "status": "arquivada",
            "updated_at": now.isoformat()
        }}
    )
    
    return {"success": True, "message": "Notícia arquivada!"}


# ============================================================================
# MÓDULO 4: GALERIA
# ============================================================================

class GaleriaCreate(BaseModel):
    empresa_id: str
    titulo: str
    descricao: Optional[str] = None
    evento_relacionado: Optional[str] = None
    data_evento: Optional[str] = None
    visibilidade: str = "todos"  # todos, gestores, setores_especificos
    criado_por: Optional[str] = None


class MidiaAdd(BaseModel):
    url: str
    tipo: str = "imagem"  # imagem, video
    descricao: Optional[str] = None
    ordem: int = 0


@router.post("/galerias/criar")
async def criar_galeria(data: GaleriaCreate):
    """Cria uma nova galeria/álbum."""
    now = datetime.now(timezone.utc)
    galeria = {
        "id": str(uuid.uuid4()),
        "empresa_id": data.empresa_id,
        "titulo": data.titulo,
        "descricao": data.descricao,
        "evento_relacionado": data.evento_relacionado,
        "data_evento": data.data_evento,
        "visibilidade": data.visibilidade,
        "status": "rascunho",
        "total_midias": 0,
        "capa": None,
        "criado_por": data.criado_por,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
        "publicada_em": None
    }
    
    db.galerias_nr1.insert_one(galeria)
    galeria.pop("_id", None)
    
    return {"success": True, "message": "Galeria criada!", "galeria": galeria}


@router.get("/galerias/empresa/{empresa_id}")
async def listar_galerias_empresa(
    empresa_id: str,
    status: Optional[str] = None,
    limit: int = 50
):
    """Lista galerias de uma empresa."""
    filtro = {"empresa_id": empresa_id}
    if status:
        filtro["status"] = status
    
    galerias = list(db.galerias_nr1.find(
        filtro, {"_id": 0}
    ).sort("created_at", -1).limit(limit))
    
    return {"galerias": galerias, "total": len(galerias)}


@router.get("/galerias/{galeria_id}")
async def obter_galeria(galeria_id: str):
    """Retorna detalhes de uma galeria com suas mídias."""
    galeria = db.galerias_nr1.find_one({"id": galeria_id}, {"_id": 0})
    if not galeria:
        raise HTTPException(status_code=404, detail="Galeria não encontrada")
    
    midias = list(db.midias_galeria_nr1.find(
        {"galeria_id": galeria_id},
        {"_id": 0}
    ).sort("ordem", 1))
    
    return {"galeria": galeria, "midias": midias}


@router.post("/galerias/{galeria_id}/adicionar-midia")
async def adicionar_midia(galeria_id: str, data: MidiaAdd):
    """Adiciona mídia a uma galeria."""
    galeria = db.galerias_nr1.find_one({"id": galeria_id})
    if not galeria:
        raise HTTPException(status_code=404, detail="Galeria não encontrada")
    
    now = datetime.now(timezone.utc)
    midia = {
        "id": str(uuid.uuid4()),
        "galeria_id": galeria_id,
        "empresa_id": galeria["empresa_id"],
        "url": data.url,
        "tipo": data.tipo,
        "descricao": data.descricao,
        "ordem": data.ordem,
        "created_at": now.isoformat()
    }
    
    db.midias_galeria_nr1.insert_one(midia)
    
    # Atualizar contador e capa se primeira mídia
    updates = {"$inc": {"total_midias": 1}, "$set": {"updated_at": now.isoformat()}}
    if galeria.get("capa") is None and data.tipo == "imagem":
        updates["$set"]["capa"] = data.url
    
    db.galerias_nr1.update_one({"id": galeria_id}, updates)
    
    midia.pop("_id", None)
    return {"success": True, "message": "Mídia adicionada!", "midia": midia}


@router.delete("/galerias/{galeria_id}/midia/{midia_id}")
async def remover_midia(galeria_id: str, midia_id: str):
    """Remove mídia de uma galeria."""
    midia = db.midias_galeria_nr1.find_one({"id": midia_id, "galeria_id": galeria_id})
    if not midia:
        raise HTTPException(status_code=404, detail="Mídia não encontrada")
    
    db.midias_galeria_nr1.delete_one({"id": midia_id})
    
    db.galerias_nr1.update_one(
        {"id": galeria_id},
        {
            "$inc": {"total_midias": -1},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    return {"success": True, "message": "Mídia removida!"}


@router.put("/galerias/{galeria_id}")
async def atualizar_galeria(galeria_id: str, data: GaleriaCreate):
    """Atualiza uma galeria."""
    galeria = db.galerias_nr1.find_one({"id": galeria_id})
    if not galeria:
        raise HTTPException(status_code=404, detail="Galeria não encontrada")
    
    updates = {
        "titulo": data.titulo,
        "descricao": data.descricao,
        "evento_relacionado": data.evento_relacionado,
        "data_evento": data.data_evento,
        "visibilidade": data.visibilidade,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    db.galerias_nr1.update_one({"id": galeria_id}, {"$set": updates})
    
    return {"success": True, "message": "Galeria atualizada!"}


@router.post("/galerias/{galeria_id}/publicar")
async def publicar_galeria(galeria_id: str):
    """Publica uma galeria."""
    galeria = db.galerias_nr1.find_one({"id": galeria_id})
    if not galeria:
        raise HTTPException(status_code=404, detail="Galeria não encontrada")
    
    now = datetime.now(timezone.utc)
    db.galerias_nr1.update_one(
        {"id": galeria_id},
        {"$set": {
            "status": "publicada",
            "publicada_em": now.isoformat(),
            "updated_at": now.isoformat()
        }}
    )
    
    return {"success": True, "message": "Galeria publicada!"}


# ============================================================================
# MÓDULO 5: ESPAÇO SOCIAL (MURAL/FEED)
# ============================================================================

TIPOS_POST = ["institucional", "reconhecimento", "aniversario", "conquista", "comunicado", "livre"]


class PostCreate(BaseModel):
    empresa_id: str
    autor_id: str
    autor_nome: str
    tipo: str = "livre"
    conteudo: str
    imagem: Optional[str] = None
    destaque: bool = False


class ComentarioCreate(BaseModel):
    autor_id: str
    autor_nome: str
    texto: str


@router.post("/social/postar")
async def criar_post(data: PostCreate):
    """Cria um post no mural social."""
    if data.tipo not in TIPOS_POST:
        raise HTTPException(status_code=400, detail=f"Tipo inválido. Tipos: {TIPOS_POST}")
    
    now = datetime.now(timezone.utc)
    post = {
        "id": str(uuid.uuid4()),
        "empresa_id": data.empresa_id,
        "autor_id": data.autor_id,
        "autor_nome": data.autor_nome,
        "tipo": data.tipo,
        "conteudo": data.conteudo,
        "imagem": data.imagem,
        "destaque": data.destaque,
        "curtidas": 0,
        "curtido_por": [],
        "total_comentarios": 0,
        "ativo": True,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    
    db.posts_sociais_nr1.insert_one(post)
    post.pop("_id", None)
    
    return {"success": True, "message": "Post publicado!", "post": post}


@router.get("/social/feed/{empresa_id}")
async def obter_feed(
    empresa_id: str,
    tipo: Optional[str] = None,
    apenas_destaques: bool = False,
    limit: int = 30
):
    """Retorna o feed social de uma empresa."""
    filtro = {"empresa_id": empresa_id, "ativo": True}
    if tipo:
        filtro["tipo"] = tipo
    if apenas_destaques:
        filtro["destaque"] = True
    
    posts = list(db.posts_sociais_nr1.find(
        filtro, {"_id": 0}
    ).sort("created_at", -1).limit(limit))
    
    return {
        "posts": posts,
        "total": len(posts),
        "tipos_disponiveis": TIPOS_POST
    }


@router.get("/social/post/{post_id}")
async def obter_post(post_id: str):
    """Retorna um post com seus comentários."""
    post = db.posts_sociais_nr1.find_one({"id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado")
    
    comentarios = list(db.interacoes_sociais_nr1.find(
        {"post_id": post_id, "tipo": "comentario"},
        {"_id": 0}
    ).sort("created_at", 1))
    
    return {"post": post, "comentarios": comentarios}


@router.post("/social/post/{post_id}/curtir")
async def curtir_post(post_id: str, colaborador_id: str):
    """Curte ou descurte um post."""
    post = db.posts_sociais_nr1.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado")
    
    curtido_por = post.get("curtido_por", [])
    
    if colaborador_id in curtido_por:
        # Descurtir
        db.posts_sociais_nr1.update_one(
            {"id": post_id},
            {
                "$inc": {"curtidas": -1},
                "$pull": {"curtido_por": colaborador_id}
            }
        )
        return {"success": True, "message": "Curtida removida", "curtiu": False}
    else:
        # Curtir
        db.posts_sociais_nr1.update_one(
            {"id": post_id},
            {
                "$inc": {"curtidas": 1},
                "$push": {"curtido_por": colaborador_id}
            }
        )
        return {"success": True, "message": "Post curtido!", "curtiu": True}


@router.post("/social/post/{post_id}/comentar")
async def comentar_post(post_id: str, data: ComentarioCreate):
    """Adiciona comentário a um post."""
    post = db.posts_sociais_nr1.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado")
    
    now = datetime.now(timezone.utc)
    comentario = {
        "id": str(uuid.uuid4()),
        "post_id": post_id,
        "tipo": "comentario",
        "autor_id": data.autor_id,
        "autor_nome": data.autor_nome,
        "texto": data.texto,
        "created_at": now.isoformat()
    }
    
    db.interacoes_sociais_nr1.insert_one(comentario)
    
    db.posts_sociais_nr1.update_one(
        {"id": post_id},
        {"$inc": {"total_comentarios": 1}}
    )
    
    comentario.pop("_id", None)
    return {"success": True, "message": "Comentário adicionado!", "comentario": comentario}


@router.delete("/social/post/{post_id}")
async def remover_post(post_id: str):
    """Remove um post (soft delete)."""
    post = db.posts_sociais_nr1.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado")
    
    db.posts_sociais_nr1.update_one(
        {"id": post_id},
        {"$set": {"ativo": False, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"success": True, "message": "Post removido!"}


@router.post("/social/post/{post_id}/destacar")
async def destacar_post(post_id: str, destaque: bool = True):
    """Destaca ou remove destaque de um post."""
    post = db.posts_sociais_nr1.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado")
    
    db.posts_sociais_nr1.update_one(
        {"id": post_id},
        {"$set": {"destaque": destaque, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    msg = "Post destacado!" if destaque else "Destaque removido!"
    return {"success": True, "message": msg}


# ============================================================================
# ENDPOINTS AGREGADOS (DASHBOARD/FEED UNIFICADO)
# ============================================================================

@router.get("/feed-unificado/{colaborador_id}")
async def feed_unificado_colaborador(colaborador_id: str, limit: int = 30):
    """
    Retorna um feed unificado com campanhas, notícias e posts para o colaborador.
    Ordenado por data de publicação.
    """
    colaborador = db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0, "empresa_id": 1}
    )
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    empresa_id = colaborador.get("empresa_id")
    
    # Buscar campanhas publicadas
    campanhas = list(db.campanhas_nr1.find(
        {"empresa_id": empresa_id, "status": "publicada", "ativa_no_feed": True},
        {"_id": 0}
    ).sort("publicada_em", -1).limit(10))
    
    for c in campanhas:
        c["feed_tipo"] = "campanha"
        c["feed_data"] = c.get("publicada_em")
    
    # Buscar notícias publicadas
    noticias = list(db.noticias_nr1.find(
        {"empresa_id": empresa_id, "status": "publicada"},
        {"_id": 0}
    ).sort("publicada_em", -1).limit(10))
    
    for n in noticias:
        n["feed_tipo"] = "noticia"
        n["feed_data"] = n.get("publicada_em")
    
    # Buscar posts sociais
    posts = list(db.posts_sociais_nr1.find(
        {"empresa_id": empresa_id, "ativo": True},
        {"_id": 0}
    ).sort("created_at", -1).limit(10))
    
    for p in posts:
        p["feed_tipo"] = "social"
        p["feed_data"] = p.get("created_at")
    
    # Combinar e ordenar
    feed = campanhas + noticias + posts
    feed.sort(key=lambda x: x.get("feed_data", ""), reverse=True)
    
    return {
        "feed": feed[:limit],
        "total": len(feed),
        "colaborador_id": colaborador_id
    }


@router.get("/dashboard-admin/{empresa_id}")
async def dashboard_admin_social(empresa_id: str):
    """Dashboard administrativo com estatísticas do módulo social."""
    # Contadores
    total_campanhas = db.campanhas_nr1.count_documents({"empresa_id": empresa_id})
    campanhas_ativas = db.campanhas_nr1.count_documents({"empresa_id": empresa_id, "status": "publicada"})
    
    total_avaliacoes = db.avaliacoes_nr1.count_documents({"empresa_id": empresa_id})
    avaliacoes_ativas = db.avaliacoes_nr1.count_documents({"empresa_id": empresa_id, "status": "publicada"})
    
    total_noticias = db.noticias_nr1.count_documents({"empresa_id": empresa_id})
    noticias_publicadas = db.noticias_nr1.count_documents({"empresa_id": empresa_id, "status": "publicada"})
    
    total_galerias = db.galerias_nr1.count_documents({"empresa_id": empresa_id})
    
    total_posts = db.posts_sociais_nr1.count_documents({"empresa_id": empresa_id, "ativo": True})
    
    # Últimas atividades
    ultimas_campanhas = list(db.campanhas_nr1.find(
        {"empresa_id": empresa_id},
        {"_id": 0, "id": 1, "titulo": 1, "status": 1, "created_at": 1}
    ).sort("created_at", -1).limit(5))
    
    ultimas_noticias = list(db.noticias_nr1.find(
        {"empresa_id": empresa_id},
        {"_id": 0, "id": 1, "titulo": 1, "status": 1, "created_at": 1}
    ).sort("created_at", -1).limit(5))
    
    return {
        "estatisticas": {
            "campanhas": {"total": total_campanhas, "ativas": campanhas_ativas},
            "avaliacoes": {"total": total_avaliacoes, "ativas": avaliacoes_ativas},
            "noticias": {"total": total_noticias, "publicadas": noticias_publicadas},
            "galerias": {"total": total_galerias},
            "posts_sociais": {"total": total_posts}
        },
        "ultimas_campanhas": ultimas_campanhas,
        "ultimas_noticias": ultimas_noticias
    }



# ============================================================================
# ENDPOINT DE CERTIFICADOS (para colaborador)
# ============================================================================

@router.get("/certificados/colaborador/{colaborador_id}")
async def listar_certificados_colaborador(colaborador_id: str):
    """
    Lista certificados de um colaborador.
    Busca na collection certificados_nr1.
    """
    certificados = list(db.certificados_nr1.find(
        {"colaborador_id": colaborador_id, "revogado": {"$ne": True}},
        {"_id": 0}
    ).sort("emitido_em", -1))
    
    return {
        "certificados": certificados,
        "total": len(certificados)
    }
