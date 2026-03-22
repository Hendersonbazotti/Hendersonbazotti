"""
Router de Simuladores e Comissões
Simuladores de ganhos para parceiros e ledger de comissões
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import jwt

router = APIRouter(tags=["Simuladores e Comissões"])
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


# ============ CONFIGURAÇÃO DE COMISSÕES - REGRAS OFICIAIS ============

COMMISSION_CONFIG = {
    "contabilidade": {
        "percentual": 0.20,  # 20% comissão recorrente mensal
        "descricao": "20% do valor recorrente mensal das empresas ativas"
    },
    "representante": {
        "percentual": 0.20,  # 20% comissão recorrente mensal
        "bonus_primeira_ativacao": 400.00,  # R$ 400 na 1ª empresa da contabilidade
        "descricao": "20% do valor recorrente mensal + R$ 400 bônus primeira ativação"
    },
    "preco_por_colaborador": 3.90,
    "ticket_medio": 299,
    "regras": {
        "PERC_CONTABILIDADE": 20,
        "PERC_REPRESENTANTE": 20,
        "BONUS_PRIMEIRA_ATIVACAO": 400,
        "descricao_bonus": "R$ 400 na primeira ativação da primeira empresa de cada contabilidade vinculada"
    }
}


# ============ MODELS ============

class SimuladorInput(BaseModel):
    """Entrada do simulador de ganhos"""
    num_empresas: int = 10
    colaboradores_medio: int = 50
    preco_por_colaborador: float = 3.90
    comissao_percentual: float = 20.0
    incluir_niveis: bool = False


class SimuladorRepresentanteInput(BaseModel):
    """Entrada do simulador para representantes"""
    num_contabilidades: int = 5
    empresas_por_contabilidade: int = 10
    colaboradores_medio: int = 50
    preco_por_colaborador: float = 3.90
    comissao_percentual: float = 20.0


# ============ ENDPOINTS - CONFIGURAÇÃO ============

@router.get("/comissoes/config")
async def get_commission_config():
    """Retorna configuração de comissões - REGRAS OFICIAIS"""
    return COMMISSION_CONFIG


# ============ ENDPOINTS - SIMULADORES ============

@router.post("/comissoes/simular")
async def simular_ganhos(data: SimuladorInput):
    """
    Simula ganhos potenciais para contabilidades
    Retorna cenários conservador, realista e agressivo
    """
    receita_por_empresa = data.colaboradores_medio * data.preco_por_colaborador
    receita_total = receita_por_empresa * data.num_empresas
    comissao_decimal = data.comissao_percentual / 100
    comissao_mensal = receita_total * comissao_decimal
    
    cenarios = {
        "conservador": {
            "multiplicador": 0.7,
            "empresas": int(data.num_empresas * 0.7),
            "mensal": round(comissao_mensal * 0.7, 2),
            "anual": round(comissao_mensal * 0.7 * 12, 2)
        },
        "realista": {
            "multiplicador": 1.0,
            "empresas": data.num_empresas,
            "mensal": round(comissao_mensal, 2),
            "anual": round(comissao_mensal * 12, 2)
        },
        "agressivo": {
            "multiplicador": 1.5,
            "empresas": int(data.num_empresas * 1.5),
            "mensal": round(comissao_mensal * 1.5, 2),
            "anual": round(comissao_mensal * 1.5 * 12, 2)
        }
    }
    
    if data.incluir_niveis:
        empresas_nivel2 = data.num_empresas * 2
        empresas_nivel3 = empresas_nivel2 * 1.5
        comissao_nivel2 = empresas_nivel2 * receita_por_empresa * 0.05
        comissao_nivel3 = empresas_nivel3 * receita_por_empresa * 0.02
        
        for cenario in cenarios.values():
            mult = cenario["multiplicador"]
            cenario["nivel_2_mensal"] = round(comissao_nivel2 * mult, 2)
            cenario["nivel_3_mensal"] = round(comissao_nivel3 * mult, 2)
            cenario["total_com_niveis_mensal"] = round(
                cenario["mensal"] + cenario["nivel_2_mensal"] + cenario["nivel_3_mensal"], 2
            )
            cenario["total_com_niveis_anual"] = round(cenario["total_com_niveis_mensal"] * 12, 2)
    
    return {
        "parametros": {
            "num_empresas": data.num_empresas,
            "colaboradores_medio": data.colaboradores_medio,
            "preco_por_colaborador": data.preco_por_colaborador,
            "comissao_percentual": data.comissao_percentual,
            "receita_por_empresa": round(receita_por_empresa, 2)
        },
        "cenarios": cenarios
    }


@router.post("/comissoes/simular-representante")
async def simular_ganhos_representante(data: SimuladorRepresentanteInput):
    """
    Simula ganhos potenciais para representantes
    Inclui bônus de primeira ativação (R$ 400 por contabilidade)
    """
    total_empresas = data.num_contabilidades * data.empresas_por_contabilidade
    receita_por_empresa = data.colaboradores_medio * data.preco_por_colaborador
    receita_total = receita_por_empresa * total_empresas
    
    comissao_decimal = data.comissao_percentual / 100
    comissao_mensal = receita_total * comissao_decimal
    
    bonus_total = data.num_contabilidades * COMMISSION_CONFIG["representante"]["bonus_primeira_ativacao"]
    
    cenarios = {
        "conservador": {
            "multiplicador": 0.7,
            "contabilidades": int(data.num_contabilidades * 0.7),
            "empresas_total": int(total_empresas * 0.7),
            "mensal": round(comissao_mensal * 0.7, 2),
            "bonus_unico": round(bonus_total * 0.7, 2),
            "anual": round(comissao_mensal * 0.7 * 12 + bonus_total * 0.7, 2)
        },
        "realista": {
            "multiplicador": 1.0,
            "contabilidades": data.num_contabilidades,
            "empresas_total": total_empresas,
            "mensal": round(comissao_mensal, 2),
            "bonus_unico": round(bonus_total, 2),
            "anual": round(comissao_mensal * 12 + bonus_total, 2)
        },
        "agressivo": {
            "multiplicador": 1.5,
            "contabilidades": int(data.num_contabilidades * 1.5),
            "empresas_total": int(total_empresas * 1.5),
            "mensal": round(comissao_mensal * 1.5, 2),
            "bonus_unico": round(bonus_total * 1.5, 2),
            "anual": round(comissao_mensal * 1.5 * 12 + bonus_total * 1.5, 2)
        }
    }
    
    return {
        "parametros": {
            "num_contabilidades": data.num_contabilidades,
            "empresas_por_contabilidade": data.empresas_por_contabilidade,
            "total_empresas": total_empresas,
            "colaboradores_medio": data.colaboradores_medio,
            "preco_por_colaborador": data.preco_por_colaborador,
            "comissao_percentual": data.comissao_percentual,
            "receita_por_empresa": round(receita_por_empresa, 2),
            "bonus_por_contabilidade": COMMISSION_CONFIG["representante"]["bonus_primeira_ativacao"]
        },
        "cenarios": cenarios
    }


# ============ ENDPOINTS - LEDGER DE COMISSÕES ============

@router.get("/comissoes/meu-ledger")
async def get_meu_ledger(current_user: dict = Depends(get_current_user)):
    """
    Retorna o ledger de comissões do usuário logado
    - Previsto: comissões de empresas ativas na carteira
    - Aprovado: comissões confirmadas aguardando saque
    - Pago: comissões já sacadas
    """
    user_id = current_user["id"]
    user_role = current_user["role"]
    
    if user_role not in ["contabilidade", "representante", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Inicializar totais
    totals = {
        "previsto": 0,
        "aprovado": 0,
        "pago": 0,
        "empresas_ativas": 0,
        "empresas_total": 0
    }
    
    empresas_list = []
    
    if user_role == "contabilidade":
        cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
        if not cont:
            return {"totals": totals, "empresas": [], "ledger_entries": []}
        
        # Buscar empresas vinculadas
        empresas = await db.empresas.find(
            {"cont_id": cont["id"]},
            {"_id": 0}
        ).to_list(1000)
        
        for emp in empresas:
            totals["empresas_total"] += 1
            
            # Buscar assinatura ativa
            subscription = await db.subscriptions.find_one(
                {"empresa_id": emp["id"], "status": "active"},
                {"_id": 0}
            )
            
            if subscription:
                totals["empresas_ativas"] += 1
                valor_mensal = subscription.get("valor_mensal", 0) or 0
                comissao = valor_mensal * COMMISSION_CONFIG["contabilidade"]["percentual"]
                totals["previsto"] += comissao
                
                empresas_list.append({
                    "empresa_id": emp["id"],
                    "empresa_nome": emp.get("name", "N/A"),
                    "valor_assinatura": valor_mensal,
                    "comissao_mensal": round(comissao, 2),
                    "status": "ativa"
                })
    
    elif user_role == "representante":
        rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
        if not rep:
            return {"totals": totals, "empresas": [], "ledger_entries": []}
        
        # Buscar contabilidades do representante
        contabilidades = await db.contabilidades.find(
            {"rep_id": rep["id"]},
            {"_id": 0}
        ).to_list(1000)
        
        for cont in contabilidades:
            # Buscar empresas de cada contabilidade
            empresas = await db.empresas.find(
                {"cont_id": cont["id"]},
                {"_id": 0}
            ).to_list(1000)
            
            for emp in empresas:
                totals["empresas_total"] += 1
                
                subscription = await db.subscriptions.find_one(
                    {"empresa_id": emp["id"], "status": "active"},
                    {"_id": 0}
                )
                
                if subscription:
                    totals["empresas_ativas"] += 1
                    valor_mensal = subscription.get("valor_mensal", 0) or 0
                    comissao = valor_mensal * COMMISSION_CONFIG["representante"]["percentual"]
                    totals["previsto"] += comissao
                    
                    empresas_list.append({
                        "empresa_id": emp["id"],
                        "empresa_nome": emp.get("name", "N/A"),
                        "contabilidade_id": cont["id"],
                        "contabilidade_nome": cont.get("name", "N/A"),
                        "valor_assinatura": valor_mensal,
                        "comissao_mensal": round(comissao, 2),
                        "status": "ativa"
                    })
    
    # Buscar ledger entries (pagamentos já feitos)
    ledger_entries = await db.commission_ledger.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    
    for entry in ledger_entries:
        if entry.get("status") == "aprovado":
            totals["aprovado"] += entry.get("valor", 0)
        elif entry.get("status") == "pago":
            totals["pago"] += entry.get("valor", 0)
    
    return {
        "totals": {
            "previsto": round(totals["previsto"], 2),
            "aprovado": round(totals["aprovado"], 2),
            "pago": round(totals["pago"], 2),
            "empresas_ativas": totals["empresas_ativas"],
            "empresas_total": totals["empresas_total"]
        },
        "empresas": empresas_list,
        "ledger_entries": ledger_entries
    }


@router.get("/comissoes/stats")
async def get_commission_stats(current_user: dict = Depends(get_current_user)):
    """Estatísticas de comissões (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Total pago
    pipeline_pago = [
        {"$match": {"status": "pago"}},
        {"$group": {"_id": None, "total": {"$sum": "$valor"}}}
    ]
    result = await db.commission_ledger.aggregate(pipeline_pago).to_list(1)
    total_pago = result[0]["total"] if result else 0
    
    # Total aprovado
    pipeline_aprovado = [
        {"$match": {"status": "aprovado"}},
        {"$group": {"_id": None, "total": {"$sum": "$valor"}}}
    ]
    result = await db.commission_ledger.aggregate(pipeline_aprovado).to_list(1)
    total_aprovado = result[0]["total"] if result else 0
    
    # Por tipo de parceiro
    pipeline_por_tipo = [
        {"$group": {"_id": "$user_role", "total": {"$sum": "$valor"}, "count": {"$sum": 1}}}
    ]
    result = await db.commission_ledger.aggregate(pipeline_por_tipo).to_list(10)
    por_tipo = {r["_id"]: {"total": r["total"], "count": r["count"]} for r in result if r["_id"]}
    
    return {
        "total_pago": round(total_pago, 2),
        "total_aprovado": round(total_aprovado, 2),
        "total_previsto": round(total_pago + total_aprovado, 2),
        "por_tipo": por_tipo,
        "config": COMMISSION_CONFIG
    }
