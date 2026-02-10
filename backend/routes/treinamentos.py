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

class ProgressoCreate(BaseModel):
    treinamento_id: str
    empresa_id: str
    user_id: str
    percentual: int = 0
    concluido: bool = False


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
async def create_treinamento(treino: TreinamentoCreate):
    """Criar treinamento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    treino_dict = treino.model_dump()
    treino_dict["id"] = str(uuid.uuid4())
    treino_dict["is_active"] = True
    treino_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.treinamentos.insert_one(treino_dict)
    return {"success": True, "treinamento": {k: v for k, v in treino_dict.items() if k != "_id"}}


@router.put("/{treino_id}")
async def update_treinamento(treino_id: str, update: TreinamentoUpdate):
    """Atualizar treinamento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.treinamentos.update_one({"id": treino_id}, {"$set": update_data})
    if result.modified_count == 0:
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
