"""
Módulo de Resumo Geral para o Admin
Retorna todas empresas, parceiros e credenciais em uma única visão
"""

from fastapi import APIRouter, HTTPException
from typing import Optional, List
from datetime import datetime, timezone
from bson import ObjectId
import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/api/admin", tags=["Admin Resumo"])

# MongoDB connection
client = MongoClient(os.environ.get("MONGO_URL"))
db = client[os.environ.get("DB_NAME", "nr1_social")]


@router.get("/resumo-geral")
def get_resumo_geral():
    """Retorna resumo completo de todas empresas, parceiros e credenciais"""
    
    # ==================== EMPRESAS CLIENTES ====================
    empresas_clientes = []
    empresas_cursor = db.empresas.find({}).sort("created_at", -1)
    
    for emp in empresas_cursor:
        empresa_id = str(emp["_id"])
        
        # Buscar usuários da empresa
        usuarios = []
        users_cursor = db.users.find({"empresa_id": empresa_id})
        for u in users_cursor:
            usuarios.append({
                "email": u.get("email"),
                "cargo": u.get("cargo") or u.get("role", "Usuário"),
                "nome": u.get("nome") or u.get("name"),
                "senha": u.get("senha_texto") or u.get("password_text")  # Senha em texto para exibição
            })
        
        # Buscar quem indicou
        indicado_por = None
        if emp.get("parceiro_codigo") or emp.get("representante_codigo"):
            codigo = emp.get("parceiro_codigo") or emp.get("representante_codigo")
            # Tentar encontrar na empresa parceira
            parceira = db.empresas_parceiras.find_one({"codigo": codigo})
            if parceira:
                indicado_por = parceira.get("nome_fantasia") or parceira.get("razao_social")
            else:
                # Tentar encontrar no representante
                rep = db.representantes.find_one({"codigo": codigo})
                if rep:
                    indicado_por = rep.get("nome")
        
        # Contar colaboradores
        total_colaboradores = db.colaboradores.count_documents({"empresa_id": empresa_id})
        
        empresas_clientes.append({
            "id": empresa_id,
            "nome": emp.get("nome_fantasia") or emp.get("razao_social") or emp.get("nome"),
            "cnpj": emp.get("cnpj"),
            "status": emp.get("status", "ativo"),
            "total_colaboradores": total_colaboradores,
            "indicado_por": indicado_por,
            "usuarios": usuarios,
            "created_at": emp.get("created_at")
        })
    
    # ==================== EMPRESAS PARCEIRAS ====================
    empresas_parceiras = []
    parceiras_cursor = db.empresas_parceiras.find({}).sort("created_at", -1)
    
    for parc in parceiras_cursor:
        parceira_id = str(parc["_id"])
        codigo = parc.get("codigo")
        
        # Buscar empresas indicadas por esta parceira
        empresas_indicadas = []
        if codigo:
            indicadas_cursor = db.empresas.find({"parceiro_codigo": codigo})
            for ind in indicadas_cursor:
                empresas_indicadas.append({
                    "nome": ind.get("nome_fantasia") or ind.get("razao_social") or ind.get("nome"),
                    "status": ind.get("status", "ativo")
                })
        
        empresas_parceiras.append({
            "id": parceira_id,
            "nome": parc.get("nome_fantasia") or parc.get("razao_social"),
            "cnpj": parc.get("cnpj"),
            "segmento": parc.get("segmento"),
            "status": parc.get("status", "pendente"),
            "codigo": codigo,
            "empresas_indicadas": empresas_indicadas,
            "usuarios": [{
                "email": parc.get("email"),
                "cargo": "Responsável",
                "senha": parc.get("senha_texto") or parc.get("password_text")
            }],
            "created_at": parc.get("created_at")
        })
    
    # ==================== REPRESENTANTES ====================
    representantes = []
    reps_cursor = db.representantes.find({}).sort("created_at", -1)
    
    for rep in reps_cursor:
        rep_id = str(rep["_id"])
        codigo = rep.get("codigo")
        
        # Buscar empresas indicadas por este representante
        empresas_indicadas = []
        if codigo:
            indicadas_cursor = db.empresas.find({"representante_codigo": codigo})
            for ind in indicadas_cursor:
                empresas_indicadas.append({
                    "nome": ind.get("nome_fantasia") or ind.get("razao_social") or ind.get("nome"),
                    "status": ind.get("status", "ativo")
                })
        
        representantes.append({
            "id": rep_id,
            "nome": rep.get("nome"),
            "email": rep.get("email"),
            "telefone": rep.get("telefone"),
            "status": rep.get("status", "pendente"),
            "codigo": codigo,
            "empresas_indicadas": empresas_indicadas,
            "senha": rep.get("senha_texto") or rep.get("password_text"),
            "created_at": rep.get("created_at")
        })
    
    # ==================== PARCEIROS OFICIAIS POR CONVITE ====================
    parceiros_oficiais = []
    po_cursor = db.parceiros_oficiais_convite.find({}).sort("created_at", -1)
    
    for po in po_cursor:
        parceiros_oficiais.append({
            "id": str(po["_id"]),
            "nome": po.get("nome"),
            "email": po.get("email"),
            "telefone": po.get("telefone"),
            "cidade": po.get("cidade"),
            "codigo": po.get("codigo"),
            "status": po.get("status", "pendente"),
            "stats": po.get("stats", {}),
            "senha": po.get("senha_texto") or po.get("password_text"),
            "created_at": po.get("created_at")
        })
    
    # ==================== ESTATÍSTICAS ====================
    stats = {
        "total_empresas": len(empresas_clientes),
        "total_parceiras": len(empresas_parceiras),
        "total_representantes": len(representantes),
        "total_parceiros_oficiais": len(parceiros_oficiais),
        "empresas_ativas": len([e for e in empresas_clientes if e.get("status") in ["ativo", "ativa"]]),
        "parceiras_aprovadas": len([p for p in empresas_parceiras if p.get("status") == "aprovado"]),
    }
    
    return {
        "empresas_clientes": empresas_clientes,
        "empresas_parceiras": empresas_parceiras,
        "representantes": representantes,
        "parceiros_oficiais": parceiros_oficiais,
        "stats": stats
    }


@router.get("/senhas-empresas-ativas")
def get_senhas_empresas_ativas():
    """Retorna senhas de todas as empresas ativas e credenciais piloto"""
    
    empresas = []
    
    # Buscar empresas ativas
    empresas_cursor = db.empresas.find({"status": {"$in": ["ativo", "ativa"]}}).sort("nome_fantasia", 1)
    
    for emp in empresas_cursor:
        empresa_id = emp.get("id") or str(emp["_id"])
        
        # Buscar usuários da empresa por empresa_id (string ID)
        usuarios = []
        users_cursor = db.users.find({"empresa_id": empresa_id})
        for u in users_cursor:
            usuarios.append({
                "email": u.get("email"),
                "cargo": u.get("cargo") or u.get("role", "Usuário"),
                "nome": u.get("nome") or u.get("name"),
                "senha": u.get("senha_texto") or u.get("password_text") or "Piloto@2026"
            })
        
        # Also try by ObjectId string
        if not usuarios:
            obj_id = str(emp["_id"])
            users_cursor2 = db.users.find({"empresa_id": obj_id})
            for u in users_cursor2:
                usuarios.append({
                    "email": u.get("email"),
                    "cargo": u.get("cargo") or u.get("role", "Usuário"),
                    "nome": u.get("nome") or u.get("name"),
                    "senha": u.get("senha_texto") or u.get("password_text") or "Piloto@2026"
                })
        
        if usuarios:
            empresas.append({
                "id": empresa_id,
                "nome": emp.get("nome_fantasia") or emp.get("razao_social") or emp.get("nome"),
                "cnpj": emp.get("cnpj"),
                "status": emp.get("status"),
                "total_colaboradores": db.colaboradores.count_documents({"empresa_id": empresa_id}),
                "segmento": emp.get("segmento"),
                "usuarios": usuarios
            })
    
    # Credenciais piloto da plataforma
    ROLE_LABELS = {
        "admin": "Admin Plataforma",
        "advogado": "Advogado",
        "empresa_parceira": "Empresa Parceira",
        "ouvidoria": "Ouvidoria",
        "representante": "Representante",
        "contabilidade": "Contabilidade",
    }
    
    piloto_usuarios = []
    for role, label in ROLE_LABELS.items():
        user = db.users.find_one({"role": role, "email": {"$regex": "@nr1.social$"}}, {"_id": 0})
        if user:
            piloto_usuarios.append({
                "email": user.get("email"),
                "cargo": label,
                "nome": user.get("nome") or user.get("name"),
                "senha": user.get("senha_texto") or user.get("password_text") or "Piloto@2026"
            })
    
    # Portal do Colaborador
    portal_colab = db.portal_colaboradores.find_one({"email": "colaborador@lar.ind.br"}, {"_id": 0})
    if portal_colab:
        piloto_usuarios.append({
            "email": portal_colab.get("email"),
            "cargo": "Portal Colaborador",
            "nome": portal_colab.get("nome_completo") or portal_colab.get("nome"),
            "senha": "Piloto@2026"
        })
    
    return {"empresas": empresas, "piloto": piloto_usuarios}
