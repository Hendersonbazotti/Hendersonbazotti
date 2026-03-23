# NR-1 Psychosocial Assessment Module
# Segmentation, Campaigns, Aggregate Reporting

from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import uuid

# ============ NR-1 DATA MODELS ============

class Department(BaseModel):
    """Setor/Departamento da empresa"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    name: str
    employee_count: int = 0  # Total de colaboradores neste setor
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Shift(BaseModel):
    """Turno de trabalho"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    name: str
    employee_count: int = 0  # Total de colaboradores neste turno
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Role(BaseModel):
    """Cargo macro (Operacional, Administrativo, Liderança, etc.)"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    name: str
    employee_count: int = 0  # Total de colaboradores neste cargo
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Unit(BaseModel):
    """Unidade/Filial (opcional)"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    name: str
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Team(BaseModel):
    """Equipe (opcional) - Agrupamento dentro de um setor"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    department_id: Optional[str] = None  # Vinculado a um setor (opcional)
    name: str
    employee_count: int = 0
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CompanyPrivacySettings(BaseModel):
    """Configurações de privacidade da empresa (k-anonimato)"""
    model_config = ConfigDict(extra="ignore")
    company_id: str
    n_min: int = 5  # Mínimo de respostas para mostrar detalhamento
    microenterprise_mode: bool = False  # Modo microempresa (só agregado)
    microenterprise_threshold: int = 10  # Limiar para sugerir modo microempresa
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PrivacySettingsUpdate(BaseModel):
    """Atualização de configurações de privacidade"""
    n_min: Optional[int] = None
    microenterprise_mode: Optional[bool] = None
    microenterprise_threshold: Optional[int] = None

class SurveyCampaign(BaseModel):
    """Rodada/Campanha de avaliação NR-1"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    name: str  # Ex: "Rodada Jan 2026"
    description: Optional[str] = None
    status: str = "draft"  # draft, open, closed
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    created_by_user_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    # TAREFA 7: Novos campos
    token: str = Field(default_factory=lambda: str(uuid.uuid4())[:8])  # Token curto para URL
    min_responses_per_group: int = 5  # Mínimo de respostas por setor/turno para agregar
    target_responses: Optional[int] = None  # Meta total de respostas
    distribution_mode: str = "link"  # link, qrcode, individual
    whatsapp_message: Optional[str] = None  # Mensagem pronta para WhatsApp
    # Pulse survey fields
    campaign_type: str = "baseline"  # baseline, pulse, post_action
    is_pulse: bool = False
    parent_campaign_id: Optional[str] = None  # Reference to original baseline campaign

class SurveyResponse(BaseModel):
    """Resposta individual (SEM DADOS PESSOAIS)"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    campaign_id: str
    department_id: str  # Obrigatório - Setor
    shift_id: str  # Obrigatório - Turno
    role_id: str  # Obrigatório - Cargo (TAREFA 7 ajuste)
    unit_id: Optional[str] = None
    answers: Dict[str, int] = {}  # {question_id: score}
    score_total: float = 0.0
    score_percentage: float = 0.0
    risk_level: str = "low"  # low, medium, high
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ============ REQUEST/RESPONSE MODELS ============

class ResponsavelSetor(BaseModel):
    nome: str = ""
    cpf: str = ""
    email: str = ""
    colaborador_id: Optional[str] = None

class DepartmentCreate(BaseModel):
    name: str
    employee_count: int = 0
    responsavel: Optional[ResponsavelSetor] = None

class ShiftCreate(BaseModel):
    name: str
    employee_count: int = 0

class RoleCreate(BaseModel):
    name: str
    employee_count: int = 0

class UnitCreate(BaseModel):
    name: str

class TeamCreate(BaseModel):
    name: str
    department_id: Optional[str] = None
    employee_count: int = 0

class TeamUpdate(BaseModel):
    name: Optional[str] = None
    department_id: Optional[str] = None
    employee_count: Optional[int] = None

class CSVImportResult(BaseModel):
    """Resultado da importação de CSV"""
    success: bool
    imported_count: int
    errors: List[str] = []
    warnings: List[str] = []

# ============ MÓDULO COLABORADORES (TELEMEDICINA) ============

class Colaborador(BaseModel):
    """Colaborador para integração com Telemedicina"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    nome_completo: str
    cpf: str
    telefone: Optional[str] = None
    cidade: Optional[str] = None
    cep: Optional[str] = None
    endereco: Optional[str] = None
    email: Optional[str] = None
    sexo: Optional[str] = None  # M ou F
    
    # Campos organizacionais
    setor: Optional[str] = None
    turno: Optional[str] = None
    horario_entrada: Optional[str] = None  # Ex: "08:00"
    horario_saida: Optional[str] = None    # Ex: "18:00"
    horario_intervalo: Optional[str] = None  # Ex: "12:00-13:30"
    
    # Flag para telemedicina
    com_telemedicina: bool = True  # True = todos os dados obrigatórios, False = apenas nome, CPF, setor, turno
    
    # Status telemedicina (apenas se com_telemedicina=True)
    telemedicina_status: str = "nao_enviado"  # nao_enviado, pendente, enviado, ativo, erro
    telemedicina_enviado_em: Optional[str] = None
    telemedicina_ativado_em: Optional[str] = None
    telemedicina_erro: Optional[str] = None
    
    # Controle
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None

class ColaboradorCreate(BaseModel):
    nome_completo: str
    cpf: str
    com_telemedicina: bool = True
    # Campos obrigatórios apenas se com_telemedicina=True
    telefone: Optional[str] = None
    cidade: Optional[str] = None
    cep: Optional[str] = None
    endereco: Optional[str] = None
    email: Optional[str] = None
    sexo: Optional[str] = None  # M ou F
    # Campos organizacionais
    setor: Optional[str] = None
    turno: Optional[str] = None
    horario_entrada: Optional[str] = None
    horario_saida: Optional[str] = None
    horario_intervalo: Optional[str] = None

class ColaboradorUpdate(BaseModel):
    nome_completo: Optional[str] = None
    cpf: Optional[str] = None
    com_telemedicina: Optional[bool] = None
    telefone: Optional[str] = None
    cidade: Optional[str] = None
    cep: Optional[str] = None
    endereco: Optional[str] = None
    email: Optional[str] = None
    sexo: Optional[str] = None
    setor: Optional[str] = None
    turno: Optional[str] = None
    horario_entrada: Optional[str] = None
    horario_saida: Optional[str] = None
    horario_intervalo: Optional[str] = None

class FamiliarSolicitacao(BaseModel):
    """Solicitação de familiar para telemedicina"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    colaborador_id: str
    familiar_nome: str
    familiar_cpf: str
    familiar_parentesco: str  # conjuge, filho, dependente
    valor_mensal: float = 39.70
    
    # Status
    status: str = "pendente"  # pendente, aprovado, reprovado
    aprovado_por: Optional[str] = None  # user_id do RH
    aprovado_em: Optional[str] = None
    reprovado_em: Optional[str] = None
    motivo_reprovacao: Optional[str] = None
    
    # Competência para desconto em folha
    competencia_inicio: Optional[str] = None  # MM/YYYY
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FamiliarSolicitacaoCreate(BaseModel):
    colaborador_id: str
    familiar_nome: str
    familiar_cpf: str
    familiar_parentesco: str  # conjuge, filho, dependente

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    employee_count: Optional[int] = None

class ShiftUpdate(BaseModel):
    name: Optional[str] = None
    employee_count: Optional[int] = None

class RoleUpdate(BaseModel):
    name: Optional[str] = None
    employee_count: Optional[int] = None

class CampaignCreate(BaseModel):
    name: str
    description: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    min_responses_per_group: int = 5
    target_responses: Optional[int] = None
    distribution_mode: str = "link"
    campaign_type: str = "baseline"  # baseline, pulse, post_action
    parent_campaign_id: Optional[str] = None  # For pulse/post_action, reference to original baseline

class SurveySubmission(BaseModel):
    department_id: str
    shift_id: str
    role_id: str  # Obrigatório agora (TAREFA 7 ajuste)
    unit_id: Optional[str] = None
    answers: Dict[str, int]  # {q1: 2, q2: 3, ...}

# ============ NR-1 QUESTIONS ============

NR1_QUESTIONS = [
    {"id": "q1", "text": "Com que frequência você sente pressão excessiva por prazos no trabalho?", "category": "carga_trabalho", "inverted": False},
    {"id": "q2", "text": "Você consegue equilibrar suas responsabilidades profissionais e pessoais?", "category": "equilibrio", "inverted": True},
    {"id": "q3", "text": "Com que frequência você se sente emocionalmente esgotado após o trabalho?", "category": "saude_mental", "inverted": False},
    {"id": "q4", "text": "Você sente que tem autonomia para tomar decisões no seu trabalho?", "category": "autonomia", "inverted": True},
    {"id": "q5", "text": "Como você avalia o relacionamento com seus colegas de trabalho?", "category": "relacionamento", "inverted": True},
    {"id": "q6", "text": "Você recebe feedback construtivo sobre seu desempenho?", "category": "reconhecimento", "inverted": True},
    {"id": "q7", "text": "Com que frequência você trabalha além do horário regular?", "category": "carga_trabalho", "inverted": False},
    {"id": "q8", "text": "Você sente que seu trabalho é reconhecido e valorizado?", "category": "reconhecimento", "inverted": True},
    {"id": "q9", "text": "Com que frequência você se sente ansioso em relação ao trabalho?", "category": "saude_mental", "inverted": False},
    {"id": "q10", "text": "Você tem clareza sobre suas responsabilidades e expectativas?", "category": "clareza", "inverted": True},
    {"id": "q11", "text": "Como você avalia o ambiente físico do seu local de trabalho?", "category": "ambiente", "inverted": True},
    {"id": "q12", "text": "Você sente que pode expressar suas opiniões no trabalho?", "category": "comunicacao", "inverted": True},
    {"id": "q13", "text": "Com que frequência você tem dificuldades para dormir por preocupações do trabalho?", "category": "saude_mental", "inverted": False},
    {"id": "q14", "text": "Você sente que tem oportunidades de crescimento profissional?", "category": "desenvolvimento", "inverted": True},
    {"id": "q15", "text": "Como você avalia o suporte da liderança em situações difíceis?", "category": "lideranca", "inverted": True}
]

# Pulse Survey Questions (reduced set - 5 core questions)
NR1_PULSE_QUESTIONS = [
    {"id": "p1", "text": "Como você avalia seu nível de estresse no trabalho atualmente?", "category": "saude_mental", "inverted": False},
    {"id": "p2", "text": "Você está conseguindo equilibrar trabalho e vida pessoal?", "category": "equilibrio", "inverted": True},
    {"id": "p3", "text": "Como está o relacionamento com sua equipe e liderança?", "category": "relacionamento", "inverted": True},
    {"id": "p4", "text": "Você sente que as melhorias prometidas estão sendo implementadas?", "category": "percepcao_mudanca", "inverted": True},
    {"id": "p5", "text": "De modo geral, como você avalia seu bem-estar no trabalho?", "category": "bem_estar_geral", "inverted": True}
]

# Scale: 0=Nunca, 1=Raramente, 2=Às vezes, 3=Frequentemente, 4=Sempre
ANSWER_OPTIONS = [
    {"value": 0, "label": "Nunca"},
    {"value": 1, "label": "Raramente"},
    {"value": 2, "label": "Às vezes"},
    {"value": 3, "label": "Frequentemente"},
    {"value": 4, "label": "Sempre"}
]

# ============ ACTION PLANS BY RISK LEVEL ============

ACTION_PLANS = {
    "low": {
        "title": "Risco BAIXO - Plano de Manutenção",
        "description": "O ambiente apresenta bons indicadores psicossociais. Foco em manutenção preventiva.",
        "actions": [
            {"action": "Manter canais de comunicação abertos entre equipes e liderança", "responsible": "RH / Liderança", "deadline": "Contínuo", "evidence": "Atas de reunião, pesquisas de satisfação"},
            {"action": "Realizar pesquisas de clima organizacional semestralmente", "responsible": "RH", "deadline": "Semestral", "evidence": "Relatório de pesquisa de clima"},
            {"action": "Incentivar práticas de bem-estar e qualidade de vida", "responsible": "RH / SESMT", "deadline": "Trimestral", "evidence": "Registro de ações, fotos, listas de presença"},
            {"action": "Documentar e celebrar boas práticas existentes", "responsible": "RH / Comunicação", "deadline": "Mensal", "evidence": "Comunicados internos, reconhecimentos"},
            {"action": "Promover treinamentos preventivos sobre saúde mental", "responsible": "RH / SESMT", "deadline": "Semestral", "evidence": "Lista de presença, certificados"}
        ],
        "next_step": "Agendar próxima avaliação em 6 meses para monitoramento"
    },
    "medium": {
        "title": "Risco MÉDIO - Plano de Intervenção",
        "description": "Existem pontos de atenção que precisam ser endereçados para evitar agravamento.",
        "actions": [
            {"action": "Revisar distribuição de carga de trabalho e prazos", "responsible": "Gestores / RH", "deadline": "30 dias", "evidence": "Planilha de redistribuição, ata de reunião"},
            {"action": "Implementar programa de feedback estruturado", "responsible": "RH / Liderança", "deadline": "45 dias", "evidence": "Modelo de feedback, registros de aplicação"},
            {"action": "Avaliar necessidade de flexibilização de horários", "responsible": "RH / Diretoria", "deadline": "60 dias", "evidence": "Política de flexibilidade, comunicado"},
            {"action": "Criar espaços de escuta ativa com a liderança", "responsible": "RH / Gestores", "deadline": "15 dias", "evidence": "Agenda de reuniões, atas"},
            {"action": "Realizar treinamento sobre gestão de estresse para gestores", "responsible": "RH / SESMT", "deadline": "45 dias", "evidence": "Lista de presença, material do treinamento"},
            {"action": "Estabelecer política clara de horas extras", "responsible": "RH / Jurídico", "deadline": "30 dias", "evidence": "Documento da política, comunicado"},
            {"action": "Implementar programa de reconhecimento profissional", "responsible": "RH", "deadline": "60 dias", "evidence": "Critérios do programa, registros de premiação"}
        ],
        "next_step": "Reavaliar em 3 meses para verificar evolução dos indicadores"
    },
    "high": {
        "title": "Risco ALTO - Plano de Intervenção Urgente",
        "description": "O ambiente apresenta riscos significativos que exigem ação imediata e acompanhamento intensivo.",
        "actions": [
            {"action": "Realizar diagnóstico aprofundado com especialista em saúde ocupacional", "responsible": "SESMT / RH", "deadline": "15 dias", "evidence": "Laudo técnico, relatório do especialista"},
            {"action": "Implementar programa de apoio psicológico aos colaboradores", "responsible": "RH / SESMT", "deadline": "Imediato", "evidence": "Contrato com prestador, comunicado aos colaboradores"},
            {"action": "Revisar urgentemente estrutura de trabalho e metas", "responsible": "Diretoria / Gestores", "deadline": "7 dias", "evidence": "Ata de reunião, nova estrutura documentada"},
            {"action": "Treinar liderança em gestão humanizada e saúde mental", "responsible": "RH", "deadline": "30 dias", "evidence": "Lista de presença, avaliação de reação"},
            {"action": "Criar comitê de saúde mental com reuniões quinzenais", "responsible": "RH / SESMT / Representantes", "deadline": "7 dias", "evidence": "Ata de constituição, atas de reunião"},
            {"action": "Estabelecer canal confidencial para relatos", "responsible": "RH / Compliance", "deadline": "15 dias", "evidence": "Comunicado do canal, política de uso"},
            {"action": "Contratar consultoria especializada em clima organizacional", "responsible": "Diretoria / RH", "deadline": "30 dias", "evidence": "Contrato, cronograma de trabalho"},
            {"action": "Revisar políticas de RH (férias, banco de horas, promoções)", "responsible": "RH / Jurídico", "deadline": "45 dias", "evidence": "Políticas revisadas, comunicados"},
            {"action": "Implementar programa de qualidade de vida obrigatório", "responsible": "RH / SESMT", "deadline": "30 dias", "evidence": "Cronograma do programa, listas de presença"}
        ],
        "next_step": "Reavaliar em 30-45 dias para verificar efetividade das ações urgentes"
    }
}

# ============ HELPER FUNCTIONS ============

def calculate_score(answers: Dict[str, int]) -> tuple:
    """Calcula score total e nível de risco"""
    total_score = 0
    max_score = len(NR1_QUESTIONS) * 4  # 15 questions * 4 max each = 60
    
    for q in NR1_QUESTIONS:
        answer = answers.get(q["id"], 2)  # Default to middle if missing
        if q["inverted"]:
            # For inverted questions, higher answer = lower risk
            total_score += (4 - answer)
        else:
            # For normal questions, higher answer = higher risk
            total_score += answer
    
    percentage = (total_score / max_score) * 100
    
    if percentage <= 33:
        risk_level = "low"
    elif percentage <= 66:
        risk_level = "medium"
    else:
        risk_level = "high"
    
    return total_score, percentage, risk_level

def calculate_group_aggregate(responses: list, min_responses: int = 5) -> dict:
    """Calcula agregado de um grupo de respostas"""
    if len(responses) < min_responses:
        return {
            "count": len(responses),
            "sufficient": False,
            "message": f"Respostas insuficientes para privacidade (mínimo {min_responses})"
        }
    
    scores = [r.get("score_total", 0) for r in responses]
    percentages = [r.get("score_percentage", 0) for r in responses]
    
    avg_score = sum(scores) / len(scores)
    avg_percentage = sum(percentages) / len(percentages)
    
    # Calculate distribution
    low_count = sum(1 for r in responses if r.get("risk_level") == "low")
    medium_count = sum(1 for r in responses if r.get("risk_level") == "medium")
    high_count = sum(1 for r in responses if r.get("risk_level") == "high")
    
    # Determine group risk level based on average percentage
    if avg_percentage <= 33:
        group_risk = "low"
    elif avg_percentage <= 66:
        group_risk = "medium"
    else:
        group_risk = "high"
    
    return {
        "count": len(responses),
        "sufficient": True,
        "avg_score": round(avg_score, 2),
        "avg_percentage": round(avg_percentage, 2),
        "risk_level": group_risk,
        "distribution": {
            "low": low_count,
            "medium": medium_count,
            "high": high_count
        },
        "distribution_percent": {
            "low": round((low_count / len(responses)) * 100, 1),
            "medium": round((medium_count / len(responses)) * 100, 1),
            "high": round((high_count / len(responses)) * 100, 1)
        }
    }
