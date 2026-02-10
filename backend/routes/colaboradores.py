"""
Router de Colaboradores - Gestão de colaboradores e telemedicina
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/colaboradores", tags=["Colaboradores"])

# Database será injetada
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============ MODELS ============

class ColaboradorCreate(BaseModel):
    nome: str
    cpf: Optional[str] = None
    email: Optional[EmailStr] = None
    telefone: Optional[str] = None
    data_nascimento: Optional[str] = None
    setor: Optional[str] = None
    cargo: Optional[str] = None
    turno: Optional[str] = None
    data_admissao: Optional[str] = None
    incluir_telemedicina: bool = False
    valor_desconto: Optional[float] = 0


class ColaboradorUpdate(BaseModel):
    nome: Optional[str] = None
    email: Optional[EmailStr] = None
    telefone: Optional[str] = None
    setor: Optional[str] = None
    cargo: Optional[str] = None
    turno: Optional[str] = None
    incluir_telemedicina: Optional[bool] = None
    valor_desconto: Optional[float] = None
    is_active: Optional[bool] = None


class FamiliarCreate(BaseModel):
    colaborador_id: str
    nome: str
    cpf: str
    parentesco: str
    data_nascimento: Optional[str] = None
    email: Optional[EmailStr] = None
    telefone: Optional[str] = None


# ============ COLABORADORES ============

@router.get("/empresa/{empresa_id}")
async def list_colaboradores(
    empresa_id: str,
    setor: Optional[str] = None,
    turno: Optional[str] = None,
    telemedicina: Optional[bool] = None,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Listar colaboradores da empresa"""
    # Verificar permissão
    if current_user["role"] not in ["admin", "empresa", "rh"]:
        if current_user.get("empresa_id") != empresa_id and current_user.get("tenant_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    query = {"empresa_id": empresa_id, "is_active": {"$ne": False}}
    if setor:
        query["setor"] = setor
    if turno:
        query["turno"] = turno
    if telemedicina is not None:
        query["incluir_telemedicina"] = telemedicina
    
    colaboradores = await db.colaboradores.find(query, {"_id": 0}).sort("nome", 1).to_list(1000)
    return colaboradores


@router.post("/empresa/{empresa_id}")
async def create_colaborador(
    empresa_id: str,
    colaborador: ColaboradorCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Cadastrar novo colaborador"""
    # Verificar permissão
    if current_user["role"] not in ["admin", "empresa", "rh"]:
        if current_user.get("empresa_id") != empresa_id and current_user.get("tenant_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    # Verificar CPF único
    if colaborador.cpf:
        existing = await db.colaboradores.find_one({"cpf": colaborador.cpf, "empresa_id": empresa_id})
        if existing:
            raise HTTPException(status_code=400, detail="CPF já cadastrado nesta empresa")
    
    colab_dict = colaborador.model_dump()
    colab_dict["id"] = str(uuid.uuid4())
    colab_dict["empresa_id"] = empresa_id
    colab_dict["is_active"] = True
    colab_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    colab_dict["created_by"] = current_user["id"]
    
    await db.colaboradores.insert_one(colab_dict)
    
    return {"success": True, "id": colab_dict["id"], "message": "Colaborador cadastrado com sucesso"}


@router.get("/{colaborador_id}")
async def get_colaborador(colaborador_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Obter dados do colaborador"""
    colaborador = await db.colaboradores.find_one({"id": colaborador_id}, {"_id": 0})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Verificar permissão
    if current_user["role"] not in ["admin"]:
        empresa_id = colaborador.get("empresa_id")
        if current_user.get("empresa_id") != empresa_id and current_user.get("tenant_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    return colaborador


@router.put("/{colaborador_id}")
async def update_colaborador(
    colaborador_id: str,
    update: ColaboradorUpdate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualizar dados do colaborador"""
    colaborador = await db.colaboradores.find_one({"id": colaborador_id})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Verificar permissão
    if current_user["role"] not in ["admin"]:
        empresa_id = colaborador.get("empresa_id")
        if current_user.get("empresa_id") != empresa_id and current_user.get("tenant_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    update_data["updated_by"] = current_user["id"]
    
    await db.colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Colaborador atualizado"}


@router.delete("/{colaborador_id}")
async def delete_colaborador(colaborador_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Desativar colaborador (soft delete)"""
    colaborador = await db.colaboradores.find_one({"id": colaborador_id})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Verificar permissão
    if current_user["role"] not in ["admin"]:
        empresa_id = colaborador.get("empresa_id")
        if current_user.get("empresa_id") != empresa_id and current_user.get("tenant_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    await db.colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": {
            "is_active": False,
            "deleted_at": datetime.now(timezone.utc).isoformat(),
            "deleted_by": current_user["id"]
        }}
    )
    
    return {"success": True, "message": "Colaborador desativado"}


# ============ FAMILIARES TELEMEDICINA ============

@router.get("/{colaborador_id}/familiares")
async def list_familiares(colaborador_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Listar familiares do colaborador"""
    colaborador = await db.colaboradores.find_one({"id": colaborador_id})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    familiares = await db.familiares.find(
        {"colaborador_id": colaborador_id, "is_active": {"$ne": False}},
        {"_id": 0}
    ).to_list(20)
    
    return familiares


@router.post("/{colaborador_id}/familiares")
async def create_familiar(
    colaborador_id: str,
    familiar: FamiliarCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Cadastrar familiar para telemedicina"""
    colaborador = await db.colaboradores.find_one({"id": colaborador_id})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Verificar permissão
    if current_user["role"] not in ["admin"]:
        empresa_id = colaborador.get("empresa_id")
        if current_user.get("empresa_id") != empresa_id and current_user.get("tenant_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    # Verificar CPF único
    existing = await db.familiares.find_one({"cpf": familiar.cpf})
    if existing:
        raise HTTPException(status_code=400, detail="CPF já cadastrado")
    
    familiar_dict = familiar.model_dump()
    familiar_dict["id"] = str(uuid.uuid4())
    familiar_dict["empresa_id"] = colaborador.get("empresa_id")
    familiar_dict["is_active"] = True
    familiar_dict["status"] = "pendente"  # pendente, aprovado, rejeitado
    familiar_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    familiar_dict["created_by"] = current_user["id"]
    
    await db.familiares.insert_one(familiar_dict)
    
    return {"success": True, "id": familiar_dict["id"], "message": "Familiar cadastrado"}


@router.delete("/{colaborador_id}/familiares/{familiar_id}")
async def delete_familiar(
    colaborador_id: str,
    familiar_id: str,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Remover familiar"""
    familiar = await db.familiares.find_one({"id": familiar_id, "colaborador_id": colaborador_id})
    if not familiar:
        raise HTTPException(status_code=404, detail="Familiar não encontrado")
    
    await db.familiares.update_one(
        {"id": familiar_id},
        {"$set": {
            "is_active": False,
            "deleted_at": datetime.now(timezone.utc).isoformat(),
            "deleted_by": current_user["id"]
        }}
    )
    
    return {"success": True, "message": "Familiar removido"}


# ============ ESTATÍSTICAS ============

@router.get("/empresa/{empresa_id}/stats")
async def get_colaboradores_stats(empresa_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Estatísticas de colaboradores da empresa"""
    # Verificar permissão
    if current_user["role"] not in ["admin", "empresa", "rh"]:
        if current_user.get("empresa_id") != empresa_id and current_user.get("tenant_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    pipeline = [
        {"$match": {"empresa_id": empresa_id, "is_active": {"$ne": False}}},
        {"$group": {
            "_id": None,
            "total": {"$sum": 1},
            "com_telemedicina": {"$sum": {"$cond": [{"$eq": ["$incluir_telemedicina", True]}, 1, 0]}},
            "setores": {"$addToSet": "$setor"},
            "turnos": {"$addToSet": "$turno"}
        }}
    ]
    
    result = await db.colaboradores.aggregate(pipeline).to_list(1)
    
    # Contar familiares
    familiares_count = await db.familiares.count_documents({
        "empresa_id": empresa_id,
        "is_active": {"$ne": False}
    })
    
    if not result:
        return {
            "total_colaboradores": 0,
            "com_telemedicina": 0,
            "total_familiares": familiares_count,
            "setores": [],
            "turnos": []
        }
    
    stats = result[0]
    return {
        "total_colaboradores": stats.get("total", 0),
        "com_telemedicina": stats.get("com_telemedicina", 0),
        "total_familiares": familiares_count,
        "setores": [s for s in stats.get("setores", []) if s],
        "turnos": [t for t in stats.get("turnos", []) if t]
    }
