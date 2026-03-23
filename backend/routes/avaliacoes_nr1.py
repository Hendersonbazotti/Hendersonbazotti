"""
Router de Avaliações NR-1 - Questionários de risco psicossocial
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import jwt

router = APIRouter(prefix="/avaliacoes-nr1", tags=["Avaliações NR-1"])
security = HTTPBearer()

# Database e dependências
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret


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
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")


# ============ MODELS ============

class AvaliacaoNR1Create(BaseModel):
    empresa_id: str
    colaborador_id: Optional[str] = None
    respostas: List[int]
    tipo: str = "publica"  # publica, gestor, kiosk


class AvaliacaoNR1Completa(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    empresa_id: str
    colaborador_id: Optional[str] = None
    respostas: List[int]
    pontuacao_total: int
    classificacao: str
    plano_acao: str
    tipo: str
    created_at: str


class AvaliacaoToken(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresa_id: str
    token: str = Field(default_factory=lambda: str(uuid.uuid4())[:8].upper())
    description: Optional[str] = None
    expires_at: Optional[str] = None
    max_uses: Optional[int] = None
    uses: int = 0
    is_active: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


# ============ HELPERS ============

def calcular_classificacao(pontuacao_total: int) -> str:
    if pontuacao_total <= 30:
        return "baixo"
    elif pontuacao_total <= 50:
        return "medio"
    else:
        return "alto"


def gerar_plano_acao(classificacao: str) -> str:
    planos = {
        "baixo": """PLANO DE MANUTENÇÃO (Risco Baixo):
• Manter monitoramento trimestral
• Continuar práticas positivas de gestão
• Aplicar nova avaliação em 90 dias""",
        "medio": """PLANO DE ATENÇÃO (Risco Médio):
• Implementar ações preventivas em 30 dias
• Realizar escuta ativa com colaboradores
• Aplicar nova avaliação em 45 dias
• Registrar "Plano de Melhoria" no sistema""",
        "alto": """PLANO DE INTERVENÇÃO URGENTE (Risco Alto):
• Acionar equipe de SST imediatamente
• Implementar medidas corretivas em 15 dias
• Aplicar nova avaliação em 15 dias e registrar evidências
• Registrar "Plano de Mitigação" com responsáveis e prazos"""
    }
    return planos.get(classificacao, "")


# ============ PUBLIC ENDPOINTS ============

@router.post("/publica", response_model=AvaliacaoNR1Completa)
async def criar_avaliacao_publica(avaliacao: AvaliacaoNR1Create):
    """Endpoint público para avaliações anônimas de colaboradores"""
    pontuacao_total = sum(avaliacao.respostas[:15])
    classificacao = calcular_classificacao(pontuacao_total)
    plano_acao = gerar_plano_acao(classificacao)
    
    doc = {
        "id": str(uuid.uuid4()),
        "empresa_id": avaliacao.empresa_id,
        "colaborador_id": avaliacao.colaborador_id,
        "respostas": avaliacao.respostas,
        "pontuacao_total": pontuacao_total,
        "classificacao": classificacao,
        "plano_acao": plano_acao,
        "tipo": "publica",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.avaliacoes_nr1.insert_one(doc)
    if "_id" in doc: del doc["_id"]
    
    return AvaliacaoNR1Completa(**doc)


@router.post("/gestor", response_model=AvaliacaoNR1Completa)
async def criar_avaliacao_gestor(avaliacao: AvaliacaoNR1Create):
    """Avaliação de gestor (20 perguntas)"""
    pontuacao_total = sum(avaliacao.respostas[:20])
    classificacao = calcular_classificacao(pontuacao_total)
    plano_acao = gerar_plano_acao(classificacao)
    
    doc = {
        "id": str(uuid.uuid4()),
        "empresa_id": avaliacao.empresa_id,
        "colaborador_id": avaliacao.colaborador_id,
        "respostas": avaliacao.respostas,
        "pontuacao_total": pontuacao_total,
        "classificacao": classificacao,
        "plano_acao": plano_acao,
        "tipo": "gestor",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.avaliacoes_nr1.insert_one(doc)
    if "_id" in doc: del doc["_id"]
    
    return AvaliacaoNR1Completa(**doc)


@router.get("/empresa/{empresa_id}/historico")
async def get_historico_empresa(empresa_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Histórico de avaliações da empresa"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "empresa", "rh"]:
        if current_user.get("empresa_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Acesso negado")
    
    avaliacoes = await db.avaliacoes_nr1.find(
        {"empresa_id": empresa_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    stats = {
        "total": len(avaliacoes),
        "baixo": sum(1 for a in avaliacoes if a.get("classificacao") == "baixo"),
        "medio": sum(1 for a in avaliacoes if a.get("classificacao") == "medio"),
        "alto": sum(1 for a in avaliacoes if a.get("classificacao") == "alto")
    }
    
    return {"avaliacoes": avaliacoes, "stats": stats}


@router.get("/empresa/{empresa_id}/link")
async def get_link_avaliacao(empresa_id: str):
    """Gera/retorna link público para avaliação"""
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    base_url = "https://nr1social.br"
    link = f"{base_url}/avaliacao/{empresa_id}"
    
    return {
        "link": link,
        "empresa_nome": empresa.get("name", "Empresa"),
        "qr_code_data": link
    }


@router.get("/admin/stats")
async def get_admin_stats(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Estatísticas gerais para admin"""
    current_user = await get_current_user(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    total = await db.avaliacoes_nr1.count_documents({})
    baixo = await db.avaliacoes_nr1.count_documents({"classificacao": "baixo"})
    medio = await db.avaliacoes_nr1.count_documents({"classificacao": "medio"})
    alto = await db.avaliacoes_nr1.count_documents({"classificacao": "alto"})
    
    avaliacoes = await db.avaliacoes_nr1.find({}, {"_id": 0, "empresa_id": 1}).to_list(10000)
    empresas = await db.empresas.find({}, {"_id": 0}).to_list(1000)
    empresas_dict = {e.get("id") or e.get("tenant_id"): e for e in empresas if e.get("id") or e.get("tenant_id")}
    
    por_estado = {}
    for aval in avaliacoes:
        empresa = empresas_dict.get(aval["empresa_id"])
        if empresa:
            estado = empresa.get("state", "N/A")
            por_estado[estado] = por_estado.get(estado, 0) + 1
    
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
        "distribuicao_risco": {"baixo": baixo, "medio": medio, "alto": alto},
        "por_estado": por_estado,
        "ranking_empresas": ranking_final
    }


# ============ KIOSK/TOKEN ENDPOINTS ============

@router.post("/tokens", response_model=AvaliacaoToken)
async def create_avaliacao_token(empresa_id: str, description: Optional[str] = None, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Cria token para modo kiosk"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "empresa", "rh"]:
        if current_user.get("empresa_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Acesso negado")
    
    token = AvaliacaoToken(
        empresa_id=empresa_id,
        description=description,
        expires_at=(datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
    )
    
    await db.avaliacao_tokens.insert_one(token.model_dump())
    return token


@router.get("/tokens/empresa/{empresa_id}")
async def get_empresa_tokens(empresa_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Lista tokens da empresa"""
    current_user = await get_current_user(credentials)
    
    if current_user["role"] not in ["admin", "empresa", "rh"]:
        if current_user.get("empresa_id") != empresa_id:
            raise HTTPException(status_code=403, detail="Acesso negado")
    
    tokens = await db.avaliacao_tokens.find({"empresa_id": empresa_id}, {"_id": 0}).to_list(100)
    return tokens


@router.get("/tokens/{token}/validate")
async def validate_token(token: str):
    """Valida token de kiosk (público)"""
    token_doc = await db.avaliacao_tokens.find_one({"token": token.upper()}, {"_id": 0})
    
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token não encontrado")
    
    if not token_doc.get("is_active", True):
        raise HTTPException(status_code=400, detail="Token desativado")
    
    expires_at = token_doc.get("expires_at")
    if expires_at:
        exp = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
        if datetime.now(timezone.utc) > exp:
            raise HTTPException(status_code=400, detail="Token expirado")
    
    empresa = await db.empresas.find_one({"id": token_doc["empresa_id"]}, {"_id": 0, "name": 1})
    
    return {
        "valid": True,
        "empresa_id": token_doc["empresa_id"],
        "empresa_nome": empresa.get("name") if empresa else "Empresa",
        "description": token_doc.get("description")
    }


@router.post("/kiosk/{token}")
async def criar_avaliacao_kiosk(token: str, avaliacao: AvaliacaoNR1Create):
    """Cria avaliação via modo kiosk"""
    token_doc = await db.avaliacao_tokens.find_one({"token": token.upper()})
    
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token não encontrado")
    
    if not token_doc.get("is_active", True):
        raise HTTPException(status_code=400, detail="Token desativado")
    
    max_uses = token_doc.get("max_uses")
    if max_uses and token_doc.get("uses", 0) >= max_uses:
        raise HTTPException(status_code=400, detail="Limite de usos atingido")
    
    pontuacao_total = sum(avaliacao.respostas[:15])
    classificacao = calcular_classificacao(pontuacao_total)
    plano_acao = gerar_plano_acao(classificacao)
    
    doc = {
        "id": str(uuid.uuid4()),
        "empresa_id": token_doc["empresa_id"],
        "colaborador_id": avaliacao.colaborador_id,
        "respostas": avaliacao.respostas,
        "pontuacao_total": pontuacao_total,
        "classificacao": classificacao,
        "plano_acao": plano_acao,
        "tipo": "kiosk",
        "token_id": token_doc.get("id"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.avaliacoes_nr1.insert_one(doc)
    
    # Incrementar uso do token
    await db.avaliacao_tokens.update_one(
        {"token": token.upper()},
        {"$inc": {"uses": 1}}
    )
    
    if "_id" in doc: del doc["_id"]
    return AvaliacaoNR1Completa(**doc)


@router.put("/tokens/{token_id}/deactivate")
async def deactivate_token(token_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Desativa um token"""
    current_user = await get_current_user(credentials)
    
    token_doc = await db.avaliacao_tokens.find_one({"id": token_id})
    if not token_doc:
        raise HTTPException(status_code=404, detail="Token não encontrado")
    
    if current_user["role"] not in ["admin"]:
        if current_user.get("empresa_id") != token_doc.get("empresa_id"):
            raise HTTPException(status_code=403, detail="Acesso negado")
    
    await db.avaliacao_tokens.update_one(
        {"id": token_id},
        {"$set": {"is_active": False, "deactivated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"success": True, "message": "Token desativado"}
