from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
import io
from fastapi.responses import StreamingResponse

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str
    rep_id: Optional[str] = None
    cont_id: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: User

class Representante(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: Optional[str] = None
    region: Optional[str] = None
    commission_rate: float = 0.10
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Contabilidade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: Optional[str] = None
    cnpj: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    rep_id: Optional[str] = None
    status: str = "pre_lead"
    commission_rate: float = 0.15
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Empresa(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    cnpj: str
    city: str
    state: str
    employees_count: str
    sectors: List[str] = []
    shifts: List[str] = []
    cont_id: Optional[str] = None
    rep_id: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Avaliacao(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    title: str
    description: Optional[str] = None
    status: str = "pendente"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Treinamento(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    video_url: str
    tipo: str
    order: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TreinamentoProgress(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    treinamento_id: str
    completed: bool = False
    completed_at: Optional[datetime] = None

class ContactForm(BaseModel):
    name: str
    email: EmailStr
    company: Optional[str] = None
    message: str

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserRegister):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user_data.model_dump(exclude={"password"})
    user_dict["id"] = str(uuid.uuid4())
    user_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    user_dict["password_hash"] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    user = User(**{k: v for k, v in user_dict.items() if k != "password_hash"})
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    return TokenResponse(access_token=token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc or not verify_password(credentials.password, user_doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = User(**{k: v for k, v in user_doc.items() if k != "password_hash"})
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    return TokenResponse(access_token=token, token_type="bearer", user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(**current_user)

@api_router.get("/dashboard/admin")
async def get_admin_dashboard(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    total_reps = await db.representantes.count_documents({})
    total_conts = await db.contabilidades.count_documents({})
    total_empresas = await db.empresas.count_documents({})
    active_empresas = await db.empresas.count_documents({"is_active": True})
    
    top_reps = await db.empresas.aggregate([
        {"$match": {"rep_id": {"$ne": None}}},
        {"$group": {"_id": "$rep_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]).to_list(5)
    
    top_conts = await db.empresas.aggregate([
        {"$match": {"cont_id": {"$ne": None}}},
        {"$group": {"_id": "$cont_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]).to_list(5)
    
    return {
        "total_representantes": total_reps,
        "total_contabilidades": total_conts,
        "total_empresas": total_empresas,
        "active_empresas": active_empresas,
        "top_representantes": top_reps,
        "top_contabilidades": top_conts
    }

@api_router.get("/dashboard/representante")
async def get_rep_dashboard(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "representante":
        raise HTTPException(status_code=403, detail="Representante only")
    
    rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    if not rep:
        raise HTTPException(status_code=404, detail="Representante not found")
    
    contabilidades = await db.contabilidades.find({"rep_id": rep["id"]}, {"_id": 0}).to_list(100)
    total_empresas = await db.empresas.count_documents({"rep_id": rep["id"]})
    active_empresas = await db.empresas.count_documents({"rep_id": rep["id"], "is_active": True})
    
    commission = active_empresas * 100 * rep.get("commission_rate", 0.10)
    
    funil = [
        {"status": "pre_lead", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "pre_lead"})},
        {"status": "confirmado", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "confirmado"})},
        {"status": "reuniao", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "reuniao"})},
        {"status": "proposta", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "proposta"})},
        {"status": "ativa", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "ativa"})},
        {"status": "perdida", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "perdida"})}
    ]
    
    return {
        "contabilidades": contabilidades,
        "total_empresas": total_empresas,
        "active_empresas": active_empresas,
        "commission_prevista": commission,
        "funil": funil
    }

@api_router.get("/dashboard/contabilidade")
async def get_cont_dashboard(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "contabilidade":
        raise HTTPException(status_code=403, detail="Contabilidade only")
    
    cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    if not cont:
        raise HTTPException(status_code=404, detail="Contabilidade not found")
    
    empresas = await db.empresas.find({"cont_id": cont["id"]}, {"_id": 0}).to_list(1000)
    active_empresas = sum(1 for e in empresas if e.get("is_active"))
    
    commission = active_empresas * 150 * cont.get("commission_rate", 0.15)
    
    return {
        "empresas": empresas,
        "active_empresas": active_empresas,
        "commission_prevista": commission
    }

@api_router.post("/representantes", response_model=Representante)
async def create_representante(rep: Representante, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    rep_dict = rep.model_dump()
    rep_dict["created_at"] = rep_dict["created_at"].isoformat()
    await db.representantes.insert_one(rep_dict)
    return rep

@api_router.get("/representantes", response_model=List[Representante])
async def list_representantes(current_user: dict = Depends(get_current_user)):
    reps = await db.representantes.find({}, {"_id": 0}).to_list(1000)
    return reps

@api_router.post("/contabilidades", response_model=Contabilidade)
async def create_contabilidade(cont: Contabilidade, current_user: dict = Depends(get_current_user)):
    cont_dict = cont.model_dump()
    cont_dict["created_at"] = cont_dict["created_at"].isoformat()
    await db.contabilidades.insert_one(cont_dict)
    return cont

@api_router.get("/contabilidades", response_model=List[Contabilidade])
async def list_contabilidades(current_user: dict = Depends(get_current_user)):
    conts = await db.contabilidades.find({}, {"_id": 0}).to_list(1000)
    return conts

@api_router.put("/contabilidades/{cont_id}", response_model=Contabilidade)
async def update_contabilidade(cont_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    await db.contabilidades.update_one({"id": cont_id}, {"$set": updates})
    cont = await db.contabilidades.find_one({"id": cont_id}, {"_id": 0})
    return Contabilidade(**cont)

@api_router.post("/empresas", response_model=Empresa)
async def create_empresa(empresa: Empresa, current_user: dict = Depends(get_current_user)):
    emp_dict = empresa.model_dump()
    emp_dict["created_at"] = emp_dict["created_at"].isoformat()
    await db.empresas.insert_one(emp_dict)
    return empresa

@api_router.get("/empresas", response_model=List[Empresa])
async def list_empresas(current_user: dict = Depends(get_current_user)):
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(1000)
    return empresas

@api_router.get("/empresas/{empresa_id}", response_model=Empresa)
async def get_empresa(empresa_id: str, current_user: dict = Depends(get_current_user)):
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa not found")
    return Empresa(**empresa)

@api_router.post("/avaliacoes", response_model=Avaliacao)
async def create_avaliacao(avaliacao: Avaliacao, current_user: dict = Depends(get_current_user)):
    aval_dict = avaliacao.model_dump()
    aval_dict["created_at"] = aval_dict["created_at"].isoformat()
    await db.avaliacoes.insert_one(aval_dict)
    return avaliacao

@api_router.get("/avaliacoes/{empresa_id}", response_model=List[Avaliacao])
async def list_avaliacoes(empresa_id: str, current_user: dict = Depends(get_current_user)):
    avaliacoes = await db.avaliacoes.find({"empresa_id": empresa_id}, {"_id": 0}).to_list(100)
    return avaliacoes

@api_router.get("/avaliacoes/{avaliacao_id}/pdf")
async def generate_pdf(avaliacao_id: str, current_user: dict = Depends(get_current_user)):
    avaliacao = await db.avaliacoes.find_one({"id": avaliacao_id}, {"_id": 0})
    if not avaliacao:
        raise HTTPException(status_code=404, detail="Avaliação not found")
    
    empresa = await db.empresas.find_one({"id": avaliacao["empresa_id"]}, {"_id": 0})
    
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    
    p.setFont("Helvetica-Bold", 18)
    p.drawString(1*inch, height - 1*inch, "CONTABILIDADE OFICIAL NR-1")
    
    p.setFont("Helvetica-Bold", 14)
    p.drawString(1*inch, height - 1.5*inch, "Relatório de Avaliação NR-1 Psicossocial")
    
    p.setFont("Helvetica", 12)
    p.drawString(1*inch, height - 2*inch, f"Empresa: {empresa.get('name', 'N/A')}")
    p.drawString(1*inch, height - 2.3*inch, f"CNPJ: {empresa.get('cnpj', 'N/A')}")
    p.drawString(1*inch, height - 2.6*inch, f"Avaliação: {avaliacao.get('title', 'N/A')}")
    p.drawString(1*inch, height - 2.9*inch, f"Status: {avaliacao.get('status', 'N/A')}")
    p.drawString(1*inch, height - 3.2*inch, f"Data: {avaliacao.get('created_at', 'N/A')[:10]}")
    
    p.setFont("Helvetica", 10)
    p.drawString(1*inch, 1*inch, "Documento gerado automaticamente pela plataforma CONTABILIDADE OFICIAL NR-1")
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    return StreamingResponse(buffer, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=avaliacao_{avaliacao_id}.pdf"})

@api_router.post("/treinamentos", response_model=Treinamento)
async def create_treinamento(treino: Treinamento, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    treino_dict = treino.model_dump()
    treino_dict["created_at"] = treino_dict["created_at"].isoformat()
    await db.treinamentos.insert_one(treino_dict)
    return treino

@api_router.get("/treinamentos", response_model=List[Treinamento])
async def list_treinamentos():
    treinos = await db.treinamentos.find({}, {"_id": 0}).sort("order", 1).to_list(100)
    return treinos

@api_router.post("/treinamentos/progress")
async def update_progress(progress: TreinamentoProgress, current_user: dict = Depends(get_current_user)):
    existing = await db.treinamento_progress.find_one({
        "empresa_id": progress.empresa_id,
        "treinamento_id": progress.treinamento_id
    })
    
    if existing:
        await db.treinamento_progress.update_one(
            {"empresa_id": progress.empresa_id, "treinamento_id": progress.treinamento_id},
            {"$set": {"completed": progress.completed, "completed_at": datetime.now(timezone.utc).isoformat()}}
        )
    else:
        prog_dict = progress.model_dump()
        prog_dict["completed_at"] = datetime.now(timezone.utc).isoformat() if progress.completed else None
        await db.treinamento_progress.insert_one(prog_dict)
    
    return {"message": "Progress updated"}

@api_router.get("/treinamentos/progress/{empresa_id}")
async def get_progress(empresa_id: str, current_user: dict = Depends(get_current_user)):
    progress = await db.treinamento_progress.find({"empresa_id": empresa_id}, {"_id": 0}).to_list(100)
    return progress

@api_router.post("/contact")
async def submit_contact(form: ContactForm):
    contact_dict = form.model_dump()
    contact_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    contact_dict["id"] = str(uuid.uuid4())
    await db.contacts.insert_one(contact_dict)
    return {"message": "Contact form submitted successfully"}

# ===== MÓDULO NR-1 PSICOSSOCIAL COMPLETO =====

class AvaliacaoNR1Completa(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    tipo: str  # "colaborador_anonima" ou "gestor"
    nome_gestor: Optional[str] = None
    setor: Optional[str] = None
    turno: Optional[str] = None
    respostas: List[int] = []  # 15 respostas de 0 a 3
    pontuacao_total: int = 0
    classificacao: str = ""  # "baixo", "medio", "alto"
    plano_acao: str = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AvaliacaoNR1Create(BaseModel):
    empresa_id: str
    tipo: str
    nome_gestor: Optional[str] = None
    setor: Optional[str] = None
    turno: Optional[str] = None
    respostas: List[int]

PERGUNTAS_NR1 = [
    "Minha carga de trabalho está acima do que consigo cumprir no horário normal.",
    "Sinto pressão constante por metas e prazos.",
    "Tenho pouca autonomia para decidir como fazer meu trabalho.",
    "Falta clareza sobre minhas responsabilidades e prioridades.",
    "Recebo cobranças conflitantes de diferentes pessoas.",
    "Sinto que não tenho apoio suficiente do meu gestor.",
    "Sinto falta de apoio e cooperação da equipe.",
    "Sofro ou presencio conflitos interpessoais com frequência.",
    "Já me senti desrespeitado(a), humilhado(a) ou tratado(a) com injustiça.",
    "Tenho medo de punição ao relatar problemas ou dificuldades.",
    "Sinto insegurança quanto ao meu emprego ou estabilidade.",
    "Tenho dificuldade de desligar do trabalho fora do expediente.",
    "Sinto exaustão mental ou emocional após o trabalho.",
    "Sinto que meu trabalho afeta negativamente minha saúde física ou emocional.",
    "O ambiente de trabalho tem ruídos, condições ou organização que aumentam meu estresse."
]

def calcular_classificacao(pontuacao: int) -> str:
    if pontuacao <= 15:
        return "baixo"
    elif pontuacao <= 30:
        return "medio"
    else:
        return "alto"

def gerar_plano_acao(classificacao: str) -> str:
    planos = {
        "baixo": """• Manter comunicação ativa e check-ins mensais
• Reforçar boas práticas de clima organizacional
• Incentivar pausas e organização de rotina
• Treinar lideranças em prevenção de estresse
• Aplicar nova avaliação em 90 dias""",
        "medio": """• Realizar reunião com gestores para revisar rotinas e carga
• Criar plano de ajuste de demandas e prazos
• Implementar canal de escuta interna
• Treinar gestores para prevenção de assédio e conflitos
• Aplicar nova avaliação em 45 dias com acompanhamento""",
        "alto": """• Abrir plano emergencial de intervenção interna
• Revisar imediatamente carga de trabalho e conflitos
• Ação de suporte psicológico e acolhimento estruturado
• Treinamento obrigatório de liderança e compliance
• Aplicar nova avaliação em 15 dias e registrar evidências
• Registrar "Plano de Mitigação" com responsáveis e prazos"""
    }
    return planos.get(classificacao, "")

@api_router.post("/avaliacoes-nr1/publica", response_model=AvaliacaoNR1Completa)
async def criar_avaliacao_publica(avaliacao: AvaliacaoNR1Create):
    """Endpoint público para avaliações anônimas de colaboradores"""
    pontuacao_total = sum(avaliacao.respostas[:15])
    classificacao = calcular_classificacao(pontuacao_total)
    plano_acao = gerar_plano_acao(classificacao)
    
    aval_dict = avaliacao.model_dump()
    aval_dict["id"] = str(uuid.uuid4())
    aval_dict["pontuacao_total"] = pontuacao_total
    aval_dict["classificacao"] = classificacao
    aval_dict["plano_acao"] = plano_acao
    aval_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.avaliacoes_nr1.insert_one(aval_dict)
    
    return AvaliacaoNR1Completa(**aval_dict)

@api_router.post("/avaliacoes-nr1/gestor", response_model=AvaliacaoNR1Completa)
async def criar_avaliacao_gestor(avaliacao: AvaliacaoNR1Create, current_user: dict = Depends(get_current_user)):
    """Endpoint para avaliações de gestores (requer autenticação)"""
    pontuacao_total = sum(avaliacao.respostas[:15])
    classificacao = calcular_classificacao(pontuacao_total)
    plano_acao = gerar_plano_acao(classificacao)
    
    aval_dict = avaliacao.model_dump()
    aval_dict["id"] = str(uuid.uuid4())
    aval_dict["pontuacao_total"] = pontuacao_total
    aval_dict["classificacao"] = classificacao
    aval_dict["plano_acao"] = plano_acao
    aval_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.avaliacoes_nr1.insert_one(aval_dict)
    
    return AvaliacaoNR1Completa(**aval_dict)

@api_router.get("/avaliacoes-nr1/empresa/{empresa_id}/historico")
async def get_historico_avaliacoes(
    empresa_id: str,
    mes: Optional[str] = None,
    setor: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Histórico de avaliações com filtros"""
    query = {"empresa_id": empresa_id}
    
    if setor:
        query["setor"] = setor
    
    avaliacoes = await db.avaliacoes_nr1.find(query, {"_id": 0}).to_list(1000)
    
    # Filtrar por mês se especificado
    if mes:
        avaliacoes = [a for a in avaliacoes if a["created_at"][:7] == mes]
    
    # Estatísticas
    total = len(avaliacoes)
    baixo = len([a for a in avaliacoes if a["classificacao"] == "baixo"])
    medio = len([a for a in avaliacoes if a["classificacao"] == "medio"])
    alto = len([a for a in avaliacoes if a["classificacao"] == "alto"])
    
    return {
        "avaliacoes": avaliacoes,
        "estatisticas": {
            "total": total,
            "baixo_risco": baixo,
            "medio_risco": medio,
            "alto_risco": alto
        }
    }

@api_router.get("/avaliacoes-nr1/empresa/{empresa_id}/link")
async def gerar_link_avaliacao(
    empresa_id: str,
    setor: Optional[str] = None,
    turno: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Gera link público para avaliação anônima"""
    base_url = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
    params = []
    if setor:
        params.append(f"setor={setor}")
    if turno:
        params.append(f"turno={turno}")
    
    query_string = "&".join(params)
    link = f"{base_url}/avaliacao/{empresa_id}"
    if query_string:
        link += f"?{query_string}"
    
    return {"link": link}

@api_router.get("/avaliacoes-nr1/{avaliacao_id}/pdf")
async def gerar_pdf_nr1(avaliacao_id: str):
    """Gera PDF completo da avaliação NR-1"""
    avaliacao = await db.avaliacoes_nr1.find_one({"id": avaliacao_id}, {"_id": 0})
    if not avaliacao:
        raise HTTPException(status_code=404, detail="Avaliação não encontrada")
    
    empresa = await db.empresas.find_one({"id": avaliacao["empresa_id"]}, {"_id": 0})
    
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    y_position = height - 1*inch
    
    # Cabeçalho
    p.setFont("Helvetica-Bold", 20)
    p.drawString(1*inch, y_position, "CONTABILIDADE OFICIAL NR-1")
    y_position -= 0.5*inch
    
    p.setFont("Helvetica-Bold", 16)
    p.drawString(1*inch, y_position, "Relatório de Avaliação NR-1 Psicossocial")
    y_position -= 0.7*inch
    
    # Dados da empresa
    p.setFont("Helvetica-Bold", 12)
    p.drawString(1*inch, y_position, "DADOS DA EMPRESA")
    y_position -= 0.3*inch
    
    p.setFont("Helvetica", 10)
    p.drawString(1*inch, y_position, f"Empresa: {empresa.get('name', 'N/A')}")
    y_position -= 0.25*inch
    p.drawString(1*inch, y_position, f"CNPJ: {empresa.get('cnpj', 'N/A')}")
    y_position -= 0.25*inch
    p.drawString(1*inch, y_position, f"Cidade/UF: {empresa.get('city', 'N/A')}/{empresa.get('state', 'N/A')}")
    y_position -= 0.5*inch
    
    # Dados da avaliação
    p.setFont("Helvetica-Bold", 12)
    p.drawString(1*inch, y_position, "DADOS DA AVALIAÇÃO")
    y_position -= 0.3*inch
    
    p.setFont("Helvetica", 10)
    tipo_texto = "Colaborador (Anônima)" if avaliacao["tipo"] == "colaborador_anonima" else "Gestor"
    p.drawString(1*inch, y_position, f"Tipo: {tipo_texto}")
    y_position -= 0.25*inch
    
    if avaliacao.get("nome_gestor"):
        p.drawString(1*inch, y_position, f"Nome do Gestor: {avaliacao['nome_gestor']}")
        y_position -= 0.25*inch
    
    if avaliacao.get("setor"):
        p.drawString(1*inch, y_position, f"Setor: {avaliacao['setor']}")
        y_position -= 0.25*inch
    
    if avaliacao.get("turno"):
        p.drawString(1*inch, y_position, f"Turno: {avaliacao['turno']}")
        y_position -= 0.25*inch
    
    p.drawString(1*inch, y_position, f"Data: {avaliacao['created_at'][:19].replace('T', ' ')}")
    y_position -= 0.5*inch
    
    # Pontuação
    p.setFont("Helvetica-Bold", 12)
    p.drawString(1*inch, y_position, f"PONTUAÇÃO TOTAL: {avaliacao['pontuacao_total']}/45")
    y_position -= 0.25*inch
    
    classificacao_upper = avaliacao['classificacao'].upper()
    p.drawString(1*inch, y_position, f"CLASSIFICAÇÃO: {classificacao_upper} RISCO")
    y_position -= 0.5*inch
    
    # Nova página para perguntas
    p.showPage()
    y_position = height - 1*inch
    
    p.setFont("Helvetica-Bold", 12)
    p.drawString(1*inch, y_position, "RESPOSTAS DO QUESTIONÁRIO")
    y_position -= 0.3*inch
    
    p.setFont("Helvetica", 9)
    p.drawString(1*inch, y_position, "Escala: 0=Nunca | 1=Raramente | 2=Frequentemente | 3=Sempre")
    y_position -= 0.4*inch
    
    # Perguntas e respostas
    for i, (pergunta, resposta) in enumerate(zip(PERGUNTAS_NR1, avaliacao['respostas'][:15]), 1):
        if y_position < 2*inch:
            p.showPage()
            y_position = height - 1*inch
        
        p.setFont("Helvetica-Bold", 9)
        p.drawString(1*inch, y_position, f"{i}. {pergunta[:80]}")
        y_position -= 0.2*inch
        
        if len(pergunta) > 80:
            p.setFont("Helvetica-Bold", 9)
            p.drawString(1.2*inch, y_position, pergunta[80:])
            y_position -= 0.2*inch
        
        p.setFont("Helvetica", 9)
        p.drawString(1.2*inch, y_position, f"Resposta: {resposta}")
        y_position -= 0.35*inch
    
    # Nova página para plano de ação
    p.showPage()
    y_position = height - 1*inch
    
    p.setFont("Helvetica-Bold", 14)
    p.drawString(1*inch, y_position, "PLANO DE AÇÃO AUTOMÁTICO")
    y_position -= 0.5*inch
    
    p.setFont("Helvetica", 10)
    for linha in avaliacao['plano_acao'].split('\n'):
        if y_position < 1.5*inch:
            p.showPage()
            y_position = height - 1*inch
        p.drawString(1*inch, y_position, linha)
        y_position -= 0.25*inch
    
    # Rodapé
    p.setFont("Helvetica-Oblique", 8)
    p.drawString(1*inch, 1*inch, "Relatório gerado automaticamente para evidência de conformidade e histórico interno.")
    p.drawString(1*inch, 0.8*inch, "Assinatura digital: Sistema CONTABILIDADE OFICIAL NR-1")
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=nr1_avaliacao_{avaliacao_id}.pdf"}
    )

@api_router.get("/avaliacoes-nr1/admin/stats")
async def get_admin_stats(current_user: dict = Depends(get_current_user)):
    """Estatísticas gerais para o Admin Master"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    avaliacoes = await db.avaliacoes_nr1.find({}, {"_id": 0}).to_list(10000)
    
    # Total por classificação
    total = len(avaliacoes)
    baixo = len([a for a in avaliacoes if a["classificacao"] == "baixo"])
    medio = len([a for a in avaliacoes if a["classificacao"] == "medio"])
    alto = len([a for a in avaliacoes if a["classificacao"] == "alto"])
    
    # Por estado
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(1000)
    empresas_dict = {e["id"]: e for e in empresas}
    
    por_estado = {}
    for aval in avaliacoes:
        empresa = empresas_dict.get(aval["empresa_id"])
        if empresa:
            estado = empresa.get("state", "N/A")
            por_estado[estado] = por_estado.get(estado, 0) + 1
    
    # Por empresa (ranking)
    por_empresa = {}
    for aval in avaliacoes:
        eid = aval["empresa_id"]
        por_empresa[eid] = por_empresa.get(eid, 0) + 1
    
    ranking = sorted(por_empresa.items(), key=lambda x: x[1], reverse=True)[:10]
    ranking_final = []
    for eid, count in ranking:
        empresa = empresas_dict.get(eid)
        if empresa:
            ranking_final.append({
                "empresa_id": eid,
                "empresa_nome": empresa.get("name", "N/A"),
                "total_avaliacoes": count
            })
    
    return {
        "total_avaliacoes": total,
        "distribuicao_risco": {
            "baixo": baixo,
            "medio": medio,
            "alto": alto
        },
        "por_estado": por_estado,
        "ranking_empresas": ranking_final
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()