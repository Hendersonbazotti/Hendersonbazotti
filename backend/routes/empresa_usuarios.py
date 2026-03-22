"""
Gestão de Usuários da Empresa - RBAC (Role-Based Access Control)
Permite que RH/Admin da empresa gerencie usuários (Gestores, Diretores, etc.)
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import bcrypt

router = APIRouter(prefix="/api/empresa-usuarios", tags=["Gestão de Usuários Empresa"])
security = HTTPBearer()

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


async def get_user_from_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Wrapper para obter usuário atual"""
    return await get_current_user(credentials)


# Configuração de roles e permissões
ROLES_CONFIG = {
    "admin_empresa": {
        "label": "Administrador",
        "description": "Acesso total à empresa",
        "permissions": ["all"],
        "can_manage_users": True,
        "can_view_all_documents": True,
        "can_view_sector_only": False
    },
    "rh": {
        "label": "RH",
        "description": "Gestão de colaboradores e usuários",
        "permissions": ["manage_users", "view_all_documents", "manage_employees"],
        "can_manage_users": True,
        "can_view_all_documents": True,
        "can_view_sector_only": False
    },
    "diretor": {
        "label": "Diretor",
        "description": "Visualização de todos os documentos",
        "permissions": ["view_all_documents"],
        "can_manage_users": False,
        "can_view_all_documents": True,
        "can_view_sector_only": False
    },
    "gestor": {
        "label": "Gestor de Setor",
        "description": "Visualização de documentos do seu setor",
        "permissions": ["view_sector_documents"],
        "can_manage_users": False,
        "can_view_all_documents": False,
        "can_view_sector_only": True
    },
    "ouvidoria": {
        "label": "Ouvidoria",
        "description": "Acesso ao painel de ouvidoria",
        "permissions": ["ouvidoria"],
        "can_manage_users": False,
        "can_view_all_documents": False,
        "can_view_sector_only": False
    }
}


class CreateUserRequest(BaseModel):
    email: EmailStr
    name: str
    role: str
    phone: Optional[str] = None
    sector_id: Optional[str] = None  # Para gestores de setor


class UpdateUserRequest(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    phone: Optional[str] = None
    sector_id: Optional[str] = None
    is_active: Optional[bool] = None


@router.get("/roles")
async def listar_roles_disponiveis(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista todos os roles disponíveis para criação de usuários"""
    user = await get_user_from_token(credentials)
    
    # Apenas admin/rh podem ver roles
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    roles_list = []
    for role_key, config in ROLES_CONFIG.items():
        roles_list.append({
            "id": role_key,
            "label": config["label"],
            "description": config["description"],
            "can_manage_users": config["can_manage_users"],
            "can_view_all_documents": config["can_view_all_documents"],
            "can_view_sector_only": config["can_view_sector_only"]
        })
    
    return {"roles": roles_list}


@router.get("/{empresa_id}")
async def listar_usuarios_empresa(
    empresa_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista todos os usuários da empresa"""
    user = await get_user_from_token(credentials)
    
    # Verificar permissão
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    if user.get("role") not in ["admin"] and user.get("empresa_id") != empresa_id:
        raise HTTPException(status_code=403, detail="Acesso negado a esta empresa")
    
    # Buscar usuários
    users = await db.users.find(
        {"empresa_id": empresa_id},
        {"_id": 0, "password_hash": 0}
    ).sort("name", 1).to_list(500)
    
    # Buscar convites pendentes
    pending_invites = await db.user_invites.find(
        {"empresa_id": empresa_id, "used": False},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Enriquecer com labels de role
    for u in users:
        role_config = ROLES_CONFIG.get(u.get("role"), {})
        u["role_label"] = role_config.get("label", u.get("role", "").title())
        u["can_manage_users"] = role_config.get("can_manage_users", False)
        
        # Buscar nome do setor se tiver
        if u.get("sector_id"):
            sector = await db.company_departments.find_one(
                {"id": u["sector_id"]},
                {"_id": 0, "name": 1}
            )
            u["sector_name"] = sector.get("name") if sector else None
    
    for invite in pending_invites:
        role_config = ROLES_CONFIG.get(invite.get("role"), {})
        invite["role_label"] = role_config.get("label", invite.get("role", "").title())
        invite["status"] = "pending"
    
    # Estatísticas
    stats = {
        "total_users": len(users),
        "active_users": len([u for u in users if u.get("is_active", True)]),
        "pending_invites": len(pending_invites),
        "by_role": {}
    }
    
    for u in users:
        role = u.get("role", "outro")
        stats["by_role"][role] = stats["by_role"].get(role, 0) + 1
    
    return {
        "users": users,
        "pending_invites": pending_invites,
        "stats": stats
    }


@router.post("/{empresa_id}")
async def criar_usuario(
    empresa_id: str,
    data: CreateUserRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Cria um novo usuário para a empresa (com convite por email)"""
    user = await get_user_from_token(credentials)
    
    # Verificar permissão
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Apenas RH ou Admin podem criar usuários")
    
    if user.get("role") not in ["admin"] and user.get("empresa_id") != empresa_id:
        raise HTTPException(status_code=403, detail="Acesso negado a esta empresa")
    
    # Validar role
    if data.role not in ROLES_CONFIG:
        raise HTTPException(
            status_code=400, 
            detail=f"Role inválido. Opções: {', '.join(ROLES_CONFIG.keys())}"
        )
    
    # Verificar se gestor tem setor associado
    if data.role == "gestor" and not data.sector_id:
        raise HTTPException(
            status_code=400, 
            detail="Gestores devem ter um setor associado"
        )
    
    # Verificar email existente
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado no sistema")
    
    existing_invite = await db.user_invites.find_one({
        "email": data.email.lower(), 
        "empresa_id": empresa_id,
        "used": False
    })
    if existing_invite:
        raise HTTPException(status_code=400, detail="Já existe um convite pendente para este email")
    
    # Criar convite
    invite_token = str(uuid.uuid4())
    
    invite_data = {
        "id": str(uuid.uuid4()),
        "token": invite_token,
        "email": data.email.lower(),
        "name": data.name,
        "role": data.role,
        "phone": data.phone,
        "sector_id": data.sector_id,
        "empresa_id": empresa_id,
        "allowed_panel": "empresa",
        "invited_by": user["id"],
        "invited_by_name": user.get("name", ""),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "used": False
    }
    
    await db.user_invites.insert_one(invite_data)
    
    # Gerar link de convite
    import os
    base_url = os.environ.get("FRONTEND_URL", "https://nr1social.br")
    invite_link = f"{base_url}/aceitar-convite?token={invite_token}"
    
    # Log (em produção, enviar email)
    role_label = ROLES_CONFIG[data.role]["label"]
    print(f"[CONVITE] {data.name} ({data.email}) - {role_label}")
    print(f"  Link: {invite_link}")
    
    return {
        "success": True,
        "message": f"Convite enviado para {data.email}",
        "invite_id": invite_data["id"],
        "invite_link": invite_link,
        "role": data.role,
        "role_label": role_label
    }


@router.put("/{empresa_id}/user/{user_id}")
async def atualizar_usuario(
    empresa_id: str,
    user_id: str,
    data: UpdateUserRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Atualiza um usuário da empresa"""
    current_user = await get_user_from_token(credentials)
    
    # Verificar permissão
    if current_user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Apenas RH ou Admin podem editar usuários")
    
    if current_user.get("role") not in ["admin"] and current_user.get("empresa_id") != empresa_id:
        raise HTTPException(status_code=403, detail="Acesso negado a esta empresa")
    
    # Buscar usuário
    target_user = await db.users.find_one({"id": user_id, "empresa_id": empresa_id})
    if not target_user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    # Preparar atualização
    update_data = {}
    
    if data.name is not None:
        update_data["name"] = data.name
    
    if data.role is not None:
        if data.role not in ROLES_CONFIG:
            raise HTTPException(status_code=400, detail=f"Role inválido")
        update_data["role"] = data.role
    
    if data.phone is not None:
        update_data["phone"] = data.phone
    
    if data.sector_id is not None:
        update_data["sector_id"] = data.sector_id
    
    if data.is_active is not None:
        update_data["is_active"] = data.is_active
    
    if not update_data:
        raise HTTPException(status_code=400, detail="Nenhum dado para atualizar")
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    update_data["updated_by"] = current_user["id"]
    
    await db.users.update_one({"id": user_id}, {"$set": update_data})
    
    return {
        "success": True,
        "message": "Usuário atualizado com sucesso"
    }


@router.delete("/{empresa_id}/user/{user_id}")
async def desativar_usuario(
    empresa_id: str,
    user_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Desativa um usuário da empresa"""
    current_user = await get_user_from_token(credentials)
    
    # Verificar permissão
    if current_user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Apenas RH ou Admin podem desativar usuários")
    
    if current_user.get("role") not in ["admin"] and current_user.get("empresa_id") != empresa_id:
        raise HTTPException(status_code=403, detail="Acesso negado a esta empresa")
    
    # Não pode desativar a si mesmo
    if current_user["id"] == user_id:
        raise HTTPException(status_code=400, detail="Você não pode desativar sua própria conta")
    
    # Buscar usuário
    target_user = await db.users.find_one({"id": user_id, "empresa_id": empresa_id})
    if not target_user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    # Desativar (soft delete)
    await db.users.update_one(
        {"id": user_id},
        {
            "$set": {
                "is_active": False,
                "deactivated_at": datetime.now(timezone.utc).isoformat(),
                "deactivated_by": current_user["id"]
            }
        }
    )
    
    return {
        "success": True,
        "message": f"Usuário {target_user.get('name')} desativado com sucesso"
    }


@router.delete("/{empresa_id}/invite/{invite_id}")
async def cancelar_convite(
    empresa_id: str,
    invite_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Cancela um convite pendente"""
    current_user = await get_user_from_token(credentials)
    
    # Verificar permissão
    if current_user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Apenas RH ou Admin podem cancelar convites")
    
    result = await db.user_invites.delete_one({
        "id": invite_id,
        "empresa_id": empresa_id,
        "used": False
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Convite não encontrado")
    
    return {
        "success": True,
        "message": "Convite cancelado com sucesso"
    }


@router.post("/{empresa_id}/invite/{invite_id}/resend")
async def reenviar_convite(
    empresa_id: str,
    invite_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Reenvia um convite pendente"""
    current_user = await get_user_from_token(credentials)
    
    # Verificar permissão
    if current_user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Apenas RH ou Admin podem reenviar convites")
    
    invite = await db.user_invites.find_one({
        "id": invite_id,
        "empresa_id": empresa_id,
        "used": False
    })
    
    if not invite:
        raise HTTPException(status_code=404, detail="Convite não encontrado")
    
    # Atualizar data de expiração
    new_expires = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
    await db.user_invites.update_one(
        {"id": invite_id},
        {"$set": {"expires_at": new_expires}}
    )
    
    import os
    base_url = os.environ.get("FRONTEND_URL", "https://nr1social.br")
    invite_link = f"{base_url}/aceitar-convite?token={invite.get('token')}"
    
    print(f"[REENVIO CONVITE] {invite.get('name')} ({invite.get('email')})")
    print(f"  Link: {invite_link}")
    
    return {
        "success": True,
        "message": f"Convite reenviado para {invite.get('email')}",
        "invite_link": invite_link
    }


# ============ VERIFICAÇÃO DE PERMISSÕES ============

@router.get("/{empresa_id}/my-permissions")
async def verificar_minhas_permissoes(
    empresa_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Retorna as permissões do usuário atual"""
    user = await get_user_from_token(credentials)
    
    if user.get("empresa_id") != empresa_id and user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    role = user.get("role", "")
    role_config = ROLES_CONFIG.get(role, {})
    
    return {
        "user_id": user.get("id"),
        "name": user.get("name"),
        "email": user.get("email"),
        "role": role,
        "role_label": role_config.get("label", role.title()),
        "permissions": role_config.get("permissions", []),
        "can_manage_users": role_config.get("can_manage_users", False),
        "can_view_all_documents": role_config.get("can_view_all_documents", False),
        "can_view_sector_only": role_config.get("can_view_sector_only", False),
        "sector_id": user.get("sector_id")
    }



class EnviarAssinaturaRequest(BaseModel):
    role: str


@router.post("/{empresa_id}/user/{user_id}/enviar-assinatura")
async def enviar_para_assinatura(
    empresa_id: str,
    user_id: str,
    data: EnviarAssinaturaRequest,
    current_user: dict = Depends(get_user_from_token)
):
    """Envia documento para o responsável assinar"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database not initialized")
    
    # Verificar permissão
    if current_user.get("role") not in ["admin", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Sem permissão para enviar documentos")
    
    # Buscar usuário destino
    user = await db.users.find_one({"id": user_id, "empresa_id": empresa_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    # Buscar documentos pendentes de assinatura para o setor do usuário
    setor_id = user.get("sector_id")
    
    # Criar registro de documento para assinatura
    doc_assinatura = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "user_id": user_id,
        "user_name": user.get("name"),
        "user_email": user.get("email"),
        "user_role": data.role,
        "setor_id": setor_id,
        "tipo": "plano_acao",
        "status": "aguardando_assinatura",
        "enviado_por": current_user.get("name") or current_user.get("email"),
        "enviado_em": datetime.now(timezone.utc).isoformat(),
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.documentos_assinatura_responsavel.insert_one(doc_assinatura)
    
    # Criar notificação para o usuário
    notificacao = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "user_id": user_id,
        "tipo": "assinatura_pendente",
        "titulo": "Documento pendente de assinatura",
        "mensagem": f"Você tem um novo documento aguardando sua assinatura. Enviado por {current_user.get('name', 'RH')}.",
        "lida": False,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.notificacoes.insert_one(notificacao)
    
    # Atualizar documentos de plano de ação do setor
    if setor_id:
        await db.documentos_plano_acao.update_many(
            {"empresa_id": empresa_id, "setor_id": setor_id, "status": "aguardando_responsavel"},
            {"$set": {
                "responsavel_notificado": True,
                "responsavel_user_id": user_id,
                "data_envio_responsavel": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    return {
        "success": True,
        "message": f"Documento enviado para {user.get('name')} assinar",
        "documento_id": doc_assinatura["id"]
    }


@router.get("/{empresa_id}/documentos-assinatura")
async def listar_documentos_assinatura(
    empresa_id: str,
    current_user: dict = Depends(get_user_from_token)
):
    """Lista documentos pendentes de assinatura"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database not initialized")
    
    user_id = current_user.get("id")
    
    # Buscar documentos do usuário
    documentos = await db.documentos_assinatura_responsavel.find(
        {"empresa_id": empresa_id, "user_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"documentos": documentos}
