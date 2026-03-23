"""
Telemedicina Fila - Backend para gerenciamento da fila de cadastros de telemedicina
Entidade: telemedicina_fila
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/api/telemedicina-fila", tags=["Telemedicina Fila"])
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


# ===================== MODELS =====================

class FormularioTelemedicina(BaseModel):
    """Dados do formulário de telemedicina preenchido pelo colaborador"""
    nome_completo: str
    cpf: Optional[str] = None
    data_nascimento: Optional[str] = None
    telefone: str
    email: Optional[str] = None
    setor: Optional[str] = None
    cargo: Optional[str] = None
    # Campos específicos de saúde
    possui_plano_saude: Optional[bool] = False
    nome_plano_saude: Optional[str] = None
    condicoes_preexistentes: Optional[str] = None
    medicamentos_uso_continuo: Optional[str] = None
    contato_emergencia_nome: Optional[str] = None
    contato_emergencia_telefone: Optional[str] = None


class EnviarParaAdminRequest(BaseModel):
    """Request para enviar registros selecionados ao Admin Geral"""
    registro_ids: List[str]


class ProcessarRegistroRequest(BaseModel):
    """Request para Admin processar registro"""
    status: str  # processado | erro
    erro_mensagem: Optional[str] = None
    dados_processamento: Optional[Dict[str, Any]] = None


# ===================== ENDPOINTS PÚBLICOS (Formulário) =====================

@router.post("/formulario/{empresa_id}")
async def enviar_formulario_telemedicina(
    empresa_id: str,
    dados: FormularioTelemedicina
):
    """
    Endpoint PÚBLICO - Colaborador preenche e envia formulário de telemedicina.
    Cria registro na fila com status 'recebido'.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Verificar se empresa existe
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0, "name": 1})
    if not empresa:
        # Tentar tenant_id
        empresa = await db.empresas.find_one({"tenant_id": empresa_id}, {"_id": 0, "name": 1})
    
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Verificar se já existe registro pendente para este CPF/telefone
    filtro_existente = {
        "empresa_id": empresa_id,
        "status": {"$in": ["recebido", "selecionado", "enviado_admin"]},
        "$or": []
    }
    
    if dados.cpf:
        filtro_existente["$or"].append({"dados_formulario.cpf": dados.cpf})
    if dados.telefone:
        filtro_existente["$or"].append({"dados_formulario.telefone": dados.telefone})
    
    if filtro_existente["$or"]:
        existente = await db.telemedicina_fila.find_one(filtro_existente)
        if existente:
            # Atualiza registro existente
            await db.telemedicina_fila.update_one(
                {"id": existente["id"]},
                {
                    "$set": {
                        "dados_formulario": dados.dict(),
                        "atualizado_em": datetime.now(timezone.utc).isoformat()
                    }
                }
            )
            return {
                "success": True,
                "message": "Cadastro atualizado com sucesso!",
                "registro_id": existente["id"],
                "atualizado": True
            }
    
    # Tentar vincular a colaborador existente
    colaborador_id = None
    if dados.cpf:
        colab = await db.colaboradores.find_one(
            {"empresa_id": empresa_id, "cpf": dados.cpf},
            {"_id": 0, "id": 1}
        )
        if colab:
            colaborador_id = colab["id"]
    
    # Criar novo registro na fila
    now = datetime.now(timezone.utc).isoformat()
    registro = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "colaborador_id": colaborador_id,
        "dados_formulario": dados.dict(),
        "status": "recebido",
        # Timestamps
        "recebido_em": now,
        "selecionado_em": None,
        "enviado_admin_em": None,
        "processado_em": None,
        # Auditoria
        "enviado_por": None,
        "processado_por": None,
        "erro_mensagem": None,
        # Metadados
        "created_at": now,
        "updated_at": now
    }
    
    await db.telemedicina_fila.insert_one(registro)
    
    return {
        "success": True,
        "message": "Cadastro enviado com sucesso! O RH da sua empresa irá processar.",
        "registro_id": registro["id"],
        "atualizado": False
    }


@router.get("/formulario/{empresa_id}/info")
async def info_formulario(empresa_id: str):
    """
    Endpoint PÚBLICO - Retorna informações da empresa para exibir no formulário
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    empresa = await db.empresas.find_one(
        {"$or": [{"id": empresa_id}, {"tenant_id": empresa_id}]},
        {"_id": 0, "name": 1, "logo_url": 1}
    )
    
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    return {
        "empresa_nome": empresa.get("name", "Empresa"),
        "empresa_logo": empresa.get("logo_url")
    }


# ===================== ENDPOINTS RH (Gestão da Fila) =====================

@router.get("/{empresa_id}")
async def listar_fila_telemedicina(
    empresa_id: str,
    status: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Lista todos os registros da fila de telemedicina da empresa.
    Apenas RH/Admin da empresa podem acessar.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    # Verificar permissão
    if user.get("role") not in ["admin", "super_admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    if user.get("role") not in ["admin", "super_admin"] and user.get("empresa_id") != empresa_id:
        raise HTTPException(status_code=403, detail="Acesso negado a esta empresa")
    
    # Filtro
    filtro = {"empresa_id": empresa_id}
    if status:
        filtro["status"] = status
    
    # Buscar registros
    registros = await db.telemedicina_fila.find(
        filtro,
        {"_id": 0}
    ).sort("recebido_em", -1).to_list(500)
    
    # Enriquecer com dados do colaborador se vinculado
    for reg in registros:
        if reg.get("colaborador_id"):
            colab = await db.colaboradores.find_one(
                {"id": reg["colaborador_id"]},
                {"_id": 0, "nome": 1, "setor_nome": 1, "cargo_nome": 1}
            )
            if colab:
                reg["colaborador_nome"] = colab.get("nome")
                reg["colaborador_setor"] = colab.get("setor_nome")
                reg["colaborador_cargo"] = colab.get("cargo_nome")
    
    # Estatísticas
    stats = {
        "total": len(registros),
        "recebidos": len([r for r in registros if r.get("status") == "recebido"]),
        "selecionados": len([r for r in registros if r.get("status") == "selecionado"]),
        "enviados_admin": len([r for r in registros if r.get("status") == "enviado_admin"]),
        "processados": len([r for r in registros if r.get("status") == "processado"]),
        "erros": len([r for r in registros if r.get("status") == "erro"])
    }
    
    return {
        "registros": registros,
        "stats": stats
    }


@router.post("/{empresa_id}/selecionar")
async def selecionar_registros(
    empresa_id: str,
    registro_ids: List[str],
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    RH seleciona registros para envio (marca checkbox).
    Atualiza status para 'selecionado'.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    result = await db.telemedicina_fila.update_many(
        {
            "id": {"$in": registro_ids},
            "empresa_id": empresa_id,
            "status": "recebido"
        },
        {
            "$set": {
                "status": "selecionado",
                "selecionado_em": now,
                "updated_at": now
            }
        }
    )
    
    return {
        "success": True,
        "message": f"{result.modified_count} registro(s) selecionado(s)",
        "selecionados": result.modified_count
    }


@router.post("/{empresa_id}/enviar-admin")
async def enviar_para_admin(
    empresa_id: str,
    data: EnviarParaAdminRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    RH envia registros selecionados para o Admin Geral processar.
    Cria uma 'entrega' no Admin Geral (Telemedicina/Saúde).
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Buscar registros selecionados
    registros = await db.telemedicina_fila.find(
        {
            "id": {"$in": data.registro_ids},
            "empresa_id": empresa_id,
            "status": {"$in": ["recebido", "selecionado"]}
        },
        {"_id": 0}
    ).to_list(100)
    
    if not registros:
        raise HTTPException(status_code=400, detail="Nenhum registro válido para envio")
    
    # Atualizar status para enviado_admin
    await db.telemedicina_fila.update_many(
        {"id": {"$in": [r["id"] for r in registros]}},
        {
            "$set": {
                "status": "enviado_admin",
                "enviado_admin_em": now,
                "enviado_por": user["id"],
                "updated_at": now
            }
        }
    )
    
    # Buscar dados da empresa
    empresa = await db.empresas.find_one(
        {"$or": [{"id": empresa_id}, {"tenant_id": empresa_id}]},
        {"_id": 0, "name": 1}
    )
    empresa_nome = empresa.get("name", "Empresa") if empresa else "Empresa"
    
    # Criar entrada para Admin Geral processar
    entrega = {
        "id": str(uuid.uuid4()),
        "tipo": "telemedicina_cadastros",
        "empresa_id": empresa_id,
        "empresa_nome": empresa_nome,
        "registros_ids": [r["id"] for r in registros],
        "quantidade": len(registros),
        "status": "pendente",
        "enviado_por": user["id"],
        "enviado_por_nome": user.get("name", ""),
        "created_at": now,
        "processado_em": None,
        "processado_por": None
    }
    
    await db.admin_telemedicina_entregas.insert_one(entrega)
    
    return {
        "success": True,
        "message": f"{len(registros)} cadastro(s) enviado(s) para o Admin Geral",
        "entrega_id": entrega["id"],
        "quantidade": len(registros)
    }


@router.post("/{empresa_id}/deselecionar")
async def deselecionar_registros(
    empresa_id: str,
    registro_ids: List[str],
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    RH desmarca seleção de registros.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    result = await db.telemedicina_fila.update_many(
        {
            "id": {"$in": registro_ids},
            "empresa_id": empresa_id,
            "status": "selecionado"
        },
        {
            "$set": {
                "status": "recebido",
                "selecionado_em": None,
                "updated_at": now
            }
        }
    )
    
    return {
        "success": True,
        "message": f"{result.modified_count} registro(s) desselecionado(s)"
    }


# ===================== ENDPOINTS ADMIN GERAL (Processamento) =====================

@router.get("/admin/entregas")
async def listar_entregas_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Admin Geral lista entregas pendentes de processamento.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    if user.get("role") not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Apenas Admin Geral pode acessar")
    
    entregas = await db.admin_telemedicina_entregas.find(
        {},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    
    return {"entregas": entregas}


@router.post("/admin/processar/{registro_id}")
async def processar_registro_admin(
    registro_id: str,
    data: ProcessarRegistroRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Admin Geral processa um registro (marca como processado ou erro).
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    if user.get("role") not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Apenas Admin Geral pode processar")
    
    if data.status not in ["processado", "erro"]:
        raise HTTPException(status_code=400, detail="Status deve ser 'processado' ou 'erro'")
    
    now = datetime.now(timezone.utc).isoformat()
    
    update_data = {
        "status": data.status,
        "processado_em": now,
        "processado_por": user["id"],
        "updated_at": now
    }
    
    if data.status == "erro":
        update_data["erro_mensagem"] = data.erro_mensagem or "Erro no processamento"
    
    if data.dados_processamento:
        update_data["dados_processamento"] = data.dados_processamento
    
    result = await db.telemedicina_fila.update_one(
        {"id": registro_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Registro não encontrado")
    
    return {
        "success": True,
        "message": f"Registro marcado como {data.status}"
    }


@router.post("/admin/processar-lote")
async def processar_lote_admin(
    registro_ids: List[str],
    status: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Admin Geral processa múltiplos registros de uma vez.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    if user.get("role") not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Apenas Admin Geral pode processar")
    
    if status not in ["processado", "erro"]:
        raise HTTPException(status_code=400, detail="Status deve ser 'processado' ou 'erro'")
    
    now = datetime.now(timezone.utc).isoformat()
    
    result = await db.telemedicina_fila.update_many(
        {"id": {"$in": registro_ids}},
        {
            "$set": {
                "status": status,
                "processado_em": now,
                "processado_por": user["id"],
                "updated_at": now
            }
        }
    )
    
    return {
        "success": True,
        "message": f"{result.modified_count} registro(s) processado(s)",
        "processados": result.modified_count
    }


# ===================== ENDPOINT PARA GERAR QR CODE =====================

@router.get("/{empresa_id}/qrcode-url")
async def gerar_url_qrcode(
    empresa_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Gera URL do formulário de telemedicina para QR Code.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    import os
    base_url = os.environ.get("FRONTEND_URL", "")
    if not base_url:
        # Tentar pegar do REACT_APP_BACKEND_URL
        backend_url = os.environ.get("REACT_APP_BACKEND_URL", "")
        if backend_url:
            base_url = backend_url.replace("/api", "").rstrip("/")
    
    if not base_url:
        base_url = "https://nr1social.com.br"
    
    formulario_url = f"{base_url}/telemedicina-formulario/{empresa_id}"
    
    return {
        "url": formulario_url,
        "empresa_id": empresa_id
    }


# ===================== ENDPOINTS PARA COLABORADORES COM DADOS FALTANDO =====================

@router.get("/{empresa_id}/colaboradores-pendentes")
async def listar_colaboradores_pendentes(
    empresa_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Lista colaboradores que estão faltando telefone ou dados essenciais.
    """
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    if user.get("role") not in ["admin", "empresa", "admin_empresa", "rh"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Buscar colaboradores sem telefone ou email
    colaboradores = await db.colaboradores.find(
        {
            "empresa_id": empresa_id,
            "status": {"$ne": "removido"},
            "$or": [
                {"telefone": {"$exists": False}},
                {"telefone": None},
                {"telefone": ""},
                {"email": {"$exists": False}},
                {"email": None},
                {"email": ""}
            ]
        },
        {"_id": 0, "id": 1, "nome": 1, "telefone": 1, "email": 1, "setor_nome": 1, "cargo_nome": 1}
    ).to_list(500)
    
    return {
        "colaboradores": colaboradores,
        "total": len(colaboradores)
    }
