"""
Router NR-1 Structure - Gestão de estrutura organizacional para avaliações NR-1
Setores, turnos, cargos, unidades
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/nr1", tags=["NR-1 Structure"])

# Dependências injetadas
db = None
get_current_user = None
require_company_access = None

def set_dependencies(database, current_user_dep, company_access_dep):
    global db, get_current_user, require_company_access
    db = database
    get_current_user = current_user_dep
    require_company_access = company_access_dep


# ============ MODELS ============

class DepartmentCreate(BaseModel):
    name: str
    employee_count: int = 0

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    employee_count: Optional[int] = None

class ShiftCreate(BaseModel):
    name: str
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    employee_count: int = 0

class ShiftUpdate(BaseModel):
    name: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    employee_count: Optional[int] = None

class RoleCreate(BaseModel):
    name: str

class UnitCreate(BaseModel):
    name: str
    address: Optional[str] = None

class TeamCreate(BaseModel):
    name: str
    department_id: Optional[str] = None

class PrivacySettings(BaseModel):
    min_group_size: int = 5
    anonymize_small_groups: bool = True
    show_individual_scores: bool = False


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


# ============ ESTRUTURA DA EMPRESA ============

@router.get("/company/{company_id}/structure")
async def get_company_structure(company_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Retorna a estrutura da empresa (setores, turnos, cargos, unidades)"""
    await require_company_access(company_id, current_user)
    
    departments = await db.nr1_departments.find(
        {"company_id": company_id, "is_active": True}, {"_id": 0}
    ).to_list(100)
    shifts = await db.nr1_shifts.find(
        {"company_id": company_id, "is_active": True}, {"_id": 0}
    ).to_list(100)
    roles = await db.nr1_roles.find(
        {"company_id": company_id, "is_active": True}, {"_id": 0}
    ).to_list(100)
    units = await db.nr1_units.find(
        {"company_id": company_id, "is_active": True}, {"_id": 0}
    ).to_list(100)
    
    # Garantir campo employee_count
    for dept in departments:
        if "employee_count" not in dept:
            dept["employee_count"] = 0
    for shift in shifts:
        if "employee_count" not in shift:
            shift["employee_count"] = 0
    for role in roles:
        if "employee_count" not in role:
            role["employee_count"] = 0
    
    return {
        "departments": departments,
        "shifts": shifts,
        "roles": roles,
        "units": units
    }


# ============ DEPARTAMENTOS/SETORES ============

@router.post("/company/{company_id}/departments")
async def create_department(
    company_id: str,
    data: DepartmentCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Criar setor/departamento"""
    await require_company_access(company_id, current_user)
    
    dept = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": data.name,
        "employee_count": data.employee_count,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.nr1_departments.insert_one(dept)
    return {"message": "Setor criado", "department": {k: v for k, v in dept.items() if k != "_id"}}


@router.put("/company/{company_id}/departments/{dept_id}")
async def update_department(
    company_id: str,
    dept_id: str,
    data: DepartmentUpdate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualizar setor"""
    await require_company_access(company_id, current_user)
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_data:
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.nr1_departments.update_one(
            {"id": dept_id, "company_id": company_id},
            {"$set": update_data}
        )
    
    dept = await db.nr1_departments.find_one({"id": dept_id}, {"_id": 0})
    return {"message": "Setor atualizado", "department": dept}


@router.delete("/company/{company_id}/departments/{dept_id}")
async def delete_department(
    company_id: str,
    dept_id: str,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Desativar setor"""
    await require_company_access(company_id, current_user)
    
    await db.nr1_departments.update_one(
        {"id": dept_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"message": "Setor desativado"}


@router.get("/company/{company_id}/sectors-list")
async def get_sectors_list(company_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Lista simplificada de setores para select"""
    await require_company_access(company_id, current_user)
    
    departments = await db.nr1_departments.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0, "id": 1, "name": 1}
    ).sort("name", 1).to_list(100)
    
    return departments


# ============ TURNOS ============

@router.post("/company/{company_id}/shifts")
async def create_shift(
    company_id: str,
    data: ShiftCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Criar turno"""
    await require_company_access(company_id, current_user)
    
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
    return {"message": "Turno criado", "shift": {k: v for k, v in shift.items() if k != "_id"}}


@router.put("/company/{company_id}/shifts/{shift_id}")
async def update_shift(
    company_id: str,
    shift_id: str,
    data: ShiftUpdate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualizar turno"""
    await require_company_access(company_id, current_user)
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_data:
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.nr1_shifts.update_one(
            {"id": shift_id, "company_id": company_id},
            {"$set": update_data}
        )
    
    shift = await db.nr1_shifts.find_one({"id": shift_id}, {"_id": 0})
    return {"message": "Turno atualizado", "shift": shift}


@router.delete("/company/{company_id}/shifts/{shift_id}")
async def delete_shift(
    company_id: str,
    shift_id: str,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Desativar turno"""
    await require_company_access(company_id, current_user)
    
    await db.nr1_shifts.update_one(
        {"id": shift_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"message": "Turno desativado"}


@router.get("/company/{company_id}/shifts-list")
async def get_shifts_list(company_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Lista simplificada de turnos para select"""
    await require_company_access(company_id, current_user)
    
    shifts = await db.nr1_shifts.find(
        {"company_id": company_id, "is_active": True},
        {"_id": 0, "id": 1, "name": 1, "start_time": 1, "end_time": 1}
    ).sort("name", 1).to_list(100)
    
    return shifts


# ============ CARGOS ============

@router.post("/company/{company_id}/roles")
async def create_role(
    company_id: str,
    data: RoleCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Criar cargo"""
    await require_company_access(company_id, current_user)
    
    role = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": data.name,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.nr1_roles.insert_one(role)
    return {"message": "Cargo criado", "role": {k: v for k, v in role.items() if k != "_id"}}


@router.put("/company/{company_id}/roles/{role_id}")
async def update_role(
    company_id: str,
    role_id: str,
    data: RoleCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualizar cargo"""
    await require_company_access(company_id, current_user)
    
    await db.nr1_roles.update_one(
        {"id": role_id, "company_id": company_id},
        {"$set": {"name": data.name, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    role = await db.nr1_roles.find_one({"id": role_id}, {"_id": 0})
    return {"message": "Cargo atualizado", "role": role}


@router.delete("/company/{company_id}/roles/{role_id}")
async def delete_role(
    company_id: str,
    role_id: str,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Desativar cargo"""
    await require_company_access(company_id, current_user)
    
    await db.nr1_roles.update_one(
        {"id": role_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"message": "Cargo desativado"}


# ============ UNIDADES ============

@router.post("/company/{company_id}/units")
async def create_unit(
    company_id: str,
    data: UnitCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Criar unidade/filial"""
    await require_company_access(company_id, current_user)
    
    unit = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": data.name,
        "address": data.address,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.nr1_units.insert_one(unit)
    return {"message": "Unidade criada", "unit": {k: v for k, v in unit.items() if k != "_id"}}


@router.delete("/company/{company_id}/units/{unit_id}")
async def delete_unit(
    company_id: str,
    unit_id: str,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Desativar unidade"""
    await require_company_access(company_id, current_user)
    
    await db.nr1_units.update_one(
        {"id": unit_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"message": "Unidade desativada"}


# ============ EQUIPES ============

@router.get("/company/{company_id}/teams")
async def get_teams(company_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Listar equipes da empresa"""
    await require_company_access(company_id, current_user)
    
    teams = await db.nr1_teams.find(
        {"company_id": company_id, "is_active": True}, {"_id": 0}
    ).to_list(100)
    return teams


@router.post("/company/{company_id}/teams")
async def create_team(
    company_id: str,
    data: TeamCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Criar equipe"""
    await require_company_access(company_id, current_user)
    
    team = {
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "name": data.name,
        "department_id": data.department_id,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.nr1_teams.insert_one(team)
    return {"message": "Equipe criada", "team": {k: v for k, v in team.items() if k != "_id"}}


@router.put("/company/{company_id}/teams/{team_id}")
async def update_team(
    company_id: str,
    team_id: str,
    data: TeamCreate,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualizar equipe"""
    await require_company_access(company_id, current_user)
    
    await db.nr1_teams.update_one(
        {"id": team_id, "company_id": company_id},
        {"$set": {
            "name": data.name,
            "department_id": data.department_id,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    team = await db.nr1_teams.find_one({"id": team_id}, {"_id": 0})
    return {"message": "Equipe atualizada", "team": team}


@router.delete("/company/{company_id}/teams/{team_id}")
async def delete_team(
    company_id: str,
    team_id: str,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Desativar equipe"""
    await require_company_access(company_id, current_user)
    
    await db.nr1_teams.update_one(
        {"id": team_id, "company_id": company_id},
        {"$set": {"is_active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"message": "Equipe desativada"}


# ============ CONFIGURAÇÕES DE PRIVACIDADE ============

@router.get("/company/{company_id}/privacy-settings")
async def get_privacy_settings(company_id: str, current_user: dict = Depends(lambda: get_current_user)):
    """Obter configurações de privacidade (k-anonimato)"""
    await require_company_access(company_id, current_user)
    
    settings = await db.nr1_privacy_settings.find_one(
        {"company_id": company_id}, {"_id": 0}
    )
    
    if not settings:
        settings = {
            "company_id": company_id,
            "min_group_size": 5,
            "anonymize_small_groups": True,
            "show_individual_scores": False
        }
    
    return settings


@router.put("/company/{company_id}/privacy-settings")
async def update_privacy_settings(
    company_id: str,
    data: PrivacySettings,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Atualizar configurações de privacidade"""
    await require_company_access(company_id, current_user)
    
    settings = {
        "company_id": company_id,
        "min_group_size": data.min_group_size,
        "anonymize_small_groups": data.anonymize_small_groups,
        "show_individual_scores": data.show_individual_scores,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.nr1_privacy_settings.update_one(
        {"company_id": company_id},
        {"$set": settings},
        upsert=True
    )
    
    return {"message": "Configurações atualizadas", "settings": settings}


# ============ INICIALIZAR DEFAULTS ============

@router.post("/company/{company_id}/init-defaults")
async def init_company_defaults(
    company_id: str,
    force: bool = False,
    current_user: dict = Depends(lambda: get_current_user)
):
    """Inicializar setores e turnos padrão para a empresa"""
    await require_company_access(company_id, current_user)
    
    # Setores existentes
    existing_dept_names = set()
    async for dept in db.nr1_departments.find({"company_id": company_id}, {"name": 1}):
        existing_dept_names.add(dept["name"])
    
    # Adicionar setores faltantes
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
    
    # Adicionar turnos faltantes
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
        "message": "Estrutura padrão inicializada",
        "sectors_added": sectors_added,
        "shifts_added": shifts_added
    }
