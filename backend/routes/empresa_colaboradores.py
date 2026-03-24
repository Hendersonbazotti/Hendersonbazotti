"""
Router de Gestão de Empresas e Colaboradores
Gerencia usuários, colaboradores, familiares e importações
"""

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import bcrypt
import jwt
import io
import csv

router = APIRouter(tags=["Empresa e Colaboradores"])
security = HTTPBearer()

# Dependencies
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"


def set_dependencies(database, jwt_secret):
    """Injeta dependências do módulo"""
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

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    role: str = "empresa"
    department_id: Optional[str] = None


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    department_id: Optional[str] = None
    is_active: Optional[bool] = None


class ColaboradorCreate(BaseModel):
    nome: str
    cpf: Optional[str] = None
    email: Optional[EmailStr] = None
    telefone: Optional[str] = None
    setor_id: Optional[str] = None
    turno_id: Optional[str] = None
    cargo_id: Optional[str] = None
    data_admissao: Optional[str] = None


class FamiliarCreate(BaseModel):
    colaborador_id: str
    nome: str
    cpf: str
    parentesco: str
    data_nascimento: Optional[str] = None


# ============ HELPERS PARA SENHA PROVISÓRIA ============

import random
import string

def generate_temp_password(length: int = 10) -> str:
    """Gera senha temporária segura"""
    chars = string.ascii_letters + string.digits + "!@#$%"
    return ''.join(random.choice(chars) for _ in range(length))

def hash_password(password: str) -> str:
    """Hash da senha usando bcrypt"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


# ============ EXPORTAR CSV TELEMEDICINA ============

@router.get("/empresa/{empresa_id}/colaboradores/export-csv")
async def export_colaboradores_csv(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Exporta colaboradores em CSV para telemedicina"""
    colaboradores = await db.colaboradores.find(
        {"empresa_id": empresa_id, "status": {"$ne": "removido"}},
        {"_id": 0}
    ).to_list(1000)
    
    # Buscar dados da empresa
    empresa = await db.empresas.find_one({"tenant_id": empresa_id}, {"_id": 0})
    empresa_nome = empresa.get("name", "") if empresa else ""
    empresa_cnpj = empresa.get("cnpj", "") if empresa else ""
    
    # Buscar setores, turnos, cargos para lookup
    setores = {s["id"]: s["name"] for s in await db.nr1_departments.find({"company_id": empresa_id}, {"_id": 0}).to_list(100)}
    turnos = {t["id"]: t["name"] for t in await db.nr1_shifts.find({"company_id": empresa_id}, {"_id": 0}).to_list(100)}
    cargos = {c["id"]: c["name"] for c in await db.nr1_roles.find({"company_id": empresa_id}, {"_id": 0}).to_list(100)}
    
    # Gerar CSV
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow([
        "nome_completo", "email", "cpf", "data_nascimento", "telefone",
        "setor", "cargo", "turno", "empresa_nome", "empresa_cnpj", "status_cadastro"
    ])
    
    # Dados
    for c in colaboradores:
        # Determinar status
        campos_obrigatorios = ["nome", "cpf", "email", "telefone"]
        campos_faltando = [f for f in campos_obrigatorios if not c.get(f)]
        status = "Pendente" if campos_faltando else "Completo"
        
        writer.writerow([
            c.get("nome", ""),
            c.get("email", ""),
            c.get("cpf", ""),
            c.get("data_nascimento", ""),
            c.get("telefone", ""),
            setores.get(c.get("setor_id"), c.get("setor_id", "")),
            cargos.get(c.get("cargo_id"), c.get("cargo_id", "")),
            turnos.get(c.get("turno_id"), c.get("turno_id", "")),
            empresa_nome,
            empresa_cnpj,
            status
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode('utf-8')),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=colaboradores_{empresa_id}.csv"}
    )


# ============ GERAR CONVITE COM SENHA PROVISÓRIA ============

@router.post("/empresa/{empresa_id}/colaboradores/{colaborador_id}/gerar-convite")
async def gerar_convite_colaborador(
    empresa_id: str, 
    colaborador_id: str, 
    current_user: dict = Depends(get_current_user)
):
    """Gera convite com senha provisória para o colaborador acessar o portal"""
    
    colaborador = await db.colaboradores.find_one(
        {"id": colaborador_id, "empresa_id": empresa_id},
        {"_id": 0}
    )
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    if not colaborador.get("email"):
        raise HTTPException(status_code=400, detail="Colaborador não possui email cadastrado")
    
    # Gerar senha provisória
    temp_password = generate_temp_password()
    password_hash = hash_password(temp_password)
    
    # Atualizar colaborador com credenciais de acesso
    await db.colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": {
            "password_hash": password_hash,
            "must_change_password": True,
            "convite_gerado": True,
            "convite_gerado_em": datetime.now(timezone.utc).isoformat(),
            "convite_gerado_por": current_user.get("id")
        }}
    )
    
    # Buscar empresa para o nome e cidade
    empresa = await db.empresas.find_one({"tenant_id": empresa_id}, {"_id": 0})
    empresa_nome = empresa.get("name", "NR-1 SOCIAL") if empresa else "NR-1 SOCIAL"
    empresa_cidade = empresa.get("city", empresa.get("cidade", "")) if empresa else ""
    
    # IMPORTANTE: Criar/atualizar registro no portal_colaboradores para o login funcionar
    import hashlib
    portal_senha_hash = hashlib.sha256(temp_password.encode()).hexdigest()
    
    portal_data = {
        "id": colaborador_id,
        "nome_completo": colaborador.get("nome"),
        "email": colaborador.get("email", "").lower(),
        "empresa": empresa_nome,
        "cidade": empresa_cidade,
        "empresa_id": empresa_id,
        "turno": colaborador.get("turno_id"),
        "setor": colaborador.get("setor_nome", colaborador.get("setor_id")),
        "cpf": colaborador.get("cpf"),
        "celular": colaborador.get("telefone"),
        "senha_hash": portal_senha_hash,
        "status": "aprovado",  # Auto-aprovado pois foi convidado pelo RH
        "deve_trocar_senha": True,
        "must_change_password": True,
        "convite_gerado": True,
        "convite_gerado_em": datetime.now(timezone.utc).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.portal_colaboradores.update_one(
        {"email": colaborador.get("email", "").lower()},
        {"$set": portal_data},
        upsert=True
    )
    
    # Montar texto do convite
    portal_url = "https://social-platform-65.preview.emergentagent.com/portal-colaborador"
    
    convite_texto = f"""🏢 {empresa_nome} - Portal do Colaborador

Olá, {colaborador.get('nome', 'Colaborador')}!

Você foi convidado para acessar o Portal do Colaborador NR-1 SOCIAL.

🔗 Link de acesso: {portal_url}

📧 Usuário: {colaborador.get('email')}
🔑 Senha provisória: {temp_password}

⚠️ IMPORTANTE: No primeiro acesso, você será obrigado a trocar sua senha.

📋 Complete seu cadastro para finalizar seu registro na empresa.

Atenciosamente,
Equipe {empresa_nome}"""
    
    return {
        "success": True,
        "convite_texto": convite_texto,
        "email": colaborador.get("email"),
        "portal_url": portal_url,
        "deve_trocar_senha": True
    }


# ============ GESTÃO DE USUÁRIOS ============

@router.get("/empresa/{empresa_id}/users")
async def list_empresa_users(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Lista usuários da empresa"""
    users = await db.users.find(
        {"empresa_id": empresa_id},
        {"_id": 0, "password_hash": 0}
    ).to_list(100)
    return users


@router.post("/empresa/{empresa_id}/users")
async def create_empresa_user(
    empresa_id: str,
    data: UserCreate,
    current_user: dict = Depends(get_current_user)
):
    """Cria novo usuário para empresa"""
    # Verificar se email já existe
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    # Gerar senha temporária
    import secrets
    temp_password = ''.join(secrets.choice('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') for _ in range(12))
    hashed = bcrypt.hashpw(temp_password.encode(), bcrypt.gensalt()).decode()
    
    user = {
        "id": str(uuid.uuid4()),
        "email": data.email,
        "name": data.name,
        "password_hash": hashed,
        "role": data.role,
        "empresa_id": empresa_id,
        "department_id": data.department_id,
        "status": "active",
        "must_change_password": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user)
    
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "temp_password": temp_password,
        "message": "Usuário criado. Envie a senha temporária para o usuário."
    }


@router.put("/empresa/{empresa_id}/users/{user_id}")
async def update_empresa_user(
    empresa_id: str,
    user_id: str,
    data: UserUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Atualiza usuário da empresa"""
    user = await db.users.find_one({"id": user_id, "empresa_id": empresa_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    update_fields = {}
    if data.name is not None:
        update_fields["name"] = data.name
    if data.email is not None:
        update_fields["email"] = data.email
    if data.department_id is not None:
        update_fields["department_id"] = data.department_id
    if data.is_active is not None:
        update_fields["status"] = "active" if data.is_active else "inactive"
    
    if update_fields:
        await db.users.update_one({"id": user_id}, {"$set": update_fields})
    
    return {"message": "Usuário atualizado", "updated_fields": list(update_fields.keys())}


@router.delete("/empresa/{empresa_id}/users/{user_id}")
async def delete_empresa_user(
    empresa_id: str,
    user_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Remove usuário da empresa"""
    # Não permitir deletar o próprio usuário
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Você não pode remover seu próprio usuário")
    
    result = await db.users.delete_one({"id": user_id, "empresa_id": empresa_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    return {"message": "Usuário removido"}


@router.post("/empresa/{empresa_id}/users/{user_id}/reset-password")
async def reset_user_password(
    empresa_id: str,
    user_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Reseta senha do usuário"""
    user = await db.users.find_one({"id": user_id, "empresa_id": empresa_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    import secrets
    temp_password = ''.join(secrets.choice('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') for _ in range(12))
    hashed = bcrypt.hashpw(temp_password.encode(), bcrypt.gensalt()).decode()
    
    await db.users.update_one(
        {"id": user_id},
        {"$set": {
            "password_hash": hashed,
            "must_change_password": True
        }}
    )
    
    return {
        "message": "Senha resetada",
        "temp_password": temp_password
    }


# ============ GESTÃO DE COLABORADORES ============

@router.get("/empresa/{empresa_id}/colaboradores")
async def list_colaboradores(
    empresa_id: str,
    setor_id: Optional[str] = None,
    turno_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista colaboradores da empresa"""
    query = {"empresa_id": empresa_id}
    if setor_id:
        query["setor_id"] = setor_id
    if turno_id:
        query["turno_id"] = turno_id
    
    colaboradores = await db.colaboradores.find(query, {"_id": 0}).to_list(10000)
    return colaboradores


@router.post("/empresa/{empresa_id}/colaboradores")
async def create_colaborador(
    empresa_id: str,
    data: ColaboradorCreate,
    current_user: dict = Depends(get_current_user)
):
    """Cria novo colaborador - EPIC C com validações"""
    
    # Validação de CPF se fornecido
    if data.cpf:
        cpf_clean = data.cpf.replace('.', '').replace('-', '').replace(' ', '')
        
        # Validar formato
        if len(cpf_clean) != 11 or not cpf_clean.isdigit():
            raise HTTPException(status_code=400, detail="CPF inválido: deve conter 11 dígitos")
        
        # Validar dígitos verificadores
        def validate_cpf_digits(cpf):
            # Verifica se todos os dígitos são iguais
            if len(set(cpf)) == 1:
                return False
            
            # Calcula primeiro dígito verificador
            soma = sum(int(cpf[i]) * (10 - i) for i in range(9))
            d1 = (soma * 10 % 11) % 10
            
            # Calcula segundo dígito verificador
            soma = sum(int(cpf[i]) * (11 - i) for i in range(10))
            d2 = (soma * 10 % 11) % 10
            
            return cpf[-2:] == f"{d1}{d2}"
        
        if not validate_cpf_digits(cpf_clean):
            raise HTTPException(status_code=400, detail="CPF inválido: dígitos verificadores incorretos")
        
        # Verificar duplicidade de CPF na empresa
        existing = await db.colaboradores.find_one({
            "empresa_id": empresa_id,
            "cpf": cpf_clean,
            "is_active": {"$ne": False}
        })
        if existing:
            raise HTTPException(status_code=400, detail="CPF já cadastrado nesta empresa")
        
        # Atualizar CPF limpo
        data.cpf = cpf_clean
    
    # Validação de Email duplicado
    if data.email:
        email_lower = data.email.lower().strip()
        existing_email = await db.colaboradores.find_one({
            "empresa_id": empresa_id,
            "email": email_lower,
            "is_active": {"$ne": False}
        })
        if existing_email:
            raise HTTPException(status_code=400, detail="E-mail já cadastrado nesta empresa")
        data.email = email_lower
    
    # Validação de Telefone/WhatsApp duplicado
    if data.telefone:
        import re
        telefone_clean = re.sub(r'\D', '', data.telefone)
        if len(telefone_clean) >= 10:
            existing_tel = await db.colaboradores.find_one({
                "empresa_id": empresa_id,
                "telefone": {"$regex": telefone_clean[-9:]},  # Últimos 9 dígitos
                "is_active": {"$ne": False}
            })
            if existing_tel:
                raise HTTPException(status_code=400, detail="Telefone/WhatsApp já cadastrado nesta empresa")
    
    colaborador = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "nome": data.nome,
        "cpf": data.cpf,
        "email": data.email,
        "telefone": data.telefone,
        "setor_id": data.setor_id,
        "turno_id": data.turno_id,
        "cargo_id": data.cargo_id,
        "data_admissao": data.data_admissao,
        "status": "ativo",
        "telemedicina_enviado": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.colaboradores.insert_one(colaborador)
    # Remover _id do MongoDB antes de retornar
    colaborador.pop('_id', None)
    return colaborador


@router.put("/empresa/{empresa_id}/colaboradores/{colaborador_id}")
async def update_colaborador(
    empresa_id: str,
    colaborador_id: str,
    data: ColaboradorCreate,
    current_user: dict = Depends(get_current_user)
):
    """Atualiza colaborador"""
    colaborador = await db.colaboradores.find_one({"id": colaborador_id, "empresa_id": empresa_id})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    update_data = data.model_dump(exclude_unset=True)
    if update_data:
        await db.colaboradores.update_one({"id": colaborador_id}, {"$set": update_data})
    
    return {"message": "Colaborador atualizado"}


@router.delete("/empresa/{empresa_id}/colaboradores/{colaborador_id}")
async def delete_colaborador(
    empresa_id: str,
    colaborador_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Remove colaborador"""
    result = await db.colaboradores.delete_one({"id": colaborador_id, "empresa_id": empresa_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    return {"message": "Colaborador removido"}


@router.post("/empresa/{empresa_id}/colaboradores/import")
async def import_colaboradores(
    empresa_id: str,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Importa colaboradores via CSV"""
    content = await file.read()
    decoded = content.decode('utf-8-sig')
    
    reader = csv.DictReader(io.StringIO(decoded), delimiter=';')
    
    imported = 0
    errors = []
    
    for row in reader:
        try:
            colaborador = {
                "id": str(uuid.uuid4()),
                "empresa_id": empresa_id,
                "nome": row.get("nome", "").strip(),
                "cpf": row.get("cpf", "").strip(),
                "email": row.get("email", "").strip() or None,
                "telefone": row.get("telefone", "").strip() or None,
                "setor_id": row.get("setor_id", "").strip() or None,
                "turno_id": row.get("turno_id", "").strip() or None,
                "cargo_id": row.get("cargo_id", "").strip() or None,
                "status": "ativo",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            
            if colaborador["nome"]:
                await db.colaboradores.insert_one(colaborador)
                imported += 1
        except Exception as e:
            errors.append(str(e))
    
    return {
        "imported": imported,
        "errors": errors[:10],
        "total_errors": len(errors)
    }


@router.get("/empresa/{empresa_id}/colaboradores/template")
async def get_import_template(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Retorna template CSV para importação"""
    output = io.StringIO()
    writer = csv.writer(output, delimiter=';')
    writer.writerow(["nome", "cpf", "email", "telefone", "setor_id", "turno_id", "cargo_id"])
    writer.writerow(["João Silva", "12345678900", "joao@email.com", "11999999999", "", "", ""])
    
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode('utf-8-sig')),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=template_colaboradores.csv"}
    )


@router.get("/empresa/{empresa_id}/colaboradores/stats")
async def get_colaboradores_stats(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Estatísticas de colaboradores"""
    total = await db.colaboradores.count_documents({"empresa_id": empresa_id, "status": {"$ne": "removido"}})
    
    # Por status de telemedicina
    enviados = await db.colaboradores.count_documents({
        "empresa_id": empresa_id,
        "telemedicina_enviado": True,
        "status": {"$ne": "removido"}
    })
    
    ativos = await db.colaboradores.count_documents({
        "empresa_id": empresa_id,
        "telemedicina_status": "ativo",
        "status": {"$ne": "removido"}
    })
    
    erros = await db.colaboradores.count_documents({
        "empresa_id": empresa_id,
        "telemedicina_status": "erro",
        "status": {"$ne": "removido"}
    })
    
    # Por tipo (com/sem telemedicina)
    com_telemedicina = await db.colaboradores.count_documents({
        "empresa_id": empresa_id,
        "com_telemedicina": {"$ne": False},
        "status": {"$ne": "removido"}
    })
    
    sem_telemedicina = await db.colaboradores.count_documents({
        "empresa_id": empresa_id,
        "com_telemedicina": False,
        "status": {"$ne": "removido"}
    })
    
    # Se não há distinção clara, considerar todos como com_telemedicina por padrão
    if com_telemedicina == 0 and sem_telemedicina == 0:
        com_telemedicina = total
    
    # Cadastros incompletos (falta email ou telefone)
    incompletos = await db.colaboradores.count_documents({
        "empresa_id": empresa_id,
        "status": {"$ne": "removido"},
        "$or": [
            {"email": {"$in": [None, ""]}},
            {"telefone": {"$in": [None, ""]}}
        ]
    })
    
    # Convites do portal enviados
    convites_enviados = await db.colaboradores.count_documents({
        "empresa_id": empresa_id,
        "status": {"$ne": "removido"},
        "convite_gerado_em": {"$exists": True, "$ne": None}
    })
    
    return {
        "total": total,
        "por_status": {
            "nao_enviado": total - enviados,
            "enviado": enviados,
            "ativo": ativos,
            "erro": erros
        },
        "por_tipo": {
            "com_telemedicina": com_telemedicina,
            "sem_telemedicina": sem_telemedicina
        },
        "cadastros_incompletos": incompletos,
        "convites_portal": {
            "enviados": convites_enviados,
            "pendentes": total - convites_enviados
        }
    }


# ============ FAMILIARES (TELEMEDICINA) ============

@router.get("/empresa/{empresa_id}/familiares")
async def list_familiares(
    empresa_id: str,
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista solicitações de familiares"""
    query = {"empresa_id": empresa_id}
    if status:
        query["status"] = status
    
    familiares = await db.family_members.find(query, {"_id": 0}).to_list(1000)
    return familiares


@router.post("/empresa/{empresa_id}/familiares")
async def create_familiar(
    empresa_id: str,
    data: FamiliarCreate,
    current_user: dict = Depends(get_current_user)
):
    """Cadastra familiar para telemedicina"""
    # Verificar se colaborador existe
    colaborador = await db.colaboradores.find_one({"id": data.colaborador_id, "empresa_id": empresa_id})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    familiar = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "colaborador_id": data.colaborador_id,
        "colaborador_nome": colaborador.get("nome"),
        "nome": data.nome,
        "cpf": data.cpf,
        "parentesco": data.parentesco,
        "data_nascimento": data.data_nascimento,
        "status": "pendente",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.family_members.insert_one(familiar)
    return familiar


@router.put("/empresa/{empresa_id}/familiares/{solicitacao_id}/aprovar")
async def aprovar_familiar(
    empresa_id: str,
    solicitacao_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Aprova solicitação de familiar"""
    result = await db.family_members.update_one(
        {"id": solicitacao_id, "empresa_id": empresa_id},
        {"$set": {
            "status": "aprovado",
            "aprovado_por": current_user["id"],
            "aprovado_em": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    return {"message": "Familiar aprovado"}


@router.put("/empresa/{empresa_id}/familiares/{solicitacao_id}/reprovar")
async def reprovar_familiar(
    empresa_id: str,
    solicitacao_id: str,
    motivo: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Reprova solicitação de familiar"""
    result = await db.family_members.update_one(
        {"id": solicitacao_id, "empresa_id": empresa_id},
        {"$set": {
            "status": "reprovado",
            "motivo_reprovacao": motivo,
            "reprovado_por": current_user["id"],
            "reprovado_em": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    return {"message": "Familiar reprovado"}


@router.get("/empresa/{empresa_id}/familiares/export")
async def export_familiares(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Exporta familiares aprovados para CSV"""
    familiares = await db.family_members.find(
        {"empresa_id": empresa_id, "status": "aprovado"},
        {"_id": 0}
    ).to_list(10000)
    
    output = io.StringIO()
    writer = csv.writer(output, delimiter=';')
    writer.writerow(["colaborador_nome", "familiar_nome", "cpf", "parentesco", "data_nascimento"])
    
    for f in familiares:
        writer.writerow([
            f.get("colaborador_nome", ""),
            f.get("nome", ""),
            f.get("cpf", ""),
            f.get("parentesco", ""),
            f.get("data_nascimento", "")
        ])
    
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode('utf-8-sig')),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=familiares_aprovados.csv"}
    )



# ============ TELEMEDICINA - EPIC D ============

@router.get("/empresa/{empresa_id}/telemedicina/config")
async def get_telemedicina_config(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Retorna configuração de telemedicina da empresa (EPIC D2)"""
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Verificar se empresa tem telemedicina
    has_telemedicina = empresa.get("has_telemedicina", False) or empresa.get("plano_telemedicina", False)
    
    return {
        "empresa_id": empresa_id,
        "has_telemedicina": has_telemedicina,
        "plano": empresa.get("plano", "basico"),
        "limite_colaboradores": empresa.get("limite_colaboradores_telemedicina"),
        "colaboradores_enviados": await db.colaboradores.count_documents({
            "empresa_id": empresa_id,
            "telemedicina_enviado": True
        })
    }


@router.get("/empresa/{empresa_id}/telemedicina/csv")
async def generate_telemedicina_csv(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Gera CSV de colaboradores para telemedicina (EPIC D4)"""
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Verificar se empresa tem telemedicina
    has_telemedicina = empresa.get("has_telemedicina", False) or empresa.get("plano_telemedicina", False)
    if not has_telemedicina:
        raise HTTPException(status_code=403, detail="Empresa não possui plano de telemedicina")
    
    # Buscar colaboradores elegíveis (com dados completos)
    colaboradores = await db.colaboradores.find({
        "empresa_id": empresa_id,
        "status": "ativo",
        "cpf": {"$ne": None, "$exists": True}
    }, {"_id": 0}).to_list(10000)
    
    # Gerar CSV
    output = io.StringIO()
    writer = csv.writer(output, delimiter=';')
    writer.writerow([
        "Nome", "CPF", "Email", "Telefone", "Cidade", "CEP", "Sexo",
        "Empresa", "CNPJ_Empresa", "Cidade_Empresa", "UF_Empresa"
    ])
    
    for c in colaboradores:
        writer.writerow([
            c.get("nome", ""),
            c.get("cpf", ""),
            c.get("email", ""),
            c.get("telefone", ""),
            c.get("cidade", empresa.get("city", "")),
            c.get("cep", ""),
            c.get("sexo", ""),
            empresa.get("name", ""),
            empresa.get("cnpj", ""),
            empresa.get("city", ""),
            empresa.get("state", "")
        ])
    
    output.seek(0)
    
    # Registrar log de geração
    await db.telemedicina_logs.insert_one({
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "empresa_nome": empresa.get("name", ""),
        "tipo": "csv_gerado",
        "quantidade": len(colaboradores),
        "gerado_por": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode('utf-8-sig')),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=telemedicina_{empresa_id}_{datetime.now().strftime('%Y%m%d')}.csv"}
    )


@router.post("/empresa/{empresa_id}/telemedicina/marcar-enviados")
async def marcar_colaboradores_enviados(
    empresa_id: str,
    colaborador_ids: List[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Marca colaboradores como enviados para telemedicina (EPIC D4)"""
    query = {"empresa_id": empresa_id, "status": "ativo"}
    if colaborador_ids:
        query["id"] = {"$in": colaborador_ids}
    
    result = await db.colaboradores.update_many(
        query,
        {"$set": {
            "telemedicina_enviado": True,
            "telemedicina_enviado_em": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {
        "marcados": result.modified_count,
        "message": f"{result.modified_count} colaboradores marcados como enviados"
    }


@router.get("/empresa/{empresa_id}/telemedicina/logs")
async def get_telemedicina_logs(empresa_id: str, current_user: dict = Depends(get_current_user)):
    """Lista logs de telemedicina da empresa (EPIC D6)"""
    logs = await db.telemedicina_logs.find(
        {"empresa_id": empresa_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(100).to_list(100)
    return logs



# ============================================================================
# PORTAL COLABORADOR - HISTÓRICOS
# ============================================================================

@router.get("/portal/colaborador/{colaborador_id}/historicos")
async def get_colaborador_historicos(colaborador_id: str):
    """
    Retorna históricos do colaborador:
    - Treinamentos concluídos
    - Políticas aceitas
    - Avaliações NR-1 realizadas
    """
    # Buscar colaborador
    colaborador = await db.colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0, "empresa_id": 1, "nome": 1}
    )
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # 1. Treinamentos Concluídos
    treinamentos = []
    
    # Buscar certificados de treinamentos gestores
    certs_gestores = await db.treinamentos_gestores.find(
        {"colaborador_id": colaborador_id, "status": "concluido"},
        {"_id": 0}
    ).sort("data_conclusao", -1).to_list(50)
    
    for cert in certs_gestores:
        treinamentos.append({
            "id": cert.get("id"),
            "curso": cert.get("titulo") or cert.get("curso"),
            "data_conclusao": cert.get("data_conclusao"),
            "carga_horaria": cert.get("carga_horaria"),
            "nota": cert.get("nota"),
            "certificado_id": cert.get("certificado_id") or cert.get("id")
        })
    
    # Buscar progresso de trilha de treinamentos
    trilha_progress = await db.training_progress.find(
        {"user_id": colaborador_id, "completed": True},
        {"_id": 0}
    ).sort("completed_at", -1).to_list(50)
    
    for prog in trilha_progress:
        # Buscar info do módulo
        module_id = prog.get("module_id")
        treinamentos.append({
            "id": prog.get("id") or module_id,
            "curso": prog.get("module_title") or f"Módulo {module_id}",
            "data_conclusao": prog.get("completed_at"),
            "nota": prog.get("quiz_score"),
            "certificado_id": prog.get("certificate_id")
        })
    
    # 2. Políticas Aceitas
    politicas_aceitas = []
    
    # Buscar aceites de documentos
    aceites = await db.document_acceptances.find(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    ).sort("accepted_at", -1).to_list(100)
    
    for aceite in aceites:
        politicas_aceitas.append({
            "id": aceite.get("id"),
            "titulo": aceite.get("document_title") or aceite.get("titulo"),
            "documento_titulo": aceite.get("document_title"),
            "aceito_em": aceite.get("accepted_at") or aceite.get("aceito_em"),
            "versao": aceite.get("version"),
            "documento_url": aceite.get("document_url")
        })
    
    # Buscar aceites de tokens (assinaturas digitais)
    tokens_usados = await db.signature_tokens.find(
        {"colaborador_id": colaborador_id, "used": True},
        {"_id": 0}
    ).sort("used_at", -1).to_list(100)
    
    for token in tokens_usados:
        politicas_aceitas.append({
            "id": token.get("id"),
            "titulo": token.get("document_title") or "Documento Assinado",
            "aceito_em": token.get("used_at"),
            "signed_at": token.get("used_at")
        })
    
    # 3. Avaliações NR-1 Realizadas
    avaliacoes = []
    
    # Buscar respostas de campanhas
    respostas = await db.campaign_responses.find(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    ).sort("respondido_em", -1).to_list(50)
    
    for resp in respostas:
        # Buscar nome da campanha
        campanha = await db.nr1_campanhas.find_one(
            {"id": resp.get("campanha_id")},
            {"_id": 0, "titulo": 1}
        )
        
        avaliacoes.append({
            "id": resp.get("id"),
            "campanha_id": resp.get("campanha_id"),
            "campanha_titulo": campanha.get("titulo") if campanha else "Avaliação NR-1",
            "respondido_em": resp.get("respondido_em") or resp.get("created_at"),
            "nivel_risco": resp.get("nivel_risco") or resp.get("risk_level"),
            "completed_at": resp.get("respondido_em")
        })
    
    return {
        "colaborador_id": colaborador_id,
        "treinamentos": treinamentos,
        "politicas_aceitas": politicas_aceitas,
        "avaliacoes": avaliacoes,
        "totais": {
            "treinamentos": len(treinamentos),
            "politicas": len(politicas_aceitas),
            "avaliacoes": len(avaliacoes)
        }
    }
