# Demo Mode Module for "Teste Guiado" Company
# Implements guided demo simulation with 10 sectors and automated responses

from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import uuid
import random

# ============ DEMO CONSTANTS ============

DEMO_COMPANY_NAME = "Teste Guiado"
DEMO_COMPANY_ID = "demo-teste-guiado-001"

# Fixed sectors for demo company
DEMO_SECTORS = [
    {"name": "Produção", "employee_range": (15, 20)},
    {"name": "Comercial", "employee_range": (12, 18)},
    {"name": "Administrativo", "employee_range": (10, 15)},
    {"name": "Logística", "employee_range": (12, 16)},
    {"name": "Financeiro", "employee_range": (10, 14)},
    {"name": "RH", "employee_range": (10, 12)},
    {"name": "TI", "employee_range": (10, 15)},
    {"name": "Qualidade", "employee_range": (10, 14)},
    {"name": "Manutenção", "employee_range": (12, 18)},
    {"name": "Atendimento", "employee_range": (15, 20)}
]

# Fixed shifts for demo company
DEMO_SHIFTS = [
    {"name": "Manhã", "employee_count": 80},
    {"name": "Tarde", "employee_count": 60},
    {"name": "Noite", "employee_count": 20}
]

# Fixed roles for demo company
DEMO_ROLES = [
    {"name": "Operacional", "employee_count": 100},
    {"name": "Administrativo", "employee_count": 40},
    {"name": "Liderança", "employee_count": 15},
    {"name": "Diretoria", "employee_count": 5}
]

# Brazilian first names (50)
FIRST_NAMES = [
    "Ana", "Maria", "João", "Pedro", "Carlos", "Lucas", "Fernanda", "Juliana", 
    "Rafael", "Bruno", "Camila", "Patricia", "Ricardo", "Marcos", "Daniela",
    "Felipe", "Amanda", "Rodrigo", "Larissa", "Thiago", "Beatriz", "Gustavo",
    "Mariana", "Eduardo", "Carolina", "Leonardo", "Isabela", "Matheus", "Renata",
    "Gabriel", "Vanessa", "Diego", "Priscila", "André", "Aline", "Marcelo",
    "Paula", "Henrique", "Tatiana", "Victor", "Natália", "Fábio", "Roberta",
    "Alexandre", "Michele", "Fernando", "Luana", "Roberto", "Bruna", "Leandro"
]

# Brazilian last names (50)
LAST_NAMES = [
    "Silva", "Santos", "Oliveira", "Souza", "Rodrigues", "Ferreira", "Almeida",
    "Pereira", "Lima", "Gomes", "Costa", "Ribeiro", "Martins", "Carvalho", "Alves",
    "Araújo", "Nascimento", "Melo", "Barbosa", "Cardoso", "Correia", "Dias",
    "Vieira", "Campos", "Rocha", "Nunes", "Moraes", "Mendes", "Barros", "Freitas",
    "Machado", "Moreira", "Castro", "Monteiro", "Pinto", "Azevedo", "Fernandes",
    "Andrade", "Teixeira", "Ramos", "Batista", "Lopes", "Miranda", "Cunha",
    "Marques", "Farias", "Reis", "Borges", "Santana", "Medeiros"
]

# ============ DATA MODELS ============

class DemoEmployee(BaseModel):
    """Colaborador fictício para demo"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str = DEMO_COMPANY_ID
    sector_id: str
    sector_name: str
    shift_id: str
    role_id: str
    full_name: str  # "{Nome} {Sobrenome} Teste - Setor {Setor}"
    first_name: str
    last_name: str
    email: str
    is_demo: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class DemoGuide(BaseModel):
    """Configuração de guia para simulação de demo"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str = DEMO_COMPANY_ID
    campaign_id: str
    created_by_user_id: str
    sectors_config: List[Dict[str, Any]] = []  # [{sector_id, respondents_count, target_risk, distribution}]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None


class DemoGuideCreate(BaseModel):
    """Request para criar/atualizar guia de demo"""
    campaign_id: str
    sectors_config: List[Dict[str, Any]]  # [{sector_id, respondents_count, target_risk}]


class DemoSectorConfig(BaseModel):
    """Configuração por setor para demo"""
    sector_id: str
    sector_name: str
    total_employees: int
    respondents_count: int
    target_risk: str = "medium"  # "low", "medium", "high"
    distribution: Optional[Dict[str, int]] = None  # {low: 20, medium: 60, high: 20}


class SimulationStatus(BaseModel):
    """Status da simulação em andamento"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    campaign_id: str
    company_id: str = DEMO_COMPANY_ID
    status: str = "pending"  # pending, running, completed, error
    total_responses_target: int = 0
    responses_submitted: int = 0
    current_sector: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ RISK PROFILES ============

RISK_PROFILES = {
    "low": {
        "description": "Risco Baixo - Respostas positivas",
        "distribution": {"low": 80, "medium": 15, "high": 5},
        # For each question type, the likely answer range
        # Inverted=False (higher=worse): prefer 0-1 (Nunca, Raramente)
        # Inverted=True (higher=better): prefer 3-4 (Frequentemente, Sempre)
        "inverted_false_weights": [50, 30, 15, 4, 1],  # Favors 0,1
        "inverted_true_weights": [1, 4, 15, 30, 50],   # Favors 3,4
    },
    "medium": {
        "description": "Risco Médio - Respostas equilibradas",
        "distribution": {"low": 20, "medium": 60, "high": 20},
        # Centered distribution
        "inverted_false_weights": [15, 25, 35, 20, 5],  # Favors 2
        "inverted_true_weights": [5, 20, 35, 25, 15],   # Favors 2
    },
    "high": {
        "description": "Risco Alto - Respostas negativas",
        "distribution": {"low": 10, "medium": 20, "high": 70},
        # Inverted=False (higher=worse): prefer 3-4 (Frequentemente, Sempre)
        # Inverted=True (higher=better): prefer 0-1 (Nunca, Raramente)
        "inverted_false_weights": [1, 4, 15, 30, 50],   # Favors 3,4
        "inverted_true_weights": [50, 30, 15, 4, 1],    # Favors 0,1
    }
}


# ============ RESPONSE GENERATOR ============

def generate_demo_response(questions: List[Dict], target_risk: str, seed: Optional[int] = None) -> Dict[str, int]:
    """
    Generate responses for a survey based on target risk profile.
    
    Args:
        questions: List of question dicts with 'id', 'inverted' fields
        target_risk: "low", "medium", or "high"
        seed: Optional random seed for reproducibility
    
    Returns:
        Dict mapping question_id to answer value (0-4)
    """
    if seed is not None:
        random.seed(seed)
    
    profile = RISK_PROFILES.get(target_risk, RISK_PROFILES["medium"])
    answers = {}
    
    for question in questions:
        q_id = question["id"]
        is_inverted = question.get("inverted", False)
        
        if is_inverted:
            weights = profile["inverted_true_weights"]
        else:
            weights = profile["inverted_false_weights"]
        
        # Choose answer based on weighted random
        answer = random.choices([0, 1, 2, 3, 4], weights=weights, k=1)[0]
        answers[q_id] = answer
    
    return answers


def assign_risk_to_respondents(total: int, target_risk: str) -> List[str]:
    """
    Assign individual risk profiles to respondents based on sector target.
    
    Returns list of risk profiles for each respondent.
    """
    if total == 0:
        return []
    
    profile = RISK_PROFILES.get(target_risk, RISK_PROFILES["medium"])
    distribution = profile["distribution"]
    
    # Calculate counts for each risk level
    low_count = int(total * distribution["low"] / 100)
    high_count = int(total * distribution["high"] / 100)
    medium_count = total - low_count - high_count
    
    # Ensure at least the target risk is represented
    if target_risk == "high" and high_count == 0 and total >= 1:
        high_count = 1
        medium_count -= 1
    elif target_risk == "low" and low_count == 0 and total >= 1:
        low_count = 1
        medium_count -= 1
    
    risks = ["low"] * low_count + ["medium"] * medium_count + ["high"] * high_count
    random.shuffle(risks)
    
    return risks


# ============ NAME GENERATOR ============

def generate_unique_names(count: int, sector_name: str, existing_names: set) -> List[Dict]:
    """
    Generate unique employee names for a sector.
    
    Returns list of dicts with first_name, last_name, full_name, email
    """
    names = []
    attempts = 0
    max_attempts = count * 10
    
    while len(names) < count and attempts < max_attempts:
        first = random.choice(FIRST_NAMES)
        last = random.choice(LAST_NAMES)
        full_name = f"{first} {last} Teste - Setor {sector_name}"
        
        if full_name not in existing_names:
            existing_names.add(full_name)
            email = f"{first.lower()}.{last.lower()}.{sector_name.lower().replace(' ', '')}@demo.com"
            names.append({
                "first_name": first,
                "last_name": last,
                "full_name": full_name,
                "email": email
            })
        
        attempts += 1
    
    return names


# ============ DEMO COMPANY SEED GENERATOR ============

def generate_demo_company_seed() -> Dict[str, Any]:
    """
    Generate complete seed data for demo company.
    
    Returns dict with company, sectors, shifts, roles, employees
    """
    now = datetime.now(timezone.utc)
    existing_names = set()
    
    # Company
    company = {
        "id": DEMO_COMPANY_ID,
        "name": DEMO_COMPANY_NAME,
        "cnpj": "00000000000100",  # Fictitious
        "is_demo": True,
        "status": "active",
        "created_at": now,
        "setup_paid": True,
        "is_trial": False
    }
    
    # Generate sectors with random employee counts
    sectors = []
    sector_employees = {}
    
    for i, sector_config in enumerate(DEMO_SECTORS):
        emp_count = random.randint(*sector_config["employee_range"])
        sector_id = f"demo-sector-{i+1:02d}"
        
        sectors.append({
            "id": sector_id,
            "company_id": DEMO_COMPANY_ID,
            "name": sector_config["name"],
            "employee_count": emp_count,
            "is_active": True,
            "is_demo": True,
            "created_at": now
        })
        
        sector_employees[sector_id] = {
            "name": sector_config["name"],
            "count": emp_count
        }
    
    # Generate shifts
    shifts = []
    for i, shift_config in enumerate(DEMO_SHIFTS):
        shifts.append({
            "id": f"demo-shift-{i+1:02d}",
            "company_id": DEMO_COMPANY_ID,
            "name": shift_config["name"],
            "employee_count": shift_config["employee_count"],
            "is_active": True,
            "is_demo": True,
            "created_at": now
        })
    
    # Generate roles
    roles = []
    for i, role_config in enumerate(DEMO_ROLES):
        roles.append({
            "id": f"demo-role-{i+1:02d}",
            "company_id": DEMO_COMPANY_ID,
            "name": role_config["name"],
            "employee_count": role_config["employee_count"],
            "is_active": True,
            "is_demo": True,
            "created_at": now
        })
    
    # Generate employees for each sector
    employees = []
    shift_ids = [s["id"] for s in shifts]
    role_ids = [r["id"] for r in roles]
    
    for sector in sectors:
        sector_id = sector["id"]
        sector_name = sector["name"]
        emp_count = sector["employee_count"]
        
        # Generate unique names
        names = generate_unique_names(emp_count, sector_name, existing_names)
        
        for j, name_data in enumerate(names):
            # Distribute shifts and roles somewhat randomly but weighted
            shift_id = random.choices(
                shift_ids, 
                weights=[50, 35, 15],  # More in morning, less at night
                k=1
            )[0]
            
            role_id = random.choices(
                role_ids,
                weights=[60, 25, 10, 5],  # More operational, fewer directors
                k=1
            )[0]
            
            employees.append({
                "id": f"{sector_id}-emp-{j+1:03d}",
                "company_id": DEMO_COMPANY_ID,
                "sector_id": sector_id,
                "sector_name": sector_name,
                "shift_id": shift_id,
                "role_id": role_id,
                "first_name": name_data["first_name"],
                "last_name": name_data["last_name"],
                "full_name": name_data["full_name"],
                "email": name_data["email"],
                "is_demo": True,
                "is_active": True,
                "created_at": now
            })
    
    return {
        "company": company,
        "sectors": sectors,
        "shifts": shifts,
        "roles": roles,
        "employees": employees,
        "summary": {
            "total_sectors": len(sectors),
            "total_employees": len(employees),
            "employees_by_sector": {s["name"]: s["employee_count"] for s in sectors}
        }
    }


# ============ HELPER FUNCTIONS ============

def is_demo_company(company_id: str) -> bool:
    """Check if company is the demo company"""
    return company_id == DEMO_COMPANY_ID


def is_demo_company_by_name(company_name: str) -> bool:
    """Check if company is demo by name"""
    return company_name == DEMO_COMPANY_NAME


def get_default_guide_config(sectors: List[Dict]) -> List[Dict]:
    """Generate default guide config (all employees, medium risk)"""
    return [
        {
            "sector_id": s["id"],
            "sector_name": s["name"],
            "total_employees": s["employee_count"],
            "respondents_count": s["employee_count"],
            "target_risk": "medium"
        }
        for s in sectors
    ]
