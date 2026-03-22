"""
Router de Cadastro Público - Endpoints públicos para cadastro de empresas
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime, timezone
import uuid
import bcrypt

router = APIRouter(tags=["Cadastro Público"])
security = HTTPBearer()

# Dependencies container
class Dependencies:
    db = None
    hash_password = None

deps = Dependencies()

def set_dependencies(database, hash_password_func):
    """Set database and utility dependencies"""
    deps.db = database
    deps.hash_password = hash_password_func

def hash_password_local(password: str) -> str:
    """Local hash password function as fallback"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

# Models
class CadastroEmpresaPublico(BaseModel):
    company_name: str
    cnpj: str
    city: str
    state: str
    employees_count: str
    finance_email: Optional[str] = None
    responsible_name: str
    responsible_email: EmailStr
    responsible_phone: Optional[str] = None
    password: str
    rep_id: Optional[str] = None
    cont_id: Optional[str] = None
    advogado_ref: Optional[str] = None  # Código de indicação do advogado
    parceiro_ref: Optional[str] = None  # Código de indicação do parceiro
    parceiro_id: Optional[str] = None   # ID do parceiro (se resolvido)

class ContactForm(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    company: Optional[str] = None
    message: str
    source: Optional[str] = None


# ============ ENDPOINTS ============

@router.get("/origem-info")
async def get_origem_info(
    rep_id: Optional[str] = None, 
    cont_id: Optional[str] = None,
    rep_ref: Optional[str] = None,
    cont_ref: Optional[str] = None,
    advogado_ref: Optional[str] = None,
    parceiro_ref: Optional[str] = None
):
    """Busca informações de origem (representante e/ou contabilidade e/ou parceiro) para exibir no cadastro.
    Suporta tanto IDs diretos quanto ref_codes curtos."""
    result = {"rep": None, "cont": None, "advogado": None, "parceiro": None}
    
    # Resolver código de indicação do parceiro
    if parceiro_ref:
        # Primeiro tenta buscar na coleção de indicações (indicação específica)
        indicacao = await deps.db.parceiro_indicacoes.find_one({"code": parceiro_ref}, {"_id": 0})
        if indicacao:
            parceiro = await deps.db.empresas_parceiras.find_one(
                {"id": indicacao.get("parceiro_id")},
                {"_id": 0, "nome_empresa": 1, "id": 1}
            )
            if parceiro:
                result["parceiro"] = {
                    "id": parceiro["id"],
                    "name": parceiro["nome_empresa"],
                    "indicacao_id": indicacao.get("id"),
                    "codigo": parceiro_ref
                }
        else:
            # Se não for uma indicação, tenta buscar pelo referral_code do parceiro
            parceiro = await deps.db.empresas_parceiras.find_one(
                {"referral_code": parceiro_ref, "status": "aprovado"},
                {"_id": 0, "nome_empresa": 1, "id": 1}
            )
            if parceiro:
                result["parceiro"] = {
                    "id": parceiro["id"],
                    "name": parceiro["nome_empresa"],
                    "codigo": parceiro_ref
                }
    
    # Resolver código de indicação do advogado
    if advogado_ref:
        referral = await deps.db.advogado_referrals.find_one({"codigo": advogado_ref}, {"_id": 0})
        if referral:
            advogado = await deps.db.users.find_one(
                {"id": referral.get("advogado_id")}, 
                {"_id": 0, "name": 1, "id": 1, "email": 1}
            )
            if advogado:
                result["advogado"] = {
                    "id": advogado["id"], 
                    "name": advogado["name"],
                    "codigo": advogado_ref
                }
    
    # Resolver ref_code para contabilidade
    if cont_ref and not cont_id:
        cont = await deps.db.contabilidades.find_one({"ref_code": cont_ref}, {"_id": 0, "name": 1, "id": 1})
        if not cont:
            cont = await deps.db.contabilidades.find_one(
                {"id": {"$regex": f"^{cont_ref}"}}, 
                {"_id": 0, "name": 1, "id": 1}
            )
        if cont:
            result["cont"] = {"id": cont["id"], "name": cont["name"]}
    
    # Resolver ref_code para representante
    if rep_ref and not rep_id:
        rep = await deps.db.representantes.find_one({"ref_code": rep_ref}, {"_id": 0, "name": 1, "id": 1})
        if not rep:
            rep = await deps.db.representantes.find_one(
                {"id": {"$regex": f"^{rep_ref}"}}, 
                {"_id": 0, "name": 1, "id": 1}
            )
        if rep:
            result["rep"] = {"id": rep["id"], "name": rep["name"]}
    
    # Buscar por IDs diretos
    if rep_id and not result["rep"]:
        rep = await deps.db.users.find_one({"id": rep_id, "role": "representante"}, {"_id": 0, "name": 1, "id": 1})
        if rep:
            result["rep"] = {"id": rep["id"], "name": rep["name"]}
    
    if cont_id and not result["cont"]:
        cont = await deps.db.contabilidades.find_one({"id": cont_id}, {"_id": 0, "name": 1, "id": 1})
        if cont:
            result["cont"] = {"id": cont["id"], "name": cont["name"]}
        else:
            cont_user = await deps.db.users.find_one({"id": cont_id, "role": "contabilidade"}, {"_id": 0, "name": 1, "id": 1})
            if cont_user:
                result["cont"] = {"id": cont_user["id"], "name": cont_user["name"]}
    
    return result

@router.post("/empresas/cadastro-publico")
async def cadastro_empresa_publico(dados: CadastroEmpresaPublico):
    """Endpoint público para cadastro de empresas com rastreio de origem"""
    from shared.helpers import validate_unique_registration
    
    # Verificar unicidade de email e CNPJ em todo o sistema
    validation = await validate_unique_registration(
        deps.db,
        email=dados.responsible_email,
        cnpj=dados.cnpj
    )
    
    if not validation["valid"]:
        raise HTTPException(
            status_code=409,
            detail=validation["error_message"]
        )
    
    # Validar origem (rep_id e cont_id)
    valid_rep_id = None
    valid_cont_id = None
    valid_advogado_id = None
    
    if dados.rep_id:
        rep = await deps.db.users.find_one({"id": dados.rep_id, "role": "representante"})
        if rep:
            valid_rep_id = dados.rep_id
    
    if dados.cont_id:
        cont = await deps.db.contabilidades.find_one({"id": dados.cont_id})
        if cont:
            valid_cont_id = dados.cont_id
        else:
            cont_user = await deps.db.users.find_one({"id": dados.cont_id, "role": "contabilidade"})
            if cont_user:
                valid_cont_id = dados.cont_id
    
    # Validar indicação de advogado
    if dados.advogado_ref:
        referral = await deps.db.advogado_referrals.find_one({"codigo": dados.advogado_ref}, {"_id": 0})
        if referral:
            valid_advogado_id = referral.get("advogado_id")
    
    # Validar indicação de parceiro
    valid_parceiro_id = None
    indicacao_id = None
    
    if dados.parceiro_id:
        parceiro = await deps.db.empresas_parceiras.find_one({"id": dados.parceiro_id, "status": "aprovado"})
        if parceiro:
            valid_parceiro_id = dados.parceiro_id
    elif dados.parceiro_ref:
        # Primeiro tenta buscar como código de indicação específica
        indicacao = await deps.db.parceiro_indicacoes.find_one({"code": dados.parceiro_ref}, {"_id": 0})
        if indicacao:
            parceiro = await deps.db.empresas_parceiras.find_one({"id": indicacao.get("parceiro_id"), "status": "aprovado"})
            if parceiro:
                valid_parceiro_id = parceiro["id"]
                indicacao_id = indicacao.get("id")
        else:
            # Tenta buscar pelo referral_code do parceiro
            parceiro = await deps.db.empresas_parceiras.find_one({"referral_code": dados.parceiro_ref, "status": "aprovado"})
            if parceiro:
                valid_parceiro_id = parceiro["id"]
    
    # Determinar faixa de funcionários e plano
    employees_num = int(dados.employees_count.split("-")[0].replace("+", "").strip())
    
    if employees_num <= 10:
        plano_info = {"name": "Microempresa", "base_price": 99.00}
    elif employees_num <= 50:
        plano_info = {"name": "Pequena", "base_price": 199.00}
    elif employees_num <= 200:
        plano_info = {"name": "Média", "base_price": 399.00}
    else:
        plano_info = {"name": "Grande", "base_price": 799.00}
    
    # Criar empresa
    empresa_id = str(uuid.uuid4())
    hash_func = deps.hash_password if deps.hash_password else hash_password_local
    
    empresa_doc = {
        "id": empresa_id,
        "name": dados.company_name,
        "cnpj": dados.cnpj,
        "city": dados.city,
        "state": dados.state,
        "employees_count": dados.employees_count,
        "finance_email": dados.finance_email,
        "plano": plano_info["name"],
        "base_price": plano_info["base_price"],
        "status": "ativo",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "origem": {
            "rep_id": valid_rep_id,
            "cont_id": valid_cont_id,
            "advogado_id": valid_advogado_id,
            "advogado_ref": dados.advogado_ref if valid_advogado_id else None,
            "parceiro_id": valid_parceiro_id,
            "parceiro_ref": dados.parceiro_ref if valid_parceiro_id else None,
            "indicacao_id": indicacao_id
        },
        "setup_completed": False,
        "setores": [],
        "turnos": [],
        "cargos": [],
        # Trial flags para empresas indicadas por parceiros
        "trial_ativo": True if valid_parceiro_id else False,
        "indicada_por_parceiro": True if valid_parceiro_id else False,
        "parceiro_id": valid_parceiro_id,
        "trial_start_date": datetime.now(timezone.utc).isoformat() if valid_parceiro_id else None
    }
    await deps.db.empresas.insert_one(empresa_doc)
    
    # Criar usuário admin da empresa
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": dados.responsible_email.lower(),
        "name": dados.responsible_name,
        "phone": dados.responsible_phone,
        "password_hash": hash_func(dados.password),
        "role": "empresa",
        "empresa_id": empresa_id,
        "is_active": True,
        "is_primary_contact": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await deps.db.users.insert_one(user_doc)
    
    # Registrar log de cadastro
    await deps.db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": empresa_id,
        "action": "empresa_cadastro_publico",
        "details": f"Empresa {dados.company_name} cadastrada via formulário público",
        "user_id": user_id,
        "user_email": dados.responsible_email,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "metadata": {
            "origem_rep": valid_rep_id,
            "origem_cont": valid_cont_id,
            "origem_advogado": valid_advogado_id,
            "origem_parceiro": valid_parceiro_id,
            "plano": plano_info["name"]
        }
    })
    
    # Se veio de indicação de advogado, criar notificação para admin e atualizar contagem
    if valid_advogado_id:
        # Incrementar contagem de indicações do advogado
        await deps.db.advogado_referrals.update_one(
            {"advogado_id": valid_advogado_id},
            {"$inc": {"empresas_indicadas": 1}}
        )
        
        # Buscar nome do advogado
        advogado = await deps.db.users.find_one({"id": valid_advogado_id}, {"_id": 0, "name": 1})
        advogado_nome = advogado.get("name") if advogado else "Advogado"
        
        # Criar notificação para o admin
        await deps.db.admin_notifications.insert_one({
            "id": str(uuid.uuid4()),
            "type": "lawyer_referral",
            "title": "Nova Empresa via Indicação de Advogado",
            "message": f"A empresa {dados.company_name} foi cadastrada via indicação do advogado {advogado_nome}",
            "data": {
                "empresa_id": empresa_id,
                "advogado_id": valid_advogado_id,
                "advogado_ref": dados.advogado_ref
            },
            "read": False,
            "priority": "high",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # Se veio de indicação de parceiro, atualizar indicação e contadores
    if valid_parceiro_id:
        # Atualizar indicação específica se existir
        if indicacao_id:
            await deps.db.parceiro_indicacoes.update_one(
                {"id": indicacao_id},
                {"$set": {
                    "status": "cadastrado",
                    "empresa_cadastrada_id": empresa_id,
                    "cadastrado_em": datetime.now(timezone.utc).isoformat()
                }}
            )
        
        # Incrementar contagem de convertidos do parceiro
        await deps.db.empresas_parceiras.update_one(
            {"id": valid_parceiro_id},
            {"$inc": {"total_convertidos": 1}}
        )
        
        # Atualizar a empresa com o ID do parceiro indicador
        await deps.db.empresas.update_one(
            {"id": empresa_id},
            {"$set": {"parceiro_indicador_id": valid_parceiro_id}}
        )
        
        # Buscar nome do parceiro
        parceiro = await deps.db.empresas_parceiras.find_one({"id": valid_parceiro_id}, {"_id": 0, "nome_empresa": 1})
        parceiro_nome = parceiro.get("nome_empresa") if parceiro else "Parceiro"
        
        # Criar notificação para o admin
        await deps.db.admin_notifications.insert_one({
            "id": str(uuid.uuid4()),
            "type": "parceiro_referral",
            "title": "Nova Empresa via Indicação de Parceiro",
            "message": f"A empresa {dados.company_name} foi cadastrada via indicação do parceiro {parceiro_nome}",
            "data": {
                "empresa_id": empresa_id,
                "parceiro_id": valid_parceiro_id,
                "indicacao_id": indicacao_id
            },
            "read": False,
            "priority": "high",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    return {
        "message": "Empresa cadastrada com sucesso",
        "empresa_id": empresa_id,
        "user_id": user_id,
        "plano": plano_info['name'],
        "trial_days": 7 if valid_parceiro_id else 0,
        "origem": {
            "rep_id": valid_rep_id,
            "cont_id": valid_cont_id,
            "advogado_id": valid_advogado_id,
            "parceiro_id": valid_parceiro_id
        }
    }

@router.post("/contact")
async def submit_contact(form: ContactForm):
    contact_dict = form.model_dump()
    contact_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    contact_dict["id"] = str(uuid.uuid4())
    await deps.db.contacts.insert_one(contact_dict)
    return {"message": "Contact form submitted successfully"}
