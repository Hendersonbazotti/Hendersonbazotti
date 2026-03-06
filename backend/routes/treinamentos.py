"""
Router de Treinamentos - Gestão de treinamentos e progresso
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/treinamentos", tags=["Treinamentos"])

# Database injetado
db = None

def set_database(database):
    global db
    db = database


# ============ MODELS ============

class TreinamentoCreate(BaseModel):
    titulo: str
    descricao: Optional[str] = None
    tipo: str = "video"
    url: Optional[str] = None
    duracao_minutos: Optional[int] = None
    categoria: Optional[str] = None
    ordem: int = 0
    obrigatorio: bool = False
    publico_alvo: List[str] = ["empresa"]

class TreinamentoUpdate(BaseModel):
    titulo: Optional[str] = None
    descricao: Optional[str] = None
    url: Optional[str] = None
    duracao_minutos: Optional[int] = None
    categoria: Optional[str] = None
    ordem: Optional[int] = None
    obrigatorio: Optional[bool] = None
    is_active: Optional[bool] = None

# Modelos para o painel Admin (formato inglês)
class TreinamentoAdminCreate(BaseModel):
    title: str
    description: Optional[str] = None
    video_url: Optional[str] = None
    tipo: str = "gestores"
    order: int = 1
    duration_minutes: Optional[int] = None

class TreinamentoAdminUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    video_url: Optional[str] = None
    tipo: Optional[str] = None
    order: Optional[int] = None
    duration_minutes: Optional[int] = None
    is_active: Optional[bool] = None

class ProgressoCreate(BaseModel):
    treinamento_id: str
    empresa_id: str
    user_id: str
    percentual: int = 0
    concluido: bool = False


# ============ ADMIN ENDPOINTS ============

@router.get("/admin")
async def list_treinamentos_admin():
    """Listar TODOS treinamentos para administração (ativos e inativos)"""
    if db is None:
        return []
    
    treinamentos = await db.treinamentos.find({}, {"_id": 0}).sort("order", 1).to_list(500)
    
    # Transformar campos para o formato esperado pelo frontend
    result = []
    for t in treinamentos:
        result.append({
            "id": t.get("id"),
            "title": t.get("titulo") or t.get("title", ""),
            "description": t.get("descricao") or t.get("description", ""),
            "video_url": t.get("url") or t.get("video_url", ""),
            "tipo": t.get("tipo", "gestores"),
            "order": t.get("ordem") or t.get("order", 0),
            "duration_minutes": t.get("duracao_minutos") or t.get("duration_minutes"),
            "is_active": t.get("is_active", True),
            "created_at": t.get("created_at"),
            "updated_at": t.get("updated_at")
        })
    
    return result


@router.post("/admin")
async def create_treinamento_admin(treino: TreinamentoAdminCreate):
    """Criar treinamento via painel Admin"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    treino_dict = {
        "id": str(uuid.uuid4()),
        "title": treino.title,
        "titulo": treino.title,  # Compatibilidade
        "description": treino.description,
        "descricao": treino.description,  # Compatibilidade
        "video_url": treino.video_url,
        "url": treino.video_url,  # Compatibilidade
        "tipo": treino.tipo,
        "order": treino.order,
        "ordem": treino.order,  # Compatibilidade
        "duration_minutes": treino.duration_minutes,
        "duracao_minutos": treino.duration_minutes,  # Compatibilidade
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.treinamentos.insert_one(treino_dict)
    return {k: v for k, v in treino_dict.items() if k != "_id"}


@router.put("/admin/{treino_id}")
async def update_treinamento_admin(treino_id: str, update: TreinamentoAdminUpdate):
    """Atualizar treinamento via painel Admin"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    
    if update.title is not None:
        update_data["title"] = update.title
        update_data["titulo"] = update.title
    if update.description is not None:
        update_data["description"] = update.description
        update_data["descricao"] = update.description
    if update.video_url is not None:
        update_data["video_url"] = update.video_url
        update_data["url"] = update.video_url
    if update.tipo is not None:
        update_data["tipo"] = update.tipo
    if update.order is not None:
        update_data["order"] = update.order
        update_data["ordem"] = update.order
    if update.duration_minutes is not None:
        update_data["duration_minutes"] = update.duration_minutes
        update_data["duracao_minutos"] = update.duration_minutes
    if update.is_active is not None:
        update_data["is_active"] = update.is_active
    
    result = await db.treinamentos.update_one({"id": treino_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    
    return {"success": True, "message": "Treinamento atualizado"}


@router.delete("/admin/{treino_id}")
async def delete_treinamento_admin(treino_id: str):
    """Desativar treinamento via painel Admin"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.treinamentos.update_one(
        {"id": treino_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    
    return {"success": True, "message": "Treinamento desativado"}


@router.post("/admin/reset")
async def reset_treinamentos():
    """
    Reset treinamentos para os 8 vídeos de GESTORES fornecidos pelo cliente.
    NOTA: Por enquanto só existem vídeos de gestores, não de colaboradores.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Limpar todos os treinamentos existentes
    await db.treinamentos.delete_many({})
    
    # Os 8 vídeos REAIS de GESTORES (fornecidos pelo cliente)
    treinamentos_gestores = [
        {
            "id": "gestor-1", 
            "title": "Módulo 1 - NR-1 e Saúde Mental", 
            "titulo": "Módulo 1 - NR-1 e Saúde Mental",
            "description": "Introdução à NR-1 e saúde mental no trabalho", 
            "descricao": "Introdução à NR-1 e saúde mental no trabalho",
            "video_url": "https://youtu.be/-_GBOt0fAGU", 
            "url": "https://youtu.be/-_GBOt0fAGU",
            "tipo": "gestores", "order": 1, "ordem": 1, "is_active": True
        },
        {
            "id": "gestor-2", 
            "title": "Módulo 2 - Riscos Psicossociais", 
            "titulo": "Módulo 2 - Riscos Psicossociais",
            "description": "Identificação e gestão de riscos psicossociais", 
            "descricao": "Identificação e gestão de riscos psicossociais",
            "video_url": "https://youtu.be/-vk7cXJ-aCc", 
            "url": "https://youtu.be/-vk7cXJ-aCc",
            "tipo": "gestores", "order": 2, "ordem": 2, "is_active": True
        },
        {
            "id": "gestor-3", 
            "title": "Módulo 3 - Monitoramento e Indicadores", 
            "titulo": "Módulo 3 - Monitoramento e Indicadores",
            "description": "Como monitorar indicadores de saúde da equipe", 
            "descricao": "Como monitorar indicadores de saúde da equipe",
            "video_url": "https://youtu.be/qRnhs77_ZNk", 
            "url": "https://youtu.be/qRnhs77_ZNk",
            "tipo": "gestores", "order": 3, "ordem": 3, "is_active": True
        },
        {
            "id": "gestor-4", 
            "title": "Módulo 4 - Prevenção e Intervenção", 
            "titulo": "Módulo 4 - Prevenção e Intervenção",
            "description": "Estratégias de prevenção e intervenção precoce", 
            "descricao": "Estratégias de prevenção e intervenção precoce",
            "video_url": "https://youtu.be/UphpBKaypxc", 
            "url": "https://youtu.be/UphpBKaypxc",
            "tipo": "gestores", "order": 4, "ordem": 4, "is_active": True
        },
        {
            "id": "gestor-5", 
            "title": "Módulo 5 - Gestão de Crises", 
            "titulo": "Módulo 5 - Gestão de Crises",
            "description": "Como gerenciar situações de crise", 
            "descricao": "Como gerenciar situações de crise",
            "video_url": "https://youtu.be/Acm3uNCmIos", 
            "url": "https://youtu.be/Acm3uNCmIos",
            "tipo": "gestores", "order": 5, "ordem": 5, "is_active": True
        },
        {
            "id": "gestor-6", 
            "title": "Módulo 6 - Cultura Organizacional", 
            "titulo": "Módulo 6 - Cultura Organizacional",
            "description": "Construindo uma cultura de bem-estar", 
            "descricao": "Construindo uma cultura de bem-estar",
            "video_url": "https://youtu.be/Ql6PgqmU5dc", 
            "url": "https://youtu.be/Ql6PgqmU5dc",
            "tipo": "gestores", "order": 6, "ordem": 6, "is_active": True
        },
        {
            "id": "gestor-7", 
            "title": "Módulo 7 - Documentação e Compliance", 
            "titulo": "Módulo 7 - Documentação e Compliance",
            "description": "Documentação necessária para conformidade", 
            "descricao": "Documentação necessária para conformidade",
            "video_url": "https://youtu.be/NchGUUOTeTY", 
            "url": "https://youtu.be/NchGUUOTeTY",
            "tipo": "gestores", "order": 7, "ordem": 7, "is_active": True
        },
        {
            "id": "gestor-8", 
            "title": "Módulo 8 - Plano de Ação", 
            "titulo": "Módulo 8 - Plano de Ação",
            "description": "Elaborando seu plano de ação NR-1", 
            "descricao": "Elaborando seu plano de ação NR-1",
            "video_url": "https://youtu.be/QbNG1ETxqAI", 
            "url": "https://youtu.be/QbNG1ETxqAI",
            "tipo": "gestores", "order": 8, "ordem": 8, "is_active": True
        },
    ]
    
    for treino in treinamentos_gestores:
        treino["created_at"] = datetime.now(timezone.utc).isoformat()
        await db.treinamentos.insert_one(treino)
    
    return {
        "success": True, 
        "message": f"Reset completo. {len(treinamentos_gestores)} treinamentos de gestores inseridos.",
        "nota": "Vídeos de colaboradores ainda não disponíveis."
    }


# ============ TREINAMENTOS ============

@router.get("/")
async def list_treinamentos(categoria: Optional[str] = None):
    """Listar treinamentos ativos"""
    if db is None:
        return []
    
    query = {"is_active": True}
    if categoria:
        query["categoria"] = categoria
    
    treinamentos = await db.treinamentos.find(query, {"_id": 0}).sort("ordem", 1).to_list(100)
    return treinamentos


@router.get("/{treino_id}")
async def get_treinamento(treino_id: str):
    """Obter treinamento específico"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    treino = await db.treinamentos.find_one({"id": treino_id, "is_active": True}, {"_id": 0})
    if not treino:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    return treino


@router.post("/")
async def create_treinamento(treino: dict):
    """Criar treinamento - aceita campos em inglês ou português"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    treino_dict = {
        "id": str(uuid.uuid4()),
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Aceitar campos em inglês ou português
    title = treino.get("title") or treino.get("titulo", "")
    treino_dict["title"] = title
    treino_dict["titulo"] = title
    
    desc = treino.get("description") or treino.get("descricao", "")
    treino_dict["description"] = desc
    treino_dict["descricao"] = desc
    
    url = treino.get("video_url") or treino.get("url", "")
    treino_dict["video_url"] = url
    treino_dict["url"] = url
    
    treino_dict["tipo"] = treino.get("tipo", "gestores")
    
    order = treino.get("order") or treino.get("ordem", 1)
    treino_dict["order"] = order
    treino_dict["ordem"] = order
    
    duration = treino.get("duration_minutes") or treino.get("duracao_minutos")
    treino_dict["duration_minutes"] = duration
    treino_dict["duracao_minutos"] = duration
    
    treino_dict["obrigatorio"] = treino.get("obrigatorio", False)
    treino_dict["categoria"] = treino.get("categoria")
    treino_dict["publico_alvo"] = treino.get("publico_alvo", ["empresa"])
    
    await db.treinamentos.insert_one(treino_dict)
    return {"success": True, "treinamento": {k: v for k, v in treino_dict.items() if k != "_id"}}


@router.put("/{treino_id}")
async def update_treinamento(treino_id: str, update: dict):
    """Atualizar treinamento - aceita campos em inglês ou português"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    
    # Aceitar campos em inglês ou português
    if "title" in update or "titulo" in update:
        val = update.get("title") or update.get("titulo")
        update_data["title"] = val
        update_data["titulo"] = val
    if "description" in update or "descricao" in update:
        val = update.get("description") or update.get("descricao")
        update_data["description"] = val
        update_data["descricao"] = val
    if "video_url" in update or "url" in update:
        val = update.get("video_url") or update.get("url")
        update_data["video_url"] = val
        update_data["url"] = val
    if "tipo" in update:
        update_data["tipo"] = update["tipo"]
    if "order" in update or "ordem" in update:
        val = update.get("order") or update.get("ordem")
        update_data["order"] = val
        update_data["ordem"] = val
    if "duration_minutes" in update or "duracao_minutos" in update:
        val = update.get("duration_minutes") or update.get("duracao_minutos")
        update_data["duration_minutes"] = val
        update_data["duracao_minutos"] = val
    if "is_active" in update:
        update_data["is_active"] = update["is_active"]
    if "obrigatorio" in update:
        update_data["obrigatorio"] = update["obrigatorio"]
    if "categoria" in update:
        update_data["categoria"] = update["categoria"]
    
    result = await db.treinamentos.update_one({"id": treino_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    
    return {"success": True, "message": "Treinamento atualizado"}


@router.delete("/{treino_id}")
async def delete_treinamento(treino_id: str):
    """Desativar treinamento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.treinamentos.update_one(
        {"id": treino_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    
    return {"success": True, "message": "Treinamento desativado"}


# ============ PROGRESSO ============

@router.get("/empresa/{empresa_id}/access")
async def get_empresa_treinamentos(empresa_id: str):
    """Listar treinamentos disponíveis para a empresa com progresso"""
    if db is None:
        return []
    
    treinamentos = await db.treinamentos.find(
        {"is_active": True, "publico_alvo": "empresa"},
        {"_id": 0}
    ).sort("ordem", 1).to_list(100)
    
    progressos = await db.treinamento_progresso.find(
        {"empresa_id": empresa_id},
        {"_id": 0}
    ).to_list(500)
    
    progresso_map = {p["treinamento_id"]: p for p in progressos}
    
    for treino in treinamentos:
        prog = progresso_map.get(treino["id"], {})
        treino["progresso"] = {
            "percentual": prog.get("percentual", 0),
            "concluido": prog.get("concluido", False),
            "ultima_visualizacao": prog.get("updated_at")
        }
    
    return treinamentos


@router.post("/progress")
async def update_progress(progresso: ProgressoCreate):
    """Registrar/atualizar progresso em treinamento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    treino = await db.treinamentos.find_one({"id": progresso.treinamento_id, "is_active": True})
    if not treino:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    
    progress_data = {
        "treinamento_id": progresso.treinamento_id,
        "empresa_id": progresso.empresa_id,
        "user_id": progresso.user_id,
        "percentual": progresso.percentual,
        "concluido": progresso.concluido or progresso.percentual >= 100,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.treinamento_progresso.update_one(
        {
            "treinamento_id": progresso.treinamento_id,
            "empresa_id": progresso.empresa_id,
            "user_id": progresso.user_id
        },
        {"$set": progress_data, "$setOnInsert": {"created_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    
    return {"success": True, "message": "Progresso atualizado"}


@router.get("/progress/{empresa_id}")
async def get_empresa_progress(empresa_id: str):
    """Obter progresso de todos os treinamentos da empresa"""
    if db is None:
        return []
    
    progressos = await db.treinamento_progresso.find(
        {"empresa_id": empresa_id},
        {"_id": 0}
    ).to_list(500)
    return progressos


# ============ ESTATÍSTICAS ============

@router.get("/stats/{empresa_id}")
async def get_training_stats(empresa_id: str):
    """Estatísticas de treinamentos da empresa"""
    if db is None:
        return {}
    
    total_treinos = await db.treinamentos.count_documents({"is_active": True, "publico_alvo": "empresa"})
    obrigatorios = await db.treinamentos.count_documents({
        "is_active": True,
        "publico_alvo": "empresa",
        "obrigatorio": True
    })
    
    concluidos = await db.treinamento_progresso.count_documents({
        "empresa_id": empresa_id,
        "concluido": True
    })
    
    treinos_obrigatorios = await db.treinamentos.find(
        {"is_active": True, "publico_alvo": "empresa", "obrigatorio": True},
        {"id": 1}
    ).to_list(100)
    ids_obrigatorios = [t["id"] for t in treinos_obrigatorios]
    
    obrigatorios_concluidos = await db.treinamento_progresso.count_documents({
        "empresa_id": empresa_id,
        "treinamento_id": {"$in": ids_obrigatorios},
        "concluido": True
    })
    
    return {
        "total_treinamentos": total_treinos,
        "treinamentos_obrigatorios": obrigatorios,
        "concluidos": concluidos,
        "obrigatorios_concluidos": obrigatorios_concluidos,
        "percentual_conclusao": round((concluidos / total_treinos * 100) if total_treinos > 0 else 0, 1),
        "percentual_obrigatorios": round((obrigatorios_concluidos / obrigatorios * 100) if obrigatorios > 0 else 0, 1)
    }


# ============ TREINAMENTO DE GESTORES - MÓDULO COMPLETO ============

# Lista de 8 vídeos de treinamento de gestores
VIDEOS_TREINAMENTO_GESTORES = [
    {
        "id": "gestor-video-1",
        "ordem": 1,
        "titulo": "Integração de novos colaboradores",
        "descricao": "Como realizar a integração de novos colaboradores na equipe",
        "url": "https://youtu.be/-_GBOt0fAGU",
        "duracao_minutos": 15
    },
    {
        "id": "gestor-video-2",
        "ordem": 2,
        "titulo": "Preparação para Emergências",
        "descricao": "Como preparar a equipe para situações de emergência",
        "url": "https://youtu.be/-vk7cXJ-aCc",
        "duracao_minutos": 15
    },
    {
        "id": "gestor-video-3",
        "ordem": 3,
        "titulo": "Como monitorar indicadores de saúde",
        "descricao": "Técnicas para acompanhamento de indicadores de saúde da equipe",
        "url": "https://youtu.be/qRnhs77_ZNk",
        "duracao_minutos": 15
    },
    {
        "id": "gestor-video-4",
        "ordem": 4,
        "titulo": "Prevenção de doenças ocupacionais",
        "descricao": "Estratégias para prevenir doenças relacionadas ao trabalho",
        "url": "https://youtu.be/UphpBKaypxc",
        "duracao_minutos": 15
    },
    {
        "id": "gestor-video-5",
        "ordem": 5,
        "titulo": "Gestão de Conflitos",
        "descricao": "Como gerenciar e resolver conflitos na equipe",
        "url": "https://youtu.be/Acm3uNCmIos",
        "duracao_minutos": 15
    },
    {
        "id": "gestor-video-6",
        "ordem": 6,
        "titulo": "Como criar campanhas internas",
        "descricao": "Criação de campanhas de conscientização e engajamento",
        "url": "https://youtu.be/Ql6PgqmU5dc",
        "duracao_minutos": 15
    },
    {
        "id": "gestor-video-7",
        "ordem": 7,
        "titulo": "Como engajar os funcionários",
        "descricao": "Técnicas para aumentar o engajamento da equipe",
        "url": "https://youtu.be/NchGUUOTeTY",
        "duracao_minutos": 15
    },
    {
        "id": "gestor-video-8",
        "ordem": 8,
        "titulo": "Como implementar ações de saúde mental na equipe",
        "descricao": "Implementação de programas de saúde mental no ambiente de trabalho",
        "url": "https://youtu.be/QbNG1ETxqAI",
        "duracao_minutos": 15
    }
]

# Vídeos educacionais públicos sobre NR-1 e Saúde Mental
VIDEOS_EDUCACIONAIS_NR1 = [
    {
        "id": "nr1-video-1",
        "ordem": 1,
        "titulo": "Impacto da NR-1 na saúde mental: guia completo sobre riscos psicossociais nas empresas",
        "descricao": "Guia completo sobre o impacto da NR-1 na saúde mental dos colaboradores",
        "url": "https://www.youtube.com/watch?v=_DDH0q50ZBU",
        "tipo": "publico"
    },
    {
        "id": "nr1-video-2",
        "ordem": 2,
        "titulo": "Riscos Psicossociais - A nova NR-1 e a Importância da Saúde Mental no Trabalho",
        "descricao": "Indexcast #7 - Discussão sobre riscos psicossociais e a nova NR-1",
        "url": "https://www.youtube.com/watch?v=mFZp5mvgWPk",
        "tipo": "publico"
    },
    {
        "id": "nr1-video-3",
        "ordem": 3,
        "titulo": "NR-1 e saúde mental: as mudanças que você precisa entender em 5 minutos",
        "descricao": "Resumo rápido das principais mudanças da NR-1 relacionadas à saúde mental",
        "url": "https://www.youtube.com/watch?v=-ycImch3y6U",
        "tipo": "publico"
    },
    {
        "id": "nr1-video-4",
        "ordem": 4,
        "titulo": "NR-1 - Compreendendo a Gestão de Riscos Psicossociais",
        "descricao": "Como implementar a gestão de riscos psicossociais conforme a NR-1",
        "url": "https://www.youtube.com/watch?v=1tAs7U9qGMs",
        "tipo": "publico"
    },
    {
        "id": "nr1-video-5",
        "ordem": 5,
        "titulo": "Entendendo a NR-1: Os riscos psicossociais e suas relações com o trabalho",
        "descricao": "Webinar explicativo sobre a relação entre riscos psicossociais e o ambiente de trabalho",
        "url": "https://www.youtube.com/watch?v=jJ8OSj8pDNk",
        "tipo": "publico"
    },
    {
        "id": "nr1-video-6",
        "ordem": 6,
        "titulo": "NR-01 na Prática: Trabalho, Saúde Mental e Qualidade de Vida",
        "descricao": "Aplicação prática da NR-01 para melhoria da qualidade de vida no trabalho",
        "url": "https://www.youtube.com/watch?v=WMbDI8cNnfo",
        "tipo": "publico"
    },
    {
        "id": "nr1-video-7",
        "ordem": 7,
        "titulo": "NR-1 e Saúde Mental no Trabalho: O Que Muda Para Sua Empresa",
        "descricao": "Principais mudanças da NR-1 e como afetam a gestão de saúde mental nas empresas",
        "url": "https://www.youtube.com/watch?v=YYsduURafkY",
        "tipo": "publico"
    }
]


class TreinamentoGestorCreate(BaseModel):
    """Criar atribuição de treinamento para gestor"""
    colaborador_id: str
    colaborador_nome: str
    colaborador_email: Optional[str] = None
    empresa_id: str
    empresa_nome: str
    data_inicio: str  # YYYY-MM-DD
    data_fim: str  # YYYY-MM-DD
    local: str
    observacoes: Optional[str] = None


class TreinamentoGestorConcluir(BaseModel):
    """Concluir treinamento de gestor"""
    treinamento_id: str


@router.get("/gestores/videos")
async def get_videos_treinamento_gestores():
    """Retorna lista dos 8 vídeos de treinamento de gestores + vídeos educacionais"""
    return {
        "videos": VIDEOS_TREINAMENTO_GESTORES,
        "total": len(VIDEOS_TREINAMENTO_GESTORES),
        "nome_curso": "Acompanhamento de Riscos Psicossociais",
        "videos_educacionais": VIDEOS_EDUCACIONAIS_NR1,
        "total_educacionais": len(VIDEOS_EDUCACIONAIS_NR1)
    }


@router.get("/gestores/empresa/{empresa_id}")
async def get_treinamentos_gestores_empresa(empresa_id: str):
    """Lista treinamentos de gestores da empresa"""
    if db is None:
        return []
    
    treinamentos = await db.treinamentos_gestores.find(
        {"empresa_id": empresa_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    
    return treinamentos


@router.post("/gestores")
async def criar_treinamento_gestor(data: TreinamentoGestorCreate):
    """RH cria atribuição de treinamento para um gestor/colaborador"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    treinamento = {
        "id": str(uuid.uuid4()),
        "colaborador_id": data.colaborador_id,
        "colaborador_nome": data.colaborador_nome,
        "colaborador_email": data.colaborador_email,
        "empresa_id": data.empresa_id,
        "empresa_nome": data.empresa_nome,
        "data_inicio": data.data_inicio,
        "data_fim": data.data_fim,
        "local": data.local,
        "observacoes": data.observacoes,
        "status": "pendente",  # pendente, em_andamento, concluido
        "videos_assistidos": [],
        "certificado_emitido": False,
        "certificado_data": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.treinamentos_gestores.insert_one(treinamento)
    
    # Criar notificação para o colaborador no Portal do Colaborador
    notificacao = {
        "id": str(uuid.uuid4()),
        "colaborador_id": data.colaborador_id,
        "empresa_id": data.empresa_id,
        "tipo": "treinamento",
        "titulo": "Novo Treinamento Atribuído",
        "mensagem": f"Você foi convocado para o treinamento de Acompanhamento de Riscos Psicossociais. Local: {data.local}. Período: {data.data_inicio} a {data.data_fim}.",
        "lida": False,
        "data": {
            "treinamento_id": treinamento["id"],
            "local": data.local,
            "data_inicio": data.data_inicio,
            "data_fim": data.data_fim
        },
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.portal_notificacoes.insert_one(notificacao)
    
    return {"success": True, "treinamento": {k: v for k, v in treinamento.items() if k != "_id"}}


@router.put("/gestores/{treinamento_id}/video/{video_ordem}")
async def marcar_video_assistido(treinamento_id: str, video_ordem: int):
    """Marca um vídeo como assistido"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    treinamento = await db.treinamentos_gestores.find_one({"id": treinamento_id})
    if not treinamento:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    
    videos_assistidos = treinamento.get("videos_assistidos", [])
    if video_ordem not in videos_assistidos:
        videos_assistidos.append(video_ordem)
    
    # Atualizar status
    status = "em_andamento"
    if len(videos_assistidos) >= 8:
        status = "videos_completos"
    
    await db.treinamentos_gestores.update_one(
        {"id": treinamento_id},
        {"$set": {
            "videos_assistidos": videos_assistidos,
            "status": status,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"success": True, "videos_assistidos": len(videos_assistidos), "total": 8}


@router.put("/gestores/{treinamento_id}/concluir")
async def concluir_treinamento_gestor(treinamento_id: str):
    """RH conclui o treinamento e emite certificado"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    treinamento = await db.treinamentos_gestores.find_one({"id": treinamento_id})
    if not treinamento:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    
    if treinamento.get("status") == "concluido":
        raise HTTPException(status_code=400, detail="Treinamento já foi concluído")
    
    data_conclusao = datetime.now(timezone.utc)
    
    # Gerar dados do certificado
    certificado = {
        "id": str(uuid.uuid4()),
        "treinamento_id": treinamento_id,
        "colaborador_id": treinamento["colaborador_id"],
        "colaborador_nome": treinamento["colaborador_nome"],
        "empresa_id": treinamento["empresa_id"],
        "empresa_nome": treinamento["empresa_nome"],
        "curso": "Acompanhamento de Riscos Psicossociais",
        "carga_horaria": "2 horas",
        "data_inicio": treinamento["data_inicio"],
        "data_fim": treinamento["data_fim"],
        "data_conclusao": data_conclusao.isoformat(),
        "local": treinamento["local"],
        "codigo_validacao": str(uuid.uuid4())[:8].upper(),
        "created_at": data_conclusao.isoformat()
    }
    
    await db.certificados_treinamento.insert_one(certificado)
    
    # Atualizar treinamento
    await db.treinamentos_gestores.update_one(
        {"id": treinamento_id},
        {"$set": {
            "status": "concluido",
            "certificado_emitido": True,
            "certificado_id": certificado["id"],
            "certificado_data": data_conclusao.isoformat(),
            "updated_at": data_conclusao.isoformat()
        }}
    )
    
    # AUTO-ARQUIVAR CERTIFICADO EM EVIDÊNCIAS
    # Gerar nome padronizado do arquivo
    data_arquivo = data_conclusao.strftime("%Y-%m-%d")
    colaborador_nome_limpo = certificado["colaborador_nome"].upper().replace(" ", "-")[:30]
    nome_arquivo = f"{data_arquivo}__CERTIFICADO-TREINAMENTO__{colaborador_nome_limpo}__{certificado['id'][:8]}.pdf"
    
    evidencia_doc = {
        "id": str(uuid.uuid4()),
        "empresa_id": treinamento["empresa_id"],
        "tipo": "CERTIFICADO",
        "titulo": f"Certificado de Treinamento - {certificado['colaborador_nome']}",
        "descricao": f"Certificado de conclusão do curso '{certificado['curso']}' emitido para {certificado['colaborador_nome']}",
        "origem": "treinamento_gestores",
        "origem_id": treinamento_id,
        "status": "arquivado",
        "exige_assinatura": False,
        "imutavel": True,
        "conteudo": {
            "certificado_id": certificado["id"],
            "codigo_validacao": certificado["codigo_validacao"],
            "colaborador_nome": certificado["colaborador_nome"],
            "curso": certificado["curso"],
            "carga_horaria": certificado["carga_horaria"],
            "data_conclusao": certificado["data_conclusao"]
        },
        "nome_arquivo": nome_arquivo,
        "observacao": f"Certificado emitido automaticamente após conclusão do treinamento. Código de validação: {certificado['codigo_validacao']}",
        "created_at": data_conclusao.isoformat(),
        "archived_at": data_conclusao.isoformat(),
        "historico": [{
            "acao": "auto_arquivado",
            "data": data_conclusao.isoformat(),
            "usuario": None,
            "detalhes": "Certificado arquivado automaticamente em Evidências após emissão"
        }]
    }
    
    await db.evidencias_documentos.insert_one(evidencia_doc)
    
    # Notificar colaborador sobre certificado
    notificacao = {
        "id": str(uuid.uuid4()),
        "colaborador_id": treinamento["colaborador_id"],
        "empresa_id": treinamento["empresa_id"],
        "tipo": "certificado",
        "titulo": "Certificado Emitido!",
        "mensagem": f"Parabéns! Seu certificado de conclusão do treinamento de Acompanhamento de Riscos Psicossociais foi emitido. Código de validação: {certificado['codigo_validacao']}",
        "lida": False,
        "data": {
            "certificado_id": certificado["id"],
            "codigo_validacao": certificado["codigo_validacao"]
        },
        "created_at": data_conclusao.isoformat()
    }
    await db.portal_notificacoes.insert_one(notificacao)
    
    return {
        "success": True,
        "certificado": {k: v for k, v in certificado.items() if k != "_id"},
        "evidencia_id": evidencia_doc["id"],
        "message": "Treinamento concluído, certificado emitido e arquivado em Evidências!"
    }


@router.get("/gestores/{treinamento_id}/certificado")
async def get_certificado_treinamento(treinamento_id: str):
    """Obtém dados do certificado"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    certificado = await db.certificados_treinamento.find_one(
        {"treinamento_id": treinamento_id},
        {"_id": 0}
    )
    
    if not certificado:
        raise HTTPException(status_code=404, detail="Certificado não encontrado")
    
    return certificado


@router.get("/gestores/colaborador/{colaborador_id}/certificados")
async def get_certificados_colaborador(colaborador_id: str):
    """Lista certificados de um colaborador (para Portal do Colaborador)"""
    if db is None:
        return []
    
    certificados = await db.certificados_treinamento.find(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return certificados


@router.delete("/gestores/{treinamento_id}")
async def cancelar_treinamento_gestor(treinamento_id: str):
    """Cancela/remove um treinamento pendente"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    treinamento = await db.treinamentos_gestores.find_one({"id": treinamento_id})
    if not treinamento:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    
    if treinamento.get("status") == "concluido":
        raise HTTPException(status_code=400, detail="Não é possível cancelar treinamento já concluído")
    
    await db.treinamentos_gestores.delete_one({"id": treinamento_id})
    
    return {"success": True, "message": "Treinamento cancelado"}


# ============ REUNIÕES DE TREINAMENTO ============

class ReuniaoParticipante(BaseModel):
    nome: str
    email: str
    telefone: Optional[str] = None


class ReuniaoTreinamentoCreate(BaseModel):
    titulo: str
    tipo: str  # gestores ou colaboradores
    local: str
    data: str
    hora_inicio: str
    hora_fim: str
    descricao: Optional[str] = None
    setores: Optional[List[str]] = []
    participantes: Optional[List[ReuniaoParticipante]] = []
    publicar_portal: Optional[bool] = False


@router.get("/reunioes")
async def get_reunioes():
    """Lista todas as reuniões de treinamento"""
    if db is None:
        return []
    
    reunioes = await db.reunioes_treinamento.find({}, {"_id": 0}).sort("data", 1).to_list(100)
    return reunioes


@router.post("/reunioes")
async def create_reuniao(reuniao: ReuniaoTreinamentoCreate):
    """Cria uma nova reunião de treinamento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    reuniao_doc = {
        "id": str(uuid.uuid4()),
        "titulo": reuniao.titulo,
        "tipo": reuniao.tipo,
        "local": reuniao.local,
        "data": reuniao.data,
        "hora_inicio": reuniao.hora_inicio,
        "hora_fim": reuniao.hora_fim,
        "descricao": reuniao.descricao,
        "setores": reuniao.setores,
        "participantes": [p.dict() for p in reuniao.participantes] if reuniao.participantes else [],
        "publicar_portal": reuniao.publicar_portal,
        "status": "agendada",
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.reunioes_treinamento.insert_one(reuniao_doc)
    reuniao_doc.pop("_id", None)
    
    return {
        "success": True,
        "message": "Reunião de treinamento criada",
        "reuniao": reuniao_doc
    }


@router.put("/reunioes/{reuniao_id}")
async def update_reuniao(reuniao_id: str, reuniao: ReuniaoTreinamentoCreate):
    """Atualiza uma reunião de treinamento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    update_data = {
        "titulo": reuniao.titulo,
        "tipo": reuniao.tipo,
        "local": reuniao.local,
        "data": reuniao.data,
        "hora_inicio": reuniao.hora_inicio,
        "hora_fim": reuniao.hora_fim,
        "descricao": reuniao.descricao,
        "setores": reuniao.setores,
        "participantes": [p.dict() for p in reuniao.participantes] if reuniao.participantes else [],
        "publicar_portal": reuniao.publicar_portal,
        "updated_at": datetime.now(timezone.utc)
    }
    
    result = await db.reunioes_treinamento.update_one(
        {"id": reuniao_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Reunião não encontrada")
    
    return {"success": True, "message": "Reunião atualizada"}


@router.delete("/reunioes/{reuniao_id}")
async def delete_reuniao(reuniao_id: str):
    """Remove uma reunião de treinamento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.reunioes_treinamento.delete_one({"id": reuniao_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Reunião não encontrada")
    
    return {"success": True, "message": "Reunião removida"}


# ============================================================
# RELATÓRIO PDF DO TREINAMENTO
# ============================================================

from fastapi.responses import StreamingResponse
import io


class GerarRelatorioPDFRequest(BaseModel):
    treinamento_id: str
    incluir_assinatura: bool = True
    responsavel_nome: Optional[str] = None
    observacoes: Optional[str] = None


@router.post("/gestores/{treinamento_id}/gerar-relatorio-pdf")
async def gerar_relatorio_treinamento_pdf(treinamento_id: str, data: GerarRelatorioPDFRequest = None):
    """
    Gera relatório PDF do treinamento e envia para Documentos em Trânsito.
    O relatório inclui lista de participantes, datas e campo para assinatura.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar treinamento
    treinamento = await db.treinamentos_gestores.find_one(
        {"id": treinamento_id},
        {"_id": 0}
    )
    
    if not treinamento:
        raise HTTPException(status_code=404, detail="Treinamento não encontrado")
    
    # Buscar participantes da mesma turma/empresa
    participantes = await db.treinamentos_gestores.find({
        "empresa_id": treinamento["empresa_id"],
        "data_inicio": treinamento["data_inicio"],
        "status": {"$in": ["agendado", "concluido"]}
    }, {"_id": 0}).to_list(100)
    
    agora = datetime.now(timezone.utc)
    data_formatada = agora.strftime("%d/%m/%Y %H:%M")
    
    # Criar documento em Documentos em Trânsito
    doc_id = str(uuid.uuid4())
    data_arquivo = agora.strftime("%Y-%m-%d")
    empresa_nome = treinamento.get("empresa_nome", "EMPRESA").upper().replace(" ", "-")[:20]
    nome_arquivo = f"{data_arquivo}__RELATORIO-TREINAMENTO-GESTORES__{empresa_nome}__{doc_id[:8]}.pdf"
    
    # Criar lista de destinatários (participantes para assinatura)
    destinatarios = []
    for p in participantes:
        destinatarios.append({
            "id": str(uuid.uuid4()),
            "nome": p.get("colaborador_nome"),
            "email": p.get("colaborador_email"),
            "cargo": "Gestor/Participante",
            "status": "pendente",
            "enviado_em": None,
            "assinado_em": None
        })
    
    # Conteúdo do relatório
    conteudo_relatorio = {
        "titulo": "Relatório de Treinamento de Gestores",
        "subtitulo": "Acompanhamento de Riscos Psicossociais - NR-1",
        "empresa": treinamento.get("empresa_nome"),
        "data_inicio": treinamento.get("data_inicio"),
        "data_fim": treinamento.get("data_fim"),
        "local": treinamento.get("local"),
        "carga_horaria": "2 horas",
        "participantes": [
            {
                "nome": p.get("colaborador_nome"),
                "cargo": "Gestor",
                "setor": p.get("setor_nome", "N/A")
            }
            for p in participantes
        ],
        "total_participantes": len(participantes),
        "responsavel": data.responsavel_nome if data else None,
        "observacoes": data.observacoes if data else None,
        "gerado_em": data_formatada
    }
    
    documento_transito = {
        "id": doc_id,
        "titulo": f"Relatório Treinamento Gestores - {treinamento.get('empresa_nome')}",
        "descricao": f"Relatório de treinamento realizado em {treinamento.get('data_inicio')} com {len(participantes)} participantes",
        "tipo": "RELATORIO",
        "origem_tipo": "treinamento_gestores",
        "origem_id": treinamento_id,
        "empresa_id": treinamento["empresa_id"],
        "destinatarios": destinatarios,
        "status_geral": "pendente",
        "exige_assinatura": True,
        "conteudo": conteudo_relatorio,
        "nome_arquivo": nome_arquivo,
        "criado_em": agora.isoformat(),
        "atualizado_em": agora.isoformat(),
        "enviado_em": None,
        "assinado_em": None,
        "arquivado_em": None,
        "historico": [{
            "acao": "criado",
            "data": agora.isoformat(),
            "usuario": None,
            "detalhes": "Relatório de treinamento gerado e enviado para assinatura dos participantes"
        }]
    }
    
    await db.documentos_transito.insert_one(documento_transito)
    
    # Atualizar treinamento com referência ao documento
    await db.treinamentos_gestores.update_one(
        {"id": treinamento_id},
        {"$set": {
            "relatorio_documento_id": doc_id,
            "relatorio_gerado_em": agora.isoformat()
        }}
    )
    
    return {
        "success": True,
        "documento_id": doc_id,
        "nome_arquivo": nome_arquivo,
        "participantes_count": len(participantes),
        "message": "Relatório gerado e enviado para Documentos em Trânsito"
    }


@router.get("/gestores/{treinamento_id}/certificado/pdf")
async def download_certificado_pdf(treinamento_id: str):
    """
    Gera e retorna o PDF do certificado de treinamento.
    Usa WeasyPrint para geração do PDF.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar certificado
    certificado = await db.certificados_treinamento.find_one(
        {"treinamento_id": treinamento_id},
        {"_id": 0}
    )
    
    if not certificado:
        raise HTTPException(status_code=404, detail="Certificado não encontrado")
    
    try:
        from weasyprint import HTML
        
        # Template HTML do certificado
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                @page {{
                    size: A4 landscape;
                    margin: 0;
                }}
                body {{
                    font-family: 'Helvetica Neue', Arial, sans-serif;
                    margin: 0;
                    padding: 40px;
                    background: linear-gradient(135deg, #f5f7fa 0%, #e4e8eb 100%);
                    min-height: 100vh;
                    box-sizing: border-box;
                }}
                .certificate {{
                    background: white;
                    border: 3px solid #0d9488;
                    border-radius: 20px;
                    padding: 50px;
                    text-align: center;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.1);
                }}
                .header {{
                    border-bottom: 2px solid #0d9488;
                    padding-bottom: 20px;
                    margin-bottom: 30px;
                }}
                .logo {{
                    font-size: 28px;
                    font-weight: bold;
                    color: #0d9488;
                }}
                .title {{
                    font-size: 36px;
                    color: #1e293b;
                    margin: 20px 0;
                    font-weight: bold;
                }}
                .subtitle {{
                    font-size: 18px;
                    color: #64748b;
                }}
                .name {{
                    font-size: 32px;
                    color: #0d9488;
                    font-weight: bold;
                    margin: 30px 0;
                    padding: 20px;
                    border-bottom: 2px solid #e2e8f0;
                }}
                .course {{
                    font-size: 20px;
                    color: #334155;
                    margin: 20px 0;
                }}
                .details {{
                    font-size: 14px;
                    color: #64748b;
                    margin: 30px 0;
                }}
                .footer {{
                    margin-top: 40px;
                    display: flex;
                    justify-content: space-between;
                    padding-top: 20px;
                    border-top: 1px solid #e2e8f0;
                }}
                .signature {{
                    text-align: center;
                    width: 200px;
                }}
                .signature-line {{
                    border-top: 1px solid #1e293b;
                    margin-top: 50px;
                    padding-top: 10px;
                }}
                .code {{
                    font-size: 12px;
                    color: #94a3b8;
                    margin-top: 20px;
                }}
            </style>
        </head>
        <body>
            <div class="certificate">
                <div class="header">
                    <div class="logo">NR-1 SOCIAL</div>
                    <div class="subtitle">Plataforma de Gestão de Saúde Ocupacional</div>
                </div>
                
                <div class="title">CERTIFICADO DE CONCLUSÃO</div>
                <div class="subtitle">Certificamos que</div>
                
                <div class="name">{certificado['colaborador_nome']}</div>
                
                <div class="course">
                    concluiu com êxito o curso de<br>
                    <strong>Acompanhamento de Riscos Psicossociais</strong>
                </div>
                
                <div class="details">
                    Carga Horária: {certificado['carga_horaria']} | 
                    Empresa: {certificado['empresa_nome']}<br>
                    Data de Conclusão: {certificado['data_conclusao'][:10] if certificado['data_conclusao'] else 'N/A'}
                </div>
                
                <div class="footer">
                    <div class="signature">
                        <div class="signature-line">Coordenação NR-1</div>
                    </div>
                    <div class="signature">
                        <div class="signature-line">RH {certificado['empresa_nome']}</div>
                    </div>
                </div>
                
                <div class="code">
                    Código de Validação: {certificado['codigo_validacao']} | 
                    ID: {certificado['id']}
                </div>
            </div>
        </body>
        </html>
        """
        
        # Gerar PDF
        pdf_bytes = HTML(string=html_content).write_pdf()
        
        # Nome do arquivo
        colaborador_nome = certificado['colaborador_nome'].replace(' ', '_')[:30]
        filename = f"Certificado_{colaborador_nome}_{certificado['codigo_validacao']}.pdf"
        
        return StreamingResponse(
            io.BytesIO(pdf_bytes),
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except ImportError:
        # Fallback: retornar dados JSON se WeasyPrint não estiver disponível
        return {
            "error": "PDF generation not available",
            "certificado": certificado,
            "message": "Instale weasyprint para gerar PDFs"
        }

