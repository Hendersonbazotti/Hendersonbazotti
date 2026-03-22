"""
Rotas para Cadastro e Gestão de Empresas Parceiras
Sistema unificado para todos os tipos de parceiros
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timezone
import uuid
import secrets
import bcrypt
from motor.motor_asyncio import AsyncIOMotorClient
import os

router = APIRouter(prefix="/parceiros", tags=["Parceiros"])

# Conexão com o banco
MONGO_URL = os.environ.get("MONGO_URL")
DB_NAME = os.environ.get("DB_NAME", "nr1social_db")
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]


class CadastroParceiro(BaseModel):
    razao_social: str
    nome_fantasia: Optional[str] = None
    cnpj: Optional[str] = None
    segmento: str
    cidade: str
    estado: str
    email: EmailStr
    telefone: str
    responsavel_nome: str
    responsavel_cargo: Optional[str] = None
    senha: str
    descricao: Optional[str] = None
    codigo_indicador: Optional[str] = None


@router.post("/cadastro")
async def cadastrar_parceiro(data: CadastroParceiro):
    """
    Cadastra uma nova empresa parceira.
    O cadastro fica pendente até aprovação do admin.
    """
    
    # Verificar se email já existe
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Este email já está cadastrado")
    
    # Verificar CNPJ se fornecido
    if data.cnpj:
        existing_cnpj = await db.empresas_parceiras.find_one({"cnpj": data.cnpj})
        if existing_cnpj:
            raise HTTPException(status_code=400, detail="Este CNPJ já está cadastrado")
    
    # Hash da senha
    password_hash = bcrypt.hashpw(data.senha.encode(), bcrypt.gensalt()).decode()
    
    # Gerar IDs
    parceiro_id = str(uuid.uuid4())
    user_id = str(uuid.uuid4())
    codigo_referencia = secrets.token_urlsafe(8)
    
    # Buscar indicador se houver código
    indicador_id = None
    indicador_nome = None
    if data.codigo_indicador:
        indicador = await db.empresas_parceiras.find_one(
            {"codigo_referencia": data.codigo_indicador},
            {"_id": 0, "id": 1, "razao_social": 1}
        )
        if indicador:
            indicador_id = indicador.get("id")
            indicador_nome = indicador.get("razao_social")
    
    # Criar registro na collection empresas_parceiras
    parceiro = {
        "id": parceiro_id,
        "user_id": user_id,
        "razao_social": data.razao_social,
        "nome_fantasia": data.nome_fantasia or data.razao_social,
        "cnpj": data.cnpj,
        "segmento": data.segmento,
        "cidade": data.cidade,
        "estado": data.estado.upper()[:2] if data.estado else None,
        "email": data.email,
        "telefone": data.telefone,
        "responsavel_nome": data.responsavel_nome,
        "responsavel_cargo": data.responsavel_cargo,
        "descricao": data.descricao,
        "codigo_referencia": codigo_referencia,
        "link_indicacao": f"/parceiros?ref={codigo_referencia}",
        "status": "pendente",  # pendente → aprovado → ativo / rejeitado
        "aprovado": False,
        "indicado_por_id": indicador_id,
        "indicado_por_nome": indicador_nome,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.empresas_parceiras.insert_one(parceiro)
    
    # Criar registro na collection users (para login)
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": password_hash,
        "name": data.razao_social,
        "role": "empresa_parceira",
        "parceiro_id": parceiro_id,
        "ativo": False,  # Só ativa após aprovação
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user)
    
    # Notificar admin sobre novo cadastro
    await db.admin_notificacoes.insert_one({
        "id": str(uuid.uuid4()),
        "tipo": "novo_parceiro",
        "titulo": "Novo Cadastro de Parceiro",
        "mensagem": f"A empresa {data.razao_social} ({data.segmento}) solicitou cadastro como parceira.",
        "dados": {
            "parceiro_id": parceiro_id,
            "email": data.email,
            "segmento": data.segmento
        },
        "lida": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "success": True,
        "message": "Cadastro realizado com sucesso! Aguarde a aprovação.",
        "parceiro_id": parceiro_id
    }


@router.get("/admin/pendentes")
async def listar_parceiros_pendentes():
    """Lista parceiros aguardando aprovação"""
    
    cursor = db.empresas_parceiras.find(
        {"status": "pendente"},
        {"_id": 0}
    ).sort("created_at", -1)
    
    parceiros = await cursor.to_list(length=100)
    
    return {
        "total": len(parceiros),
        "parceiros": parceiros
    }


@router.post("/admin/aprovar/{parceiro_id}")
async def aprovar_parceiro(parceiro_id: str):
    """Admin aprova um parceiro"""
    
    # Atualizar parceiro
    result = await db.empresas_parceiras.update_one(
        {"id": parceiro_id},
        {"$set": {
            "status": "ativo",
            "aprovado": True,
            "aprovado_em": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Parceiro não encontrado")
    
    # Buscar dados do parceiro
    parceiro = await db.empresas_parceiras.find_one(
        {"id": parceiro_id},
        {"_id": 0}
    )
    
    # Ativar usuário
    await db.users.update_one(
        {"parceiro_id": parceiro_id},
        {"$set": {"ativo": True}}
    )
    
    # Notificar parceiro (email mockado)
    print(f"[EMAIL MOCK] Parceiro {parceiro.get('email')} aprovado!")
    
    return {
        "success": True,
        "message": f"Parceiro {parceiro.get('razao_social')} aprovado com sucesso!"
    }


@router.post("/admin/rejeitar/{parceiro_id}")
async def rejeitar_parceiro(parceiro_id: str, motivo: str = "Não informado"):
    """Admin rejeita um parceiro"""
    
    result = await db.empresas_parceiras.update_one(
        {"id": parceiro_id},
        {"$set": {
            "status": "rejeitado",
            "aprovado": False,
            "motivo_rejeicao": motivo,
            "rejeitado_em": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Parceiro não encontrado")
    
    return {
        "success": True,
        "message": "Parceiro rejeitado"
    }


# Lista de segmentos disponíveis
SEGMENTOS_PARCEIROS = [
    {"id": "engenheiro_sst", "nome": "Engenheiros de Segurança do Trabalho"},
    {"id": "empresa_sst", "nome": "Empresas de SST"},
    {"id": "consultoria_rh", "nome": "Consultorias de RH"},
    {"id": "advocacia_trabalhista", "nome": "Escritórios de Advocacia Trabalhista"},
    {"id": "corretora_seguros", "nome": "Corretoras de Seguros Empresariais"},
    {"id": "consultoria_iso", "nome": "Consultorias ISO"},
    {"id": "treinamentos", "nome": "Empresas de Treinamentos Corporativos"},
    {"id": "sindicato_empresarial", "nome": "Sindicatos Empresariais"},
    {"id": "sindicato_comercio", "nome": "Sindicato Comércio"},
    {"id": "sindicato_industria", "nome": "Sindicato Indústria"},
    {"id": "sindicato_transportes", "nome": "Sindicato Transportes"},
    {"id": "associacao_comercial", "nome": "Associações Comerciais"},
    {"id": "cdl", "nome": "CDL - Câmara de Dirigentes Lojistas"},
    {"id": "acic", "nome": "ACIC"},
    {"id": "acit", "nome": "ACIT"},
    {"id": "fenacon", "nome": "FENACON"},
    {"id": "franqueadora", "nome": "Franqueadoras"},
    {"id": "consultoria_esg", "nome": "Consultorias ESG e Governança"},
    {"id": "banco_fintech", "nome": "Bancos, Fintechs e Cooperativas PME"},
    {"id": "representante_b2b", "nome": "Consultores Comerciais / Representantes B2B"},
    {"id": "contabilidade", "nome": "Contabilidade / BPO"},
    {"id": "clinica_ocupacional", "nome": "Clínicas de Medicina Ocupacional"},
    {"id": "clinica_psicologia", "nome": "Clínicas de Psicologia"},
    {"id": "telemedicina", "nome": "Empresas de Telemedicina"},
]


@router.get("/segmentos")
async def listar_segmentos():
    """Lista todos os segmentos disponíveis para parceiros"""
    return {"segmentos": SEGMENTOS_PARCEIROS}
