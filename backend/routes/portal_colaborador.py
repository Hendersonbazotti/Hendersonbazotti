"""
Rotas do Portal do Colaborador
- Login e cadastro de colaboradores
- Gestão de familiares para telemedicina
- Notificações e campanhas
- Canal de denúncias
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import hashlib

router = APIRouter(prefix="/portal-colaborador", tags=["Portal Colaborador"])

# Database será injetado
db = None

def set_database(database):
    global db
    db = database

# Models
class LoginRequest(BaseModel):
    empresa: str
    cidade: str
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

# Helpers
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def generate_token() -> str:
    return str(uuid.uuid4())

# Rotas

@router.post("/login")
async def portal_login(data: LoginRequest):
    """Login do colaborador no portal"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Buscar colaborador
    colaborador = await db.portal_colaboradores.find_one({
        "email": data.email.lower(),
        "empresa": {"$regex": data.empresa, "$options": "i"},
        "cidade": {"$regex": data.cidade, "$options": "i"}
    })
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado. Verifique os dados ou cadastre-se.")
    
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
    
    return {
        "success": True,
        "token": token,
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

@router.get("/notificacoes/{colaborador_id}")
async def get_notificacoes(colaborador_id: str):
    """Buscar notificações do colaborador"""
    if db is None:
        return []
    
    notificacoes = await db.portal_notificacoes.find(
        {"colaborador_id": colaborador_id, "lida": False},
        {"_id": 0}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    return notificacoes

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

@router.get("/familiares/{colaborador_id}")
async def get_familiares(colaborador_id: str):
    """Buscar familiares cadastrados pelo colaborador"""
    if db is None:
        return []
    
    familiares = await db.portal_familiares.find(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    ).to_list(100)
    
    return familiares

@router.post("/familiares")
async def cadastrar_familiar(data: FamiliarRequest):
    """Cadastrar familiar para telemedicina"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    # Verificar se CPF já existe
    existing = await db.portal_familiares.find_one({"cpf": data.cpf})
    if existing:
        raise HTTPException(status_code=400, detail="Este CPF já está cadastrado")
    
    familiar = {
        "id": str(uuid.uuid4()),
        "nome_completo": data.nome_completo,
        "cpf": data.cpf,
        "data_nascimento": data.data_nascimento,
        "parentesco": data.parentesco,
        "email": data.email,
        "telefone": data.telefone,
        "colaborador_id": data.colaborador_id,
        "empresa_id": data.empresa_id,
        "status": "pendente",  # pendente, aprovado, rejeitado
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.portal_familiares.insert_one(familiar)
    
    return {"success": True, "message": "Familiar cadastrado. Aguarde aprovação do RH."}

@router.post("/denuncia")
async def enviar_denuncia(data: DenunciaRequest):
    """Enviar denúncia pelo portal"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    denuncia = {
        "id": str(uuid.uuid4()),
        "tipo": data.tipo,
        "descricao": data.descricao,
        "anonima": data.anonima,
        "colaborador_id": data.colaborador_id if not data.anonima else None,
        "empresa_id": data.empresa_id,
        "status": "nova",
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
    
    # Buscar empresa para obter o nome fantasia
    empresa = await db.empresas.find_one({"tenant_id": empresa_id})
    empresa_nome = empresa.get("nome_fantasia") if empresa else None
    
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
    """Colaborador envia uma sugestão"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    sugestao = {
        "id": str(uuid.uuid4()),
        "empresa_id": data.get("empresa_id"),
        "colaborador_id": data.get("colaborador_id"),
        "colaborador_nome": data.get("colaborador_nome"),
        "titulo": data.get("titulo", "Sugestão"),
        "mensagem": data.get("mensagem"),
        "categoria": data.get("categoria", "geral"),
        "status": "nova",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.portal_sugestoes.insert_one(sugestao)
    
    return {"success": True, "message": "Sugestão enviada com sucesso!"}

