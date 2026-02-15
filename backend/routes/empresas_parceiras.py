"""
Rotas para gerenciamento de Empresas Parceiras
- Cadastro público de empresas parceiras
- Listagem pública de parceiros aprovados
- Aprovação/Rejeição pelo admin
- Dashboard do Parceiro com CRM de indicações
- Sistema de comissões (25% de R$29,90/funcionário)
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import secrets

router = APIRouter(prefix="/api/empresas-parceiras", tags=["empresas-parceiras"])
security = HTTPBearer()

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep=None):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep

# 8 Segmentos de Parceiros Obrigatórios
SEGMENTOS_PARCEIROS = [
    {"id": "consultoria_sst", "nome": "Consultoria de SST"},
    {"id": "consultoria_rh", "nome": "Consultoria de RH"},
    {"id": "treinamento_corporativo", "nome": "Treinamento Corporativo"},
    {"id": "seguros_empresariais", "nome": "Seguros Empresariais"},
    {"id": "medicina_ocupacional", "nome": "Medicina Ocupacional"},
    {"id": "contabilidade", "nome": "Contabilidade"},
    {"id": "engenheiro_seguranca", "nome": "Engenheiros de Segurança do Trabalho"},
    {"id": "profissional_autonomo", "nome": "Profissionais Autônomos de Consultoria"},
]

# Limite de parceiros por cidade/segmento
LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO = 3

# Models
class EmpresaParceiraCreate(BaseModel):
    nome_empresa: str
    cnpj: str
    email: EmailStr
    telefone: str
    site: Optional[str] = None
    cidade: str
    estado: str  # UF de 2 caracteres
    segmento: str  # ID do segmento (obrigatório)
    descricao_servicos: str  # Frase de descrição (ex: "Assessoria para RH")
    responsavel_nome: str
    responsavel_email: EmailStr
    responsavel_telefone: str
    senha: str

class EmpresaParceiraUpdate(BaseModel):
    nome_empresa: Optional[str] = None
    telefone: Optional[str] = None
    site: Optional[str] = None
    cidade: Optional[str] = None
    estado: Optional[str] = None
    descricao_servicos: Optional[str] = None

class EmpresaParceiraApproval(BaseModel):
    status: str  # "aprovado" ou "rejeitado"
    motivo_rejeicao: Optional[str] = None

class IndicacaoCreate(BaseModel):
    empresa_nome: str
    empresa_cnpj: Optional[str] = None
    contato_nome: str
    contato_email: EmailStr
    contato_telefone: str
    mensagem_personalizada: Optional[str] = None

class DadosBancariosUpdate(BaseModel):
    banco: str
    agencia: str
    conta: str
    tipo_conta: str  # corrente, poupanca
    titular: str
    cpf_cnpj: str
    pix_tipo: Optional[str] = None  # cpf, cnpj, email, telefone, aleatoria
    pix_chave: Optional[str] = None


# ==================== ROTAS PÚBLICAS ====================

@router.get("/segmentos")
async def get_segmentos():
    """Retorna a lista de segmentos de parceiros disponíveis."""
    return {"segmentos": SEGMENTOS_PARCEIROS}


@router.get("/verificar-disponibilidade")
async def verificar_disponibilidade(cidade: str, estado: str, segmento: str):
    """
    Verifica se há vaga disponível para um novo parceiro em uma cidade/segmento.
    Limite: 3 parceiros aprovados por cidade/segmento.
    """
    cidade_normalized = cidade.strip().lower()
    estado_normalized = estado.strip().upper()[:2]
    
    # Contar parceiros aprovados e ativos nesta cidade/segmento
    count = await db.empresas_parceiras.count_documents({
        "cidade": {"$regex": f"^{cidade_normalized}$", "$options": "i"},
        "estado": estado_normalized,
        "segmento": segmento,
        "status": "aprovado",
        "ativo": True
    })
    
    disponivel = count < LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO
    vagas_restantes = max(0, LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO - count)
    
    segmento_nome = next((s["nome"] for s in SEGMENTOS_PARCEIROS if s["id"] == segmento), segmento)
    
    return {
        "disponivel": disponivel,
        "vagas_restantes": vagas_restantes,
        "limite": LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO,
        "cidade": cidade,
        "estado": estado_normalized,
        "segmento": segmento,
        "segmento_nome": segmento_nome,
        "mensagem": f"{'Há' if disponivel else 'Não há'} vaga disponível para {segmento_nome} em {cidade}/{estado_normalized}. {vagas_restantes} vaga(s) restante(s)."
    }


@router.get("/public/list")
async def list_empresas_parceiras_public():
    """
    Lista pública de empresas parceiras aprovadas.
    Organizada por estado (ordem alfabética) e cidade (ordem alfabética).
    """
    # Buscar apenas parceiros aprovados e ativos
    parceiros = await db.empresas_parceiras.find(
        {"status": "aprovado", "ativo": True},
        {
            "_id": 0,
            "id": 1,
            "nome_empresa": 1,
            "email": 1,
            "telefone": 1,
            "site": 1,
            "cidade": 1,
            "estado": 1,
            "segmento": 1,
            "descricao_servicos": 1
        }
    ).sort([("estado", 1), ("cidade", 1), ("nome_empresa", 1)]).to_list(500)
    
    # Adicionar nome do segmento
    segmento_map = {s["id"]: s["nome"] for s in SEGMENTOS_PARCEIROS}
    for p in parceiros:
        p["segmento_nome"] = segmento_map.get(p.get("segmento"), p.get("segmento", ""))
    
    # Organizar por estado
    por_estado = {}
    for p in parceiros:
        estado = p.get("estado", "Outros")
        if estado not in por_estado:
            por_estado[estado] = {
                "estado": estado,
                "nome_estado": get_nome_estado(estado),
                "cidades": {}
            }
        
        cidade = p.get("cidade", "Outras")
        if cidade not in por_estado[estado]["cidades"]:
            por_estado[estado]["cidades"][cidade] = []
        
        por_estado[estado]["cidades"][cidade].append(p)
    
    # Converter para lista ordenada
    resultado = []
    for estado in sorted(por_estado.keys()):
        estado_data = por_estado[estado]
        cidades_list = []
        for cidade in sorted(estado_data["cidades"].keys()):
            cidades_list.append({
                "cidade": cidade,
                "empresas": sorted(estado_data["cidades"][cidade], key=lambda x: x.get("nome_empresa", ""))
            })
        resultado.append({
            "estado": estado,
            "nome_estado": estado_data["nome_estado"],
            "total_empresas": sum(len(c["empresas"]) for c in cidades_list),
            "cidades": cidades_list
        })
    
    return {
        "total": len(parceiros),
        "estados": resultado
    }


@router.post("/public/cadastro")
async def cadastrar_empresa_parceira(
    data: EmpresaParceiraCreate
):
    """
    Cadastro público de nova empresa parceira.
    O cadastro fica pendente até aprovação do admin.
    Validações:
    - Segmento obrigatório (um dos 8 segmentos)
    - Limite de 3 parceiros por cidade/segmento
    """
    # Validar segmento
    segmentos_validos = [s["id"] for s in SEGMENTOS_PARCEIROS]
    if data.segmento not in segmentos_validos:
        raise HTTPException(
            status_code=400, 
            detail=f"Segmento inválido. Escolha um dos seguintes: {', '.join(segmentos_validos)}"
        )
    
    # Verificar se já existe cadastro com este CNPJ ou email
    existing = await db.empresas_parceiras.find_one({
        "$or": [
            {"cnpj": data.cnpj},
            {"email": data.email}
        ]
    })
    
    if existing:
        raise HTTPException(
            status_code=400, 
            detail="Já existe um cadastro com este CNPJ ou email"
        )
    
    # Verificar limite de parceiros na cidade/segmento
    cidade_normalized = data.cidade.strip().lower()
    estado_normalized = data.estado.strip().upper()[:2]
    
    count_aprovados = await db.empresas_parceiras.count_documents({
        "cidade": {"$regex": f"^{cidade_normalized}$", "$options": "i"},
        "estado": estado_normalized,
        "segmento": data.segmento,
        "status": "aprovado",
        "ativo": True
    })
    
    segmento_nome = next((s["nome"] for s in SEGMENTOS_PARCEIROS if s["id"] == data.segmento), data.segmento)
    
    if count_aprovados >= LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO:
        raise HTTPException(
            status_code=400, 
            detail=f"Limite de {LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO} parceiros para '{segmento_nome}' em {data.cidade}/{estado_normalized} já foi atingido. Escolha outro segmento ou cidade."
        )
    
    # Hash da senha
    from shared.helpers import hash_password
    hashed_password = hash_password(data.senha)
    
    # Gerar código de referência único
    referral_code = secrets.token_urlsafe(8).upper()[:10]
    
    # Criar novo registro
    novo_parceiro = {
        "id": str(uuid.uuid4()),
        "nome_empresa": data.nome_empresa,
        "cnpj": data.cnpj,
        "email": data.email,
        "telefone": data.telefone,
        "site": data.site,
        "cidade": data.cidade,
        "estado": estado_normalized,
        "segmento": data.segmento,
        "segmento_nome": segmento_nome,
        "descricao_servicos": data.descricao_servicos,
        "responsavel_nome": data.responsavel_nome,
        "responsavel_email": data.responsavel_email,
        "responsavel_telefone": data.responsavel_telefone,
        "senha_hash": hashed_password,
        "referral_code": referral_code,
        "status": "pendente",  # pendente, aprovado, rejeitado
        "ativo": True,
        "dados_bancarios": None,
        "total_indicacoes": 0,
        "total_convertidos": 0,
        "total_comissoes": 0.0,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "approved_at": None,
        "approved_by": None
    }
    
    await db.empresas_parceiras.insert_one(novo_parceiro)
    
    # Criar notificação para admin
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "nova_empresa_parceira",
        "title": "Nova Empresa Parceira",
        "message": f"A empresa {data.nome_empresa} ({segmento_nome} - {data.cidade}/{estado_normalized}) solicitou cadastro como parceira.",
        "data": {"parceiro_id": novo_parceiro["id"]},
        "read": False,
        "for_role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "success": True,
        "message": "Cadastro realizado com sucesso! Seu cadastro será analisado em até 48 horas. Você receberá um email quando for aprovado.",
        "parceiro_id": novo_parceiro["id"]
    }


# ==================== ROTAS ADMIN ====================

@router.get("/admin/list")
async def list_empresas_parceiras_admin(
    status: Optional[str] = None
):
    """
    Lista todas as empresas parceiras para o admin.
    Pode filtrar por status: pendente, aprovado, rejeitado.
    """
    query = {}
    if status:
        query["status"] = status
    
    parceiros = await db.empresas_parceiras.find(
        query,
        {"_id": 0, "senha_hash": 0}
    ).sort("created_at", -1).to_list(500)
    
    # Contar por status
    total_pendentes = await db.empresas_parceiras.count_documents({"status": "pendente"})
    total_aprovados = await db.empresas_parceiras.count_documents({"status": "aprovado"})
    total_rejeitados = await db.empresas_parceiras.count_documents({"status": "rejeitado"})
    
    return {
        "parceiros": parceiros,
        "stats": {
            "total": len(parceiros),
            "pendentes": total_pendentes,
            "aprovados": total_aprovados,
            "rejeitados": total_rejeitados
        }
    }


@router.get("/admin/pendentes")
async def get_pendentes_count():
    """Retorna o número de parceiros pendentes de aprovação."""
    count = await db.empresas_parceiras.count_documents({"status": "pendente"})
    return {"pendentes": count}


@router.put("/admin/{parceiro_id}/aprovar")
async def aprovar_empresa_parceira(
    parceiro_id: str,
    data: EmpresaParceiraApproval
):
    """
    Aprova ou rejeita uma empresa parceira.
    """
    parceiro = await db.empresas_parceiras.find_one({"id": parceiro_id})
    if not parceiro:
        raise HTTPException(status_code=404, detail="Empresa parceira não encontrada")
    
    if data.status not in ["aprovado", "rejeitado"]:
        raise HTTPException(status_code=400, detail="Status inválido")
    
    update_data = {
        "status": data.status,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if data.status == "aprovado":
        update_data["approved_at"] = datetime.now(timezone.utc).isoformat()
        # Criar usuário para acesso ao dashboard
        await create_parceiro_user(db, parceiro)
    elif data.status == "rejeitado":
        update_data["motivo_rejeicao"] = data.motivo_rejeicao
    
    await db.empresas_parceiras.update_one(
        {"id": parceiro_id},
        {"$set": update_data}
    )
    
    # Enviar email de notificação (se configurado)
    # TODO: Implementar envio de email
    
    return {
        "success": True,
        "message": f"Empresa parceira {data.status} com sucesso!",
        "status": data.status
    }


@router.put("/admin/{parceiro_id}/toggle-ativo")
async def toggle_ativo_parceiro(
    parceiro_id: str
):
    """Ativa ou desativa um parceiro aprovado."""
    parceiro = await db.empresas_parceiras.find_one({"id": parceiro_id})
    if not parceiro:
        raise HTTPException(status_code=404, detail="Empresa parceira não encontrada")
    
    novo_status = not parceiro.get("ativo", True)
    
    await db.empresas_parceiras.update_one(
        {"id": parceiro_id},
        {"$set": {
            "ativo": novo_status,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {
        "success": True,
        "ativo": novo_status
    }


@router.get("/admin/{parceiro_id}")
async def get_empresa_parceira_detail(
    parceiro_id: str
):
    """Retorna detalhes de uma empresa parceira."""
    parceiro = await db.empresas_parceiras.find_one(
        {"id": parceiro_id},
        {"_id": 0, "senha_hash": 0}
    )
    if not parceiro:
        raise HTTPException(status_code=404, detail="Empresa parceira não encontrada")
    return parceiro


# ==================== HELPERS ====================

async def create_parceiro_user(db, parceiro: dict):
    """Cria um usuário para a empresa parceira acessar o dashboard."""
    # Verificar se já existe usuário
    existing = await db.users.find_one({"email": parceiro["email"]})
    if existing:
        return
    
    user = {
        "id": str(uuid.uuid4()),
        "email": parceiro["email"],
        "name": parceiro["responsavel_nome"],
        "password": parceiro["senha_hash"],  # Já está hasheado
        "role": "empresa_parceira",
        "empresa_parceira_id": parceiro["id"],
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)


def get_nome_estado(uf: str) -> str:
    """Retorna o nome completo do estado a partir da UF."""
    estados = {
        "AC": "Acre", "AL": "Alagoas", "AP": "Amapá", "AM": "Amazonas",
        "BA": "Bahia", "CE": "Ceará", "DF": "Distrito Federal", "ES": "Espírito Santo",
        "GO": "Goiás", "MA": "Maranhão", "MT": "Mato Grosso", "MS": "Mato Grosso do Sul",
        "MG": "Minas Gerais", "PA": "Pará", "PB": "Paraíba", "PR": "Paraná",
        "PE": "Pernambuco", "PI": "Piauí", "RJ": "Rio de Janeiro", "RN": "Rio Grande do Norte",
        "RS": "Rio Grande do Sul", "RO": "Rondônia", "RR": "Roraima", "SC": "Santa Catarina",
        "SP": "São Paulo", "SE": "Sergipe", "TO": "Tocantins"
    }
    return estados.get(uf.upper(), uf)
