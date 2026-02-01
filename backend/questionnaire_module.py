"""
Questionnaire Library Module for Dr. Line Platform
===================================================
Implements:
- Questionnaire templates (global + custom per tenant)
- Questions with categories/dimensions
- Version control (immutable versions linked to campaigns)
- Clone and edit functionality
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from enum import Enum
import uuid
import hashlib

# =============================================================================
# ENUMS
# =============================================================================

class QuestionType(str, Enum):
    """Types of questions"""
    LIKERT_5 = "likert_5"          # 1-5 scale
    YES_NO = "yes_no"              # Yes/No
    MULTIPLE_CHOICE = "multiple"   # Multiple choice (one answer)
    MULTI_SELECT = "multi_select"  # Multiple choice (multiple answers)

class QuestionCategory(str, Enum):
    """Psychosocial risk categories/dimensions"""
    DEMANDA = "demanda"                    # Work demand/load
    CONTROLE = "controle"                  # Control/autonomy
    APOIO_SOCIAL = "apoio_social"          # Social support
    RELACIONAMENTO = "relacionamento"       # Relationships
    RECONHECIMENTO = "reconhecimento"       # Recognition
    CLAREZA = "clareza"                    # Role clarity
    CARGA_TRABALHO = "carga_trabalho"      # Workload
    AUTONOMIA = "autonomia"                # Autonomy
    ASSEDIO = "assedio"                    # Harassment
    EQUILIBRIO = "equilibrio"              # Work-life balance
    SAUDE_MENTAL = "saude_mental"          # Mental health
    LIDERANCA = "lideranca"                # Leadership
    AMBIENTE = "ambiente"                  # Physical environment
    COMUNICACAO = "comunicacao"            # Communication
    DESENVOLVIMENTO = "desenvolvimento"     # Development opportunities

class QuestionnaireStatus(str, Enum):
    """Questionnaire lifecycle status"""
    DRAFT = "draft"           # Being edited
    PUBLISHED = "published"   # Ready for use
    ARCHIVED = "archived"     # No longer in use

# =============================================================================
# PYDANTIC MODELS
# =============================================================================

class Question(BaseModel):
    """Individual question in a questionnaire"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    text: str
    description: Optional[str] = None
    type: QuestionType = QuestionType.LIKERT_5
    category: QuestionCategory
    order: int
    inverted: bool = False  # True = higher score means LOWER risk
    weight: float = 1.0     # Weight for score calculation
    required: bool = True
    options: Optional[List[Dict[str, Any]]] = None  # For multiple choice

class QuestionCreate(BaseModel):
    """Create question request"""
    text: str
    description: Optional[str] = None
    type: QuestionType = QuestionType.LIKERT_5
    category: QuestionCategory
    order: int = 0
    inverted: bool = False
    weight: float = 1.0
    required: bool = True
    options: Optional[List[Dict[str, Any]]] = None

class QuestionUpdate(BaseModel):
    """Update question request"""
    text: Optional[str] = None
    description: Optional[str] = None
    type: Optional[QuestionType] = None
    category: Optional[QuestionCategory] = None
    order: Optional[int] = None
    inverted: Optional[bool] = None
    weight: Optional[float] = None
    required: Optional[bool] = None
    options: Optional[List[Dict[str, Any]]] = None

class Questionnaire(BaseModel):
    """Questionnaire template"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: Optional[str] = None  # None = global/system template
    name: str
    description: Optional[str] = None
    status: QuestionnaireStatus = QuestionnaireStatus.DRAFT
    version: int = 1
    version_hash: Optional[str] = None  # Hash for integrity check
    parent_id: Optional[str] = None  # If cloned from another questionnaire
    questions: List[Question] = []
    is_system: bool = False  # True = default NR-1 questionnaire
    created_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    published_at: Optional[datetime] = None

class QuestionnaireCreate(BaseModel):
    """Create questionnaire request"""
    name: str
    description: Optional[str] = None
    questions: List[QuestionCreate] = []

class QuestionnaireUpdate(BaseModel):
    """Update questionnaire request"""
    name: Optional[str] = None
    description: Optional[str] = None

class QuestionnaireVersion(BaseModel):
    """Immutable snapshot of a questionnaire version"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    questionnaire_id: str
    version: int
    version_hash: str
    name: str
    description: Optional[str] = None
    questions: List[Question]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuestionnaireResponse(BaseModel):
    """Questionnaire response for API"""
    id: str
    tenant_id: Optional[str]
    name: str
    description: Optional[str]
    status: QuestionnaireStatus
    version: int
    is_system: bool
    question_count: int
    categories: List[str]
    created_at: datetime
    updated_at: datetime

# =============================================================================
# DEFAULT NR-1 QUESTIONNAIRE
# =============================================================================

DEFAULT_NR1_QUESTIONS = [
    Question(
        id="nr1_q1",
        text="Com que frequência você sente pressão excessiva por prazos no trabalho?",
        category=QuestionCategory.CARGA_TRABALHO,
        type=QuestionType.LIKERT_5,
        order=1,
        inverted=False,
        weight=1.0
    ),
    Question(
        id="nr1_q2",
        text="Você consegue equilibrar suas responsabilidades profissionais e pessoais?",
        category=QuestionCategory.EQUILIBRIO,
        type=QuestionType.LIKERT_5,
        order=2,
        inverted=True,
        weight=1.0
    ),
    Question(
        id="nr1_q3",
        text="Com que frequência você se sente emocionalmente esgotado após o trabalho?",
        category=QuestionCategory.SAUDE_MENTAL,
        type=QuestionType.LIKERT_5,
        order=3,
        inverted=False,
        weight=1.2  # Higher weight for mental health
    ),
    Question(
        id="nr1_q4",
        text="Você sente que tem autonomia para tomar decisões no seu trabalho?",
        category=QuestionCategory.AUTONOMIA,
        type=QuestionType.LIKERT_5,
        order=4,
        inverted=True,
        weight=1.0
    ),
    Question(
        id="nr1_q5",
        text="Como você avalia o relacionamento com seus colegas de trabalho?",
        category=QuestionCategory.RELACIONAMENTO,
        type=QuestionType.LIKERT_5,
        order=5,
        inverted=True,
        weight=1.0
    ),
    Question(
        id="nr1_q6",
        text="Você recebe feedback construtivo sobre seu desempenho?",
        category=QuestionCategory.RECONHECIMENTO,
        type=QuestionType.LIKERT_5,
        order=6,
        inverted=True,
        weight=1.0
    ),
    Question(
        id="nr1_q7",
        text="Com que frequência você trabalha além do horário regular?",
        category=QuestionCategory.CARGA_TRABALHO,
        type=QuestionType.LIKERT_5,
        order=7,
        inverted=False,
        weight=1.0
    ),
    Question(
        id="nr1_q8",
        text="Você sente que seu trabalho é reconhecido e valorizado?",
        category=QuestionCategory.RECONHECIMENTO,
        type=QuestionType.LIKERT_5,
        order=8,
        inverted=True,
        weight=1.0
    ),
    Question(
        id="nr1_q9",
        text="Com que frequência você se sente ansioso em relação ao trabalho?",
        category=QuestionCategory.SAUDE_MENTAL,
        type=QuestionType.LIKERT_5,
        order=9,
        inverted=False,
        weight=1.2
    ),
    Question(
        id="nr1_q10",
        text="Você tem clareza sobre suas responsabilidades e expectativas?",
        category=QuestionCategory.CLAREZA,
        type=QuestionType.LIKERT_5,
        order=10,
        inverted=True,
        weight=1.0
    ),
    Question(
        id="nr1_q11",
        text="Como você avalia o ambiente físico do seu local de trabalho?",
        category=QuestionCategory.AMBIENTE,
        type=QuestionType.LIKERT_5,
        order=11,
        inverted=True,
        weight=0.8
    ),
    Question(
        id="nr1_q12",
        text="Você sente que pode expressar suas opiniões no trabalho?",
        category=QuestionCategory.COMUNICACAO,
        type=QuestionType.LIKERT_5,
        order=12,
        inverted=True,
        weight=1.0
    ),
    Question(
        id="nr1_q13",
        text="Com que frequência você tem dificuldades para dormir por preocupações do trabalho?",
        category=QuestionCategory.SAUDE_MENTAL,
        type=QuestionType.LIKERT_5,
        order=13,
        inverted=False,
        weight=1.2
    ),
    Question(
        id="nr1_q14",
        text="Você sente que tem oportunidades de crescimento profissional?",
        category=QuestionCategory.DESENVOLVIMENTO,
        type=QuestionType.LIKERT_5,
        order=14,
        inverted=True,
        weight=0.9
    ),
    Question(
        id="nr1_q15",
        text="Como você avalia o suporte da liderança em situações difíceis?",
        category=QuestionCategory.LIDERANCA,
        type=QuestionType.LIKERT_5,
        order=15,
        inverted=True,
        weight=1.1
    ),
    Question(
        id="nr1_q16",
        text="Você já presenciou ou sofreu situações de assédio moral no trabalho?",
        category=QuestionCategory.ASSEDIO,
        type=QuestionType.LIKERT_5,
        order=16,
        inverted=False,
        weight=1.5,  # High weight for harassment
        description="0 = Nunca, 4 = Frequentemente"
    ),
    Question(
        id="nr1_q17",
        text="Como você avalia o apoio que recebe dos colegas quando precisa?",
        category=QuestionCategory.APOIO_SOCIAL,
        type=QuestionType.LIKERT_5,
        order=17,
        inverted=True,
        weight=1.0
    ),
    Question(
        id="nr1_q18",
        text="A sua carga de trabalho é distribuída de forma justa entre a equipe?",
        category=QuestionCategory.DEMANDA,
        type=QuestionType.LIKERT_5,
        order=18,
        inverted=True,
        weight=1.0
    ),
    Question(
        id="nr1_q19",
        text="Você sente segurança em relação à continuidade do seu emprego?",
        category=QuestionCategory.CONTROLE,
        type=QuestionType.LIKERT_5,
        order=19,
        inverted=True,
        weight=1.0
    ),
    Question(
        id="nr1_q20",
        text="Com que frequência você sente que seu trabalho afeta negativamente sua saúde física?",
        category=QuestionCategory.SAUDE_MENTAL,
        type=QuestionType.LIKERT_5,
        order=20,
        inverted=False,
        weight=1.1
    ),
]

# Likert 5 scale options
LIKERT_5_OPTIONS = [
    {"value": 0, "label": "Nunca"},
    {"value": 1, "label": "Raramente"},
    {"value": 2, "label": "Às vezes"},
    {"value": 3, "label": "Frequentemente"},
    {"value": 4, "label": "Sempre"}
]

YES_NO_OPTIONS = [
    {"value": 0, "label": "Não"},
    {"value": 1, "label": "Sim"}
]

# =============================================================================
# HELPER FUNCTIONS
# =============================================================================

def generate_version_hash(questionnaire: dict) -> str:
    """Generate a hash for questionnaire version integrity"""
    content = f"{questionnaire.get('name', '')}"
    questions = questionnaire.get('questions', [])
    for q in sorted(questions, key=lambda x: x.get('order', 0)):
        content += f"|{q.get('id', '')}:{q.get('text', '')}:{q.get('category', '')}:{q.get('weight', 1.0)}"
    return hashlib.sha256(content.encode()).hexdigest()[:12].upper()

def create_default_questionnaire() -> dict:
    """Create the default NR-1 questionnaire"""
    questions = [q.model_dump() for q in DEFAULT_NR1_QUESTIONS]
    questionnaire = {
        "id": "nr1_default_v1",
        "tenant_id": None,
        "name": "Questionário NR-1 Padrão",
        "description": "Questionário oficial de avaliação de riscos psicossociais conforme NR-1. Inclui 20 questões sobre demanda, controle, apoio social, assédio e saúde mental.",
        "status": QuestionnaireStatus.PUBLISHED.value,
        "version": 1,
        "is_system": True,
        "questions": questions,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
        "published_at": datetime.now(timezone.utc)
    }
    questionnaire["version_hash"] = generate_version_hash(questionnaire)
    return questionnaire

def clone_questionnaire(source: dict, tenant_id: str, new_name: Optional[str] = None) -> dict:
    """Clone a questionnaire for a tenant"""
    cloned = {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "name": new_name or f"{source.get('name', 'Questionário')} (Cópia)",
        "description": source.get("description"),
        "status": QuestionnaireStatus.DRAFT.value,
        "version": 1,
        "parent_id": source.get("id"),
        "is_system": False,
        "questions": [
            {**q, "id": str(uuid.uuid4())} 
            for q in source.get("questions", [])
        ],
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    cloned["version_hash"] = generate_version_hash(cloned)
    return cloned

def create_version_snapshot(questionnaire: dict) -> dict:
    """Create an immutable version snapshot"""
    return {
        "id": str(uuid.uuid4()),
        "questionnaire_id": questionnaire.get("id"),
        "version": questionnaire.get("version", 1),
        "version_hash": generate_version_hash(questionnaire),
        "name": questionnaire.get("name"),
        "description": questionnaire.get("description"),
        "questions": questionnaire.get("questions", []),
        "created_at": datetime.now(timezone.utc)
    }

def calculate_weighted_score(answers: Dict[str, int], questions: List[dict]) -> tuple:
    """
    Calculate weighted score from answers.
    Returns: (total_score, max_possible_score, percentage, risk_level)
    """
    total_score = 0.0
    total_weight = 0.0
    
    question_map = {q.get("id"): q for q in questions}
    
    for q_id, answer in answers.items():
        question = question_map.get(q_id)
        if not question:
            continue
        
        weight = question.get("weight", 1.0)
        inverted = question.get("inverted", False)
        
        # For Likert 5: max value is 4
        max_value = 4
        
        if inverted:
            # Higher answer = lower risk
            score = (max_value - answer) * weight
        else:
            # Higher answer = higher risk
            score = answer * weight
        
        total_score += score
        total_weight += max_value * weight
    
    if total_weight == 0:
        return 0, 0, 0, "low"
    
    percentage = (total_score / total_weight) * 100
    
    if percentage <= 33:
        risk_level = "low"
    elif percentage <= 66:
        risk_level = "medium"
    else:
        risk_level = "high"
    
    return total_score, total_weight, round(percentage, 2), risk_level

def get_category_scores(answers: Dict[str, int], questions: List[dict]) -> Dict[str, dict]:
    """
    Calculate scores per category/dimension.
    Returns: {category: {score, max, percentage, risk_level}}
    """
    categories = {}
    
    for q in questions:
        cat = q.get("category", "other")
        if cat not in categories:
            categories[cat] = {"answers": [], "questions": []}
        categories[cat]["questions"].append(q)
    
    question_map = {q.get("id"): q for q in questions}
    for q_id, answer in answers.items():
        q = question_map.get(q_id)
        if q:
            cat = q.get("category", "other")
            if cat in categories:
                categories[cat]["answers"].append({"q_id": q_id, "answer": answer})
    
    result = {}
    for cat, data in categories.items():
        cat_answers = {a["q_id"]: a["answer"] for a in data["answers"]}
        score, max_score, pct, risk = calculate_weighted_score(cat_answers, data["questions"])
        result[cat] = {
            "score": round(score, 2),
            "max_score": round(max_score, 2),
            "percentage": pct,
            "risk_level": risk,
            "question_count": len(data["questions"]),
            "answered_count": len(data["answers"])
        }
    
    return result

# =============================================================================
# CATEGORY LABELS (Portuguese)
# =============================================================================

CATEGORY_LABELS = {
    QuestionCategory.DEMANDA.value: "Demanda de Trabalho",
    QuestionCategory.CONTROLE.value: "Controle",
    QuestionCategory.APOIO_SOCIAL.value: "Apoio Social",
    QuestionCategory.RELACIONAMENTO.value: "Relacionamentos",
    QuestionCategory.RECONHECIMENTO.value: "Reconhecimento",
    QuestionCategory.CLAREZA.value: "Clareza de Papel",
    QuestionCategory.CARGA_TRABALHO.value: "Carga de Trabalho",
    QuestionCategory.AUTONOMIA.value: "Autonomia",
    QuestionCategory.ASSEDIO.value: "Assédio",
    QuestionCategory.EQUILIBRIO.value: "Equilíbrio Vida-Trabalho",
    QuestionCategory.SAUDE_MENTAL.value: "Saúde Mental",
    QuestionCategory.LIDERANCA.value: "Liderança",
    QuestionCategory.AMBIENTE.value: "Ambiente Físico",
    QuestionCategory.COMUNICACAO.value: "Comunicação",
    QuestionCategory.DESENVOLVIMENTO.value: "Desenvolvimento",
}

def get_category_label(category: str) -> str:
    """Get Portuguese label for a category"""
    return CATEGORY_LABELS.get(category, category.replace("_", " ").title())
