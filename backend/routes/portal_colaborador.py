"""
Rotas do Portal do Colaborador
- Login e cadastro de colaboradores
- Gestão de familiares para telemedicina
- Notificações e campanhas
- Canal de denúncias
"""

from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import hashlib

# Importar serviço de email
try:
    from services.email_service import send_document_notification, send_welcome_email
    EMAIL_SERVICE_AVAILABLE = True
except ImportError:
    EMAIL_SERVICE_AVAILABLE = False

router = APIRouter(prefix="/portal-colaborador", tags=["Portal Colaborador"])

# Database será injetado
db = None

def set_database(database):
    global db
    db = database

# Models
class LoginRequest(BaseModel):
    empresa: Optional[str] = None  # Agora opcional
    cidade: Optional[str] = None   # Agora opcional
    email: str
    senha: str

class CadastroRequest(BaseModel):
    nome_completo: str
    celular: str
    turno: str
    empresa: str
    cidade: str
    email: str
    senha: str

class FamiliarRequest(BaseModel):
    nome_completo: str
    cpf: str
    data_nascimento: str
    parentesco: str
    email: str
    telefone: str
    colaborador_id: str
    empresa_id: str

class DenunciaRequest(BaseModel):
    tipo: str
    descricao: str
    anonima: bool = True
    colaborador_id: Optional[str] = None
    empresa_id: str

class SolicitacaoAtivacaoRequest(BaseModel):
    empresa: str
    cidade: str
    nome_completo: str
    cpf: str
    whatsapp: str
    email: str

# Helpers
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def generate_token() -> str:
    return str(uuid.uuid4())

def generate_temp_password() -> str:
    """Gera senha temporária de 8 caracteres"""
    import random
    import string
    chars = string.ascii_letters + string.digits + "!@#$"
    return ''.join(random.choice(chars) for _ in range(8))

def format_cpf(cpf: str) -> str:
    """Remove formatação do CPF para comparação"""
    return ''.join(filter(str.isdigit, cpf))

# Rotas

@router.post("/login")
async def portal_login(data: LoginRequest):
    """
    Login do colaborador no portal.
    Empresa/cidade são opcionais - busca primeiro por email.
    Se must_change_password=true, retorna flag para redirecionar.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Primeiro, buscar colaborador apenas por email
    query = {"email": data.email.lower()}
    
    colaborador = await db.portal_colaboradores.find_one(query)
    
    # Se não encontrou, tentar com empresa/cidade
    if not colaborador and data.empresa and data.cidade:
        colaborador = await db.portal_colaboradores.find_one({
            "email": data.email.lower(),
            "empresa": {"$regex": data.empresa, "$options": "i"},
            "cidade": {"$regex": data.cidade, "$options": "i"}
        })
    
    if not colaborador:
        raise HTTPException(
            status_code=404, 
            detail="Colaborador não encontrado. Verifique o e-mail ou solicite ativação."
        )
    
    # Verificar senha
    if colaborador.get("senha_hash") != hash_password(data.senha):
        raise HTTPException(status_code=401, detail="Senha incorreta")
    
    # Verificar se está aprovado
    if colaborador.get("status") != "aprovado":
        raise HTTPException(status_code=403, detail="Cadastro pendente de aprovação pelo RH")
    
    # Gerar token
    token = generate_token()
    await db.portal_colaboradores.update_one(
        {"_id": colaborador["_id"]},
        {"$set": {"ultimo_acesso": datetime.now(timezone.utc), "token": token}}
    )
    
    # Verificar se deve trocar senha (flag deve_trocar_senha ou must_change_password)
    must_change_password = colaborador.get("deve_trocar_senha", False) or colaborador.get("must_change_password", False)
    
    return {
        "success": True,
        "token": token,
        "must_change_password": must_change_password,
        "colaborador": {
            "id": colaborador["id"],
            "nome_completo": colaborador["nome_completo"],
            "email": colaborador["email"],
            "empresa": colaborador["empresa"],
            "cidade": colaborador["cidade"],
            "empresa_id": colaborador.get("empresa_id"),
            "turno": colaborador.get("turno")
        }
    }

@router.post("/cadastro")
async def portal_cadastro(data: CadastroRequest):
    """Cadastro de novo colaborador no portal"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Verificar se email já existe
    existing = await db.portal_colaboradores.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Este email já está cadastrado")
    
    # Buscar empresa pelo nome/cidade
    empresa = await db.empresas.find_one({
        "nome_fantasia": {"$regex": data.empresa, "$options": "i"},
        "cidade": {"$regex": data.cidade, "$options": "i"}
    })
    
    empresa_id = empresa.get("tenant_id") if empresa else None
    
    # Criar cadastro
    colaborador = {
        "id": str(uuid.uuid4()),
        "nome_completo": data.nome_completo,
        "celular": data.celular,
        "turno": data.turno,
        "empresa": data.empresa,
        "cidade": data.cidade,
        "email": data.email.lower(),
        "senha_hash": hash_password(data.senha),
        "empresa_id": empresa_id,
        "status": "pendente",  # pendente, aprovado, rejeitado
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.portal_colaboradores.insert_one(colaborador)
    
    return {"success": True, "message": "Cadastro enviado. Aguarde aprovação do RH."}


# ===================== TROCA DE SENHA OBRIGATÓRIA =====================

class AlterarSenhaRequest(BaseModel):
    colaborador_id: str
    senha_atual: str
    nova_senha: str
    confirmar_senha: str


@router.post("/alterar-senha")
async def alterar_senha(data: AlterarSenhaRequest):
    """
    Altera a senha do colaborador.
    Usado tanto para troca obrigatória (primeiro login) quanto voluntária.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Validar nova senha
    if len(data.nova_senha) < 8:
        raise HTTPException(status_code=400, detail="A nova senha deve ter pelo menos 8 caracteres")
    
    if data.nova_senha != data.confirmar_senha:
        raise HTTPException(status_code=400, detail="As senhas não conferem")
    
    # Buscar colaborador
    colaborador = await db.portal_colaboradores.find_one({"id": data.colaborador_id})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Verificar senha atual
    if colaborador.get("senha_hash") != hash_password(data.senha_atual):
        raise HTTPException(status_code=401, detail="Senha atual incorreta")
    
    # Verificar se nova senha é diferente da atual
    if data.nova_senha == data.senha_atual:
        raise HTTPException(status_code=400, detail="A nova senha deve ser diferente da atual")
    
    now = datetime.now(timezone.utc)
    
    # Atualizar senha e remover flag de troca obrigatória
    await db.portal_colaboradores.update_one(
        {"id": data.colaborador_id},
        {"$set": {
            "senha_hash": hash_password(data.nova_senha),
            "deve_trocar_senha": False,
            "must_change_password": False,
            "password_changed_at": now,
            "updated_at": now
        }}
    )
    
    return {
        "success": True,
        "message": "Senha alterada com sucesso!"
    }


@router.get("/verificar-troca-senha/{colaborador_id}")
async def verificar_troca_senha(colaborador_id: str):
    """Verifica se o colaborador deve trocar a senha"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    colaborador = await db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"deve_trocar_senha": 1, "must_change_password": 1}
    )
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    must_change = colaborador.get("deve_trocar_senha", False) or colaborador.get("must_change_password", False)
    
    return {"must_change_password": must_change}


@router.get("/notificacoes/{colaborador_id}")
async def get_notificacoes(colaborador_id: str):
    """Buscar notificações do colaborador"""
    if db is None:
        return {"notificacoes": []}
    
    notificacoes = await db.portal_notificacoes.find(
        {"colaborador_id": colaborador_id, "lida": False},
        {"_id": 0}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    return {"notificacoes": notificacoes}


@router.get("/empresa-info/{empresa_id}")
async def get_empresa_info(empresa_id: str):
    """
    Buscar informações da empresa para personalização do portal.
    Retorna: razao_social, cores_marca, logo_url
    """
    if db is None:
        return {"empresa": None}
    
    # Buscar por tenant_id string primeiro (formato demo)
    empresa = await db.empresas.find_one(
        {"tenant_id": empresa_id},
        {"_id": 0, "razao_social": 1, "nome_fantasia": 1, "cores_marca": 1, "logo_url": 1}
    )
    
    # Se não encontrou, tentar por ObjectId
    if not empresa:
        from bson import ObjectId
        try:
            empresa = await db.empresas.find_one(
                {"_id": ObjectId(empresa_id)},
                {"_id": 0, "razao_social": 1, "nome_fantasia": 1, "cores_marca": 1, "logo_url": 1}
            )
        except Exception:
            pass
    
    # Se não encontrou, tentar buscar por id string na raiz
    if not empresa:
        empresa = await db.empresas.find_one(
            {"id": empresa_id},
            {"_id": 0, "razao_social": 1, "nome_fantasia": 1, "cores_marca": 1, "logo_url": 1}
        )
    
    if empresa:
        return {
            "empresa": {
                "razao_social": empresa.get("razao_social") or empresa.get("nome_fantasia"),
                "cores_marca": empresa.get("cores_marca"),
                "logo_url": empresa.get("logo_url")
            }
        }
    
    return {"empresa": None}


@router.get("/campanhas/{empresa_id}")
async def get_campanhas(empresa_id: str):
    """Buscar campanhas ativas da empresa"""
    if db is None:
        return []
    
    # Buscar campanhas NR1 ativas
    campanhas = await db.nr1_campaigns.find(
        {"company_id": empresa_id, "status": {"$in": ["active", "scheduled"]}},
        {"_id": 0, "id": 1, "name": 1, "status": 1, "start_date": 1, "end_date": 1}
    ).limit(5).to_list(5)
    
    result = []
    for c in campanhas:
        result.append({
            "id": c.get("id"),
            "nome": c.get("name", "Avaliação NR-1"),
            "descricao": "Avaliação de riscos psicossociais - NR-1",
            "status": "ativa" if c.get("status") == "active" else "programada"
        })
    
    return result


# ============ ENDPOINTS PARA AVALIAÇÕES NR-1 NO PORTAL ============

@router.get("/avaliacoes-nr1/{empresa_id}")
async def get_avaliacoes_nr1(empresa_id: str):
    """Buscar avaliações NR-1 ativas da empresa"""
    if db is None:
        return {"avaliacoes": []}
    
    # Buscar campanhas NR-1 ativas
    campanhas = await db.nr1_campaigns.find(
        {
            "company_id": empresa_id, 
            "status": {"$in": ["active", "ativa", "scheduled"]}
        },
        {"_id": 0}
    ).to_list(20)
    
    avaliacoes = []
    for c in campanhas:
        avaliacoes.append({
            "id": c.get("id"),
            "name": c.get("name", "Avaliação NR-1"),
            "start_date": c.get("start_date"),
            "end_date": c.get("end_date"),
            "is_anonymous": c.get("is_anonymous", True),
            "status": c.get("status")
        })
    
    return {"avaliacoes": avaliacoes}


@router.get("/avaliacoes-nr1/{campanha_id}/verificar/{colaborador_id}")
async def verificar_resposta_nr1(campanha_id: str, colaborador_id: str):
    """Verificar se o colaborador já respondeu a avaliação"""
    if db is None:
        return {"respondeu": False}
    
    resposta = await db.nr1_responses.find_one({
        "campaign_id": campanha_id,
        "employee_id": colaborador_id
    })
    
    return {"respondeu": resposta is not None}


@router.post("/avaliacoes-nr1/{campanha_id}/responder")
async def responder_avaliacao_nr1(campanha_id: str, request: Request):
    """Registrar resposta do colaborador na avaliação NR-1"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    data = await request.json()
    colaborador_id = data.get("colaborador_id")
    empresa_id = data.get("empresa_id")
    setor_id = data.get("setor_id")
    respostas = data.get("respostas", {})
    
    if not colaborador_id:
        raise HTTPException(status_code=400, detail="colaborador_id é obrigatório")
    
    if len(respostas) < 15:
        raise HTTPException(status_code=400, detail="Todas as 15 perguntas devem ser respondidas")
    
    # Verificar se já respondeu
    existing = await db.nr1_responses.find_one({
        "campaign_id": campanha_id,
        "employee_id": colaborador_id
    })
    if existing:
        raise HTTPException(status_code=400, detail="Você já respondeu esta avaliação")
    
    # Calcular scores
    total_score = sum(respostas.values())
    average_score = total_score / 15
    
    # Classificar risco
    if average_score >= 3.5:
        risk_level = "alto"
    elif average_score >= 2.5:
        risk_level = "medio"
    else:
        risk_level = "baixo"
    
    # Buscar nome do setor
    setor = await db.nr1_departments.find_one({"id": setor_id}, {"_id": 0, "name": 1})
    setor_nome = setor.get("name") if setor else None
    
    # Criar registro de resposta
    resposta = {
        "id": str(uuid.uuid4()),
        "campaign_id": campanha_id,
        "company_id": empresa_id,
        "tenant_id": empresa_id,
        "employee_id": colaborador_id,
        "department_id": setor_id,
        "setor_id": setor_id,
        "setor_nome": setor_nome,
        "answers": respostas,
        "total_score": total_score,
        "average_score": round(average_score, 2),
        "risk_level": risk_level,
        "is_anonymous": True,
        "submitted_at": datetime.now(timezone.utc).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.nr1_responses.insert_one(resposta)
    
    # Atualizar contagem na campanha
    await db.nr1_campaigns.update_one(
        {"id": campanha_id},
        {"$inc": {"responses_count": 1}}
    )
    
    return {"success": True, "message": "Resposta registrada com sucesso"}


# NOTA: Endpoints de familiares movidos para seção "FAMILIARES" abaixo (linhas 1369+)
# para evitar duplicação de rotas

@router.post("/denuncia")
async def enviar_denuncia(data: DenunciaRequest):
    """Enviar denúncia pelo portal"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    denuncia = {
        "id": str(uuid.uuid4()),
        "tipo": data.tipo,
        "complaint_type": data.tipo,  # Para compatibilidade com ouvidoria
        "category": data.tipo,  # Para compatibilidade com ouvidoria
        "descricao": data.descricao,
        "description": data.descricao,  # Para compatibilidade com ouvidoria
        "anonima": data.anonima,
        "is_anonymous": data.anonima,  # Para compatibilidade com ouvidoria
        "colaborador_id": data.colaborador_id if not data.anonima else None,
        "empresa_id": data.empresa_id,
        "tenant_id": data.empresa_id,  # Para o endpoint da ouvidoria
        "status": "recebida",
        "urgency": "media",  # Urgência padrão
        "sector": "geral",  # Setor padrão
        "protocol": f"DEN{datetime.now().strftime('%Y%m%d%H%M%S')}{str(uuid.uuid4())[:4].upper()}",
        "created_at": datetime.now(timezone.utc),
        "origem": "portal_colaborador"
    }
    
    await db.complaints.insert_one(denuncia)
    
    return {"success": True, "message": "Denúncia enviada com sucesso."}

# Rotas para o RH aprovar cadastros

@router.get("/pendentes/{empresa_id}")
async def get_cadastros_pendentes(empresa_id: str):
    """Buscar cadastros pendentes de aprovação (para RH)"""
    if db is None:
        return {"colaboradores": [], "familiares": []}
    
    # Buscar pendentes - incluir os que:
    # 1. Já têm empresa_id igual ao atual
    # 2. Não têm empresa_id definido (novos cadastros do portal)
    query = {
        "status": "pendente",
        "$or": [
            {"empresa_id": empresa_id},
            {"empresa_id": None},
            {"empresa_id": {"$exists": False}}
        ]
    }
    
    colaboradores = await db.portal_colaboradores.find(
        query,
        {"_id": 0, "senha_hash": 0}
    ).to_list(100)
    
    familiares = await db.portal_familiares.find(
        {"empresa_id": empresa_id, "status": "pendente"},
        {"_id": 0}
    ).to_list(100)
    
    return {"colaboradores": colaboradores, "familiares": familiares}

class AprovarRequest(BaseModel):
    empresa_id: Optional[str] = None

@router.post("/aprovar-colaborador/{colaborador_id}")
async def aprovar_colaborador(colaborador_id: str, data: AprovarRequest = None):
    """Aprovar cadastro de colaborador"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    update_data = {"status": "aprovado", "updated_at": datetime.now(timezone.utc)}
    
    # Se empresa_id foi passado, vincular ao colaborador
    if data and data.empresa_id:
        update_data["empresa_id"] = data.empresa_id
    
    result = await db.portal_colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Criar notificação
    colab = await db.portal_colaboradores.find_one({"id": colaborador_id})
    if colab:
        await db.portal_notificacoes.insert_one({
            "id": str(uuid.uuid4()),
            "colaborador_id": colaborador_id,
            "tipo": "aprovado",
            "mensagem": "Seu cadastro foi aprovado! Você já pode acessar o portal.",
            "lida": False,
            "created_at": datetime.now(timezone.utc)
        })
    
    return {"success": True, "message": "Colaborador aprovado"}

@router.post("/aprovar-familiar/{familiar_id}")
async def aprovar_familiar(familiar_id: str):
    """Aprovar cadastro de familiar"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.portal_familiares.update_one(
        {"id": familiar_id},
        {"$set": {"status": "aprovado", "updated_at": datetime.now(timezone.utc)}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Familiar não encontrado")
    
    # Criar notificação para o colaborador
    familiar = await db.portal_familiares.find_one({"id": familiar_id})
    if familiar:
        await db.portal_notificacoes.insert_one({
            "id": str(uuid.uuid4()),
            "colaborador_id": familiar.get("colaborador_id"),
            "tipo": "aprovado",
            "mensagem": f"O cadastro de {familiar.get('nome_completo')} foi aprovado! Em até 48h, o email cadastrado receberá as credenciais de acesso à telemedicina.",
            "lida": False,
            "created_at": datetime.now(timezone.utc)
        })
    
    return {"success": True, "message": "Familiar aprovado"}

@router.post("/rejeitar-colaborador/{colaborador_id}")
async def rejeitar_colaborador(colaborador_id: str):
    """Rejeitar cadastro de colaborador"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.portal_colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": {"status": "rejeitado", "updated_at": datetime.now(timezone.utc)}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    return {"success": True, "message": "Colaborador rejeitado"}

@router.post("/rejeitar-familiar/{familiar_id}")
async def rejeitar_familiar(familiar_id: str):
    """Rejeitar cadastro de familiar"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    result = await db.portal_familiares.update_one(
        {"id": familiar_id},
        {"$set": {"status": "rejeitado", "updated_at": datetime.now(timezone.utc)}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Familiar não encontrado")
    
    return {"success": True, "message": "Familiar rejeitado"}

# Endpoint para verificar conta por token (usado para manter sessão)
@router.get("/me")
async def get_current_colaborador(token: str):
    """Buscar dados do colaborador pelo token"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    colaborador = await db.portal_colaboradores.find_one(
        {"token": token, "status": "aprovado"},
        {"_id": 0, "senha_hash": 0}
    )
    
    if not colaborador:
        raise HTTPException(status_code=401, detail="Token inválido ou expirado")
    
    return colaborador


# ============================================================
# ENDPOINTS DE PUBLICAÇÕES E ENQUETES PARA COLABORADOR
# ============================================================

@router.get("/publicacoes/{empresa_id}")
async def get_publicacoes_portal(empresa_id: str):
    """Buscar publicações publicadas da empresa para exibir no portal"""
    if db is None:
        return []
    
    publicacoes = await db.portal_publicacoes.find(
        {"empresa_id": empresa_id, "publicado": True},
        {"_id": 0}
    ).sort("created_at", -1).limit(20).to_list(20)
    
    return publicacoes

@router.get("/publicacao/{publicacao_id}")
async def get_publicacao_detalhe(publicacao_id: str):
    """Buscar detalhes de uma publicação específica"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    publicacao = await db.portal_publicacoes.find_one(
        {"id": publicacao_id, "publicado": True},
        {"_id": 0}
    )
    
    if not publicacao:
        raise HTTPException(status_code=404, detail="Publicação não encontrada")
    
    # Incrementar views
    await db.portal_publicacoes.update_one(
        {"id": publicacao_id},
        {"$inc": {"views": 1}}
    )
    
    return publicacao

@router.get("/enquetes-ativas/{empresa_id}")
async def get_enquetes_ativas_portal(empresa_id: str):
    """Buscar enquetes ativas da empresa para exibir no portal"""
    if db is None:
        return []
    
    enquetes = await db.portal_enquetes.find(
        {"empresa_id": empresa_id, "ativa": True},
        {"_id": 0}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    return enquetes

@router.get("/enquete/{enquete_id}")
async def get_enquete_detalhe(enquete_id: str):
    """Buscar detalhes de uma enquete para responder"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    enquete = await db.portal_enquetes.find_one(
        {"id": enquete_id, "ativa": True},
        {"_id": 0}
    )
    
    if not enquete:
        raise HTTPException(status_code=404, detail="Enquete não encontrada ou encerrada")
    
    return enquete

@router.post("/enquete/{enquete_id}/responder")
async def responder_enquete_portal(enquete_id: str, data: dict):
    """Colaborador responde uma enquete"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar enquete
    enquete = await db.portal_enquetes.find_one({"id": enquete_id, "ativa": True})
    if not enquete:
        raise HTTPException(status_code=404, detail="Enquete não encontrada ou encerrada")
    
    # Verificar se já respondeu (se não for anônima)
    colaborador_id = data.get("colaborador_id")
    if colaborador_id and not enquete.get("anonima"):
        existing = await db.portal_enquetes_respostas.find_one({
            "enquete_id": enquete_id,
            "colaborador_id": colaborador_id
        })
        if existing:
            raise HTTPException(status_code=400, detail="Você já respondeu esta enquete")
    
    # Criar resposta
    resposta = {
        "id": str(uuid.uuid4()),
        "enquete_id": enquete_id,
        "empresa_id": enquete["empresa_id"],
        "respostas": data.get("respostas", {}),
        "colaborador_id": colaborador_id if not enquete.get("anonima") else None,
        "colaborador_nome": data.get("colaborador_nome") if not enquete.get("anonima") else None,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.portal_enquetes_respostas.insert_one(resposta)
    
    # Incrementar total de respostas
    await db.portal_enquetes.update_one(
        {"id": enquete_id},
        {"$inc": {"total_respostas": 1}}
    )
    
    return {"success": True, "message": "Resposta registrada com sucesso!"}

@router.post("/sugestao")
async def enviar_sugestao(data: dict):
    """Colaborador envia uma sugestão com proteção contra duplicação"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    mensagem = data.get("mensagem", "").strip()
    if not mensagem:
        raise HTTPException(status_code=400, detail="A mensagem da sugestão é obrigatória")
    
    colaborador_id = data.get("colaborador_id")
    empresa_id = data.get("empresa_id")
    colaborador_nome = data.get("colaborador_nome", "")
    
    # Proteção contra duplicação - verificar sugestões iguais nos últimos 60 segundos
    if colaborador_id:
        recent_time = datetime.now(timezone.utc) - timedelta(seconds=60)
        existing = await db.portal_sugestoes.find_one({
            "colaborador_id": colaborador_id,
            "mensagem": mensagem,
            "created_at": {"$gte": recent_time}
        })
        if existing:
            return {"success": True, "message": "Sugestão já registrada"}
    
    sugestao = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "colaborador_id": colaborador_id,
        "colaborador_nome": colaborador_nome,
        "titulo": data.get("titulo", "Sugestão"),
        "mensagem": mensagem,
        "descricao": mensagem,  # Retrocompatibilidade
        "categoria": data.get("categoria", "geral"),
        "status": "nova",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.portal_sugestoes.insert_one(sugestao)
    
    # Buscar nome da empresa para personalizar a mensagem
    empresa_nome = "sua empresa"
    if empresa_id:
        empresa = await db.empresas.find_one(
            {"$or": [{"tenant_id": empresa_id}, {"id": empresa_id}]},
            {"razao_social": 1, "nome_fantasia": 1}
        )
        if empresa:
            empresa_nome = empresa.get("nome_fantasia") or empresa.get("razao_social") or "sua empresa"
    
    # Resposta personalizada
    primeiro_nome = colaborador_nome.split()[0] if colaborador_nome else "Colaborador"
    
    return {
        "success": True, 
        "message": f"Obrigado, {primeiro_nome}! Sua sugestão é muito importante para fazer da {empresa_nome} um lugar cada vez melhor. Ela será analisada pela nossa equipe."
    }


# ============================================================
# SOLICITAÇÃO DE ATIVAÇÃO - FLUXO SEM SENHA
# ============================================================

@router.post("/solicitar-ativacao")
async def solicitar_ativacao(data: SolicitacaoAtivacaoRequest):
    """
    Colaborador solicita ativação no portal (sem criar senha).
    A solicitação vai para análise do RH.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Verificar se já existe solicitação pendente
    existing = await db.portal_solicitacoes_ativacao.find_one({
        "cpf": format_cpf(data.cpf),
        "status": "pendente"
    })
    
    if existing:
        raise HTTPException(
            status_code=400, 
            detail="Já existe uma solicitação pendente para este CPF. Aguarde o retorno do RH."
        )
    
    # Verificar se já tem conta no portal
    conta_existente = await db.portal_colaboradores.find_one({
        "email": data.email.lower(),
        "status": "aprovado"
    })
    
    if conta_existente:
        raise HTTPException(
            status_code=400, 
            detail="Este e-mail já possui uma conta ativa no portal. Use o login normal."
        )
    
    # Criar solicitação
    solicitacao = {
        "id": str(uuid.uuid4()),
        "empresa": data.empresa.strip(),
        "cidade": data.cidade.strip(),
        "nome_completo": data.nome_completo.strip(),
        "cpf": format_cpf(data.cpf),
        "cpf_formatado": data.cpf,
        "whatsapp": data.whatsapp.strip(),
        "email": data.email.lower().strip(),
        "status": "pendente",
        "motivo": None,
        "criado_em": datetime.now(timezone.utc),
        "processado_em": None,
        "processado_por": None,
        "email_enviado": None,
        "colaborador_vinculado_id": None
    }
    
    await db.portal_solicitacoes_ativacao.insert_one(solicitacao)
    
    return {
        "success": True, 
        "message": "Solicitação enviada com sucesso! Você receberá um e-mail com as instruções em até 48 horas úteis."
    }


@router.get("/solicitacoes-ativacao/{empresa_id}")
async def listar_solicitacoes_ativacao(empresa_id: str, status: Optional[str] = None):
    """Lista solicitações de ativação para o RH da empresa"""
    if db is None:
        return []
    
    query = {"empresa": {"$regex": "teste", "$options": "i"}}  # Ajustar para empresa real
    
    if status:
        query["status"] = status
    
    solicitacoes = await db.portal_solicitacoes_ativacao.find(
        query,
        {"_id": 0}
    ).sort("criado_em", -1).limit(100).to_list(100)
    
    return solicitacoes


@router.post("/solicitacoes-ativacao/{solicitacao_id}/validar")
async def validar_solicitacao(solicitacao_id: str, data: dict):
    """
    RH valida a solicitação e envia convite por e-mail.
    - Se colaborador encontrado: cria conta e envia credenciais
    - Se não encontrado: envia e-mail orientando ir ao RH
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar solicitação
    solicitacao = await db.portal_solicitacoes_ativacao.find_one({"id": solicitacao_id})
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if solicitacao.get("status") != "pendente":
        raise HTTPException(status_code=400, detail="Solicitação já foi processada")
    
    colaborador_id = data.get("colaborador_id")
    rh_user_id = data.get("rh_user_id", "admin")
    acao = data.get("acao")  # "validar" ou "nao_encontrado"
    motivo = data.get("motivo", "")
    
    now = datetime.now(timezone.utc)
    
    if acao == "validar" and colaborador_id:
        # Gerar senha temporária
        senha_temp = generate_temp_password()
        
        # Criar ou atualizar conta no portal
        conta_portal = {
            "id": str(uuid.uuid4()),
            "nome_completo": solicitacao["nome_completo"],
            "celular": solicitacao["whatsapp"],
            "turno": "A definir",
            "empresa": solicitacao["empresa"],
            "cidade": solicitacao["cidade"],
            "email": solicitacao["email"],
            "cpf": solicitacao["cpf"],
            "senha_hash": hash_password(senha_temp),
            "empresa_id": data.get("empresa_id", "empresa-prod-teste"),
            "status": "aprovado",
            "deve_trocar_senha": True,  # Flag para forçar troca
            "colaborador_vinculado_id": colaborador_id,
            "created_at": now,
            "updated_at": now
        }
        
        # Verificar se já existe pelo email
        existing = await db.portal_colaboradores.find_one({"email": solicitacao["email"]})
        if existing:
            await db.portal_colaboradores.update_one(
                {"email": solicitacao["email"]},
                {"$set": {
                    "senha_hash": hash_password(senha_temp),
                    "status": "aprovado",
                    "deve_trocar_senha": True,
                    "updated_at": now
                }}
            )
        else:
            await db.portal_colaboradores.insert_one(conta_portal)
        
        # Gerar conteúdo do e-mail de convite
        email_convite = {
            "tipo": "convite_portal",
            "destinatario": solicitacao["email"],
            "assunto": "Seu acesso ao Portal do Colaborador está liberado!",
            "conteudo": f"""
Olá {solicitacao['nome_completo']},

Sua solicitação de acesso ao Portal do Colaborador foi aprovada!

=== SUAS CREDENCIAIS ===
Link do Portal: https://social-platform-65.preview.emergentagent.com/portal-colaborador
E-mail de login: {solicitacao['email']}
Senha provisória: {senha_temp}

IMPORTANTE: Na sua primeira entrada, você deverá trocar a senha por uma de sua preferência.

Empresa: {solicitacao['empresa']}
Cidade: {solicitacao['cidade']}

Em caso de dúvidas, entre em contato com o RH.

Atenciosamente,
Equipe NR-1 SOCIAL
""",
            "enviado_em": now,
            "solicitacao_id": solicitacao_id
        }
        
        # Salvar log do e-mail
        await db.portal_emails_log.insert_one(email_convite)
        
        # Atualizar solicitação
        await db.portal_solicitacoes_ativacao.update_one(
            {"id": solicitacao_id},
            {"$set": {
                "status": "convite_enviado",
                "processado_em": now,
                "processado_por": rh_user_id,
                "colaborador_vinculado_id": colaborador_id,
                "email_enviado": "convite",
                "senha_temporaria": senha_temp  # Para o RH ver se precisar
            }}
        )
        
        return {
            "success": True,
            "message": "Convite enviado com sucesso!",
            "email_preview": email_convite["conteudo"]
        }
    
    elif acao == "nao_encontrado":
        # Gerar conteúdo do e-mail de não encontrado
        email_nao_encontrado = {
            "tipo": "nao_encontrado",
            "destinatario": solicitacao["email"],
            "assunto": "Portal do Colaborador - Ação necessária",
            "conteudo": f"""
Olá {solicitacao['nome_completo']},

Recebemos sua solicitação de acesso ao Portal do Colaborador.

Infelizmente, seus dados não foram encontrados no cadastro do RH.

PRÓXIMO PASSO:
Compareça pessoalmente ao setor de Recursos Humanos da empresa para:
- Confirmar sua identidade
- Atualizar seus dados cadastrais
- Solicitar a liberação do acesso ao portal

{f"Motivo informado pelo RH: {motivo}" if motivo else ""}

Empresa: {solicitacao['empresa']}
Cidade: {solicitacao['cidade']}

Em caso de dúvidas, entre em contato com o RH.

Atenciosamente,
Equipe NR-1 SOCIAL
""",
            "enviado_em": now,
            "solicitacao_id": solicitacao_id
        }
        
        # Salvar log do e-mail
        await db.portal_emails_log.insert_one(email_nao_encontrado)
        
        # Atualizar solicitação
        await db.portal_solicitacoes_ativacao.update_one(
            {"id": solicitacao_id},
            {"$set": {
                "status": "nao_encontrado",
                "motivo": motivo or "Dados não encontrados no cadastro",
                "processado_em": now,
                "processado_por": rh_user_id,
                "email_enviado": "nao_encontrado"
            }}
        )
        
        return {
            "success": True,
            "message": "Solicitação marcada como não encontrada. E-mail de orientação enviado.",
            "email_preview": email_nao_encontrado["conteudo"]
        }
    
    else:
        raise HTTPException(status_code=400, detail="Ação inválida. Use 'validar' ou 'nao_encontrado'")


@router.get("/solicitacoes-ativacao/{solicitacao_id}/buscar-colaborador")
async def buscar_colaborador_para_vincular(solicitacao_id: str):
    """
    Busca colaboradores na base da empresa para vincular à solicitação.
    Busca por CPF, email ou nome.
    """
    if db is None:
        return {"colaboradores": []}
    
    # Buscar solicitação
    solicitacao = await db.portal_solicitacoes_ativacao.find_one({"id": solicitacao_id})
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    cpf = solicitacao.get("cpf", "")
    email = solicitacao.get("email", "")
    nome = solicitacao.get("nome_completo", "")
    
    # Buscar na coleção de colaboradores/employees
    colaboradores = []
    
    # Busca por CPF
    if cpf:
        by_cpf = await db.employees.find(
            {"cpf": {"$regex": cpf, "$options": "i"}},
            {"_id": 0, "id": 1, "nome": 1, "cpf": 1, "email": 1}
        ).limit(5).to_list(5)
        colaboradores.extend(by_cpf)
    
    # Busca por email
    if email:
        by_email = await db.employees.find(
            {"email": {"$regex": email, "$options": "i"}},
            {"_id": 0, "id": 1, "nome": 1, "cpf": 1, "email": 1}
        ).limit(5).to_list(5)
        for c in by_email:
            if c not in colaboradores:
                colaboradores.append(c)
    
    # Busca por nome
    if nome:
        by_nome = await db.employees.find(
            {"nome": {"$regex": nome.split()[0], "$options": "i"}},
            {"_id": 0, "id": 1, "nome": 1, "cpf": 1, "email": 1}
        ).limit(5).to_list(5)
        for c in by_nome:
            if c not in colaboradores:
                colaboradores.append(c)
    
    return {
        "solicitacao": {
            "cpf": solicitacao.get("cpf_formatado"),
            "email": solicitacao.get("email"),
            "nome": solicitacao.get("nome_completo")
        },
        "colaboradores_encontrados": colaboradores,
        "total": len(colaboradores)
    }


@router.get("/emails-log/{empresa_id}")
async def listar_emails_enviados(empresa_id: str):
    """Lista log de e-mails enviados para auditoria do RH"""
    if db is None:
        return []
    
    emails = await db.portal_emails_log.find(
        {},
        {"_id": 0}
    ).sort("enviado_em", -1).limit(50).to_list(50)
    
    return emails


# ============================================================
# MEU CADASTRO - PERFIL DO COLABORADOR
# ============================================================

class AtualizarPerfilRequest(BaseModel):
    nome_completo: Optional[str] = None
    cpf: Optional[str] = None
    celular: Optional[str] = None
    turno: Optional[str] = None
    data_nascimento: Optional[str] = None
    # Endereço completo
    cep: Optional[str] = None
    rua: Optional[str] = None
    numero: Optional[str] = None
    complemento: Optional[str] = None
    bairro: Optional[str] = None
    cidade_residencia: Optional[str] = None
    estado: Optional[str] = None
    # Campos legados (manter compatibilidade)
    endereco: Optional[str] = None
    # Contato de emergência
    contato_emergencia_nome: Optional[str] = None
    contato_emergencia_telefone: Optional[str] = None
    contato_emergencia_parentesco: Optional[str] = None


@router.get("/meu-cadastro/{colaborador_id}")
async def get_meu_cadastro(colaborador_id: str):
    """Retorna os dados cadastrais completos do colaborador"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    colaborador = await db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0, "senha": 0, "senha_temp": 0}
    )
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Buscar familiares vinculados
    familiares = await db.portal_familiares.find(
        {"colaborador_id": colaborador_id, "status": "aprovado"},
        {"_id": 0}
    ).to_list(20)
    
    # Buscar certificados
    certificados = await db.portal_certificados.find(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    ).to_list(50)
    
    return {
        "colaborador": colaborador,
        "familiares": familiares,
        "certificados": certificados
    }


@router.put("/meu-cadastro/{colaborador_id}")
async def atualizar_meu_cadastro(colaborador_id: str, data: AtualizarPerfilRequest):
    """Atualiza os dados cadastrais do colaborador"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    colaborador = await db.portal_colaboradores.find_one({"id": colaborador_id})
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Apenas campos permitidos podem ser atualizados
    update_fields = {}
    
    if data.nome_completo:
        update_fields["nome_completo"] = data.nome_completo.strip()
    if data.cpf:
        update_fields["cpf"] = data.cpf.strip()
    if data.celular:
        update_fields["celular"] = data.celular.strip()
    if data.turno:
        update_fields["turno"] = data.turno
    if data.data_nascimento:
        update_fields["data_nascimento"] = data.data_nascimento
    # Endereço
    if data.cep:
        update_fields["cep"] = data.cep.strip()
    if data.rua:
        update_fields["rua"] = data.rua.strip()
    if data.numero:
        update_fields["numero"] = data.numero.strip()
    if data.complemento is not None:
        update_fields["complemento"] = data.complemento.strip() if data.complemento else ""
    if data.bairro:
        update_fields["bairro"] = data.bairro.strip()
    if data.cidade_residencia:
        update_fields["cidade_residencia"] = data.cidade_residencia.strip()
    if data.estado:
        update_fields["estado"] = data.estado.strip()
    # Campo legado
    if data.endereco:
        update_fields["endereco"] = data.endereco.strip()
    # Contato de emergência
    if data.contato_emergencia_nome:
        update_fields["contato_emergencia_nome"] = data.contato_emergencia_nome.strip()
    if data.contato_emergencia_telefone:
        update_fields["contato_emergencia_telefone"] = data.contato_emergencia_telefone.strip()
    if data.contato_emergencia_parentesco:
        update_fields["contato_emergencia_parentesco"] = data.contato_emergencia_parentesco.strip()
    
    if not update_fields:
        raise HTTPException(status_code=400, detail="Nenhum campo para atualizar")
    
    update_fields["updated_at"] = datetime.now(timezone.utc)
    
    await db.portal_colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": update_fields}
    )
    
    # Retornar colaborador atualizado
    colaborador_atualizado = await db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0, "senha": 0, "senha_temp": 0}
    )
    
    return {
        "success": True,
        "message": "Cadastro atualizado com sucesso!",
        "colaborador": colaborador_atualizado
    }


@router.put("/meu-cadastro/{colaborador_id}/foto")
async def atualizar_foto_perfil(colaborador_id: str, data: dict):
    """Atualiza a foto de perfil do colaborador"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    foto_url = data.get("foto_url")
    if not foto_url:
        raise HTTPException(status_code=400, detail="URL da foto não fornecida")
    
    await db.portal_colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": {"foto_url": foto_url, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"success": True, "message": "Foto atualizada com sucesso!"}



# ============ ENDPOINTS DE DOCUMENTOS PENDENTES PARA ASSINATURA ============

@router.get("/documentos-pendentes/{colaborador_id}")
async def get_documentos_pendentes(colaborador_id: str):
    """
    Buscar documentos pendentes de assinatura para o colaborador.
    
    Tipos de documentos:
    1. Documentos onde o colaborador é responsável do setor (tipo_assinatura = 'responsavel')
    2. Documentos onde o colaborador precisa confirmar participação (tipo_assinatura = 'colaborador')
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar dados do colaborador
    colaborador = await db.portal_colaboradores.find_one({"id": colaborador_id}, {"_id": 0})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    colaborador_cpf = colaborador.get("cpf", "").replace(".", "").replace("-", "")
    colaborador_email = colaborador.get("email", "").lower()
    setor_id = colaborador.get("setor_id") or colaborador.get("department_id")
    empresa_id = colaborador.get("empresa_id")
    
    documentos_pendentes = []
    
    # 1. Buscar documentos onde o colaborador é RESPONSÁVEL do setor
    # (Etapa: aguardando_responsavel)
    docs_responsavel = await db.documentos_plano_acao.find({
        "empresa_id": empresa_id,
        "etapa": "aguardando_responsavel",
        "$or": [
            {"responsavel_cpf": colaborador_cpf},
            {"responsavel_email": colaborador_email}
        ]
    }, {"_id": 0}).to_list(50)
    
    for doc in docs_responsavel:
        documentos_pendentes.append({
            "id": doc.get("id"),
            "titulo": doc.get("titulo", "Plano de Ação"),
            "tipo": "plano_acao",
            "tipo_assinatura": "responsavel",
            "setor_nome": doc.get("setor_nome"),
            "campanha_nome": doc.get("campanha_nome"),
            "prazo_assinatura": doc.get("prazo_responsavel"),
            "risco_geral": doc.get("risco_geral"),
            "acoes_recomendadas": doc.get("acoes_recomendadas", []),
            "created_at": doc.get("created_at")
        })
    
    # 2. Buscar documentos onde o colaborador precisa CONFIRMAR participação
    # (Na collection documentos_plano_acao_colaboradores)
    docs_colaborador = await db.documentos_plano_acao_colaboradores.find({
        "colaborador_id": colaborador_id,
        "status": "pendente"
    }, {"_id": 0}).to_list(50)
    
    for doc_colab in docs_colaborador:
        # Buscar dados do documento principal
        doc_principal = await db.documentos_plano_acao.find_one(
            {"id": doc_colab.get("documento_id")},
            {"_id": 0}
        )
        
        if doc_principal and doc_principal.get("etapa") == "aguardando_colaboradores":
            documentos_pendentes.append({
                "id": doc_colab.get("id"),
                "documento_id": doc_colab.get("documento_id"),
                "titulo": doc_principal.get("titulo", "Plano de Ação"),
                "tipo": "plano_acao",
                "tipo_assinatura": "colaborador",
                "setor_nome": doc_principal.get("setor_nome"),
                "campanha_nome": doc_principal.get("campanha_nome"),
                "prazo_assinatura": doc_colab.get("prazo_assinatura"),
                "risco_geral": doc_principal.get("risco_geral"),
                "acoes_recomendadas": doc_principal.get("acoes_recomendadas", []),
                "assinatura_responsavel": doc_principal.get("assinatura_responsavel"),
                "created_at": doc_colab.get("created_at")
            })
    
    # Ordenar por data de criação (mais recente primeiro)
    documentos_pendentes.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    return {"documentos": documentos_pendentes}



# ============ FAMILIARES ============

class FamiliarCreate(BaseModel):
    colaborador_id: str
    nome_completo: str
    cpf: str
    data_nascimento: Optional[str] = None
    parentesco: str
    telefone: Optional[str] = None


@router.get("/familiares/{colaborador_id}")
async def listar_familiares(colaborador_id: str):
    """Lista familiares do colaborador"""
    familiares = await db.familiares_colaboradores.find(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    ).to_list(50)
    
    return {"familiares": familiares}


@router.post("/familiares")
async def cadastrar_familiar(data: FamiliarCreate):
    """Cadastra familiar do colaborador"""
    from datetime import datetime, timezone
    import uuid
    
    familiar = {
        "id": str(uuid.uuid4()),
        "colaborador_id": data.colaborador_id,
        "nome_completo": data.nome_completo,
        "cpf": data.cpf,
        "data_nascimento": data.data_nascimento,
        "parentesco": data.parentesco,
        "telefone": data.telefone,
        "ativo": True,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.familiares_colaboradores.insert_one(familiar)
    
    return {"success": True, "familiar": familiar}


@router.delete("/familiares/{familiar_id}")
async def remover_familiar(familiar_id: str):
    """Remove familiar do colaborador"""
    result = await db.familiares_colaboradores.delete_one({"id": familiar_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Familiar não encontrado")
    
    return {"success": True, "message": "Familiar removido"}


# ============ GALERIA ============

@router.get("/galeria/{empresa_id}")
async def listar_galeria(empresa_id: str):
    """Lista fotos da galeria da empresa"""
    fotos = await db.galeria_empresa.find(
        {"empresa_id": empresa_id, "ativo": True},
        {"_id": 0}
    ).sort("data", -1).to_list(100)
    
    return {"fotos": fotos}


# ============ DOCUMENTOS ============

@router.get("/documentos/{empresa_id}/{colaborador_id}")
async def listar_documentos_colaborador(empresa_id: str, colaborador_id: str):
    """
    Lista documentos do colaborador.
    Combina documentos pendentes de assinatura e documentos já assinados.
    """
    import logging
    logger = logging.getLogger(__name__)
    
    logger.info(f"[DOCS] Buscando documentos para colaborador_id={colaborador_id}, empresa_id={empresa_id}")
    
    # Buscar dados do colaborador
    colaborador = await db.portal_colaboradores.find_one({"id": colaborador_id}, {"_id": 0})
    logger.info(f"[DOCS] Colaborador encontrado: {colaborador is not None}")
    
    documentos = []
    
    # 1. Buscar documentos pendentes (do endpoint documentos-pendentes)
    if colaborador:
        colaborador_cpf = colaborador.get("cpf", "").replace(".", "").replace("-", "")
        colaborador_email = colaborador.get("email", "").lower()
        
        logger.info(f"[DOCS] CPF: {colaborador_cpf}, Email: {colaborador_email}")
        
        # Documentos como responsável
        docs_responsavel = await db.documentos_plano_acao.find({
            "empresa_id": empresa_id,
            "etapa": "aguardando_responsavel",
            "$or": [
                {"responsavel_cpf": colaborador_cpf},
                {"responsavel_email": colaborador_email}
            ]
        }, {"_id": 0}).to_list(50)
        
        logger.info(f"[DOCS] Docs como responsável: {len(docs_responsavel)}")
        
        for doc in docs_responsavel:
            documentos.append({
                "id": doc.get("id"),
                "titulo": doc.get("titulo", "Plano de Ação - " + doc.get("setor_nome", "Setor")),
                "tipo": "plano_acao",
                "status": "pendente_assinatura",
                "tipo_assinatura": "responsavel",
                "data_envio": doc.get("created_at"),
                "prazo": doc.get("prazo_responsavel"),
                "setor_nome": doc.get("setor_nome"),
                "campanha_nome": doc.get("campanha_nome"),
                "acoes": doc.get("acoes_recomendadas", [])
            })
        
        # Documentos como colaborador
        docs_colaborador = await db.documentos_plano_acao_colaboradores.find({
            "colaborador_id": colaborador_id,
            "status": "pendente"
        }, {"_id": 0}).to_list(50)
        
        logger.info(f"[DOCS] Docs como colaborador: {len(docs_colaborador)}")
        
        for doc_colab in docs_colaborador:
            doc_principal = await db.documentos_plano_acao.find_one(
                {"id": doc_colab.get("documento_id")},
                {"_id": 0}
            )
            if doc_principal:
                documentos.append({
                    "id": doc_colab.get("id"),
                    "documento_id": doc_colab.get("documento_id"),
                    "titulo": doc_principal.get("titulo", "Plano de Ação - " + doc_principal.get("setor_nome", "Setor")),
                    "tipo": "plano_acao",
                    "status": "pendente_assinatura",
                    "tipo_assinatura": "colaborador",
                    "data_envio": doc_colab.get("created_at"),
                    "prazo": doc_colab.get("prazo_assinatura"),
                    "setor_nome": doc_principal.get("setor_nome"),
                    "campanha_nome": doc_principal.get("campanha_nome")
                })
    
    # 2. Buscar documentos já assinados
    docs_assinados = await db.documentos_colaborador.find({
        "empresa_id": empresa_id,
        "colaborador_id": colaborador_id
    }, {"_id": 0}).to_list(100)
    
    for doc in docs_assinados:
        documentos.append({
            "id": doc.get("id"),
            "titulo": doc.get("titulo"),
            "tipo": doc.get("tipo", "documento"),
            "status": doc.get("status", "assinado"),
            "data_envio": doc.get("data_envio"),
            "data_assinatura": doc.get("data_assinatura"),
            "resposta": doc.get("resposta")
        })
    
    # Ordenar por status (pendentes primeiro) e data
    documentos.sort(key=lambda x: (0 if x.get("status") == "pendente_assinatura" else 1, x.get("data_envio", "") or ""), reverse=False)
    
    return {"documentos": documentos}


# ============ ASSINATURA DE DOCUMENTOS ============

class AssinaturaDocumentoRequest(BaseModel):
    documento_id: str
    colaborador_id: str
    tipo_assinatura: str  # 'responsavel' ou 'colaborador'
    resposta: str  # 'sim' ou 'nao'
    observacao: Optional[str] = None


@router.post("/documentos/assinar")
async def assinar_documento(data: AssinaturaDocumentoRequest):
    """
    Assinar documento do portal.
    
    Tipos de assinatura:
    - responsavel: Responsável do setor confirma que executou as ações
    - colaborador: Colaborador confirma que participou das ações (SIM/NÃO)
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    now = datetime.now(timezone.utc)
    
    if data.tipo_assinatura == "responsavel":
        # Buscar documento
        doc = await db.documentos_plano_acao.find_one({"id": data.documento_id})
        if not doc:
            raise HTTPException(status_code=404, detail="Documento não encontrado")
        
        if doc.get("etapa") != "aguardando_responsavel":
            raise HTTPException(status_code=400, detail="Documento não está aguardando assinatura do responsável")
        
        # Registrar assinatura do responsável
        await db.documentos_plano_acao.update_one(
            {"id": data.documento_id},
            {"$set": {
                "etapa": "aguardando_colaboradores",
                "assinatura_responsavel": {
                    "colaborador_id": data.colaborador_id,
                    "data_hora": now.isoformat(),
                    "ip": "portal",
                    "resposta": data.resposta,
                    "observacao": data.observacao
                },
                "updated_at": now.isoformat()
            }}
        )
        
        # Criar documentos para cada colaborador do setor
        setor_id = doc.get("setor_id")
        if setor_id:
            colaboradores_setor = await db.portal_colaboradores.find({
                "empresa_id": doc.get("empresa_id"),
                "setor_id": setor_id,
                "status": "aprovado"
            }, {"_id": 0}).to_list(500)
            
            prazo_colaborador = (now + timedelta(days=10)).isoformat()
            
            for colab in colaboradores_setor:
                if colab.get("id") != data.colaborador_id:  # Não criar para o responsável
                    doc_colab = {
                        "id": str(uuid.uuid4()),
                        "documento_id": data.documento_id,
                        "colaborador_id": colab.get("id"),
                        "colaborador_nome": colab.get("nome_completo"),
                        "colaborador_email": colab.get("email"),
                        "empresa_id": doc.get("empresa_id"),
                        "setor_id": setor_id,
                        "status": "pendente",
                        "prazo_assinatura": prazo_colaborador,
                        "created_at": now.isoformat()
                    }
                    await db.documentos_plano_acao_colaboradores.insert_one(doc_colab)
                    
                    # Enviar email de notificação
                    if EMAIL_SERVICE_AVAILABLE and colab.get("email"):
                        try:
                            await send_document_notification(
                                to_email=colab.get("email"),
                                colaborador_nome=colab.get("nome_completo", "Colaborador"),
                                documento_titulo=doc.get("titulo", "Plano de Ação"),
                                setor_nome=doc.get("setor_nome", "Setor"),
                                prazo_dias=10
                            )
                        except Exception as e:
                            import logging
                            logging.getLogger(__name__).error(f"Erro ao enviar email: {e}")
        
        return {
            "success": True,
            "message": "Documento assinado e enviado para colaboradores do setor"
        }
    
    elif data.tipo_assinatura == "colaborador":
        # Buscar documento do colaborador
        doc_colab = await db.documentos_plano_acao_colaboradores.find_one({"id": data.documento_id})
        if not doc_colab:
            raise HTTPException(status_code=404, detail="Documento não encontrado")
        
        if doc_colab.get("status") != "pendente":
            raise HTTPException(status_code=400, detail="Documento já foi assinado")
        
        # Registrar resposta
        await db.documentos_plano_acao_colaboradores.update_one(
            {"id": data.documento_id},
            {"$set": {
                "status": "assinado",
                "resposta": data.resposta,
                "observacao": data.observacao,
                "data_assinatura": now.isoformat(),
                "updated_at": now.isoformat()
            }}
        )
        
        # Salvar cópia no histórico do colaborador
        doc_principal = await db.documentos_plano_acao.find_one(
            {"id": doc_colab.get("documento_id")},
            {"_id": 0}
        )
        
        doc_historico = {
            "id": str(uuid.uuid4()),
            "documento_original_id": data.documento_id,
            "titulo": doc_principal.get("titulo", "Plano de Ação") if doc_principal else "Plano de Ação",
            "tipo": "plano_acao",
            "colaborador_id": data.colaborador_id,
            "empresa_id": doc_colab.get("empresa_id"),
            "status": "assinado",
            "resposta": data.resposta,
            "observacao": data.observacao,
            "data_envio": doc_colab.get("created_at"),
            "data_assinatura": now.isoformat(),
            "setor_nome": doc_principal.get("setor_nome") if doc_principal else None,
            "campanha_nome": doc_principal.get("campanha_nome") if doc_principal else None,
            "created_at": now.isoformat()
        }
        await db.documentos_colaborador.insert_one(doc_historico)
        
        # Verificar se todos os colaboradores já assinaram
        doc_id = doc_colab.get("documento_id")
        total_pendentes = await db.documentos_plano_acao_colaboradores.count_documents({
            "documento_id": doc_id,
            "status": "pendente"
        })
        
        if total_pendentes == 0:
            # Marcar documento principal como concluído
            await db.documentos_plano_acao.update_one(
                {"id": doc_id},
                {"$set": {
                    "etapa": "concluido",
                    "data_conclusao": now.isoformat(),
                    "updated_at": now.isoformat()
                }}
            )
            
            # Arquivar na Central de Evidências
            if doc_principal:
                evidencia = {
                    "id": str(uuid.uuid4()),
                    "documento_id": doc_id,
                    "empresa_id": doc_principal.get("empresa_id"),
                    "campanha_id": doc_principal.get("campanha_id"),
                    "tipo": "plano_acao_assinado",
                    "titulo": doc_principal.get("titulo", "Plano de Ação"),
                    "setor_nome": doc_principal.get("setor_nome"),
                    "status": "arquivado",
                    "data_arquivamento": now.isoformat(),
                    "created_at": now.isoformat()
                }
                await db.evidencias_documentos.insert_one(evidencia)
        
        return {
            "success": True,
            "message": "Documento assinado com sucesso"
        }
    
    else:
        raise HTTPException(status_code=400, detail="Tipo de assinatura inválido")
