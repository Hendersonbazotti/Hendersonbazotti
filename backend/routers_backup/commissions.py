"""
Commissions router for NR-1 Platform
/comissoes/* endpoints - Earnings simulator and commission ledger (TAREFA 9)
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from datetime import datetime, timezone

from config import db
from dependencies import get_current_user

router = APIRouter(prefix="/comissoes", tags=["Commissions"])

# Commission configuration - REGRAS OFICIAIS PADRONIZADAS
COMMISSION_CONFIG = {
    "contabilidade": {
        "percentual": 0.20,  # 20% recorrente mensal
        "descricao": "20% do valor recorrente mensal das empresas ativas"
    },
    "representante": {
        "percentual": 0.20,  # 20% recorrente mensal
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


class SimuladorInput(BaseModel):
    """Earnings simulator input"""
    num_empresas: int = 10
    colaboradores_medio: int = 50
    preco_por_colaborador: float = 3.90
    comissao_percentual: float = 30.0
    incluir_niveis: bool = False


@router.get("/config")
async def get_commission_config():
    """Returns commission configuration"""
    return COMMISSION_CONFIG


@router.post("/simular")
async def simular_ganhos(data: SimuladorInput):
    """
    Simulates potential earnings based on parameters
    Returns conservative, realistic and aggressive scenarios
    """
    # Gross revenue per company = employees * price
    receita_por_empresa = data.colaboradores_medio * data.preco_por_colaborador
    
    # Total monthly revenue
    receita_total = receita_por_empresa * data.num_empresas
    
    # Partner commission
    comissao_decimal = data.comissao_percentual / 100
    comissao_mensal = receita_total * comissao_decimal
    
    # Scenarios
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
    
    # Add levels 2 and 3 if requested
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


@router.get("/meu-ledger")
async def get_meu_ledger(current_user: dict = Depends(get_current_user)):
    """
    Returns commission ledger for logged user
    - Forecast: commissions from active companies in portfolio
    - Approved: confirmed commissions awaiting withdrawal
    - Paid: already withdrawn commissions
    """
    user_id = current_user["id"]
    user_role = current_user["role"]
    
    # Get companies in user's portfolio
    if user_role == "contabilidade":
        empresas = await db.empresas.find({
            "accounting_owner_id": user_id,
            "is_active": True
        }, {"_id": 0}).to_list(500)
        comissao_percentual = COMMISSION_CONFIG["contabilidade"]["percentual"]  # 20%
    elif user_role == "representante":
        empresas = await db.empresas.find({
            "rep_owner_id": user_id,
            "is_active": True
        }, {"_id": 0}).to_list(500)
        comissao_percentual = COMMISSION_CONFIG["representante"]["percentual"]  # 20%
    else:
        return {"error": "Apenas parceiros podem acessar o ledger de comissões"}
    
    # Calculate forecast
    previsto = 0
    for emp in empresas:
        try:
            num_colab = int(emp.get("employees_count", "0").split("-")[0]) or 30
        except:
            num_colab = 30
        receita = num_colab * COMMISSION_CONFIG["preco_por_colaborador"]
        previsto += receita * comissao_percentual
    
    # Get approved commissions (awaiting withdrawal)
    comissoes_aprovadas = await db.commissions.find({
        "user_id": user_id,
        "status": "approved"
    }, {"_id": 0}).to_list(500)
    aprovado = sum(c.get("amount", 0) for c in comissoes_aprovadas)
    
    # Get paid commissions
    comissoes_pagas = await db.commissions.find({
        "user_id": user_id,
        "status": "paid"
    }, {"_id": 0}).to_list(500)
    pago = sum(c.get("amount", 0) for c in comissoes_pagas)
    
    # Recent history
    historico = await db.commissions.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    # Get withdrawals
    saques = await db.payouts.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(5).to_list(5)
    
    return {
        "resumo": {
            "previsto_mensal": round(previsto, 2),
            "previsto_anual": round(previsto * 12, 2),
            "aprovado": round(aprovado, 2),
            "pago_total": round(pago, 2),
            "saldo_disponivel": round(aprovado, 2)
        },
        "carteira": {
            "total_empresas": len(empresas),
            "comissao_percentual": comissao_percentual * 100
        },
        "historico": historico,
        "saques_recentes": saques
    }


@router.get("/detalhamento/{mes}")
async def get_comissoes_detalhamento(mes: str, current_user: dict = Depends(get_current_user)):
    """
    Returns commission breakdown for a specific month
    Month format: YYYY-MM (e.g., 2026-01)
    """
    user_id = current_user["id"]
    
    # Get commissions for the month
    try:
        ano, mes_num = mes.split("-")
        inicio = datetime(int(ano), int(mes_num), 1, tzinfo=timezone.utc)
        if int(mes_num) == 12:
            fim = datetime(int(ano) + 1, 1, 1, tzinfo=timezone.utc)
        else:
            fim = datetime(int(ano), int(mes_num) + 1, 1, tzinfo=timezone.utc)
    except:
        raise HTTPException(status_code=400, detail="Formato de mês inválido. Use YYYY-MM")
    
    comissoes = await db.commissions.find({
        "user_id": user_id,
        "created_at": {"$gte": inicio.isoformat(), "$lt": fim.isoformat()}
    }, {"_id": 0}).to_list(500)
    
    # Group by company
    por_empresa = {}
    for c in comissoes:
        emp_id = c.get("empresa_id", "unknown")
        if emp_id not in por_empresa:
            por_empresa[emp_id] = {
                "empresa_id": emp_id,
                "empresa_nome": c.get("empresa_nome", "Empresa"),
                "total": 0,
                "transacoes": []
            }
        por_empresa[emp_id]["total"] += c.get("amount", 0)
        por_empresa[emp_id]["transacoes"].append(c)
    
    total_mes = sum(c.get("amount", 0) for c in comissoes)
    
    return {
        "mes": mes,
        "total": round(total_mes, 2),
        "por_empresa": list(por_empresa.values()),
        "total_transacoes": len(comissoes)
    }
