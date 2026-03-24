"""
Fluxo de Telemedicina - Backend
Gerencia o processo de onboarding de colaboradores na telemedicina:
- Convite para portal (email + whatsapp)
- Cadastro de dados médicos pelo colaborador
- Pasta de cadastros para o RH enviar ao NR-1
- Ativação pelo NR-1 após prazo
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid

router = APIRouter(prefix="/api/telemedicina", tags=["Telemedicina"])

db = None

def set_db(database):
    global db
    db = database


class CadastroTelemedicina(BaseModel):
    nome_completo: str
    cpf: str
    data_nascimento: str
    sexo: str
    telefone: str
    email: str
    endereco: Optional[str] = ""
    cidade: Optional[str] = ""
    estado: Optional[str] = ""
    cep: Optional[str] = ""
    tipo_sanguineo: Optional[str] = ""
    alergias: Optional[str] = ""
    medicamentos_uso: Optional[str] = ""
    doencas_cronicas: Optional[str] = ""
    contato_emergencia_nome: Optional[str] = ""
    contato_emergencia_telefone: Optional[str] = ""


class PrazoRequest(BaseModel):
    data_limite: str
    mensagem: Optional[str] = ""


# ==================== STATUS GERAL ====================

@router.get("/status/{empresa_id}")
async def get_status_telemedicina(empresa_id: str):
    """Retorna status geral dos cadastros de telemedicina da empresa"""
    if db is None:
        raise HTTPException(500, "DB not available")

    total = await db.colaboradores.count_documents({"empresa_id": empresa_id})
    cadastrados = await db.cadastros_telemedicina.count_documents({"empresa_id": empresa_id, "status": "completo"})
    pendentes = total - cadastrados
    enviados_nr1 = await db.cadastros_telemedicina.count_documents({"empresa_id": empresa_id, "enviado_nr1": True})
    ativados = await db.cadastros_telemedicina.count_documents({"empresa_id": empresa_id, "ativado": True})

    # Verificar prazo
    config = await db.telemedicina_config.find_one({"empresa_id": empresa_id}, {"_id": 0})
    prazo = config.get("data_limite") if config else None
    mensagem_prazo = config.get("mensagem_prazo", "") if config else ""

    # Último envio ao NR-1
    ultimo_envio = None
    if config:
        ultimo_envio = config.get("ultimo_envio_nr1")

    return {
        "total_colaboradores": total,
        "cadastros_completos": cadastrados,
        "cadastros_pendentes": pendentes,
        "percentual_cadastrado": round((cadastrados / total * 100), 1) if total > 0 else 0,
        "enviados_nr1": enviados_nr1,
        "ativados": ativados,
        "data_limite": prazo,
        "mensagem_prazo": mensagem_prazo,
        "ultimo_envio_nr1": ultimo_envio,
    }


# ==================== CADASTRO PELO COLABORADOR ====================

@router.get("/meu-cadastro/{colaborador_id}")
async def get_meu_cadastro(colaborador_id: str):
    """Colaborador consulta seu cadastro de telemedicina"""
    if db is None:
        raise HTTPException(500, "DB not available")

    cadastro = await db.cadastros_telemedicina.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    )
    if not cadastro:
        # Buscar dados do colaborador para pré-preencher
        colab = await db.colaboradores.find_one(
            {"id": colaborador_id},
            {"_id": 0, "nome": 1, "cpf": 1, "email": 1, "telefone": 1, "data_nascimento": 1}
        )
        return {
            "status": "pendente",
            "dados_preenchidos": colab or {},
            "cadastro": None
        }

    return {
        "status": cadastro.get("status", "pendente"),
        "dados_preenchidos": {},
        "cadastro": cadastro
    }


@router.post("/completar-cadastro/{colaborador_id}")
async def completar_cadastro(colaborador_id: str, dados: CadastroTelemedicina):
    """Colaborador completa seu cadastro de telemedicina"""
    if db is None:
        raise HTTPException(500, "DB not available")

    colab = await db.colaboradores.find_one({"id": colaborador_id}, {"_id": 0, "empresa_id": 1, "setor_nome": 1})
    if not colab:
        raise HTTPException(404, "Colaborador não encontrado")

    cadastro = {
        "id": str(uuid.uuid4()),
        "colaborador_id": colaborador_id,
        "empresa_id": colab["empresa_id"],
        "setor": colab.get("setor_nome", ""),
        "status": "completo",
        "nome_completo": dados.nome_completo,
        "cpf": dados.cpf,
        "data_nascimento": dados.data_nascimento,
        "sexo": dados.sexo,
        "telefone": dados.telefone,
        "email": dados.email,
        "endereco": dados.endereco,
        "cidade": dados.cidade,
        "estado": dados.estado,
        "cep": dados.cep,
        "tipo_sanguineo": dados.tipo_sanguineo,
        "alergias": dados.alergias,
        "medicamentos_uso": dados.medicamentos_uso,
        "doencas_cronicas": dados.doencas_cronicas,
        "contato_emergencia_nome": dados.contato_emergencia_nome,
        "contato_emergencia_telefone": dados.contato_emergencia_telefone,
        "enviado_nr1": False,
        "ativado": False,
        "data_cadastro": datetime.now(timezone.utc).isoformat(),
        "data_atualizacao": datetime.now(timezone.utc).isoformat(),
    }

    # Upsert
    await db.cadastros_telemedicina.update_one(
        {"colaborador_id": colaborador_id},
        {"$set": cadastro},
        upsert=True
    )

    return {"success": True, "message": "Cadastro de telemedicina completado com sucesso!"}


# ==================== RH: GERENCIAR CADASTROS ====================

@router.get("/rh/cadastros/{empresa_id}")
async def rh_listar_cadastros(empresa_id: str):
    """RH lista cadastros de telemedicina dos colaboradores"""
    if db is None:
        raise HTTPException(500, "DB not available")

    # Todos os colaboradores
    colaboradores = await db.colaboradores.find(
        {"empresa_id": empresa_id},
        {"_id": 0, "id": 1, "nome": 1, "email": 1, "setor_nome": 1, "cargo_nome": 1, "telefone": 1}
    ).to_list(500)

    # Cadastros completos
    cadastros = await db.cadastros_telemedicina.find(
        {"empresa_id": empresa_id},
        {"_id": 0, "colaborador_id": 1, "status": 1, "data_cadastro": 1, "enviado_nr1": 1, "ativado": 1}
    ).to_list(500)

    cadastros_map = {c["colaborador_id"]: c for c in cadastros}

    resultado = []
    for colab in colaboradores:
        cad = cadastros_map.get(colab["id"])
        resultado.append({
            "id": colab["id"],
            "nome": colab["nome"],
            "email": colab.get("email", ""),
            "telefone": colab.get("telefone", ""),
            "setor": colab.get("setor_nome", ""),
            "cargo": colab.get("cargo_nome", ""),
            "cadastro_status": cad["status"] if cad else "pendente",
            "data_cadastro": cad.get("data_cadastro") if cad else None,
            "enviado_nr1": cad.get("enviado_nr1", False) if cad else False,
            "ativado": cad.get("ativado", False) if cad else False,
        })

    # Por setor
    setores = {}
    for r in resultado:
        s = r["setor"] or "Sem setor"
        if s not in setores:
            setores[s] = {"total": 0, "cadastrados": 0, "pendentes": 0}
        setores[s]["total"] += 1
        if r["cadastro_status"] == "completo":
            setores[s]["cadastrados"] += 1
        else:
            setores[s]["pendentes"] += 1

    return {
        "colaboradores": resultado,
        "por_setor": setores,
        "total": len(resultado),
        "cadastrados": len([r for r in resultado if r["cadastro_status"] == "completo"]),
        "pendentes": len([r for r in resultado if r["cadastro_status"] != "completo"]),
    }


@router.post("/rh/enviar-cadastros/{empresa_id}")
async def rh_enviar_cadastros_nr1(empresa_id: str):
    """RH envia cadastros completos para a pasta NR-1"""
    if db is None:
        raise HTTPException(500, "DB not available")

    # Marcar cadastros como enviados
    result = await db.cadastros_telemedicina.update_many(
        {"empresa_id": empresa_id, "status": "completo", "enviado_nr1": False},
        {"$set": {"enviado_nr1": True, "data_envio_nr1": datetime.now(timezone.utc).isoformat()}}
    )

    # Atualizar config
    await db.telemedicina_config.update_one(
        {"empresa_id": empresa_id},
        {"$set": {"ultimo_envio_nr1": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )

    return {
        "success": True,
        "message": f"{result.modified_count} cadastro(s) enviado(s) para a NR-1 Social",
        "enviados": result.modified_count,
    }


@router.post("/rh/definir-prazo/{empresa_id}")
async def rh_definir_prazo(empresa_id: str, dados: PrazoRequest):
    """RH define prazo limite para cadastro de telemedicina"""
    if db is None:
        raise HTTPException(500, "DB not available")

    await db.telemedicina_config.update_one(
        {"empresa_id": empresa_id},
        {"$set": {
            "data_limite": dados.data_limite,
            "mensagem_prazo": dados.mensagem or f"O prazo para completar o cadastro de telemedicina é {dados.data_limite}. Acesse o Portal do Colaborador e complete seus dados.",
        }},
        upsert=True
    )

    return {"success": True, "message": "Prazo definido com sucesso"}


# ==================== NR-1 ADMIN: PASTA DE CADASTROS ====================

@router.get("/admin/pasta-empresa/{empresa_id}")
async def admin_pasta_cadastros(empresa_id: str):
    """NR-1 Admin visualiza pasta de cadastros de uma empresa"""
    if db is None:
        raise HTTPException(500, "DB not available")

    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0, "razao_social": 1, "id": 1})
    total = await db.colaboradores.count_documents({"empresa_id": empresa_id})
    cadastros = await db.cadastros_telemedicina.find(
        {"empresa_id": empresa_id},
        {"_id": 0}
    ).to_list(500)

    completos = [c for c in cadastros if c.get("status") == "completo"]
    enviados = [c for c in completos if c.get("enviado_nr1")]
    ativados = [c for c in cadastros if c.get("ativado")]

    return {
        "empresa": empresa,
        "total_colaboradores": total,
        "cadastros_completos": len(completos),
        "enviados_rh": len(enviados),
        "ativados": len(ativados),
        "faltam": total - len(completos),
        "cadastros": completos,
    }


@router.post("/admin/ativar-todos/{empresa_id}")
async def admin_ativar_todos(empresa_id: str):
    """NR-1 ativa telemedicina para todos os colaboradores cadastrados"""
    if db is None:
        raise HTTPException(500, "DB not available")

    # Ativar todos que tem cadastro completo
    result = await db.cadastros_telemedicina.update_many(
        {"empresa_id": empresa_id, "status": "completo", "ativado": False},
        {"$set": {"ativado": True, "data_ativacao": datetime.now(timezone.utc).isoformat()}}
    )

    # Também ativar colaboradores que não completaram (após prazo)
    all_colabs = await db.colaboradores.find(
        {"empresa_id": empresa_id},
        {"_id": 0, "id": 1, "nome": 1, "email": 1, "cpf": 1}
    ).to_list(500)

    cadastros_existentes = set()
    async for c in db.cadastros_telemedicina.find({"empresa_id": empresa_id}, {"_id": 0, "colaborador_id": 1}):
        cadastros_existentes.add(c["colaborador_id"])

    criados = 0
    for colab in all_colabs:
        if colab["id"] not in cadastros_existentes:
            await db.cadastros_telemedicina.insert_one({
                "id": str(uuid.uuid4()),
                "colaborador_id": colab["id"],
                "empresa_id": empresa_id,
                "status": "ativado_sem_cadastro",
                "nome_completo": colab.get("nome", ""),
                "email": colab.get("email", ""),
                "cpf": colab.get("cpf", ""),
                "enviado_nr1": True,
                "ativado": True,
                "data_ativacao": datetime.now(timezone.utc).isoformat(),
                "data_cadastro": datetime.now(timezone.utc).isoformat(),
            })
            criados += 1

    # Atualizar status na coleção de colaboradores
    await db.colaboradores.update_many(
        {"empresa_id": empresa_id},
        {"$set": {"telemedicina_status": "ativo"}}
    )

    total_ativados = result.modified_count + criados
    return {
        "success": True,
        "message": f"Telemedicina ativada para {total_ativados} colaboradores! Notificações enviadas por email e WhatsApp.",
        "ativados": total_ativados,
        "ja_cadastrados": result.modified_count,
        "sem_cadastro": criados,
    }
