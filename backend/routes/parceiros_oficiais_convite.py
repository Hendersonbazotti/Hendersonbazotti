"""
Módulo de Parceiros Oficiais por Convite
- Cadastro e autenticação
- Dashboard sem comissão
- Sistema de links rastreáveis
- Pipeline: Enviadas → Pendentes → Interessadas → Ativas
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone
from bson import ObjectId
import hashlib
import secrets
import bcrypt
import re
import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/api/parceiros-oficiais-convite", tags=["Parceiros Oficiais Convite"])

# MongoDB connection
client = MongoClient(os.environ.get("MONGO_URL"))
db = client[os.environ.get("DB_NAME", "nr1_social")]

# Pydantic Models
class CadastroParceiroOficial(BaseModel):
    nome: str
    email: EmailStr
    telefone: str
    cidade: str
    data_nascimento: str
    senha: str

class LoginParceiroOficial(BaseModel):
    email: EmailStr
    senha: str

class EnviarConviteRequest(BaseModel):
    nome_destinatario: str
    email_destinatario: Optional[str] = None
    telefone_destinatario: Optional[str] = None
    metodo: str  # 'email' ou 'whatsapp'

class AtualizarStatusConvite(BaseModel):
    status: str  # 'pendente', 'interessado', 'ativo'
    observacao: Optional[str] = None

# Helpers
def gerar_codigo_parceiro(nome: str) -> str:
    """Gera código único baseado no nome"""
    nome_limpo = re.sub(r'[^a-zA-Z]', '', nome.lower())[:8]
    sufixo = secrets.token_hex(3).upper()
    return f"{nome_limpo}-{sufixo}"

def hash_senha(senha: str) -> str:
    return bcrypt.hashpw(senha.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verificar_senha(senha: str, hash_stored: str) -> bool:
    return bcrypt.checkpw(senha.encode('utf-8'), hash_stored.encode('utf-8'))

# ==================== ENDPOINTS PÚBLICOS ====================

@router.post("/cadastro")
def cadastrar_parceiro_oficial(request: Request, dados: CadastroParceiroOficial):
    """Cadastro público de Parceiro Oficial por Convite"""
    
    # Verificar se email já existe
    existente = db.parceiros_oficiais_convite.find_one({"email": dados.email.lower()})
    if existente:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    # Gerar código único
    codigo = gerar_codigo_parceiro(dados.nome)
    while db.parceiros_oficiais_convite.find_one({"codigo": codigo}):
        codigo = gerar_codigo_parceiro(dados.nome)
    
    # Criar parceiro
    parceiro = {
        "nome": dados.nome,
        "email": dados.email.lower(),
        "telefone": dados.telefone,
        "cidade": dados.cidade,
        "data_nascimento": dados.data_nascimento,
        "senha_hash": hash_senha(dados.senha),
        "codigo": codigo,
        "status": "pendente",  # pendente, aprovado, rejeitado
        "ativo": False,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
        "aprovado_em": None,
        "aprovado_por": None,
        "convites_enviados": [],
        "stats": {
            "total_enviados": 0,
            "total_pendentes": 0,
            "total_interessados": 0,
            "total_ativos": 0
        }
    }
    
    result = db.parceiros_oficiais_convite.insert_one(parceiro)
    
    return {
        "success": True,
        "message": "Cadastro realizado com sucesso! Aguarde aprovação do administrador.",
        "id": str(result.inserted_id)
    }

@router.post("/login")
def login_parceiro_oficial(request: Request, dados: LoginParceiroOficial):
    """Login do Parceiro Oficial"""
    
    parceiro = db.parceiros_oficiais_convite.find_one({"email": dados.email.lower()})
    
    if not parceiro:
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    
    if not verificar_senha(dados.senha, parceiro["senha_hash"]):
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    
    if parceiro["status"] != "aprovado":
        raise HTTPException(status_code=403, detail="Cadastro ainda não aprovado. Aguarde a aprovação do administrador.")
    
    if not parceiro.get("ativo", False):
        raise HTTPException(status_code=403, detail="Sua conta está desativada. Entre em contato com o suporte.")
    
    # Atualizar último login
    db.parceiros_oficiais_convite.update_one(
        {"_id": parceiro["_id"]},
        {"$set": {"ultimo_login": datetime.now(timezone.utc)}}
    )
    
    return {
        "success": True,
        "parceiro": {
            "id": str(parceiro["_id"]),
            "nome": parceiro["nome"],
            "email": parceiro["email"],
            "codigo": parceiro["codigo"],
            "cidade": parceiro["cidade"]
        },
        "token": f"poc_{str(parceiro['_id'])}"  # Token simplificado
    }

# ==================== ENDPOINTS DO DASHBOARD ====================

@router.get("/dashboard/{parceiro_id}")
def get_dashboard_parceiro_oficial(request: Request, parceiro_id: str):
    """Retorna dados do dashboard do parceiro oficial"""
    
    try:
        parceiro = db.parceiros_oficiais_convite.find_one({"_id": ObjectId(parceiro_id)})
    except:
        raise HTTPException(status_code=400, detail="ID inválido")
    
    if not parceiro:
        raise HTTPException(status_code=404, detail="Parceiro não encontrado")
    
    # Buscar convites enviados
    convites = parceiro.get("convites_enviados", [])
    
    # Calcular estatísticas
    stats = {
        "total_enviados": len(convites),
        "total_pendentes": len([c for c in convites if c.get("status") == "pendente"]),
        "total_interessados": len([c for c in convites if c.get("status") == "interessado"]),
        "total_ativos": len([c for c in convites if c.get("status") == "ativo"])
    }
    
    # Atualizar stats no banco
    db.parceiros_oficiais_convite.update_one(
        {"_id": parceiro["_id"]},
        {"$set": {"stats": stats}}
    )
    
    return {
        "parceiro": {
            "id": str(parceiro["_id"]),
            "nome": parceiro["nome"],
            "email": parceiro["email"],
            "telefone": parceiro["telefone"],
            "cidade": parceiro["cidade"],
            "codigo": parceiro["codigo"],
            "created_at": parceiro.get("created_at")
        },
        "stats": stats,
        "convites": convites[-50:],  # Últimos 50 convites
        "link_convite": f"https://social-platform-65.preview.emergentagent.com/convite/{parceiro['codigo']}",
        "mensagem_whatsapp": f'🚀 *NR-1 SOCIAL - Parceiros Oficiais*\n\n"Você já tem acesso ao cliente. Nós colocamos uma nova receita recorrente na sua mão."\n\n📹 Assista ao vídeo de apresentação e conheça a oportunidade!\n\n🔗 Acesse: https://social-platform-65.preview.emergentagent.com/convite/{parceiro["codigo"]}\n\nConvite de: {parceiro["nome"]}',
        "mensagem_email": {
            "assunto": "NR-1 SOCIAL - Oportunidade de Parceria Oficial",
            "corpo": f"""Olá!

Você já tem acesso ao cliente. Nós colocamos uma nova receita recorrente na sua mão.

Conheça a NR-1 SOCIAL, a plataforma completa de compliance e gestão de riscos psicossociais.

Assista ao vídeo de apresentação e descubra como se tornar um Parceiro Oficial:
https://social-platform-65.preview.emergentagent.com/convite/{parceiro["codigo"]}

Este convite foi enviado por: {parceiro["nome"]}

Atenciosamente,
Equipe NR-1 SOCIAL
"""
        }
    }

@router.post("/dashboard/{parceiro_id}/enviar-convite")
def enviar_convite(request: Request, parceiro_id: str, dados: EnviarConviteRequest):
    """Registra um convite enviado pelo parceiro"""
    
    try:
        parceiro = db.parceiros_oficiais_convite.find_one({"_id": ObjectId(parceiro_id)})
    except:
        raise HTTPException(status_code=400, detail="ID inválido")
    
    if not parceiro:
        raise HTTPException(status_code=404, detail="Parceiro não encontrado")
    
    # Criar registro do convite
    convite = {
        "id": secrets.token_hex(8),
        "nome_destinatario": dados.nome_destinatario,
        "email_destinatario": dados.email_destinatario,
        "telefone_destinatario": dados.telefone_destinatario,
        "metodo": dados.metodo,
        "status": "enviado",
        "enviado_em": datetime.now(timezone.utc).isoformat(),
        "visualizado_em": None,
        "interessado_em": None,
        "ativo_em": None,
        "historico": [
            {
                "status": "enviado",
                "data": datetime.now(timezone.utc).isoformat(),
                "observacao": f"Convite enviado via {dados.metodo}"
            }
        ]
    }
    
    # Adicionar ao array de convites
    db.parceiros_oficiais_convite.update_one(
        {"_id": parceiro["_id"]},
        {
            "$push": {"convites_enviados": convite},
            "$inc": {"stats.total_enviados": 1}
        }
    )
    
    return {
        "success": True,
        "message": "Convite registrado com sucesso!",
        "convite_id": convite["id"]
    }

@router.put("/dashboard/{parceiro_id}/convite/{convite_id}/status")
def atualizar_status_convite(
    request: Request, 
    parceiro_id: str, 
    convite_id: str, 
    dados: AtualizarStatusConvite
):
    """Atualiza o status de um convite"""
    
    try:
        parceiro = db.parceiros_oficiais_convite.find_one({"_id": ObjectId(parceiro_id)})
    except:
        raise HTTPException(status_code=400, detail="ID inválido")
    
    if not parceiro:
        raise HTTPException(status_code=404, detail="Parceiro não encontrado")
    
    # Encontrar o convite
    convites = parceiro.get("convites_enviados", [])
    convite_idx = None
    for i, c in enumerate(convites):
        if c.get("id") == convite_id:
            convite_idx = i
            break
    
    if convite_idx is None:
        raise HTTPException(status_code=404, detail="Convite não encontrado")
    
    # Atualizar status
    agora = datetime.now(timezone.utc).isoformat()
    
    update_fields = {
        f"convites_enviados.{convite_idx}.status": dados.status
    }
    
    if dados.status == "pendente":
        update_fields[f"convites_enviados.{convite_idx}.visualizado_em"] = agora
    elif dados.status == "interessado":
        update_fields[f"convites_enviados.{convite_idx}.interessado_em"] = agora
    elif dados.status == "ativo":
        update_fields[f"convites_enviados.{convite_idx}.ativo_em"] = agora
    
    # Adicionar ao histórico
    historico_entry = {
        "status": dados.status,
        "data": agora,
        "observacao": dados.observacao or f"Status alterado para {dados.status}"
    }
    
    db.parceiros_oficiais_convite.update_one(
        {"_id": parceiro["_id"]},
        {
            "$set": update_fields,
            "$push": {f"convites_enviados.{convite_idx}.historico": historico_entry}
        }
    )
    
    return {"success": True, "message": "Status atualizado com sucesso"}

# ==================== ENDPOINT DE RASTREAMENTO ====================

@router.get("/rastrear/{codigo}")
def rastrear_acesso_convite(request: Request, codigo: str):
    """Registra acesso ao link de convite e retorna dados do parceiro"""
    
    parceiro = db.parceiros_oficiais_convite.find_one({"codigo": codigo})
    
    if not parceiro:
        return {"success": False, "parceiro": None}
    
    # Registrar acesso
    db.parceiros_oficiais_convite.update_one(
        {"_id": parceiro["_id"]},
        {
            "$inc": {"acessos_link": 1},
            "$set": {"ultimo_acesso_link": datetime.now(timezone.utc)}
        }
    )
    
    return {
        "success": True,
        "parceiro": {
            "nome": parceiro["nome"],
            "codigo": parceiro["codigo"]
        }
    }

# ==================== ENDPOINTS DO ADMIN ====================

@router.get("/admin/list")
def listar_parceiros_oficiais_admin(request: Request, status: Optional[str] = None):
    """Lista todos os parceiros oficiais para o admin"""
    
    filtro = {}
    if status:
        filtro["status"] = status
    
    parceiros_cursor = db.parceiros_oficiais_convite.find(filtro).sort("created_at", -1).limit(200)
    parceiros = list(parceiros_cursor)
    
    result = []
    for p in parceiros:
        result.append({
            "id": str(p["_id"]),
            "nome": p["nome"],
            "email": p["email"],
            "telefone": p["telefone"],
            "cidade": p["cidade"],
            "data_nascimento": p.get("data_nascimento"),
            "codigo": p.get("codigo"),
            "status": p["status"],
            "ativo": p.get("ativo", False),
            "created_at": p.get("created_at"),
            "aprovado_em": p.get("aprovado_em"),
            "stats": p.get("stats", {})
        })
    
    # Estatísticas gerais
    total = db.parceiros_oficiais_convite.count_documents({})
    pendentes = db.parceiros_oficiais_convite.count_documents({"status": "pendente"})
    aprovados = db.parceiros_oficiais_convite.count_documents({"status": "aprovado"})
    rejeitados = db.parceiros_oficiais_convite.count_documents({"status": "rejeitado"})
    
    return {
        "parceiros": result,
        "stats": {
            "total": total,
            "pendentes": pendentes,
            "aprovados": aprovados,
            "rejeitados": rejeitados
        }
    }

@router.put("/admin/{parceiro_id}/aprovar")
def aprovar_parceiro_oficial(request: Request, parceiro_id: str, aprovar: bool = True):
    """Aprova ou rejeita um parceiro oficial"""
    
    try:
        parceiro = db.parceiros_oficiais_convite.find_one({"_id": ObjectId(parceiro_id)})
    except:
        raise HTTPException(status_code=400, detail="ID inválido")
    
    if not parceiro:
        raise HTTPException(status_code=404, detail="Parceiro não encontrado")
    
    novo_status = "aprovado" if aprovar else "rejeitado"
    
    db.parceiros_oficiais_convite.update_one(
        {"_id": parceiro["_id"]},
        {
            "$set": {
                "status": novo_status,
                "ativo": aprovar,
                "aprovado_em": datetime.now(timezone.utc) if aprovar else None,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )
    
    # TODO: Enviar email de notificação
    
    return {
        "success": True,
        "message": f"Parceiro {'aprovado' if aprovar else 'rejeitado'} com sucesso!"
    }

@router.put("/admin/{parceiro_id}/toggle-ativo")
def toggle_ativo_parceiro_oficial(request: Request, parceiro_id: str):
    """Ativa ou desativa um parceiro oficial"""
    
    try:
        parceiro = db.parceiros_oficiais_convite.find_one({"_id": ObjectId(parceiro_id)})
    except:
        raise HTTPException(status_code=400, detail="ID inválido")
    
    if not parceiro:
        raise HTTPException(status_code=404, detail="Parceiro não encontrado")
    
    novo_status = not parceiro.get("ativo", False)
    
    db.parceiros_oficiais_convite.update_one(
        {"_id": parceiro["_id"]},
        {"$set": {"ativo": novo_status, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {
        "success": True,
        "ativo": novo_status,
        "message": f"Parceiro {'ativado' if novo_status else 'desativado'} com sucesso!"
    }
