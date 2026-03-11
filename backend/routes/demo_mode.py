"""
Router de Demo Mode - Endpoints para demonstração
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import logging

from demo_mode_module import (
    DEMO_COMPANY_ID, DEMO_COMPANY_NAME, 
    is_demo_company, generate_demo_company_seed,
    generate_demo_response, assign_risk_to_respondents,
    get_default_guide_config, RISK_PROFILES
)

router = APIRouter(prefix="/api/demo", tags=["Demo Mode"])
security = HTTPBearer()
logger = logging.getLogger(__name__)

# Dependencies container
class Dependencies:
    db = None
    get_current_user = None
    require_company_access = None

deps = Dependencies()

def set_dependencies(database, get_user_func, require_access_func):
    """Set database and auth dependencies"""
    deps.db = database
    deps.get_current_user = get_user_func
    deps.require_company_access = require_access_func

async def _get_user(credentials):
    return await deps.get_current_user(credentials)

async def _require_access(company_id, user):
    return await deps.require_company_access(company_id, user)



@router.post("/seed")
async def seed_demo_company(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Seed the demo company 'Teste Guiado' with sectors and employees"""
    user = await _get_user(credentials)
    if user.get("role") not in ["admin"]:
        raise HTTPException(status_code=403, detail="Apenas admin pode criar seed de demo")
    
    # Check if demo company already exists
    existing = await deps.db.empresas.find_one({"id": DEMO_COMPANY_ID})
    if existing:
        # Return existing data summary
        sectors = await deps.db.nr1_departments.find({"company_id": DEMO_COMPANY_ID}).to_list(100)
        employees = await deps.db.demo_employees.find({"company_id": DEMO_COMPANY_ID}).to_list(1000)
        return {
            "status": "exists",
            "message": "Empresa demo já existe",
            "summary": {
                "company_id": DEMO_COMPANY_ID,
                "company_name": DEMO_COMPANY_NAME,
                "total_sectors": len(sectors),
                "total_employees": len(employees)
            }
        }
    
    # Generate seed data
    seed_data = generate_demo_company_seed()
    
    # Insert company
    await deps.db.empresas.insert_one(seed_data["company"])
    
    # Insert sectors as departments
    for sector in seed_data["sectors"]:
        await deps.db.nr1_departments.insert_one(sector)
    
    # Insert shifts
    for shift in seed_data["shifts"]:
        await deps.db.nr1_shifts.insert_one(shift)
    
    # Insert roles
    for role in seed_data["roles"]:
        await deps.db.nr1_roles.insert_one(role)
    
    # Insert employees
    for employee in seed_data["employees"]:
        await deps.db.demo_employees.insert_one(employee)
    
    # Create default user for demo company
    demo_user_id = str(uuid.uuid4())
    demo_user = {
        "_id": demo_user_id,
        "id": demo_user_id,
        "email": "rh@testeguiado.demo",
        "name": "RH Demo",
        "password_hash": bcrypt.hashpw("demo123".encode(), bcrypt.gensalt()).decode(),
        "role": "rh",
        "tenant_id": DEMO_COMPANY_ID,
        "empresa_id": DEMO_COMPANY_ID,
        "is_active": True,
        "is_demo": True,
        "created_at": datetime.now(timezone.utc)
    }
    await deps.db.users.insert_one(demo_user)
    
    return {
        "status": "created",
        "message": "Empresa demo criada com sucesso",
        "summary": seed_data["summary"],
        "demo_user": {
            "email": "rh@testeguiado.demo",
            "password": "demo123"
        }
    }


# Demo Complaints - for demonstrating the Canal de Denúncias module
class DemoComplaintCreate(BaseModel):
    """Create demo complaint request"""
    complaint_type: str  # "anonimo" or "identificado"
    category: str
    sector: str
    description: str
    incident_date: Optional[str] = None
    incident_date_unknown: bool = True
    urgency: str = "media"
    involved_parties: Optional[str] = None
    # Identified only
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    contact_preference: Optional[str] = "email"


@router.post("/complaints/create")
async def create_demo_complaint(data: DemoComplaintCreate):
    """
    Create a demo complaint for the Canal de Denúncias demonstration.
    These complaints are marked with is_demo=True and use a demo tenant.
    """
    
    # Validate description length
    if len(data.description) < 50:
        raise HTTPException(status_code=400, detail="Descrição deve ter pelo menos 50 caracteres")
    
    # For identified complaints, require name and email
    if data.complaint_type == "identificado":
        if not data.name or not data.email:
            raise HTTPException(status_code=400, detail="Nome e email são obrigatórios para denúncia identificada")
    
    # Use demo tenant (test-tenant-plataforma or create one)
    demo_tenant_id = "test-tenant-plataforma"
    
    # Check if demo tenant exists, if not create it
    demo_empresa = await deps.db.empresas.find_one({"id": demo_tenant_id})
    if not demo_empresa:
        demo_empresa = {
            "id": demo_tenant_id,
            "name": "Empresa Teste Demo",
            "cnpj": "00.000.000/0001-99",
            "is_demo": True,
            "is_test_account": True,
            "created_at": datetime.now(timezone.utc)
        }
        await deps.db.empresas.insert_one(demo_empresa)
    
    # Generate protocol and tracking password
    year = datetime.now(timezone.utc).year
    sequence = await get_next_complaint_sequence(demo_tenant_id)
    protocol = generate_protocol(year, sequence)
    tracking_password = generate_tracking_password(10)
    password_hash = hash_tracking_password(tracking_password)
    
    # Encrypt sensitive data
    encrypted_description = encrypt_sensitive_data(data.description)
    encrypted_involved = encrypt_sensitive_data(data.involved_parties) if data.involved_parties else None
    
    # Create complaint document
    complaint_id = str(uuid.uuid4())
    complaint = {
        "_id": complaint_id,
        "protocol": protocol,
        "tracking_password_hash": password_hash,
        "tenant_id": demo_tenant_id,
        "complaint_type": data.complaint_type,
        "category": data.category,
        "sector": data.sector,
        "description_encrypted": encrypted_description,
        "incident_date": data.incident_date,
        "incident_date_unknown": data.incident_date_unknown,
        "urgency": data.urgency,
        "involved_parties_encrypted": encrypted_involved,
        "status": "recebida",
        "attachments": [],
        "messages": [],
        "is_demo": True,  # Mark as demo complaint
        "audit_log": [{
            "id": secrets.token_hex(16),
            "action": "criada",
            "details": f"Denúncia demo {data.complaint_type} criada",
            "created_at": datetime.now(timezone.utc)
        }],
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
        "has_unread_supplements": False
    }
    
    # Add identified info only for identified complaints
    if data.complaint_type == "identificado":
        complaint["name"] = data.name
        complaint["email"] = data.email
        complaint["phone"] = data.phone
        complaint["contact_preference"] = data.contact_preference
    
    await deps.db.complaints.insert_one(complaint)
    
    return {
        "success": True,
        "protocol": protocol,
        "tracking_password": tracking_password,
        "complaint_type": data.complaint_type,
        "category": data.category,
        "message": "Denúncia demo criada com sucesso!",
        "is_demo": True
    }


@router.get("/company")
async def get_demo_company_info(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get demo company info with sectors and employees"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    # Check if user is from demo company
    if tenant_id != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Acesso restrito à empresa Teste Guiado")
    
    company = await deps.db.empresas.find_one({"id": DEMO_COMPANY_ID}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="Empresa demo não encontrada. Execute /api/demo/seed primeiro.")
    
    sectors = await deps.db.nr1_departments.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    shifts = await deps.db.nr1_shifts.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    roles = await deps.db.nr1_roles.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    # Get employee counts by sector
    employees_by_sector = {}
    for sector in sectors:
        count = await deps.db.demo_employees.count_documents({
            "company_id": DEMO_COMPANY_ID,
            "sector_id": sector["id"],
            "is_active": True
        })
        employees_by_sector[sector["id"]] = count
    
    total_employees = sum(employees_by_sector.values())
    
    return {
        "company": company,
        "sectors": sectors,
        "shifts": shifts,
        "roles": roles,
        "employees_by_sector": employees_by_sector,
        "total_employees": total_employees,
        "is_demo": True
    }


@router.get("/sectors/{sector_id}/employees")
async def get_sector_employees(
    sector_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get employees of a specific sector"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    if tenant_id != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Acesso restrito à empresa Teste Guiado")
    
    employees = await deps.db.demo_employees.find(
        {"company_id": DEMO_COMPANY_ID, "sector_id": sector_id, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    return employees


@router.post("/guide")
async def create_or_update_demo_guide(
    data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create or update demo guide configuration for a campaign"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    if tenant_id != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Acesso restrito à empresa Teste Guiado")
    
    campaign_id = data.get("campaign_id")
    sectors_config = data.get("sectors_config", [])
    
    if not campaign_id:
        raise HTTPException(status_code=400, detail="campaign_id é obrigatório")
    
    # Verify campaign belongs to demo company
    campaign = await deps.db.nr1_campaigns.find_one({"id": campaign_id, "company_id": DEMO_COMPANY_ID})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    now = datetime.now(timezone.utc)
    
    # Check if guide exists
    existing = await deps.db.demo_guides.find_one({"campaign_id": campaign_id})
    
    if existing:
        # Update
        await deps.db.demo_guides.update_one(
            {"campaign_id": campaign_id},
            {"$set": {
                "sectors_config": sectors_config,
                "updated_at": now,
                "updated_by_user_id": user.get("id")
            }}
        )
        return {"status": "updated", "message": "Guia atualizado"}
    else:
        # Create
        guide = {
            "id": str(uuid.uuid4()),
            "company_id": DEMO_COMPANY_ID,
            "campaign_id": campaign_id,
            "sectors_config": sectors_config,
            "created_by_user_id": user.get("id"),
            "created_at": now
        }
        await deps.db.demo_guides.insert_one(guide)
        return {"status": "created", "message": "Guia criado", "id": guide["id"]}


@router.get("/guide/{campaign_id}")
async def get_demo_guide(
    campaign_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get demo guide for a campaign"""
    user = await _get_user(credentials)
    tenant_id = user.get("tenant_id") or user.get("empresa_id")
    
    if tenant_id != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Acesso restrito à empresa Teste Guiado")
    
    guide = await deps.db.demo_guides.find_one({"campaign_id": campaign_id}, {"_id": 0})
    
    if not guide:
        # Return default guide
        sectors = await deps.db.nr1_departments.find(
            {"company_id": DEMO_COMPANY_ID, "is_active": True},
            {"_id": 0}
        ).to_list(100)
        
        return {
            "campaign_id": campaign_id,
            "is_default": True,
            "sectors_config": get_default_guide_config(sectors)
        }
    
    return guide


@router.get("/campaign/{campaign_id}/simulator-data")
async def get_simulator_data(campaign_id: str):
    """
    Get all data needed for the simulator page.
    This is a PUBLIC endpoint for the simulator to load.
    """
    # Get campaign
    campaign = await deps.db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Verify it's demo company
    if campaign["company_id"] != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Simulador disponível apenas para empresa Teste Guiado")
    
    # Get guide
    guide = await deps.db.demo_guides.find_one({"campaign_id": campaign_id}, {"_id": 0})
    
    # Get sectors
    sectors = await deps.db.nr1_departments.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    # Get shifts
    shifts = await deps.db.nr1_shifts.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    # Get roles
    roles = await deps.db.nr1_roles.find(
        {"company_id": DEMO_COMPANY_ID, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    # Get employees by sector
    employees_by_sector = {}
    for sector in sectors:
        emps = await deps.db.demo_employees.find(
            {"company_id": DEMO_COMPANY_ID, "sector_id": sector["id"], "is_active": True},
            {"_id": 0}
        ).to_list(100)
        employees_by_sector[sector["id"]] = emps
    
    # Build config for each sector
    sectors_config = []
    if guide and guide.get("sectors_config"):
        sectors_config = guide["sectors_config"]
    else:
        sectors_config = get_default_guide_config(sectors)
    
    return {
        "campaign": campaign,
        "sectors": sectors,
        "shifts": shifts,
        "roles": roles,
        "employees_by_sector": employees_by_sector,
        "sectors_config": sectors_config,
        "questions": NR1_QUESTIONS,
        "risk_profiles": RISK_PROFILES
    }


@router.post("/campaign/{campaign_id}/submit-response")
async def submit_demo_response(
    campaign_id: str,
    data: dict
):
    """
    Submit a single response from the simulator.
    Uses the same logic as the real survey submission.
    """
    # Get campaign
    campaign = await deps.db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Verify it's demo company
    if campaign["company_id"] != DEMO_COMPANY_ID:
        raise HTTPException(status_code=403, detail="Apenas empresa Teste Guiado")
    
    if campaign["status"] != "open":
        raise HTTPException(status_code=400, detail="Campanha não está aberta")
    
    # Extract data
    employee_id = data.get("employee_id")
    department_id = data.get("department_id")
    shift_id = data.get("shift_id")
    role_id = data.get("role_id")
    answers = data.get("answers", {})
    target_risk = data.get("target_risk", "medium")
    
    # Check if employee already responded
    existing = await deps.db.nr1_responses.find_one({
        "campaign_id": campaign_id,
        "demo_employee_id": employee_id
    })
    if existing:
        return {"status": "skipped", "message": "Colaborador já respondeu"}
    
    # Generate answers if not provided
    if not answers:
        answers = generate_demo_response(NR1_QUESTIONS, target_risk)
    
    # Calculate score using the same function as real submissions
    score_total, score_percentage, risk_level = calculate_score(answers)
    
    # Create response
    response = SurveyResponse(
        company_id=DEMO_COMPANY_ID,
        campaign_id=campaign_id,
        department_id=department_id,
        shift_id=shift_id,
        role_id=role_id,
        unit_id=None,
        answers=answers,
        score_total=score_total,
        score_percentage=score_percentage,
        risk_level=risk_level
    )
    
    response_dict = response.model_dump()
    response_dict["demo_employee_id"] = employee_id
    response_dict["is_demo"] = True
    response_dict["target_risk"] = target_risk
    
    await deps.db.nr1_responses.insert_one(response_dict)
    
    return {
        "status": "success",
        "response_id": response.id,
        "risk_level": risk_level,
        "score_percentage": score_percentage
    }


@router.get("/check-demo/{company_id}")
async def check_if_demo_company(company_id: str):
    """Check if a company is the demo company (public endpoint)"""
    return {
        "is_demo": company_id == DEMO_COMPANY_ID,
        "demo_company_id": DEMO_COMPANY_ID
    }


@router.post("/seed-historical-campaigns/{company_id}")
async def seed_historical_campaigns(company_id: str):
    """
    Seed historical campaign data for demo/testing purposes.
    Creates 3 campaigns with responses to show evolution over time.
    """
    import random
    from datetime import timedelta
    
    # Get departments, shifts, roles for the company
    departments = await deps.db.nr1_departments.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    shifts = await deps.db.nr1_shifts.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    roles = await deps.db.nr1_roles.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    
    if not departments:
        # Create default departments
        default_depts = ["Administrativo", "Comercial", "Produção", "TI"]
        for dept_name in default_depts:
            dept = {
                "id": str(uuid.uuid4()),
                "company_id": company_id,
                "name": dept_name,
                "is_active": True,
                "created_at": datetime.now(timezone.utc)
            }
            await deps.db.nr1_departments.insert_one(dept)
        departments = await deps.db.nr1_departments.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    
    if not shifts:
        default_shifts = ["Manhã", "Tarde", "Noite"]
        for shift_name in default_shifts:
            shift = {
                "id": str(uuid.uuid4()),
                "company_id": company_id,
                "name": shift_name,
                "is_active": True,
                "created_at": datetime.now(timezone.utc)
            }
            await deps.db.nr1_shifts.insert_one(shift)
        shifts = await deps.db.nr1_shifts.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    
    if not roles:
        default_roles = ["Analista", "Coordenador", "Operador", "Assistente"]
        for role_name in default_roles:
            role = {
                "id": str(uuid.uuid4()),
                "company_id": company_id,
                "name": role_name,
                "is_active": True,
                "created_at": datetime.now(timezone.utc)
            }
            await deps.db.nr1_roles.insert_one(role)
        roles = await deps.db.nr1_roles.find({"company_id": company_id}, {"_id": 0}).to_list(100)
    
    # Campaign configs - showing improvement over time
    campaign_configs = [
        {
            "name": "Baseline - Diagnóstico Inicial",
            "type": "baseline",
            "date_offset": -90,  # 90 days ago
            "response_count": 45,
            "avg_target": 55,  # Starting with more issues
            "high_risk_pct": 25
        },
        {
            "name": "Pulso 1 - Pós Intervenção",
            "type": "pulse",
            "date_offset": -45,  # 45 days ago
            "response_count": 38,
            "avg_target": 65,  # Improvement
            "high_risk_pct": 15
        },
        {
            "name": "Pulso 2 - Acompanhamento",
            "type": "pulse",
            "date_offset": -7,  # 7 days ago
            "response_count": 42,
            "avg_target": 72,  # Further improvement
            "high_risk_pct": 10
        }
    ]
    
    created_campaigns = []
    
    for config in campaign_configs:
        campaign_id = str(uuid.uuid4())
        token = str(uuid.uuid4())[:8].upper()
        campaign_date = datetime.now(timezone.utc) + timedelta(days=config["date_offset"])
        
        campaign = {
            "id": campaign_id,
            "company_id": company_id,
            "name": config["name"],
            "description": f"Campanha de {config['type']} para demonstração",
            "status": "closed",
            "campaign_type": config["type"],
            "is_pulse": config["type"] == "pulse",
            "token": token,
            "start_date": (campaign_date - timedelta(days=7)).isoformat(),
            "end_date": campaign_date.isoformat(),
            "created_at": campaign_date,
            "created_by_user_id": "demo-system",
            "is_demo": True
        }
        await deps.db.nr1_campaigns.insert_one(campaign)
        
        # Generate responses
        for i in range(config["response_count"]):
            dept = random.choice(departments)
            shift = random.choice(shifts)
            role = random.choice(roles)
            
            # Generate score around target with some variance
            base_score = config["avg_target"]
            variance = random.randint(-20, 20)
            score_pct = max(0, min(100, base_score + variance))
            
            # Determine risk level based on score
            if score_pct >= 70:
                risk_level = "low"
            elif score_pct >= 50:
                risk_level = "medium"
            else:
                risk_level = "high"
            
            # Adjust to match target distribution
            if random.random() < config["high_risk_pct"] / 100:
                risk_level = "high"
                score_pct = random.randint(20, 49)
            
            # Generate answers
            answers = {}
            for j in range(1, 16):
                answers[f"q{j}"] = random.randint(0, 4)
            
            response = {
                "id": str(uuid.uuid4()),
                "company_id": company_id,
                "campaign_id": campaign_id,
                "department_id": dept["id"],
                "shift_id": shift["id"],
                "role_id": role["id"],
                "answers": answers,
                "score_percentage": score_pct,
                "risk_level": risk_level,
                "created_at": campaign_date + timedelta(hours=random.randint(1, 168)),
                "is_demo": True
            }
            await deps.db.nr1_responses.insert_one(response)
        
        created_campaigns.append({
            "id": campaign_id,
            "name": config["name"],
            "type": config["type"],
            "responses": config["response_count"]
        })
    
    return {
        "status": "success",
        "message": f"Criadas {len(created_campaigns)} campanhas históricas com respostas",
        "campaigns": created_campaigns
    }



# ============ DEMO LEADS - Captação de Leads no Modo Demo ============

class DemoLeadCreate(BaseModel):
    """Lead capturado no modo demonstração"""
    nome: str
    cargo: Optional[str] = None
    email: EmailStr
    whatsapp: str
    cidade: Optional[str] = None
    estado: Optional[str] = None
    num_funcionarios: Optional[str] = None
    source: Optional[str] = "demo_capture_card"


class DemoLeadResponse(BaseModel):
    """Resposta de criação de lead"""
    id: str
    message: str


@router.post("/leads", response_model=DemoLeadResponse)
async def create_demo_lead(lead: DemoLeadCreate):
    """
    Salva um lead capturado durante a demonstração (endpoint público)
    """
    lead_id = str(uuid.uuid4())
    
    lead_doc = {
        "id": lead_id,
        "nome": lead.nome,
        "cargo": lead.cargo,
        "email": lead.email,
        "whatsapp": lead.whatsapp,
        "cidade": lead.cidade,
        "estado": lead.estado,
        "num_funcionarios": lead.num_funcionarios,
        "source": lead.source,
        "status": "novo",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await deps.db.demo_leads.insert_one(lead_doc)
    logger.info(f"Demo lead criado: {lead.email}")
    
    return DemoLeadResponse(
        id=lead_id,
        message="Lead registrado com sucesso"
    )


@router.get("/leads")
async def list_demo_leads(
    skip: int = 0, 
    limit: int = 50,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Lista leads capturados (apenas para admin)
    """
    user = await _get_user(credentials)
    if user.get("role") not in ["admin"]:
        raise HTTPException(status_code=403, detail="Apenas admin pode listar leads")
    
    cursor = deps.db.demo_leads.find(
        {}, 
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit)
    
    leads = await cursor.to_list(length=limit)
    total = await deps.db.demo_leads.count_documents({})
    
    return {
        "leads": leads,
        "total": total,
        "skip": skip,
        "limit": limit
    }


@router.get("/stats/dashboard")
async def get_demo_dashboard_stats():
    """
    Retorna estatísticas fictícias para o dashboard demo (público)
    """
    return {
        "total_colaboradores": 160,
        "setores": 10,
        "campanhas_ativas": 3,
        "campanhas_finalizadas": 12,
        "evidencias_geradas": 847,
        "treinamentos_concluidos": 45,
        "reunioes_realizadas": 28,
        "documentos_assinados": 523,
        "taxa_participacao": 94.5,
        "indice_satisfacao": 4.2,
        "riscos_identificados": 15,
        "acoes_implementadas": 42
    }


# ============ DEMO COMPANY INFO - Endpoint público ============

DEMO_EMPRESA_NAVEGACAO = "demo-empresa-001"  # ID da empresa para navegação demo

@router.get("/public/company-info")
async def get_demo_company_public_info():
    """
    Retorna informações da empresa demo para exibição pública
    """
    # Buscar empresa demo
    demo_company = await deps.db.empresas.find_one(
        {"is_demo": True},
        {"_id": 0, "name": 1, "razao_social": 1, "cnpj": 1, "cidade": 1, "estado": 1}
    )
    
    if not demo_company:
        return {
            "name": "Tech Solutions Brasil Ltda",
            "razao_social": "Tech Solutions Brasil Ltda",
            "cnpj": "12.345.678/0001-90",
            "cidade": "São Paulo",
            "estado": "SP",
            "is_demo": True
        }
    
    demo_company["is_demo"] = True
    return demo_company
