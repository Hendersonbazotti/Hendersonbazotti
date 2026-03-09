"""
Rotas para gestão de adesão à telemedicina do Portal do Colaborador.
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/api/portal-colaborador/telemedicina", tags=["Portal Telemedicina"])

# MongoDB connection
client = MongoClient(os.environ.get("MONGO_URL"))
db = client[os.environ.get("DB_NAME", "nr1_social")]

# Campos obrigatórios para adesão
CAMPOS_OBRIGATORIOS = [
    "nome_completo",
    "cpf", 
    "celular",
    "data_nascimento",
    "cep",
    "rua",
    "numero",
    "cidade_residencia",
    "estado"
]

CAMPOS_LABELS = {
    "nome_completo": "Nome Completo",
    "cpf": "CPF",
    "celular": "Telefone/WhatsApp",
    "data_nascimento": "Data de Nascimento",
    "cep": "CEP",
    "rua": "Rua/Logradouro",
    "numero": "Número",
    "cidade_residencia": "Cidade",
    "estado": "Estado (UF)"
}


class SolicitacaoAdesaoRequest(BaseModel):
    colaborador_id: str
    aceite_termos: bool = False
    observacoes: Optional[str] = None


class SolicitacaoAdesaoResponse(BaseModel):
    success: bool
    message: str
    solicitacao_id: Optional[str] = None
    status: Optional[str] = None


@router.get("/verificar-cadastro/{colaborador_id}")
async def verificar_cadastro_completo(colaborador_id: str):
    """
    Verifica se o cadastro do colaborador está completo para adesão.
    Retorna os campos faltantes se houver.
    """
    colaborador = db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0}
    )
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Verificar campos obrigatórios
    campos_faltantes = []
    campos_preenchidos = []
    
    for campo in CAMPOS_OBRIGATORIOS:
        valor = colaborador.get(campo)
        if valor and str(valor).strip():
            campos_preenchidos.append({
                "campo": campo,
                "label": CAMPOS_LABELS.get(campo, campo),
                "valor": valor
            })
        else:
            campos_faltantes.append({
                "campo": campo,
                "label": CAMPOS_LABELS.get(campo, campo)
            })
    
    cadastro_completo = len(campos_faltantes) == 0
    percentual = round((len(campos_preenchidos) / len(CAMPOS_OBRIGATORIOS)) * 100)
    
    # Verificar se já existe solicitação
    solicitacao_existente = db.telemedicina_adesoes.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0, "id": 1, "status": 1, "created_at": 1}
    )
    
    status_adesao = None
    if solicitacao_existente:
        status_adesao = solicitacao_existente.get("status")
    
    return {
        "cadastro_completo": cadastro_completo,
        "percentual": percentual,
        "campos_preenchidos": campos_preenchidos,
        "campos_faltantes": campos_faltantes,
        "total_campos": len(CAMPOS_OBRIGATORIOS),
        "colaborador": {
            "id": colaborador.get("id"),
            "nome_completo": colaborador.get("nome_completo"),
            "email": colaborador.get("email"),
            "cpf": colaborador.get("cpf"),
            "celular": colaborador.get("celular"),
            "empresa": colaborador.get("empresa"),
            "cidade_residencia": colaborador.get("cidade_residencia"),
            "estado": colaborador.get("estado")
        },
        "solicitacao_existente": solicitacao_existente is not None,
        "status_adesao": status_adesao
    }


@router.get("/status-adesao/{colaborador_id}")
async def get_status_adesao(colaborador_id: str):
    """
    Retorna o status atual da adesão do colaborador.
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        return {
            "tem_solicitacao": False,
            "status": None,
            "pode_solicitar": True
        }
    
    return {
        "tem_solicitacao": True,
        "solicitacao_id": solicitacao.get("id"),
        "status": solicitacao.get("status"),
        "status_label": get_status_label(solicitacao.get("status")),
        "data_solicitacao": solicitacao.get("created_at"),
        "data_aprovacao": solicitacao.get("aprovado_em"),
        "aprovado_por": solicitacao.get("aprovado_por"),
        "pode_solicitar": False,
        "pode_consultar": solicitacao.get("status") == "ativo"
    }


def get_status_label(status: str) -> str:
    """Retorna o label amigável do status."""
    labels = {
        "aguardando_rh": "Aguardando aprovação do RH",
        "aprovado": "Aprovado",
        "ativo": "Ativo - Pronto para consultar",
        "rejeitado": "Solicitação não aprovada",
        "cancelado": "Cancelado"
    }
    return labels.get(status, status)


@router.post("/solicitar-adesao")
async def solicitar_adesao(request: SolicitacaoAdesaoRequest):
    """
    Registra uma nova solicitação de adesão à telemedicina.
    """
    colaborador_id = request.colaborador_id
    
    # Verificar se colaborador existe
    colaborador = db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0}
    )
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Verificar se cadastro está completo
    for campo in CAMPOS_OBRIGATORIOS:
        valor = colaborador.get(campo)
        if not valor or not str(valor).strip():
            raise HTTPException(
                status_code=400, 
                detail=f"Cadastro incompleto. Campo obrigatório faltando: {CAMPOS_LABELS.get(campo, campo)}"
            )
    
    # Verificar se já existe solicitação pendente ou ativa
    solicitacao_existente = db.telemedicina_adesoes.find_one({
        "colaborador_id": colaborador_id,
        "status": {"$in": ["aguardando_rh", "aprovado", "ativo"]}
    })
    
    if solicitacao_existente:
        status = solicitacao_existente.get("status")
        if status == "ativo":
            raise HTTPException(
                status_code=400, 
                detail="Você já possui adesão ativa à telemedicina."
            )
        elif status in ["aguardando_rh", "aprovado"]:
            raise HTTPException(
                status_code=400, 
                detail="Você já possui uma solicitação em análise."
            )
    
    # Verificar aceite dos termos
    if not request.aceite_termos:
        raise HTTPException(
            status_code=400,
            detail="É necessário aceitar os termos de adesão."
        )
    
    # Criar nova solicitação
    solicitacao_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    solicitacao = {
        "id": solicitacao_id,
        "colaborador_id": colaborador_id,
        "colaborador_nome": colaborador.get("nome_completo"),
        "colaborador_email": colaborador.get("email"),
        "colaborador_cpf": colaborador.get("cpf"),
        "colaborador_celular": colaborador.get("celular"),
        "empresa_id": colaborador.get("empresa_id"),
        "empresa_nome": colaborador.get("empresa"),
        "status": "aguardando_rh",
        "aceite_termos": True,
        "aceite_termos_data": now.isoformat(),
        "observacoes": request.observacoes,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
        # Campos para aprovação (preenchidos depois)
        "aprovado_por": None,
        "aprovado_em": None,
        "motivo_rejeicao": None,
        # Campos para integração com plataforma médica (preenchidos depois)
        "plataforma_usuario": None,
        "plataforma_senha_temp": None,
        "plataforma_integrado_em": None
    }
    
    db.telemedicina_adesoes.insert_one(solicitacao)
    
    # Remover _id para retorno
    solicitacao.pop("_id", None)
    
    return {
        "success": True,
        "message": "Solicitação de adesão enviada com sucesso! Aguarde a aprovação do RH.",
        "solicitacao_id": solicitacao_id,
        "status": "aguardando_rh",
        "status_label": "Aguardando aprovação do RH",
        "data_solicitacao": now.isoformat()
    }


@router.get("/minhas-solicitacoes/{colaborador_id}")
async def listar_minhas_solicitacoes(colaborador_id: str):
    """
    Lista todas as solicitações de adesão do colaborador.
    """
    solicitacoes = list(db.telemedicina_adesoes.find(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    ).sort("created_at", -1))
    
    for s in solicitacoes:
        s["status_label"] = get_status_label(s.get("status"))
    
    return {
        "solicitacoes": solicitacoes,
        "total": len(solicitacoes)
    }
