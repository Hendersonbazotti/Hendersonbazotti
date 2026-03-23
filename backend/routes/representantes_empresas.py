"""
Rotas para o novo modelo de Representantes - Indicação de Empresas
Comissão: 25% sobre R$39,70 por funcionário/mês das empresas ativas
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import secrets
from motor.motor_asyncio import AsyncIOMotorClient
import os

router = APIRouter(prefix="/representantes-empresas", tags=["Representantes Empresas"])

# Conexão com o banco
MONGO_URL = os.environ.get("MONGO_URL")
DB_NAME = os.environ.get("DB_NAME", "nr1social_db")
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Constantes
VALOR_POR_FUNCIONARIO = 39.70
PERCENTUAL_COMISSAO = 0.25  # 25%


class IndicacaoEmpresaCreate(BaseModel):
    empresa_nome: str
    contato_nome: str
    contato_email: EmailStr
    contato_telefone: str
    cidade: Optional[str] = None
    estado: Optional[str] = None
    mensagem_personalizada: Optional[str] = None


class DadosBancariosUpdate(BaseModel):
    banco: str
    agencia: str
    conta: str
    tipo_conta: str
    titular: str
    cpf_cnpj: str
    pix_tipo: Optional[str] = None
    pix_chave: Optional[str] = None


async def get_current_representante(token: str = None):
    """Dependency para obter o representante atual"""
    from routes.auth import get_current_user
    # Esta função será chamada com o token do header
    # Por simplicidade, vamos buscar diretamente
    return None


async def get_representante_by_user_id(user_id: str):
    """Buscar representante pelo user_id"""
    rep = await db.representantes.find_one({"user_id": user_id}, {"_id": 0})
    if not rep:
        # Tentar buscar pelo ID direto
        rep = await db.representantes.find_one({"id": user_id}, {"_id": 0})
    return rep


@router.get("/dashboard/{representante_id}")
async def get_dashboard_representante(representante_id: str):
    """
    Retorna dados do dashboard do representante com a nova lógica:
    - Empresas indicadas (pendentes)
    - Empresas ativas (convertidas)
    - Comissões a receber
    - Comissões confirmadas (após baixa do admin)
    """
    
    # Buscar representante
    representante = await db.representantes.find_one(
        {"$or": [{"id": representante_id}, {"user_id": representante_id}]},
        {"_id": 0}
    )
    
    if not representante:
        raise HTTPException(status_code=404, detail="Representante não encontrado")
    
    rep_id = representante.get("id")
    
    # Buscar indicações de empresas
    indicacoes_cursor = db.representante_indicacoes_empresas.find(
        {"representante_id": rep_id},
        {"_id": 0}
    ).sort("created_at", -1)
    indicacoes = await indicacoes_cursor.to_list(length=100)
    
    # Separar por status
    empresas_pendentes = [i for i in indicacoes if i.get("status") in ["enviado", "cadastrado", "em_teste"]]
    empresas_ativas = [i for i in indicacoes if i.get("status") == "ativo"]
    
    # Calcular comissões
    comissao_a_receber = 0.0
    comissao_confirmada = 0.0
    
    for empresa in empresas_ativas:
        num_funcionarios = empresa.get("num_funcionarios", 0)
        valor_mensal = num_funcionarios * VALOR_POR_FUNCIONARIO
        comissao_empresa = valor_mensal * PERCENTUAL_COMISSAO
        
        if empresa.get("pagamento_confirmado", False):
            comissao_confirmada += comissao_empresa
        else:
            comissao_a_receber += comissao_empresa
    
    # Buscar dados bancários
    dados_bancarios = representante.get("dados_bancarios", {})
    
    # Histórico de pagamentos recebidos
    pagamentos_cursor = db.representante_pagamentos.find(
        {"representante_id": rep_id},
        {"_id": 0}
    ).sort("data_pagamento", -1).limit(10)
    historico_pagamentos = await pagamentos_cursor.to_list(length=10)
    
    total_recebido = sum(p.get("valor", 0) for p in historico_pagamentos if p.get("status") == "pago")
    
    return {
        "representante": {
            "id": rep_id,
            "nome": representante.get("nome"),
            "email": representante.get("email"),
            "codigo_referencia": representante.get("codigo_referencia") or representante.get("code"),
            "link_indicacao": f"/criar-conta?rep={representante.get('codigo_referencia') or representante.get('code')}"
        },
        "stats": {
            "total_indicacoes": len(indicacoes),
            "empresas_pendentes": len(empresas_pendentes),
            "empresas_ativas": len(empresas_ativas),
            "comissao_a_receber": round(comissao_a_receber, 2),
            "comissao_confirmada": round(comissao_confirmada, 2),
            "total_recebido": round(total_recebido, 2)
        },
        "empresas_pendentes": empresas_pendentes,
        "empresas_ativas": empresas_ativas,
        "dados_bancarios": dados_bancarios,
        "historico_pagamentos": historico_pagamentos,
        "config": {
            "valor_por_funcionario": VALOR_POR_FUNCIONARIO,
            "percentual_comissao": PERCENTUAL_COMISSAO * 100
        }
    }


@router.post("/indicar-empresa/{representante_id}")
async def criar_indicacao_empresa(representante_id: str, data: IndicacaoEmpresaCreate):
    """
    Cria uma nova indicação de empresa pelo representante.
    A empresa fica como 'pendente' até se cadastrar e ativar.
    """
    
    # Buscar representante
    representante = await db.representantes.find_one(
        {"$or": [{"id": representante_id}, {"user_id": representante_id}]},
        {"_id": 0}
    )
    
    if not representante:
        raise HTTPException(status_code=404, detail="Representante não encontrado")
    
    rep_id = representante.get("id")
    indicacao_code = secrets.token_urlsafe(8)
    
    indicacao = {
        "id": str(uuid.uuid4()),
        "representante_id": rep_id,
        "representante_nome": representante.get("nome"),
        "code": indicacao_code,
        "empresa_nome": data.empresa_nome,
        "contato_nome": data.contato_nome,
        "contato_email": data.contato_email,
        "contato_telefone": data.contato_telefone,
        "cidade": data.cidade,
        "estado": data.estado.upper()[:2] if data.estado else None,
        "mensagem_personalizada": data.mensagem_personalizada,
        "status": "enviado",  # enviado → cadastrado → em_teste → ativo / expirado / cancelado
        "link_indicacao": f"/criar-conta?rep={representante.get('codigo_referencia') or representante.get('code')}&ind={indicacao_code}",
        "empresa_id": None,  # Preenchido quando a empresa se cadastrar
        "num_funcionarios": 0,
        "valor_mensal": 0.0,
        "comissao_mensal": 0.0,
        "pagamento_confirmado": False,
        "data_ativacao": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.representante_indicacoes_empresas.insert_one(indicacao)
    
    # Criar notificação
    await db.representante_notificacoes.insert_one({
        "id": str(uuid.uuid4()),
        "representante_id": rep_id,
        "tipo": "indicacao_enviada",
        "titulo": "Nova Indicação Criada",
        "mensagem": f"Indicação para {data.empresa_nome} criada. Envie o link para o contato.",
        "lida": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "success": True,
        "indicacao": {k: v for k, v in indicacao.items() if k != "_id"},
        "message": "Indicação criada com sucesso! Envie o link para a empresa."
    }


@router.put("/dados-bancarios/{representante_id}")
async def atualizar_dados_bancarios(representante_id: str, data: DadosBancariosUpdate):
    """Atualiza dados bancários do representante"""
    
    dados = {
        "banco": data.banco,
        "agencia": data.agencia,
        "conta": data.conta,
        "tipo_conta": data.tipo_conta,
        "titular": data.titular,
        "cpf_cnpj": data.cpf_cnpj,
        "pix_tipo": data.pix_tipo,
        "pix_chave": data.pix_chave,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    result = await db.representantes.update_one(
        {"$or": [{"id": representante_id}, {"user_id": representante_id}]},
        {"$set": {"dados_bancarios": dados}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Representante não encontrado")
    
    return {"success": True, "message": "Dados bancários atualizados"}


@router.get("/notificacoes/{representante_id}")
async def get_notificacoes(representante_id: str):
    """Retorna notificações do representante"""
    
    # Buscar representante
    representante = await db.representantes.find_one(
        {"$or": [{"id": representante_id}, {"user_id": representante_id}]},
        {"_id": 0, "id": 1}
    )
    
    if not representante:
        return {"notificacoes": [], "nao_lidas": 0}
    
    rep_id = representante.get("id")
    
    notificacoes_cursor = db.representante_notificacoes.find(
        {"representante_id": rep_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(20)
    
    notificacoes = await notificacoes_cursor.to_list(length=20)
    nao_lidas = sum(1 for n in notificacoes if not n.get("lida", False))
    
    return {
        "notificacoes": notificacoes,
        "nao_lidas": nao_lidas
    }


@router.put("/notificacoes/{representante_id}/marcar-lidas")
async def marcar_notificacoes_lidas(representante_id: str):
    """Marca todas notificações como lidas"""
    
    representante = await db.representantes.find_one(
        {"$or": [{"id": representante_id}, {"user_id": representante_id}]},
        {"_id": 0, "id": 1}
    )
    
    if representante:
        await db.representante_notificacoes.update_many(
            {"representante_id": representante.get("id")},
            {"$set": {"lida": True}}
        )
    
    return {"success": True}


# ========== ADMIN ENDPOINTS ==========

@router.get("/admin/empresas-ativas")
async def admin_listar_empresas_ativas():
    """
    Lista todas as empresas ativas indicadas por representantes.
    Usado pelo admin para dar baixa nos pagamentos.
    """
    
    indicacoes_cursor = db.representante_indicacoes_empresas.find(
        {"status": "ativo"},
        {"_id": 0}
    ).sort("data_ativacao", -1)
    
    indicacoes = await indicacoes_cursor.to_list(length=500)
    
    # Agrupar por representante
    por_representante = {}
    for ind in indicacoes:
        rep_id = ind.get("representante_id")
        if rep_id not in por_representante:
            por_representante[rep_id] = {
                "representante_id": rep_id,
                "representante_nome": ind.get("representante_nome"),
                "empresas": [],
                "total_a_receber": 0.0,
                "total_confirmado": 0.0
            }
        
        por_representante[rep_id]["empresas"].append(ind)
        
        comissao = ind.get("comissao_mensal", 0)
        if ind.get("pagamento_confirmado"):
            por_representante[rep_id]["total_confirmado"] += comissao
        else:
            por_representante[rep_id]["total_a_receber"] += comissao
    
    return {
        "total_empresas_ativas": len(indicacoes),
        "por_representante": list(por_representante.values())
    }


@router.post("/admin/confirmar-pagamento/{indicacao_id}")
async def admin_confirmar_pagamento_empresa(indicacao_id: str):
    """
    Admin confirma que a empresa pagou a mensalidade.
    Isso libera a comissão para o representante.
    """
    
    indicacao = await db.representante_indicacoes_empresas.find_one(
        {"id": indicacao_id},
        {"_id": 0}
    )
    
    if not indicacao:
        raise HTTPException(status_code=404, detail="Indicação não encontrada")
    
    if indicacao.get("status") != "ativo":
        raise HTTPException(status_code=400, detail="Empresa não está ativa")
    
    # Marcar pagamento como confirmado
    await db.representante_indicacoes_empresas.update_one(
        {"id": indicacao_id},
        {"$set": {
            "pagamento_confirmado": True,
            "data_confirmacao_pagamento": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Notificar representante
    await db.representante_notificacoes.insert_one({
        "id": str(uuid.uuid4()),
        "representante_id": indicacao.get("representante_id"),
        "tipo": "pagamento_confirmado",
        "titulo": "Pagamento Confirmado",
        "mensagem": f"A mensalidade da empresa {indicacao.get('empresa_nome')} foi confirmada. Sua comissão de R$ {indicacao.get('comissao_mensal', 0):.2f} será paga em breve.",
        "lida": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "success": True,
        "message": f"Pagamento da empresa {indicacao.get('empresa_nome')} confirmado"
    }


@router.post("/admin/desfazer-confirmacao/{indicacao_id}")
async def admin_desfazer_confirmacao(indicacao_id: str):
    """Admin desfaz confirmação de pagamento"""
    
    result = await db.representante_indicacoes_empresas.update_one(
        {"id": indicacao_id},
        {"$set": {
            "pagamento_confirmado": False,
            "data_confirmacao_pagamento": None
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Indicação não encontrada")
    
    return {"success": True, "message": "Confirmação desfeita"}


# ========== WEBHOOK PARA ATIVAÇÃO DE EMPRESA ==========

@router.post("/webhook/empresa-ativada")
async def webhook_empresa_ativada(empresa_id: str, num_funcionarios: int, codigo_representante: str = None):
    """
    Chamado quando uma empresa é ativada após o período de teste.
    Atualiza o status da indicação e calcula a comissão.
    """
    
    # Buscar indicação pelo código do representante ou empresa_id
    indicacao = None
    
    if codigo_representante:
        # Buscar representante pelo código
        representante = await db.representantes.find_one(
            {"$or": [
                {"codigo_referencia": codigo_representante},
                {"code": codigo_representante}
            ]},
            {"_id": 0, "id": 1}
        )
        
        if representante:
            # Buscar indicação mais recente deste representante que ainda não foi ativada
            indicacao = await db.representante_indicacoes_empresas.find_one(
                {
                    "representante_id": representante.get("id"),
                    "status": {"$in": ["enviado", "cadastrado", "em_teste"]}
                },
                {"_id": 0},
                sort=[("created_at", -1)]
            )
    
    if not indicacao:
        return {"success": False, "message": "Indicação não encontrada"}
    
    # Calcular comissão
    valor_mensal = num_funcionarios * VALOR_POR_FUNCIONARIO
    comissao_mensal = valor_mensal * PERCENTUAL_COMISSAO
    
    # Atualizar indicação
    await db.representante_indicacoes_empresas.update_one(
        {"id": indicacao.get("id")},
        {"$set": {
            "status": "ativo",
            "empresa_id": empresa_id,
            "num_funcionarios": num_funcionarios,
            "valor_mensal": round(valor_mensal, 2),
            "comissao_mensal": round(comissao_mensal, 2),
            "data_ativacao": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Notificar representante
    await db.representante_notificacoes.insert_one({
        "id": str(uuid.uuid4()),
        "representante_id": indicacao.get("representante_id"),
        "tipo": "empresa_ativada",
        "titulo": "Empresa Ativada!",
        "mensagem": f"A empresa {indicacao.get('empresa_nome')} foi ativada com {num_funcionarios} funcionários. Sua comissão mensal será de R$ {comissao_mensal:.2f}.",
        "lida": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "success": True,
        "message": f"Empresa ativada. Comissão: R$ {comissao_mensal:.2f}/mês"
    }
