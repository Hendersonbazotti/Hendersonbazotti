"""
Router NR-1 Structure - Gestão de estrutura organizacional
Setores, turnos, cargos, unidades
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/nr1", tags=["NR-1 Structure"])

# Database injetado
db = None

def set_database(database):
    global db
    db = database


# ============ MODELS ============

class ResponsavelSetor(BaseModel):
    nome: str
    cpf: Optional[str] = None
    email: Optional[str] = None
    colaborador_id: Optional[str] = None  # ID do colaborador se vinculado

class DepartmentCreate(BaseModel):
    name: str
    employee_count: int = 0
    responsavel: Optional[ResponsavelSetor] = None

class ShiftCreate(BaseModel):
    name: str
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    employee_count: int = 0

class RoleCreate(BaseModel):
    name: str

class UnitCreate(BaseModel):
    name: str
    address: Optional[str] = None

class TeamCreate(BaseModel):
    name: str
    department_id: Optional[str] = None


# ============ CONSTANTES ============

DEFAULT_SECTORS = [
    "Administrativo", "Almoxarifado", "Atendimento ao Cliente", "Comercial",
    "Compras", "Contabilidade", "Controladoria", "Diretoria", "Engenharia",
    "Expedição", "Facilities", "Financeiro", "Fiscal", "Garantia da Qualidade",
    "Gestão de Pessoas (RH)", "Jurídico", "Logística", "Manutenção", "Marketing",
    "Operacional", "PCP (Planejamento)", "Pesquisa e Desenvolvimento", "Produção",
    "Projetos", "Qualidade", "Recebimento", "Segurança do Trabalho", "Suprimentos",
    "TI (Tecnologia)", "Vendas"
]

DEFAULT_SHIFTS = [
    {"name": "Comercial (08:00-18:00)", "start": "08:00", "end": "18:00"},
    {"name": "Manhã (06:00-14:00)", "start": "06:00", "end": "14:00"},
    {"name": "Tarde (14:00-22:00)", "start": "14:00", "end": "22:00"},
    {"name": "Noite (22:00-06:00)", "start": "22:00", "end": "06:00"},
    {"name": "Administrativo (08:00-12:00 / 13:30-18:00)", "start": "08:00", "end": "18:00"},
]


# ============ ESTRUTURA COMPLETA ============

@router.get("/company/{company_id}/structure")
async def get_company_structure(company_id: str):
    """Retorna a estrutura da empresa (setores, turnos, cargos, unidades) com contagem real de colaboradores"""
    if db is None:
        return {"departments": [], "shifts": [], "roles": [], "units": []}
    
    departments = await db.nr1_departments.find(
        {"company_id": company_id, "is_active": True}, {"_id": 0}
    ).sort("name", 1).to_list(100)
    shifts = await db.nr1_shifts.find(
        {"company_id": company_id, "is_active": True}, {"_id": 0}
    ).sort("name", 1).to_list(100)
    roles = await db.nr1_roles.find(
        {"company_id": company_id, "is_active": True}, {"_id": 0}
    ).sort("name", 1).to_list(100)
    units = await db.nr1_units.find(
        {"company_id": company_id, "is_active": True}, {"_id": 0}
    ).sort("name", 1).to_list(100)
    
    # Calcular contagem real de colaboradores por setor/turno/cargo
    # Agregação por setor
    setor_counts = {}
    setor_pipeline = [
        {"$match": {"empresa_id": company_id, "status": {"$ne": "removido"}}},
        {"$group": {"_id": "$setor_id", "count": {"$sum": 1}}}
    ]
    async for item in db.colaboradores.aggregate(setor_pipeline):
        if item["_id"]:
            setor_counts[item["_id"]] = item["count"]
    
    # Agregação por turno
    turno_counts = {}
    turno_pipeline = [
        {"$match": {"empresa_id": company_id, "status": {"$ne": "removido"}}},
        {"$group": {"_id": "$turno_id", "count": {"$sum": 1}}}
    ]
    async for item in db.colaboradores.aggregate(turno_pipeline):
        if item["_id"]:
            turno_counts[item["_id"]] = item["count"]
    
    # Agregação por cargo
    cargo_counts = {}
    cargo_pipeline = [
        {"$match": {"empresa_id": company_id, "status": {"$ne": "removido"}}},
        {"$group": {"_id": "$cargo_id", "count": {"$sum": 1}}}
    ]
    async for item in db.colaboradores.aggregate(cargo_pipeline):
        if item["_id"]:
            cargo_counts[item["_id"]] = item["count"]
    
    # Atualizar contadores com valores reais
    for dept in departments:
        dept["employee_count"] = setor_counts.get(dept.get("id"), 0)
    
    for shift in shifts:
        shift["employee_count"] = turno_counts.get(shift.get("id"), 0)
    
    for role in roles:
        role["employee_count"] = cargo_counts.get(role.get("id"), 0)
    
    # Total de colaboradores
    total_colaboradores = await db.colaboradores.count_documents({
        "empresa_id": company_id,
        "status": {"$ne": "removido"}
    })
    
    return {
        "departments": departments,
        "shifts": shifts,
        "roles": roles,
        "units": units,
        "total_colaboradores": total_colaboradores
    }


@router.get("/company/{company_id}")
async def get_company_structure_legacy(company_id: str):
    """Rota legacy - redireciona para /structure"""
    return await get_company_structure(company_id)


# ============ DEPARTAMENTOS/SETORES ============

@router.get("/company/{company_id}/departments")
async def list_departments(company_id: str):
    """Lista setores da empresa"""
    if db is None:
        return []
    
    departments = await db.nr1_departments.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0}
    ).sort("name", 1).to_list(100)
    return departments


@router.post("/company/{company_id}/departments")
async def create_department(company_id: str, data: DepartmentCreate):
    """Criar setor/departamento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    dept = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": data.name,
        "employee_count": data.employee_count,
        "responsavel": data.responsavel.model_dump() if data.responsavel else None,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.nr1_departments.insert_one(dept)
    return {"success": True, "department": {k: v for k, v in dept.items() if k != "_id"}}


@router.put("/company/{company_id}/departments/{dept_id}")
async def update_department(company_id: str, dept_id: str, data: DepartmentCreate):
    """Atualizar setor"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    update_data = {
        "name": data.name,
        "employee_count": data.employee_count,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Incluir responsável se fornecido
    if data.responsavel:
        update_data["responsavel"] = data.responsavel.model_dump()
    
    await db.nr1_departments.update_one(
        {"id": dept_id, "company_id": company_id},
        {"$set": update_data}
    )
    
    dept = await db.nr1_departments.find_one({"id": dept_id}, {"_id": 0})
    return {"success": True, "department": dept}


@router.delete("/company/{company_id}/departments/{dept_id}")
async def delete_department(company_id: str, dept_id: str):
    """Desativar setor"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    await db.nr1_departments.update_one(
        {"id": dept_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"success": True, "message": "Setor desativado"}


@router.get("/company/{company_id}/colaboradores-lista")
async def list_colaboradores_for_selection(company_id: str, setor_id: Optional[str] = None):
    """Lista colaboradores da empresa para seleção como responsável de setor"""
    if db is None:
        return []
    
    filtro = {"empresa_id": company_id}
    if setor_id:
        filtro["setor_id"] = setor_id
    
    colaboradores = await db.colaboradores.find(
        filtro,
        {"_id": 0, "id": 1, "nome": 1, "email": 1, "cpf": 1, "setor_nome": 1, "cargo_nome": 1}
    ).sort("nome", 1).to_list(500)
    
    return colaboradores


# ============ TURNOS ============

@router.get("/company/{company_id}/shifts")
async def list_shifts(company_id: str):
    """Lista turnos da empresa"""
    if db is None:
        return []
    
    shifts = await db.nr1_shifts.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0}
    ).sort("name", 1).to_list(100)
    return shifts


@router.post("/company/{company_id}/shifts")
async def create_shift(company_id: str, data: ShiftCreate):
    """Criar turno"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    shift = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": data.name,
        "start_time": data.start_time,
        "end_time": data.end_time,
        "employee_count": data.employee_count,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.nr1_shifts.insert_one(shift)
    return {"success": True, "shift": {k: v for k, v in shift.items() if k != "_id"}}


@router.delete("/company/{company_id}/shifts/{shift_id}")
async def delete_shift(company_id: str, shift_id: str):
    """Desativar turno"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    await db.nr1_shifts.update_one(
        {"id": shift_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"success": True, "message": "Turno desativado"}


@router.put("/company/{company_id}/shifts/{shift_id}")
async def update_shift(company_id: str, shift_id: str, data: ShiftCreate):
    """Atualizar turno"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    update_data = {
        "name": data.name,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    if data.start_time:
        update_data["start_time"] = data.start_time
    if data.end_time:
        update_data["end_time"] = data.end_time
    
    result = await db.nr1_shifts.update_one(
        {"id": shift_id, "company_id": company_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Turno não encontrado")
    
    return {"success": True, "message": "Turno atualizado"}


# ============ CARGOS ============

@router.get("/company/{company_id}/roles")
async def list_roles(company_id: str):
    """Lista cargos da empresa"""
    if db is None:
        return []
    
    roles = await db.nr1_roles.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0}
    ).sort("name", 1).to_list(100)
    return roles


@router.post("/company/{company_id}/roles")
async def create_role(company_id: str, data: RoleCreate):
    """Criar cargo"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    role = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": data.name,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.nr1_roles.insert_one(role)
    return {"success": True, "role": {k: v for k, v in role.items() if k != "_id"}}


@router.delete("/company/{company_id}/roles/{role_id}")
async def delete_role(company_id: str, role_id: str):
    """Desativar cargo"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    await db.nr1_roles.update_one(
        {"id": role_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"success": True, "message": "Cargo desativado"}


@router.put("/company/{company_id}/roles/{role_id}")
async def update_role(company_id: str, role_id: str, data: RoleCreate):
    """Atualizar cargo"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    update_data = {
        "name": data.name,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    result = await db.nr1_roles.update_one(
        {"id": role_id, "company_id": company_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Cargo não encontrado")
    
    return {"success": True, "message": "Cargo atualizado"}


# ============ UNIDADES ============

@router.get("/company/{company_id}/units")
async def list_units(company_id: str):
    """Lista unidades da empresa"""
    if db is None:
        return []
    
    units = await db.nr1_units.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0}
    ).sort("name", 1).to_list(100)
    return units


@router.post("/company/{company_id}/units")
async def create_unit(company_id: str, data: UnitCreate):
    """Criar unidade/filial"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    unit = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": data.name,
        "address": data.address,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.nr1_units.insert_one(unit)
    return {"success": True, "unit": {k: v for k, v in unit.items() if k != "_id"}}


@router.delete("/company/{company_id}/units/{unit_id}")
async def delete_unit(company_id: str, unit_id: str):
    """Desativar unidade"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    await db.nr1_units.update_one(
        {"id": unit_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"success": True, "message": "Unidade desativada"}


# ============ INICIALIZAR DEFAULTS ============

@router.post("/company/{company_id}/init-defaults")
async def init_company_defaults(company_id: str):
    """Inicializar setores e turnos padrão para a empresa"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Setores existentes
    existing_dept_names = set()
    async for dept in db.nr1_departments.find({"company_id": company_id}, {"name": 1}):
        existing_dept_names.add(dept["name"])
    
    sectors_added = 0
    for sector_name in DEFAULT_SECTORS:
        if sector_name not in existing_dept_names:
            dept = {
                "id": str(uuid.uuid4()),
                "company_id": company_id,
                "name": sector_name,
                "employee_count": 0,
                "is_active": True,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.nr1_departments.insert_one(dept)
            sectors_added += 1
    
    # Turnos existentes
    existing_shift_names = set()
    async for shift in db.nr1_shifts.find({"company_id": company_id}, {"name": 1}):
        existing_shift_names.add(shift["name"])
    
    shifts_added = 0
    for shift_data in DEFAULT_SHIFTS:
        if shift_data["name"] not in existing_shift_names:
            shift = {
                "id": str(uuid.uuid4()),
                "company_id": company_id,
                "name": shift_data["name"],
                "start_time": shift_data["start"],
                "end_time": shift_data["end"],
                "employee_count": 0,
                "is_active": True,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.nr1_shifts.insert_one(shift)
            shifts_added += 1
    
    return {
        "success": True,
        "message": "Estrutura padrão inicializada",
        "sectors_added": sectors_added,
        "shifts_added": shifts_added
    }


# ============ PRIVACY SETTINGS ============

class PrivacySettingsUpdate(BaseModel):
    n_min: int = 5
    microenterprise_mode: bool = False
    microenterprise_threshold: int = 10

@router.get("/company/{company_id}/privacy-settings")
async def get_privacy_settings(company_id: str):
    """Retorna configurações de privacidade da empresa para avaliação NR-1"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar configurações existentes ou usar padrões
    settings = await db.nr1_privacy_settings.find_one(
        {"company_id": company_id},
        {"_id": 0}
    )
    
    # Contar total de colaboradores
    total_employees = await db.colaboradores.count_documents({
        "empresa_id": company_id,
        "status": {"$ne": "removido"}
    })
    
    # Valores padrão
    default_settings = {
        "company_id": company_id,
        "n_min": 5,
        "microenterprise_mode": False,
        "microenterprise_threshold": 10,
        "total_employees": total_employees,
        "is_microenterprise": total_employees <= 10,
        "microenterprise_suggested": total_employees <= 10
    }
    
    if settings:
        settings["total_employees"] = total_employees
        settings["is_microenterprise"] = settings.get("microenterprise_mode", False) or total_employees <= settings.get("microenterprise_threshold", 10)
        settings["microenterprise_suggested"] = total_employees <= settings.get("microenterprise_threshold", 10)
        return settings
    
    return default_settings


@router.put("/company/{company_id}/privacy-settings")
async def update_privacy_settings(company_id: str, data: PrivacySettingsUpdate):
    """Atualiza configurações de privacidade da empresa"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Contar total de colaboradores
    total_employees = await db.colaboradores.count_documents({
        "empresa_id": company_id,
        "status": {"$ne": "removido"}
    })
    
    settings = {
        "company_id": company_id,
        "n_min": data.n_min,
        "microenterprise_mode": data.microenterprise_mode,
        "microenterprise_threshold": data.microenterprise_threshold,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.nr1_privacy_settings.update_one(
        {"company_id": company_id},
        {"$set": settings},
        upsert=True
    )
    
    settings["total_employees"] = total_employees
    settings["is_microenterprise"] = data.microenterprise_mode or total_employees <= data.microenterprise_threshold
    settings["microenterprise_suggested"] = total_employees <= data.microenterprise_threshold
    
    return settings

