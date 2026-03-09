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

# ============ BLOCO 10: CONFIGURAÇÃO DE COBRANÇA ============

# Cenários de cobrança
CENARIOS_COBRANCA = {
    "empresa_paga": {
        "codigo": "empresa_paga",
        "nome": "Empresa Custeia",
        "descricao": "O benefício é custeado integralmente pela empresa",
        "valor_colaborador": 0.0,
        "valor_empresa_ate_500": 39.80,
        "valor_empresa_acima_500": 35.80,
        "composicao": {
            "telemedicina": 29.90,
            "plataforma": 9.90
        },
        "requer_aceite": False,
        "forma_pagamento": None
    },
    "desconto_folha": {
        "codigo": "desconto_folha",
        "nome": "Desconto em Folha",
        "descricao": "O valor será descontado mensalmente da folha de pagamento",
        "valor_colaborador": 29.90,
        "valor_empresa": 0.0,
        "requer_aceite": True,
        "forma_pagamento": "desconto_folha"
    },
    "pagamento_portal": {
        "codigo": "pagamento_portal",
        "nome": "Pagamento no Portal",
        "descricao": "A mensalidade é paga diretamente pelo colaborador no portal",
        "valor_colaborador": 29.90,
        "valor_empresa": 0.0,
        "requer_aceite": True,
        "forma_pagamento": "portal",
        "meios_pagamento": ["pix", "qrcode", "boleto"]
    }
}

# BLOCO 11: Configuração de cobrança de familiares
COBRANCA_FAMILIARES = {
    "valor_por_familiar": 19.90,
    "descricao": "Valor mensal por dependente/familiar",
    "parentescos_permitidos": [
        "Cônjuge",
        "Filho(a)",
        "Pai/Mãe",
        "Enteado(a)",
        "Companheiro(a)",
        "Outro"
    ]
}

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
    Inclui informações sobre primeiro acesso (BLOCO 08).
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
    
    # Verificar se pode consultar (BLOCO 07)
    # Regra: RH aprovou E cadastro processado na plataforma
    status = solicitacao.get("status")
    pode_consultar = status in ["cadastrado_plataforma_medica", "ativo"]
    
    # BLOCO 08: Verificar status de primeiro acesso
    primeiro_acesso_realizado = solicitacao.get("primeiro_acesso_realizado", False)
    credenciais_enviadas = solicitacao.get("credenciais_enviadas", False)
    data_primeiro_acesso = solicitacao.get("data_primeiro_acesso")
    
    # Determinar estado do botão consultar
    estado_consultar = "nao_disponivel"
    mensagem_consultar = ""
    
    if status == "aguardando_rh":
        estado_consultar = "aguardando_rh"
        mensagem_consultar = "Aguardando aprovação do RH"
    elif status == "aprovado_rh":
        estado_consultar = "aprovado_rh"
        mensagem_consultar = "Aprovado pelo RH, aguardando encaminhamento"
    elif status == "enviado_admin_geral":
        estado_consultar = "em_processamento"
        mensagem_consultar = "Em processamento administrativo"
    elif status == "processando":
        estado_consultar = "em_processamento"
        mensagem_consultar = "Preparando seu acesso à plataforma"
    elif status == "cadastrado_plataforma_medica":
        # BLOCO 08: Diferenciar primeiro acesso vs acesso regular
        if not primeiro_acesso_realizado:
            estado_consultar = "primeiro_acesso"
            mensagem_consultar = "Seu acesso está liberado! Use as credenciais enviadas por e-mail"
        else:
            estado_consultar = "habilitado"
            mensagem_consultar = "Acesso liberado! Você pode consultar"
    elif status == "ativo":
        estado_consultar = "habilitado"
        mensagem_consultar = "Acesso ativo. Consulte quando precisar"
    elif status == "rejeitado":
        estado_consultar = "rejeitado"
        mensagem_consultar = "Solicitação não aprovada. Contate o RH"
    
    return {
        "tem_solicitacao": True,
        "solicitacao_id": solicitacao.get("id"),
        "status": status,
        "status_label": get_status_label(status),
        "data_solicitacao": solicitacao.get("created_at"),
        "data_aprovacao": solicitacao.get("aprovado_rh_em"),
        "aprovado_por": solicitacao.get("aprovado_rh_por_nome"),
        "data_cadastro_plataforma": solicitacao.get("cadastrado_plataforma_em"),
        "pode_solicitar": False,
        "pode_consultar": pode_consultar,
        "estado_consultar": estado_consultar,
        "mensagem_consultar": mensagem_consultar,
        # BLOCO 08: Informações de primeiro acesso
        "primeiro_acesso": {
            "realizado": primeiro_acesso_realizado,
            "data": data_primeiro_acesso,
            "credenciais_enviadas": credenciais_enviadas,
            "email_credenciais": solicitacao.get("email_credenciais"),
            "link_plataforma": solicitacao.get("link_plataforma_medica", "https://telemedicina.plataforma.com.br/login")
        },
        # BLOCO 09: Informações de acessos recorrentes
        "acessos": {
            "total": solicitacao.get("total_acessos", 1 if primeiro_acesso_realizado else 0),
            "ultimo_acesso": solicitacao.get("ultimo_acesso"),
            "modo": "recorrente" if primeiro_acesso_realizado else "primeiro_acesso"
        },
        # BLOCO 10: Informações de cobrança
        "cobranca": {
            "cenario": solicitacao.get("cenario_cobranca"),
            "valor_mensalidade": solicitacao.get("valor_mensalidade", 0.0),
            "forma_pagamento": solicitacao.get("forma_pagamento"),
            "aceite_registrado": solicitacao.get("aceite_cobranca_registrado", False),
            "data_aceite": solicitacao.get("data_aceite_cobranca")
        }
    }


def get_status_label(status: str) -> str:
    """Retorna o label amigável do status."""
    labels = {
        "aguardando_rh": "Aguardando aprovação do RH",
        "aprovado_rh": "Aprovado pelo RH",
        "enviado_admin_geral": "Enviado ao Administrador",
        "processando": "Em processamento",
        "cadastrado_plataforma_medica": "Cadastrado na plataforma médica",
        "aprovado": "Aprovado",
        "ativo": "Ativo - Pronto para consultar",
        "rejeitado": "Solicitação não aprovada",
        "cancelado": "Cancelado"
    }
    return labels.get(status, status)


@router.post("/registrar-primeiro-acesso/{solicitacao_id}")
async def registrar_primeiro_acesso(solicitacao_id: str):
    """
    BLOCO 08: Registra que o colaborador realizou o primeiro acesso à plataforma médica.
    Este endpoint é chamado quando o colaborador clica em "Consultar" pela primeira vez
    e é redirecionado para a plataforma médica.
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"id": solicitacao_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if solicitacao.get("status") not in ["cadastrado_plataforma_medica", "ativo"]:
        raise HTTPException(
            status_code=400,
            detail="Colaborador ainda não está habilitado para acesso"
        )
    
    # Se já realizou primeiro acesso, apenas retornar sucesso
    if solicitacao.get("primeiro_acesso_realizado"):
        return {
            "success": True,
            "message": "Primeiro acesso já registrado anteriormente",
            "data_primeiro_acesso": solicitacao.get("data_primeiro_acesso"),
            "link_plataforma": solicitacao.get("link_plataforma_medica", "https://telemedicina.plataforma.com.br/login")
        }
    
    now = datetime.now(timezone.utc)
    
    # Registrar primeiro acesso
    historico_entry = {
        "data": now.isoformat(),
        "status_anterior": solicitacao.get("status"),
        "status_novo": solicitacao.get("status"),
        "acao": "primeiro_acesso_realizado",
        "observacao": "Colaborador acessou a plataforma médica pela primeira vez"
    }
    
    db.telemedicina_adesoes.update_one(
        {"id": solicitacao_id},
        {
            "$set": {
                "primeiro_acesso_realizado": True,
                "data_primeiro_acesso": now.isoformat(),
                "updated_at": now.isoformat()
            },
            "$push": {
                "historico": historico_entry
            }
        }
    )
    
    return {
        "success": True,
        "message": "Primeiro acesso registrado com sucesso!",
        "data_primeiro_acesso": now.isoformat(),
        "link_plataforma": solicitacao.get("link_plataforma_medica", "https://telemedicina.plataforma.com.br/login"),
        "instrucoes": "Utilize as credenciais enviadas por e-mail para fazer login na plataforma de telemedicina."
    }


@router.post("/registrar-acesso/{solicitacao_id}")
async def registrar_acesso(solicitacao_id: str):
    """
    BLOCO 09: Registra um acesso recorrente à plataforma médica.
    Este endpoint é chamado nos acessos seguintes ao primeiro.
    Útil para métricas e histórico de uso.
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"id": solicitacao_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if solicitacao.get("status") not in ["cadastrado_plataforma_medica", "ativo"]:
        raise HTTPException(
            status_code=400,
            detail="Colaborador ainda não está habilitado para acesso"
        )
    
    now = datetime.now(timezone.utc)
    
    # Incrementar contador de acessos
    total_acessos = solicitacao.get("total_acessos", 1) + 1
    
    # Registrar acesso no histórico de acessos (não no histórico principal)
    acesso_entry = {
        "data": now.isoformat(),
        "tipo": "acesso_recorrente"
    }
    
    db.telemedicina_adesoes.update_one(
        {"id": solicitacao_id},
        {
            "$set": {
                "ultimo_acesso": now.isoformat(),
                "total_acessos": total_acessos,
                "updated_at": now.isoformat()
            },
            "$push": {
                "historico_acessos": acesso_entry
            }
        }
    )
    
    return {
        "success": True,
        "message": "Acesso registrado",
        "total_acessos": total_acessos,
        "ultimo_acesso": now.isoformat()
    }


@router.get("/link-plataforma/{colaborador_id}")
async def get_link_plataforma(colaborador_id: str):
    """
    BLOCO 08: Retorna o link da plataforma médica e informações para acesso.
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if solicitacao.get("status") not in ["cadastrado_plataforma_medica", "ativo"]:
        raise HTTPException(
            status_code=400,
            detail="Colaborador ainda não está habilitado para acesso"
        )
    
    # Buscar dados do colaborador para personalizar
    colaborador = db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0, "nome_completo": 1, "email": 1}
    )
    
    return {
        "link_plataforma": solicitacao.get("link_plataforma_medica", "https://telemedicina.plataforma.com.br/login"),
        "primeiro_acesso": not solicitacao.get("primeiro_acesso_realizado", False),
        "colaborador_nome": colaborador.get("nome_completo") if colaborador else None,
        "email_credenciais": solicitacao.get("email_credenciais") or (colaborador.get("email") if colaborador else None),
        "instrucoes_primeiro_acesso": [
            "Acesse o link da plataforma médica",
            "Utilize seu e-mail cadastrado como login",
            "A senha foi enviada para seu e-mail pela plataforma médica",
            "Caso não tenha recebido, verifique a caixa de spam ou clique em 'Esqueci minha senha'"
        ]
    }


# ============ BLOCO 10: ENDPOINTS DE COBRANÇA ============

class AceiteCobrancaRequest(BaseModel):
    colaborador_id: str
    cenario_cobranca: str  # empresa_paga, desconto_folha, pagamento_portal
    aceite_termos: bool = False
    aceite_valor: bool = False


@router.get("/cobranca/cenario/{colaborador_id}")
async def get_cenario_cobranca(colaborador_id: str):
    """
    BLOCO 10: Retorna o cenário de cobrança aplicável ao colaborador.
    O cenário é determinado pela configuração da empresa.
    """
    # Buscar colaborador
    colaborador = db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0}
    )
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    empresa_id = colaborador.get("empresa_id")
    
    # Buscar empresa para determinar cenário
    empresa = db.empresas.find_one(
        {"id": empresa_id},
        {"_id": 0}
    ) if empresa_id else None
    
    # Determinar cenário de cobrança da empresa
    # Por padrão, se não configurado, usa "empresa_paga"
    cenario_codigo = "empresa_paga"
    if empresa:
        cenario_codigo = empresa.get("cenario_cobranca_telemedicina", "empresa_paga")
    
    # Verificar se há solicitação existente com cenário já definido
    solicitacao = db.telemedicina_adesoes.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    )
    
    if solicitacao and solicitacao.get("cenario_cobranca"):
        cenario_codigo = solicitacao.get("cenario_cobranca")
    
    # Obter configuração do cenário
    cenario = CENARIOS_COBRANCA.get(cenario_codigo, CENARIOS_COBRANCA["empresa_paga"])
    
    # Calcular valor para empresa se aplicável
    num_funcionarios = empresa.get("num_funcionarios", 0) if empresa else 0
    valor_empresa = 0.0
    if cenario_codigo == "empresa_paga":
        if num_funcionarios > 500:
            valor_empresa = cenario.get("valor_empresa_acima_500", 35.80)
        else:
            valor_empresa = cenario.get("valor_empresa_ate_500", 39.80)
    
    # Verificar se já tem aceite registrado
    aceite_registrado = False
    data_aceite = None
    if solicitacao:
        aceite_registrado = solicitacao.get("aceite_cobranca_registrado", False)
        data_aceite = solicitacao.get("data_aceite_cobranca")
    
    return {
        "cenario": cenario,
        "cenario_codigo": cenario_codigo,
        "empresa_nome": empresa.get("nome") if empresa else None,
        "num_funcionarios": num_funcionarios,
        "valor_colaborador": cenario.get("valor_colaborador", 0.0),
        "valor_empresa": valor_empresa,
        "requer_aceite": cenario.get("requer_aceite", False),
        "aceite_registrado": aceite_registrado,
        "data_aceite": data_aceite,
        "composicao": cenario.get("composicao"),
        "meios_pagamento": cenario.get("meios_pagamento", [])
    }


@router.post("/cobranca/registrar-aceite")
async def registrar_aceite_cobranca(request: AceiteCobrancaRequest):
    """
    BLOCO 10: Registra o aceite do colaborador para o cenário de cobrança.
    Obrigatório para desconto em folha e pagamento no portal.
    """
    colaborador_id = request.colaborador_id
    cenario_codigo = request.cenario_cobranca
    
    # Validar cenário
    if cenario_codigo not in CENARIOS_COBRANCA:
        raise HTTPException(status_code=400, detail="Cenário de cobrança inválido")
    
    cenario = CENARIOS_COBRANCA[cenario_codigo]
    
    # Validar aceite se requerido
    if cenario.get("requer_aceite"):
        if not request.aceite_termos:
            raise HTTPException(status_code=400, detail="É necessário aceitar os termos de cobrança")
        if not request.aceite_valor:
            raise HTTPException(status_code=400, detail="É necessário confirmar ciência do valor")
    
    # Buscar solicitação
    solicitacao = db.telemedicina_adesoes.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação de adesão não encontrada")
    
    now = datetime.now(timezone.utc)
    
    # Registrar aceite
    aceite_registro = {
        "id": str(uuid.uuid4()),
        "colaborador_id": colaborador_id,
        "cenario_cobranca": cenario_codigo,
        "valor_aceito": cenario.get("valor_colaborador", 0.0),
        "aceite_termos": request.aceite_termos,
        "aceite_valor": request.aceite_valor,
        "data_aceite": now.isoformat(),
        "ip_aceite": None,  # Pode ser preenchido se necessário
        "tipo_aceite": "cobranca_telemedicina"
    }
    
    # Atualizar solicitação
    db.telemedicina_adesoes.update_one(
        {"colaborador_id": colaborador_id},
        {
            "$set": {
                "cenario_cobranca": cenario_codigo,
                "aceite_cobranca_registrado": True,
                "data_aceite_cobranca": now.isoformat(),
                "valor_mensalidade": cenario.get("valor_colaborador", 0.0),
                "forma_pagamento": cenario.get("forma_pagamento"),
                "updated_at": now.isoformat()
            },
            "$push": {
                "aceites": aceite_registro
            }
        }
    )
    
    # Registrar no histórico
    historico_entry = {
        "data": now.isoformat(),
        "acao": "aceite_cobranca",
        "cenario": cenario_codigo,
        "valor": cenario.get("valor_colaborador", 0.0),
        "observacao": f"Colaborador aceitou os termos de cobrança - {cenario.get('nome')}"
    }
    
    db.telemedicina_adesoes.update_one(
        {"colaborador_id": colaborador_id},
        {"$push": {"historico": historico_entry}}
    )
    
    return {
        "success": True,
        "message": f"Aceite registrado com sucesso para o cenário: {cenario.get('nome')}",
        "cenario": cenario_codigo,
        "valor_mensalidade": cenario.get("valor_colaborador", 0.0),
        "data_aceite": now.isoformat(),
        "aceite_id": aceite_registro["id"]
    }


@router.get("/cobranca/pagamentos/{colaborador_id}")
async def get_pagamentos(colaborador_id: str):
    """
    BLOCO 10: Retorna informações de pagamento para colaboradores no cenário 'pagamento_portal'.
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    cenario = solicitacao.get("cenario_cobranca")
    if cenario != "pagamento_portal":
        return {
            "aplicavel": False,
            "mensagem": "Este colaborador não está no cenário de pagamento pelo portal"
        }
    
    # Gerar dados de pagamento (simulado)
    valor = 29.90
    
    # Chave PIX (simulada - em produção seria gerada dinamicamente)
    chave_pix = "telemedicina@nr1.social"
    
    # Código PIX copia e cola (simulado)
    codigo_pix = f"00020126580014br.gov.bcb.pix0136{chave_pix}5204000053039865406{valor:.2f}5802BR5925NR1 SOCIAL TELEMEDICINA6009SAO PAULO62070503***6304"
    
    return {
        "aplicavel": True,
        "valor": valor,
        "vencimento": "Todo dia 10",
        "beneficiario": "NR-1 Social Telemedicina",
        "pagamento": {
            "pix": {
                "chave": chave_pix,
                "tipo_chave": "email",
                "codigo_copia_cola": codigo_pix,
                "qrcode_disponivel": True
            },
            "boleto": {
                "disponivel": True,
                "instrucoes": "Boleto será gerado após confirmação"
            }
        },
        "historico_pagamentos": solicitacao.get("historico_pagamentos", []),
        "status_pagamento": solicitacao.get("status_pagamento", "pendente")
    }


# ============ BLOCO 11: ENDPOINTS DE FAMILIARES ============

class FamiliarRequest(BaseModel):
    colaborador_id: str
    nome_completo: str
    cpf: Optional[str] = None
    data_nascimento: str
    parentesco: str
    telefone: Optional[str] = None
    email: Optional[str] = None


class AceiteFamiliaresRequest(BaseModel):
    colaborador_id: str
    aceite_termos: bool = False
    aceite_valor: bool = False


@router.get("/familiares/{colaborador_id}")
async def listar_familiares(colaborador_id: str):
    """
    BLOCO 11: Lista todos os familiares vinculados ao colaborador.
    """
    familiares = list(db.telemedicina_familiares.find(
        {"colaborador_id": colaborador_id, "ativo": True},
        {"_id": 0}
    ).sort("created_at", -1))
    
    # Buscar informações de cobrança
    solicitacao = db.telemedicina_adesoes.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    )
    
    cenario_cobranca = solicitacao.get("cenario_cobranca", "empresa_paga") if solicitacao else "empresa_paga"
    
    # Calcular valor total dos familiares
    num_familiares = len(familiares)
    valor_por_familiar = COBRANCA_FAMILIARES["valor_por_familiar"]
    valor_total_familiares = num_familiares * valor_por_familiar
    
    # Verificar se familiares são custeados pela empresa
    # Por padrão, familiares NÃO são custeados pela empresa (colaborador paga)
    empresa_custeia_familiares = False
    
    return {
        "familiares": familiares,
        "total": num_familiares,
        "cobranca": {
            "valor_por_familiar": valor_por_familiar,
            "valor_total": valor_total_familiares,
            "cenario": cenario_cobranca,
            "empresa_custeia_familiares": empresa_custeia_familiares,
            "forma_pagamento": "desconto_folha" if cenario_cobranca == "desconto_folha" else "portal",
            "aceite_registrado": solicitacao.get("aceite_familiares_registrado", False) if solicitacao else False,
            "data_aceite": solicitacao.get("data_aceite_familiares") if solicitacao else None
        },
        "parentescos_permitidos": COBRANCA_FAMILIARES["parentescos_permitidos"]
    }


@router.post("/familiares/adicionar")
async def adicionar_familiar(request: FamiliarRequest):
    """
    BLOCO 11: Adiciona um novo familiar ao plano do colaborador.
    """
    colaborador_id = request.colaborador_id
    
    # Verificar se colaborador existe e tem adesão ativa
    solicitacao = db.telemedicina_adesoes.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Colaborador não possui adesão à telemedicina")
    
    if solicitacao.get("status") not in ["cadastrado_plataforma_medica", "ativo"]:
        raise HTTPException(status_code=400, detail="Adesão do titular ainda não está ativa")
    
    # Validar parentesco
    if request.parentesco not in COBRANCA_FAMILIARES["parentescos_permitidos"]:
        raise HTTPException(status_code=400, detail="Parentesco inválido")
    
    # Verificar se já existe familiar com mesmo CPF
    if request.cpf:
        existente = db.telemedicina_familiares.find_one({
            "colaborador_id": colaborador_id,
            "cpf": request.cpf,
            "ativo": True
        })
        if existente:
            raise HTTPException(status_code=400, detail="Já existe um familiar cadastrado com este CPF")
    
    now = datetime.now(timezone.utc)
    
    familiar = {
        "id": str(uuid.uuid4()),
        "colaborador_id": colaborador_id,
        "nome_completo": request.nome_completo,
        "cpf": request.cpf,
        "data_nascimento": request.data_nascimento,
        "parentesco": request.parentesco,
        "telefone": request.telefone,
        "email": request.email,
        "status": "ativo",
        "ativo": True,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    
    db.telemedicina_familiares.insert_one(familiar)
    
    # Registrar no histórico da solicitação
    db.telemedicina_adesoes.update_one(
        {"colaborador_id": colaborador_id},
        {
            "$push": {
                "historico": {
                    "data": now.isoformat(),
                    "acao": "familiar_adicionado",
                    "familiar_nome": request.nome_completo,
                    "parentesco": request.parentesco
                }
            },
            "$set": {"updated_at": now.isoformat()}
        }
    )
    
    # Remover _id antes de retornar
    familiar.pop("_id", None)
    
    return {
        "success": True,
        "message": f"Familiar {request.nome_completo} adicionado com sucesso!",
        "familiar": familiar,
        "valor_adicional": COBRANCA_FAMILIARES["valor_por_familiar"]
    }


@router.put("/familiares/{familiar_id}")
async def atualizar_familiar(familiar_id: str, request: FamiliarRequest):
    """
    BLOCO 11: Atualiza dados de um familiar.
    """
    familiar = db.telemedicina_familiares.find_one(
        {"id": familiar_id},
        {"_id": 0}
    )
    
    if not familiar:
        raise HTTPException(status_code=404, detail="Familiar não encontrado")
    
    now = datetime.now(timezone.utc)
    
    db.telemedicina_familiares.update_one(
        {"id": familiar_id},
        {
            "$set": {
                "nome_completo": request.nome_completo,
                "cpf": request.cpf,
                "data_nascimento": request.data_nascimento,
                "parentesco": request.parentesco,
                "telefone": request.telefone,
                "email": request.email,
                "updated_at": now.isoformat()
            }
        }
    )
    
    return {
        "success": True,
        "message": "Familiar atualizado com sucesso!"
    }


@router.delete("/familiares/{familiar_id}")
async def remover_familiar(familiar_id: str):
    """
    BLOCO 11: Remove (desativa) um familiar do plano.
    """
    familiar = db.telemedicina_familiares.find_one(
        {"id": familiar_id},
        {"_id": 0}
    )
    
    if not familiar:
        raise HTTPException(status_code=404, detail="Familiar não encontrado")
    
    now = datetime.now(timezone.utc)
    
    # Soft delete
    db.telemedicina_familiares.update_one(
        {"id": familiar_id},
        {
            "$set": {
                "ativo": False,
                "status": "removido",
                "data_remocao": now.isoformat(),
                "updated_at": now.isoformat()
            }
        }
    )
    
    # Registrar no histórico
    db.telemedicina_adesoes.update_one(
        {"colaborador_id": familiar.get("colaborador_id")},
        {
            "$push": {
                "historico": {
                    "data": now.isoformat(),
                    "acao": "familiar_removido",
                    "familiar_nome": familiar.get("nome_completo"),
                    "parentesco": familiar.get("parentesco")
                }
            }
        }
    )
    
    return {
        "success": True,
        "message": f"Familiar {familiar.get('nome_completo')} removido do plano"
    }


@router.post("/familiares/registrar-aceite")
async def registrar_aceite_familiares(request: AceiteFamiliaresRequest):
    """
    BLOCO 11: Registra o aceite do colaborador para cobrança dos familiares.
    """
    colaborador_id = request.colaborador_id
    
    if not request.aceite_termos or not request.aceite_valor:
        raise HTTPException(status_code=400, detail="É necessário aceitar todos os termos")
    
    solicitacao = db.telemedicina_adesoes.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    # Contar familiares ativos
    num_familiares = db.telemedicina_familiares.count_documents({
        "colaborador_id": colaborador_id,
        "ativo": True
    })
    
    valor_total = num_familiares * COBRANCA_FAMILIARES["valor_por_familiar"]
    
    now = datetime.now(timezone.utc)
    
    aceite_registro = {
        "id": str(uuid.uuid4()),
        "colaborador_id": colaborador_id,
        "tipo": "aceite_familiares",
        "num_familiares": num_familiares,
        "valor_por_familiar": COBRANCA_FAMILIARES["valor_por_familiar"],
        "valor_total": valor_total,
        "aceite_termos": request.aceite_termos,
        "aceite_valor": request.aceite_valor,
        "data_aceite": now.isoformat()
    }
    
    db.telemedicina_adesoes.update_one(
        {"colaborador_id": colaborador_id},
        {
            "$set": {
                "aceite_familiares_registrado": True,
                "data_aceite_familiares": now.isoformat(),
                "valor_familiares": valor_total,
                "num_familiares": num_familiares,
                "updated_at": now.isoformat()
            },
            "$push": {
                "aceites": aceite_registro,
                "historico": {
                    "data": now.isoformat(),
                    "acao": "aceite_familiares",
                    "num_familiares": num_familiares,
                    "valor_total": valor_total
                }
            }
        }
    )
    
    return {
        "success": True,
        "message": "Aceite dos familiares registrado com sucesso!",
        "num_familiares": num_familiares,
        "valor_total": valor_total,
        "data_aceite": now.isoformat()
    }


@router.get("/familiares/cobranca/{colaborador_id}")
async def get_cobranca_familiares(colaborador_id: str):
    """
    BLOCO 11: Retorna informações detalhadas de cobrança dos familiares.
    """
    # Contar familiares
    familiares = list(db.telemedicina_familiares.find(
        {"colaborador_id": colaborador_id, "ativo": True},
        {"_id": 0, "nome_completo": 1, "parentesco": 1}
    ))
    
    num_familiares = len(familiares)
    valor_por_familiar = COBRANCA_FAMILIARES["valor_por_familiar"]
    valor_total = num_familiares * valor_por_familiar
    
    # Buscar cenário do colaborador
    solicitacao = db.telemedicina_adesoes.find_one(
        {"colaborador_id": colaborador_id},
        {"_id": 0}
    )
    
    cenario = solicitacao.get("cenario_cobranca", "empresa_paga") if solicitacao else "empresa_paga"
    
    # Determinar forma de cobrança para familiares
    # Familiares sempre são cobrados do colaborador (não da empresa)
    forma_cobranca = "desconto_folha" if cenario == "desconto_folha" else "portal"
    
    return {
        "familiares": familiares,
        "num_familiares": num_familiares,
        "valor_por_familiar": valor_por_familiar,
        "valor_total": valor_total,
        "forma_cobranca": forma_cobranca,
        "cenario_titular": cenario,
        "aceite_registrado": solicitacao.get("aceite_familiares_registrado", False) if solicitacao else False,
        "resumo": {
            "titular": {
                "valor": solicitacao.get("valor_mensalidade", 0) if solicitacao else 0,
                "cenario": cenario
            },
            "familiares": {
                "quantidade": num_familiares,
                "valor_unitario": valor_por_familiar,
                "valor_total": valor_total
            },
            "total_geral": (solicitacao.get("valor_mensalidade", 0) if solicitacao else 0) + valor_total
        }
    }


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


# =============================================
# ENDPOINTS ADMINISTRATIVOS - RH
# =============================================

class AprovarRHRequest(BaseModel):
    solicitacao_id: str
    aprovador_nome: Optional[str] = None
    aprovador_email: Optional[str] = None
    observacoes: Optional[str] = None


class RejeitarRHRequest(BaseModel):
    solicitacao_id: str
    motivo: str
    aprovador_nome: Optional[str] = None
    aprovador_email: Optional[str] = None


@router.get("/admin/rh/solicitacoes")
async def listar_solicitacoes_rh(
    empresa_id: Optional[str] = None,
    status: Optional[str] = None
):
    """
    Lista solicitações de adesão para análise do RH.
    Pode filtrar por empresa e/ou status.
    """
    filtro = {}
    
    if empresa_id:
        filtro["empresa_id"] = empresa_id
    
    if status:
        filtro["status"] = status
    else:
        # Por padrão, mostrar apenas aguardando_rh
        filtro["status"] = "aguardando_rh"
    
    solicitacoes = list(db.telemedicina_adesoes.find(
        filtro,
        {"_id": 0}
    ).sort("created_at", -1))
    
    # Enriquecer com labels
    for s in solicitacoes:
        s["status_label"] = get_status_label(s.get("status"))
    
    # Contadores por status
    contadores = {
        "aguardando_rh": db.telemedicina_adesoes.count_documents(
            {"status": "aguardando_rh"} if not empresa_id else {"status": "aguardando_rh", "empresa_id": empresa_id}
        ),
        "aprovado_rh": db.telemedicina_adesoes.count_documents(
            {"status": "aprovado_rh"} if not empresa_id else {"status": "aprovado_rh", "empresa_id": empresa_id}
        ),
        "enviado_admin_geral": db.telemedicina_adesoes.count_documents(
            {"status": "enviado_admin_geral"} if not empresa_id else {"status": "enviado_admin_geral", "empresa_id": empresa_id}
        ),
        "ativo": db.telemedicina_adesoes.count_documents(
            {"status": "ativo"} if not empresa_id else {"status": "ativo", "empresa_id": empresa_id}
        ),
        "rejeitado": db.telemedicina_adesoes.count_documents(
            {"status": "rejeitado"} if not empresa_id else {"status": "rejeitado", "empresa_id": empresa_id}
        ),
    }
    
    return {
        "solicitacoes": solicitacoes,
        "total": len(solicitacoes),
        "contadores": contadores
    }


@router.get("/admin/rh/solicitacao/{solicitacao_id}")
async def obter_solicitacao_detalhe(solicitacao_id: str):
    """
    Obtém detalhes completos de uma solicitação.
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"id": solicitacao_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    solicitacao["status_label"] = get_status_label(solicitacao.get("status"))
    
    # Buscar dados completos do colaborador
    colaborador = db.portal_colaboradores.find_one(
        {"id": solicitacao.get("colaborador_id")},
        {"_id": 0}
    )
    
    return {
        "solicitacao": solicitacao,
        "colaborador": colaborador
    }


@router.post("/admin/rh/aprovar")
async def aprovar_solicitacao_rh(request: AprovarRHRequest):
    """
    RH aprova uma solicitação de adesão.
    Altera status para 'aprovado_rh' e registra histórico.
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"id": request.solicitacao_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if solicitacao.get("status") != "aguardando_rh":
        raise HTTPException(
            status_code=400, 
            detail=f"Solicitação não está aguardando aprovação do RH. Status atual: {solicitacao.get('status')}"
        )
    
    now = datetime.now(timezone.utc)
    
    # Criar entrada de histórico
    historico_entry = {
        "data": now.isoformat(),
        "status_anterior": "aguardando_rh",
        "status_novo": "aprovado_rh",
        "acao": "aprovacao_rh",
        "responsavel_nome": request.aprovador_nome,
        "responsavel_email": request.aprovador_email,
        "observacoes": request.observacoes
    }
    
    # Atualizar solicitação
    db.telemedicina_adesoes.update_one(
        {"id": request.solicitacao_id},
        {
            "$set": {
                "status": "aprovado_rh",
                "aprovado_rh_em": now.isoformat(),
                "aprovado_rh_por_nome": request.aprovador_nome,
                "aprovado_rh_por_email": request.aprovador_email,
                "aprovado_rh_observacoes": request.observacoes,
                "updated_at": now.isoformat()
            },
            "$push": {
                "historico": historico_entry
            }
        }
    )
    
    return {
        "success": True,
        "message": "Solicitação aprovada pelo RH com sucesso!",
        "solicitacao_id": request.solicitacao_id,
        "novo_status": "aprovado_rh",
        "data_aprovacao": now.isoformat()
    }


@router.post("/admin/rh/rejeitar")
async def rejeitar_solicitacao_rh(request: RejeitarRHRequest):
    """
    RH rejeita uma solicitação de adesão.
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"id": request.solicitacao_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if solicitacao.get("status") != "aguardando_rh":
        raise HTTPException(
            status_code=400, 
            detail=f"Solicitação não está aguardando aprovação do RH. Status atual: {solicitacao.get('status')}"
        )
    
    now = datetime.now(timezone.utc)
    
    historico_entry = {
        "data": now.isoformat(),
        "status_anterior": "aguardando_rh",
        "status_novo": "rejeitado",
        "acao": "rejeicao_rh",
        "responsavel_nome": request.aprovador_nome,
        "responsavel_email": request.aprovador_email,
        "motivo": request.motivo
    }
    
    db.telemedicina_adesoes.update_one(
        {"id": request.solicitacao_id},
        {
            "$set": {
                "status": "rejeitado",
                "rejeitado_em": now.isoformat(),
                "rejeitado_por_nome": request.aprovador_nome,
                "rejeitado_por_email": request.aprovador_email,
                "motivo_rejeicao": request.motivo,
                "updated_at": now.isoformat()
            },
            "$push": {
                "historico": historico_entry
            }
        }
    )
    
    return {
        "success": True,
        "message": "Solicitação rejeitada.",
        "solicitacao_id": request.solicitacao_id,
        "novo_status": "rejeitado"
    }


@router.post("/admin/rh/encaminhar-admin")
async def encaminhar_para_admin_geral(
    solicitacao_id: str,
    responsavel_nome: Optional[str] = None,
    responsavel_email: Optional[str] = None
):
    """
    RH encaminha solicitação aprovada para o administrador geral.
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"id": solicitacao_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if solicitacao.get("status") != "aprovado_rh":
        raise HTTPException(
            status_code=400, 
            detail=f"Solicitação precisa estar aprovada pelo RH antes de encaminhar. Status atual: {solicitacao.get('status')}"
        )
    
    now = datetime.now(timezone.utc)
    
    historico_entry = {
        "data": now.isoformat(),
        "status_anterior": "aprovado_rh",
        "status_novo": "enviado_admin_geral",
        "acao": "encaminhamento_admin",
        "responsavel_nome": responsavel_nome,
        "responsavel_email": responsavel_email
    }
    
    db.telemedicina_adesoes.update_one(
        {"id": solicitacao_id},
        {
            "$set": {
                "status": "enviado_admin_geral",
                "enviado_admin_em": now.isoformat(),
                "enviado_admin_por_nome": responsavel_nome,
                "enviado_admin_por_email": responsavel_email,
                "updated_at": now.isoformat()
            },
            "$push": {
                "historico": historico_entry
            }
        }
    )
    
    return {
        "success": True,
        "message": "Solicitação encaminhada para o administrador geral!",
        "solicitacao_id": solicitacao_id,
        "novo_status": "enviado_admin_geral"
    }


# =============================================
# ENDPOINTS ADMINISTRATIVOS - ADMIN GERAL
# =============================================

@router.get("/admin/geral/solicitacoes")
async def listar_solicitacoes_admin_geral(
    status: Optional[str] = None
):
    """
    Lista solicitações de adesão para o administrador geral.
    Por padrão, mostra as enviadas pelo RH (enviado_admin_geral).
    """
    filtro = {}
    
    if status:
        filtro["status"] = status
    else:
        # Por padrão, mostrar enviadas pelo RH
        filtro["status"] = "enviado_admin_geral"
    
    solicitacoes = list(db.telemedicina_adesoes.find(
        filtro,
        {"_id": 0}
    ).sort("enviado_admin_em", -1))
    
    for s in solicitacoes:
        s["status_label"] = get_status_label(s.get("status"))
    
    # Contadores gerais - incluindo o novo status
    contadores = {
        "enviado_admin_geral": db.telemedicina_adesoes.count_documents({"status": "enviado_admin_geral"}),
        "processando": db.telemedicina_adesoes.count_documents({"status": "processando"}),
        "cadastrado_plataforma_medica": db.telemedicina_adesoes.count_documents({"status": "cadastrado_plataforma_medica"}),
        "ativo": db.telemedicina_adesoes.count_documents({"status": "ativo"}),
        "total_pendentes": db.telemedicina_adesoes.count_documents({
            "status": {"$in": ["aguardando_rh", "aprovado_rh", "enviado_admin_geral", "processando"]}
        })
    }
    
    return {
        "solicitacoes": solicitacoes,
        "total": len(solicitacoes),
        "contadores": contadores
    }


@router.get("/admin/geral/dashboard")
async def dashboard_admin_geral():
    """
    Dashboard com visão geral de todas as solicitações para o admin.
    """
    pipeline = [
        {
            "$group": {
                "_id": "$status",
                "count": {"$sum": 1}
            }
        }
    ]
    
    status_counts = list(db.telemedicina_adesoes.aggregate(pipeline))
    
    contadores = {}
    for item in status_counts:
        contadores[item["_id"]] = item["count"]
    
    # Últimas solicitações pendentes
    ultimas_pendentes = list(db.telemedicina_adesoes.find(
        {"status": "enviado_admin_geral"},
        {"_id": 0, "id": 1, "colaborador_nome": 1, "empresa_nome": 1, "enviado_admin_em": 1}
    ).sort("enviado_admin_em", -1).limit(10))
    
    return {
        "contadores": contadores,
        "ultimas_pendentes": ultimas_pendentes,
        "total_geral": db.telemedicina_adesoes.count_documents({})
    }


@router.post("/admin/geral/marcar-processando/{solicitacao_id}")
async def marcar_como_processando(
    solicitacao_id: str,
    responsavel_nome: Optional[str] = None
):
    """
    Admin marca solicitação como em processamento (preparando integração).
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"id": solicitacao_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if solicitacao.get("status") != "enviado_admin_geral":
        raise HTTPException(
            status_code=400,
            detail=f"Solicitação precisa estar enviada ao admin. Status atual: {solicitacao.get('status')}"
        )
    
    now = datetime.now(timezone.utc)
    
    historico_entry = {
        "data": now.isoformat(),
        "status_anterior": "enviado_admin_geral",
        "status_novo": "processando",
        "acao": "inicio_processamento",
        "responsavel_nome": responsavel_nome
    }
    
    db.telemedicina_adesoes.update_one(
        {"id": solicitacao_id},
        {
            "$set": {
                "status": "processando",
                "processamento_iniciado_em": now.isoformat(),
                "processamento_responsavel": responsavel_nome,
                "updated_at": now.isoformat()
            },
            "$push": {
                "historico": historico_entry
            }
        }
    )
    
    return {
        "success": True,
        "message": "Solicitação marcada como em processamento.",
        "novo_status": "processando"
    }


class CadastroPlataformaMedicaRequest(BaseModel):
    """Request para registrar cadastro na plataforma médica."""
    observacoes: Optional[str] = None
    codigo_plataforma: Optional[str] = None  # Código/ID gerado pela plataforma médica (se houver)


@router.post("/admin/geral/cadastrar-plataforma-medica/{solicitacao_id}")
async def cadastrar_plataforma_medica(
    solicitacao_id: str,
    responsavel_nome: Optional[str] = None,
    responsavel_email: Optional[str] = None,
    observacoes: Optional[str] = None,
    codigo_plataforma: Optional[str] = None
):
    """
    Admin registra que o colaborador foi cadastrado na plataforma médica.
    Este endpoint marca a conclusão do processamento administrativo.
    A experiência de acesso do colaborador será tratada em blocos posteriores.
    """
    solicitacao = db.telemedicina_adesoes.find_one(
        {"id": solicitacao_id},
        {"_id": 0}
    )
    
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    if solicitacao.get("status") != "processando":
        raise HTTPException(
            status_code=400,
            detail=f"Solicitação precisa estar em processamento. Status atual: {solicitacao.get('status')}"
        )
    
    now = datetime.now(timezone.utc)
    
    historico_entry = {
        "data": now.isoformat(),
        "status_anterior": "processando",
        "status_novo": "cadastrado_plataforma_medica",
        "acao": "cadastro_plataforma_medica",
        "responsavel_nome": responsavel_nome,
        "responsavel_email": responsavel_email,
        "observacoes": observacoes,
        "codigo_plataforma": codigo_plataforma
    }
    
    db.telemedicina_adesoes.update_one(
        {"id": solicitacao_id},
        {
            "$set": {
                "status": "cadastrado_plataforma_medica",
                "cadastrado_plataforma_em": now.isoformat(),
                "cadastrado_plataforma_por_nome": responsavel_nome,
                "cadastrado_plataforma_por_email": responsavel_email,
                "cadastro_plataforma_observacoes": observacoes,
                "codigo_plataforma_medica": codigo_plataforma,
                "updated_at": now.isoformat()
            },
            "$push": {
                "historico": historico_entry
            }
        }
    )
    
    return {
        "success": True,
        "message": "Colaborador cadastrado na plataforma médica com sucesso!",
        "novo_status": "cadastrado_plataforma_medica",
        "data_cadastro": now.isoformat(),
        "proximos_passos": "O colaborador poderá visualizar que seu cadastro foi processado. A experiência de primeiro acesso será habilitada em etapa posterior."
    }

