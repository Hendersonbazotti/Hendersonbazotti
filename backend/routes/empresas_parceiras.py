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
_current_user_dep = None

def set_dependencies(database, current_user_dep=None):
    global db, _current_user_dep
    db = database
    _current_user_dep = current_user_dep

async def get_current_user():
    """Wrapper para dependência de usuário atual."""
    if _current_user_dep is None:
        raise HTTPException(status_code=500, detail="Dependência não configurada")
    return await _current_user_dep()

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
    Envia email de notificação ao parceiro.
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
        
        # Enviar email de aprovação
        try:
            await send_partner_approval_email(parceiro)
        except Exception as e:
            print(f"Erro ao enviar email de aprovação: {e}")
            
    elif data.status == "rejeitado":
        update_data["motivo_rejeicao"] = data.motivo_rejeicao
        
        # Enviar email de rejeição
        try:
            await send_partner_rejection_email(parceiro, data.motivo_rejeicao)
        except Exception as e:
            print(f"Erro ao enviar email de rejeição: {e}")
    
    await db.empresas_parceiras.update_one(
        {"id": parceiro_id},
        {"$set": update_data}
    )
    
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



# ==================== DASHBOARD DO PARCEIRO ====================

async def get_current_parceiro(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Autentica e retorna o parceiro atual."""
    import jwt
    import os
    
    JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
    
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = payload.get("sub")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user or user.get("role") != "empresa_parceira":
            raise HTTPException(status_code=403, detail="Acesso não autorizado")
        
        parceiro_id = user.get("empresa_parceira_id")
        parceiro = await db.empresas_parceiras.find_one({"id": parceiro_id}, {"_id": 0, "senha_hash": 0})
        
        if not parceiro:
            raise HTTPException(status_code=404, detail="Parceiro não encontrado")
        
        if parceiro.get("status") != "aprovado":
            raise HTTPException(status_code=403, detail="Parceiro não aprovado")
        
        return parceiro
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")


@router.get("/dashboard/me")
async def get_parceiro_dashboard(parceiro: dict = Depends(get_current_parceiro)):
    """Retorna dados do dashboard do parceiro logado."""
    parceiro_id = parceiro["id"]
    
    # Buscar indicações
    indicacoes = await db.parceiro_indicacoes.find(
        {"parceiro_id": parceiro_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Calcular estatísticas
    total_indicacoes = len(indicacoes)
    indicacoes_enviadas = len([i for i in indicacoes if i.get("status") == "enviado"])
    indicacoes_cadastradas = len([i for i in indicacoes if i.get("status") == "cadastrado"])
    indicacoes_ativas = len([i for i in indicacoes if i.get("status") == "ativo"])
    indicacoes_expiradas = len([i for i in indicacoes if i.get("status") == "expirado"])
    
    # Buscar comissões
    comissoes = await db.parceiro_comissoes.find(
        {"parceiro_id": parceiro_id},
        {"_id": 0}
    ).sort("mes_referencia", -1).to_list(24)
    
    total_comissoes_pendentes = sum(c.get("valor", 0) for c in comissoes if c.get("status") == "pendente")
    total_comissoes_pagas = sum(c.get("valor", 0) for c in comissoes if c.get("status") == "pago")
    
    # Contar funcionários ativos (de empresas convertidas)
    empresas_ativas = await db.empresas.find(
        {"parceiro_indicador_id": parceiro_id, "status": "ativo"},
        {"_id": 0, "num_colaboradores": 1}
    ).to_list(100)
    total_funcionarios_ativos = sum(e.get("num_colaboradores", 0) for e in empresas_ativas)
    
    # Calcular comissão mensal projetada (25% de R$29,90 por funcionário)
    comissao_mensal_projetada = total_funcionarios_ativos * 29.90 * 0.25
    
    return {
        "parceiro": parceiro,
        "stats": {
            "total_indicacoes": total_indicacoes,
            "indicacoes_enviadas": indicacoes_enviadas,
            "indicacoes_cadastradas": indicacoes_cadastradas,
            "indicacoes_ativas": indicacoes_ativas,
            "indicacoes_expiradas": indicacoes_expiradas,
            "total_funcionarios_ativos": total_funcionarios_ativos,
            "comissao_mensal_projetada": round(comissao_mensal_projetada, 2),
            "total_comissoes_pendentes": round(total_comissoes_pendentes, 2),
            "total_comissoes_pagas": round(total_comissoes_pagas, 2)
        },
        "indicacoes_recentes": indicacoes[:10],
        "comissoes_recentes": comissoes[:6]
    }


@router.get("/dashboard/indicacoes")
async def get_indicacoes(parceiro: dict = Depends(get_current_parceiro)):
    """Lista todas as indicações do parceiro."""
    indicacoes = await db.parceiro_indicacoes.find(
        {"parceiro_id": parceiro["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    
    return {"indicacoes": indicacoes}


@router.post("/dashboard/indicacoes")
async def criar_indicacao(
    data: IndicacaoCreate,
    parceiro: dict = Depends(get_current_parceiro)
):
    """
    Cria uma nova indicação de cliente.
    Gera um link de referência único com expiração de 20 dias.
    """
    # Gerar código único para a indicação
    indicacao_code = secrets.token_urlsafe(12)
    expira_em = datetime.now(timezone.utc) + timedelta(days=20)
    
    indicacao = {
        "id": str(uuid.uuid4()),
        "parceiro_id": parceiro["id"],
        "parceiro_nome": parceiro["nome_empresa"],
        "code": indicacao_code,
        "empresa_nome": data.empresa_nome,
        "empresa_cnpj": data.empresa_cnpj,
        "contato_nome": data.contato_nome,
        "contato_email": data.contato_email,
        "contato_telefone": data.contato_telefone,
        "mensagem_personalizada": data.mensagem_personalizada,
        "status": "enviado",  # enviado, cadastrado, ativo, expirado
        "link_referencia": f"/cadastro-empresa?ref={indicacao_code}",
        "expira_em": expira_em.isoformat(),
        "empresa_cadastrada_id": None,
        "cadastrado_em": None,
        "ativado_em": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.parceiro_indicacoes.insert_one(indicacao)
    
    # Atualizar contador do parceiro
    await db.empresas_parceiras.update_one(
        {"id": parceiro["id"]},
        {"$inc": {"total_indicacoes": 1}}
    )
    
    # Criar notificação para o parceiro
    await criar_notificacao_parceiro(
        parceiro_id=parceiro["id"],
        tipo="indicacao_enviada",
        titulo="Nova Indicação Criada",
        mensagem=f"Indicação para {data.empresa_nome} criada com sucesso. Link válido até {expira_em.strftime('%d/%m/%Y')}.",
        dados={"indicacao_id": indicacao["id"], "empresa_nome": data.empresa_nome}
    )
    
    return {
        "success": True,
        "indicacao": {k: v for k, v in indicacao.items() if k != "_id"},
        "link_completo": f"https://nr1social.com.br{indicacao['link_referencia']}",
        "expira_em": expira_em.isoformat()
    }


@router.post("/dashboard/indicacoes/{indicacao_id}/enviar-email")
async def enviar_email_indicacao(
    indicacao_id: str,
    parceiro: dict = Depends(get_current_parceiro)
):
    """
    Envia email para o contato da indicação com o PDF de apresentação.
    O email aparece como se fosse enviado pelo parceiro.
    """
    indicacao = await db.parceiro_indicacoes.find_one({
        "id": indicacao_id,
        "parceiro_id": parceiro["id"]
    })
    
    if not indicacao:
        raise HTTPException(status_code=404, detail="Indicação não encontrada")
    
    # Enviar email real com PDF
    try:
        await send_referral_email_with_pdf(
            to_email=indicacao["contato_email"],
            to_name=indicacao["contato_nome"],
            empresa_nome=indicacao["empresa_nome"],
            parceiro_nome=parceiro["nome_empresa"],
            parceiro_email=parceiro["email"],
            link_referencia=indicacao["link_referencia"],
            mensagem_personalizada=indicacao.get("mensagem_personalizada"),
            indicacao_id=indicacao_id
        )
        
        await db.parceiro_indicacoes.update_one(
            {"id": indicacao_id},
            {"$set": {
                "email_enviado": True,
                "email_enviado_em": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        return {
            "success": True,
            "message": f"Email enviado para {indicacao['contato_email']}"
        }
    except Exception as e:
        print(f"Erro ao enviar email de indicação: {e}")
        raise HTTPException(status_code=500, detail=f"Erro ao enviar email: {str(e)}")


@router.get("/dashboard/comissoes")
async def get_comissoes(parceiro: dict = Depends(get_current_parceiro)):
    """Lista todas as comissões do parceiro."""
    comissoes = await db.parceiro_comissoes.find(
        {"parceiro_id": parceiro["id"]},
        {"_id": 0}
    ).sort("mes_referencia", -1).to_list(100)
    
    # Calcular totais
    total_pendente = sum(c.get("valor", 0) for c in comissoes if c.get("status") == "pendente")
    total_pago = sum(c.get("valor", 0) for c in comissoes if c.get("status") == "pago")
    
    return {
        "comissoes": comissoes,
        "totais": {
            "pendente": round(total_pendente, 2),
            "pago": round(total_pago, 2),
            "total": round(total_pendente + total_pago, 2)
        }
    }


@router.get("/dashboard/dados-bancarios")
async def get_dados_bancarios(parceiro: dict = Depends(get_current_parceiro)):
    """Retorna os dados bancários do parceiro."""
    dados = parceiro.get("dados_bancarios")
    return {"dados_bancarios": dados}


@router.put("/dashboard/dados-bancarios")
async def update_dados_bancarios(
    data: DadosBancariosUpdate,
    parceiro: dict = Depends(get_current_parceiro)
):
    """Atualiza os dados bancários do parceiro para recebimento de comissões."""
    dados_bancarios = {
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
    
    await db.empresas_parceiras.update_one(
        {"id": parceiro["id"]},
        {"$set": {"dados_bancarios": dados_bancarios}}
    )
    
    return {
        "success": True,
        "message": "Dados bancários atualizados com sucesso"
    }


@router.get("/dashboard/clientes-ativos")
async def get_clientes_ativos(parceiro: dict = Depends(get_current_parceiro)):
    """
    Lista os clientes ativos (empresas convertidas) indicados pelo parceiro.
    Mostra total de funcionários e valor de comissão gerada.
    """
    empresas = await db.empresas.find(
        {"parceiro_indicador_id": parceiro["id"], "status": "ativo"},
        {"_id": 0, "id": 1, "name": 1, "num_colaboradores": 1, "created_at": 1}
    ).to_list(100)
    
    # Calcular comissão por empresa
    clientes = []
    total_funcionarios = 0
    total_comissao = 0
    
    for emp in empresas:
        num_func = emp.get("num_colaboradores", 0)
        comissao = num_func * 29.90 * 0.25
        
        clientes.append({
            "id": emp["id"],
            "nome": emp["name"],
            "funcionarios": num_func,
            "comissao_mensal": round(comissao, 2),
            "desde": emp.get("created_at")
        })
        
        total_funcionarios += num_func
        total_comissao += comissao
    
    return {
        "clientes": clientes,
        "totais": {
            "total_clientes": len(clientes),
            "total_funcionarios": total_funcionarios,
            "comissao_mensal_total": round(total_comissao, 2)
        }
    }


@router.get("/dashboard/link-referencia")
async def get_link_referencia(parceiro: dict = Depends(get_current_parceiro)):
    """Retorna o link de referência geral do parceiro."""
    referral_code = parceiro.get("referral_code")
    
    if not referral_code:
        # Gerar se não existir
        referral_code = secrets.token_urlsafe(8).upper()[:10]
        await db.empresas_parceiras.update_one(
            {"id": parceiro["id"]},
            {"$set": {"referral_code": referral_code}}
        )
    
    return {
        "referral_code": referral_code,
        "link": f"/cadastro-empresa?parceiro={referral_code}",
        "link_completo": f"https://nr1social.com.br/cadastro-empresa?parceiro={referral_code}"
    }


@router.get("/dashboard/pdf-apresentacao")
async def get_pdf_apresentacao():
    """Retorna o link para o PDF de apresentação para clientes."""
    return {
        "pdf_url": "/api/pdfs/nr1_social_apresentacao.pdf",
        "nome": "NR-1 SOCIAL - Apresentação para Empresas"
    }


# ==================== NOTIFICAÇÕES DO PARCEIRO ====================

@router.get("/dashboard/notificacoes")
async def get_notificacoes(
    parceiro: dict = Depends(get_current_parceiro),
    apenas_nao_lidas: bool = False
):
    """
    Retorna as notificações do parceiro.
    Inclui mudanças de status de indicações, comissões, etc.
    """
    query = {"parceiro_id": parceiro["id"]}
    if apenas_nao_lidas:
        query["lida"] = False
    
    notificacoes = await db.parceiro_notificacoes.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    # Contar não lidas
    nao_lidas = await db.parceiro_notificacoes.count_documents({
        "parceiro_id": parceiro["id"],
        "lida": False
    })
    
    return {
        "notificacoes": notificacoes,
        "nao_lidas": nao_lidas
    }


@router.put("/dashboard/notificacoes/{notificacao_id}/marcar-lida")
async def marcar_notificacao_lida(
    notificacao_id: str,
    parceiro: dict = Depends(get_current_parceiro)
):
    """Marca uma notificação como lida."""
    result = await db.parceiro_notificacoes.update_one(
        {"id": notificacao_id, "parceiro_id": parceiro["id"]},
        {"$set": {"lida": True, "lida_em": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    
    return {"success": True}


@router.put("/dashboard/notificacoes/marcar-todas-lidas")
async def marcar_todas_notificacoes_lidas(
    parceiro: dict = Depends(get_current_parceiro)
):
    """Marca todas as notificações como lidas."""
    result = await db.parceiro_notificacoes.update_many(
        {"parceiro_id": parceiro["id"], "lida": False},
        {"$set": {"lida": True, "lida_em": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"success": True, "marcadas": result.modified_count}


async def criar_notificacao_parceiro(
    parceiro_id: str,
    tipo: str,
    titulo: str,
    mensagem: str,
    dados: dict = None,
    icone: str = None
):
    """
    Cria uma notificação para o parceiro.
    Tipos: indicacao_cadastrada, indicacao_ativa, indicacao_expirada, comissao_gerada, comissao_paga
    """
    notificacao = {
        "id": str(uuid.uuid4()),
        "parceiro_id": parceiro_id,
        "tipo": tipo,
        "titulo": titulo,
        "mensagem": mensagem,
        "dados": dados or {},
        "icone": icone or get_icone_notificacao(tipo),
        "lida": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.parceiro_notificacoes.insert_one(notificacao)
    return notificacao


def get_icone_notificacao(tipo: str) -> str:
    """Retorna o ícone apropriado para o tipo de notificação."""
    icones = {
        "indicacao_enviada": "send",
        "indicacao_cadastrada": "user-plus",
        "indicacao_ativa": "check-circle",
        "indicacao_expirada": "clock",
        "comissao_gerada": "dollar-sign",
        "comissao_paga": "wallet",
        "aprovacao": "badge-check",
        "sistema": "bell"
    }
    return icones.get(tipo, "bell")


# ==================== FUNÇÕES PARA ATUALIZAÇÃO DE STATUS ====================

async def atualizar_status_indicacao(
    indicacao_code: str,
    novo_status: str,
    empresa_id: str = None
):
    """
    Atualiza o status de uma indicação e notifica o parceiro.
    Chamado quando uma empresa indicada se cadastra ou ativa.
    
    Status possíveis: enviado -> cadastrado -> ativo | expirado
    """
    indicacao = await db.parceiro_indicacoes.find_one({"code": indicacao_code})
    if not indicacao:
        return None
    
    status_atual = indicacao.get("status")
    parceiro_id = indicacao.get("parceiro_id")
    empresa_nome = indicacao.get("empresa_nome")
    
    # Validar transição de status
    transicoes_validas = {
        "enviado": ["cadastrado", "expirado"],
        "cadastrado": ["ativo", "expirado"],
        "ativo": [],
        "expirado": []
    }
    
    if novo_status not in transicoes_validas.get(status_atual, []):
        return None
    
    # Atualizar indicação
    update_data = {
        "status": novo_status,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if novo_status == "cadastrado":
        update_data["cadastrado_em"] = datetime.now(timezone.utc).isoformat()
        update_data["empresa_cadastrada_id"] = empresa_id
    elif novo_status == "ativo":
        update_data["ativado_em"] = datetime.now(timezone.utc).isoformat()
    
    await db.parceiro_indicacoes.update_one(
        {"code": indicacao_code},
        {"$set": update_data}
    )
    
    # Criar notificação para o parceiro
    notificacoes_config = {
        "cadastrado": {
            "tipo": "indicacao_cadastrada",
            "titulo": "Cliente Cadastrado!",
            "mensagem": f"A empresa {empresa_nome} se cadastrou através do seu link! Acompanhe o progresso no seu CRM."
        },
        "ativo": {
            "tipo": "indicacao_ativa",
            "titulo": "Cliente Ativado! 💰",
            "mensagem": f"A empresa {empresa_nome} ativou a assinatura! Você começará a receber comissões."
        },
        "expirado": {
            "tipo": "indicacao_expirada",
            "titulo": "Link Expirado",
            "mensagem": f"O link de indicação para {empresa_nome} expirou. Crie uma nova indicação se necessário."
        }
    }
    
    if novo_status in notificacoes_config:
        config = notificacoes_config[novo_status]
        await criar_notificacao_parceiro(
            parceiro_id=parceiro_id,
            tipo=config["tipo"],
            titulo=config["titulo"],
            mensagem=config["mensagem"],
            dados={"indicacao_id": indicacao["id"], "empresa_nome": empresa_nome, "empresa_id": empresa_id}
        )
    
    # Se ativou, atualizar contador de convertidos
    if novo_status == "ativo":
        await db.empresas_parceiras.update_one(
            {"id": parceiro_id},
            {"$inc": {"total_convertidos": 1}}
        )
    
    return indicacao


@router.post("/webhook/indicacao-status")
async def webhook_atualizar_status_indicacao(
    code: str,
    status: str,
    empresa_id: str = None
):
    """
    Webhook interno para atualizar status de indicação.
    Chamado pelo sistema quando uma empresa indicada realiza uma ação.
    """
    resultado = await atualizar_status_indicacao(code, status, empresa_id)
    
    if not resultado:
        raise HTTPException(status_code=404, detail="Indicação não encontrada ou transição inválida")
    
    return {"success": True, "status": status}


# ==================== SISTEMA DE COMISSÕES ====================

VALOR_POR_FUNCIONARIO = 29.90
PORCENTAGEM_COMISSAO = 0.25  # 25%

async def calcular_comissao_parceiro(parceiro_id: str, mes: str = None) -> dict:
    """
    Calcula a comissão do parceiro para um mês específico.
    Se não informado, calcula para o mês atual.
    
    Comissão: 25% de R$29,90 por funcionário ativo de empresas indicadas
    """
    from calendar import monthrange
    
    if not mes:
        now = datetime.now(timezone.utc)
        mes = now.strftime("%Y-%m")
    
    ano, mes_num = mes.split("-")
    _, ultimo_dia = monthrange(int(ano), int(mes_num))
    
    # Buscar indicações ativas do parceiro
    indicacoes_ativas = await db.parceiro_indicacoes.find({
        "parceiro_id": parceiro_id,
        "status": "ativo"
    }).to_list(1000)
    
    total_funcionarios = 0
    total_comissao = 0.0
    detalhes_empresas = []
    
    for indicacao in indicacoes_ativas:
        empresa_id = indicacao.get("empresa_cadastrada_id")
        if not empresa_id:
            continue
        
        # Buscar dados da empresa
        empresa = await db.empresas.find_one(
            {"id": empresa_id, "status": "ativo"},
            {"_id": 0, "id": 1, "name": 1, "num_colaboradores": 1}
        )
        
        if empresa:
            num_func = empresa.get("num_colaboradores", 0)
            comissao_empresa = num_func * VALOR_POR_FUNCIONARIO * PORCENTAGEM_COMISSAO
            
            total_funcionarios += num_func
            total_comissao += comissao_empresa
            
            detalhes_empresas.append({
                "empresa_id": empresa["id"],
                "empresa_nome": empresa["name"],
                "funcionarios": num_func,
                "valor_base": num_func * VALOR_POR_FUNCIONARIO,
                "comissao": comissao_empresa
            })
    
    return {
        "mes": mes,
        "total_funcionarios": total_funcionarios,
        "total_comissao": round(total_comissao, 2),
        "porcentagem": f"{PORCENTAGEM_COMISSAO * 100}%",
        "valor_por_funcionario": VALOR_POR_FUNCIONARIO,
        "detalhes_empresas": detalhes_empresas
    }


async def registrar_comissao_mensal(parceiro_id: str, mes: str = None):
    """
    Registra a comissão do mês na collection de comissões.
    Usado para histórico e pagamento.
    """
    if not mes:
        now = datetime.now(timezone.utc)
        mes = now.strftime("%Y-%m")
    
    # Verificar se já existe registro para este mês
    existente = await db.parceiro_comissoes.find_one({
        "parceiro_id": parceiro_id,
        "mes": mes
    })
    
    if existente:
        return existente
    
    # Calcular comissão
    calculo = await calcular_comissao_parceiro(parceiro_id, mes)
    
    # Buscar parceiro
    parceiro = await db.empresas_parceiras.find_one({"id": parceiro_id}, {"_id": 0})
    
    comissao = {
        "id": str(uuid.uuid4()),
        "parceiro_id": parceiro_id,
        "parceiro_nome": parceiro.get("nome_empresa", ""),
        "mes": mes,
        "total_funcionarios": calculo["total_funcionarios"],
        "valor_comissao": calculo["total_comissao"],
        "detalhes": calculo["detalhes_empresas"],
        "status": "pendente",  # pendente, aprovado, pago
        "aprovado_em": None,
        "pago_em": None,
        "comprovante_url": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.parceiro_comissoes.insert_one(comissao)
    
    # Notificar parceiro
    if calculo["total_comissao"] > 0:
        await criar_notificacao_parceiro(
            parceiro_id=parceiro_id,
            tipo="comissao_gerada",
            titulo=f"Comissão de {mes} Calculada",
            mensagem=f"Sua comissão do mês de {mes} foi calculada: R$ {calculo['total_comissao']:.2f} ({calculo['total_funcionarios']} funcionários ativos)",
            dados={"comissao_id": comissao["id"], "valor": calculo["total_comissao"]}
        )
    
    return comissao


@router.get("/dashboard/comissoes/calcular")
async def calcular_comissao_atual(
    mes: str = None,
    parceiro: dict = Depends(get_current_parceiro)
):
    """
    Calcula a comissão do parceiro para um mês específico.
    Endpoint para visualização, não registra no histórico.
    """
    calculo = await calcular_comissao_parceiro(parceiro["id"], mes)
    return calculo


@router.get("/dashboard/comissoes/historico")
async def get_historico_comissoes(
    parceiro: dict = Depends(get_current_parceiro),
    limit: int = 12
):
    """
    Retorna o histórico de comissões do parceiro.
    Por padrão, retorna os últimos 12 meses.
    """
    comissoes = await db.parceiro_comissoes.find(
        {"parceiro_id": parceiro["id"]},
        {"_id": 0}
    ).sort("mes", -1).limit(limit).to_list(limit)
    
    # Calcular totais
    total_recebido = sum(c["valor_comissao"] for c in comissoes if c.get("status") == "pago")
    total_pendente = sum(c["valor_comissao"] for c in comissoes if c.get("status") in ["pendente", "aprovado"])
    
    return {
        "comissoes": comissoes,
        "total_recebido": round(total_recebido, 2),
        "total_pendente": round(total_pendente, 2),
        "total_geral": round(total_recebido + total_pendente, 2)
    }


@router.post("/admin/comissoes/{comissao_id}/aprovar")
async def aprovar_comissao(
    comissao_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Admin aprova uma comissão para pagamento.
    """
    if current_user.get("role") not in ["admin", "superadmin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Acesso não autorizado")
    
    result = await db.parceiro_comissoes.update_one(
        {"id": comissao_id},
        {"$set": {
            "status": "aprovado",
            "aprovado_em": datetime.now(timezone.utc).isoformat(),
            "aprovado_por": current_user.get("id")
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Comissão não encontrada")
    
    # Buscar comissão e notificar parceiro
    comissao = await db.parceiro_comissoes.find_one({"id": comissao_id}, {"_id": 0})
    if comissao:
        await criar_notificacao_parceiro(
            parceiro_id=comissao["parceiro_id"],
            tipo="comissao_gerada",
            titulo="Comissão Aprovada para Pagamento",
            mensagem=f"Sua comissão de R$ {comissao['valor_comissao']:.2f} referente a {comissao['mes']} foi aprovada e será paga em breve.",
            dados={"comissao_id": comissao_id}
        )
    
    return {"success": True}


@router.post("/admin/comissoes/{comissao_id}/pagar")
async def registrar_pagamento_comissao(
    comissao_id: str,
    comprovante_url: str = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Admin registra o pagamento de uma comissão.
    """
    if current_user.get("role") not in ["admin", "superadmin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Acesso não autorizado")
    
    result = await db.parceiro_comissoes.update_one(
        {"id": comissao_id},
        {"$set": {
            "status": "pago",
            "pago_em": datetime.now(timezone.utc).isoformat(),
            "pago_por": current_user.get("id"),
            "comprovante_url": comprovante_url
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Comissão não encontrada")
    
    # Buscar comissão e notificar parceiro
    comissao = await db.parceiro_comissoes.find_one({"id": comissao_id}, {"_id": 0})
    if comissao:
        await criar_notificacao_parceiro(
            parceiro_id=comissao["parceiro_id"],
            tipo="comissao_paga",
            titulo="💰 Comissão Paga!",
            mensagem=f"Sua comissão de R$ {comissao['valor_comissao']:.2f} referente a {comissao['mes']} foi paga! Verifique sua conta.",
            dados={"comissao_id": comissao_id, "valor": comissao["valor_comissao"]}
        )
        
        # Atualizar total de comissões do parceiro
        await db.empresas_parceiras.update_one(
            {"id": comissao["parceiro_id"]},
            {"$inc": {"total_comissoes": comissao["valor_comissao"]}}
        )
    
    return {"success": True}


@router.get("/admin/comissoes/pendentes")
async def get_comissoes_pendentes(
    current_user: dict = Depends(get_current_user)
):
    """
    Lista todas as comissões pendentes de aprovação/pagamento.
    """
    if current_user.get("role") not in ["admin", "superadmin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Acesso não autorizado")
    
    comissoes = await db.parceiro_comissoes.find(
        {"status": {"$in": ["pendente", "aprovado"]}},
        {"_id": 0}
    ).sort("mes", -1).to_list(100)
    
    return {"comissoes": comissoes}

async def send_partner_approval_email(parceiro: dict):
    """Envia email de aprovação para o parceiro."""
    try:
        from email_module import send_email
        
        nome = parceiro.get("responsavel_nome", parceiro.get("nome_empresa"))
        email = parceiro.get("email")
        empresa = parceiro.get("nome_empresa")
        referral_code = parceiro.get("referral_code", "")
        
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #0D9488 0%, #0F766E 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">🎉 Parabéns! Você é um Parceiro NR-1 SOCIAL</h1>
            </div>
            <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px;">
                <p style="color: #334155; font-size: 16px;">Olá, <strong>{nome}</strong>!</p>
                
                <p style="color: #334155; font-size: 16px;">
                    Temos o prazer de informar que sua empresa <strong>{empresa}</strong> foi aprovada como 
                    <strong>Parceira NR-1 SOCIAL</strong>!
                </p>
                
                <div style="background: #0D9488; color: white; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
                    <p style="margin: 0 0 10px 0; font-size: 14px;">Seu código de parceiro:</p>
                    <p style="margin: 0; font-size: 24px; font-weight: bold; letter-spacing: 2px;">{referral_code}</p>
                </div>
                
                <h3 style="color: #0D9488; margin-top: 30px;">Próximos Passos:</h3>
                <ol style="color: #334155; font-size: 14px; line-height: 1.8;">
                    <li>Acesse o <strong>Painel do Parceiro</strong> com seu email e senha cadastrados</li>
                    <li>Configure seus <strong>dados bancários</strong> para recebimento de comissões</li>
                    <li>Comece a <strong>indicar clientes</strong> e acompanhe seus resultados</li>
                </ol>
                
                <div style="background: #FEF3C7; border-left: 4px solid #F59E0B; padding: 15px; margin: 20px 0;">
                    <p style="color: #92400E; margin: 0; font-size: 14px;">
                        <strong>💰 Comissão:</strong> Você receberá <strong>25%</strong> de R$29,90 por cada 
                        funcionário ativo das empresas que você indicar. Pagamento via PIX todo dia 10!
                    </p>
                </div>
                
                <div style="text-align: center; margin-top: 30px;">
                    <a href="https://nr1social.com.br/login" 
                       style="background: #0D9488; color: white; padding: 15px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                        Acessar Painel do Parceiro
                    </a>
                </div>
                
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">
                
                <p style="color: #64748b; font-size: 12px; text-align: center;">
                    NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1<br>
                    Dúvidas? Responda este email ou acesse nossa Central de Ajuda.
                </p>
            </div>
        </div>
        """
        
        text_content = f"""
Parabéns, {nome}!

Sua empresa {empresa} foi aprovada como Parceira NR-1 SOCIAL!

Seu código de parceiro: {referral_code}

Próximos Passos:
1. Acesse o Painel do Parceiro em https://nr1social.com.br/login
2. Configure seus dados bancários para recebimento de comissões
3. Comece a indicar clientes e acompanhe seus resultados

Comissão: 25% de R$29,90 por funcionário ativo. Pagamento via PIX todo dia 10!

NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1
        """
        
        await send_email(
            to_email=email,
            to_name=nome,
            subject="🎉 Sua Parceria foi Aprovada! - NR-1 SOCIAL",
            html_content=html_content,
            text_content=text_content,
            template_type="partner_approval",
            metadata={"parceiro_id": parceiro.get("id"), "empresa": empresa},
            db=db
        )
        
        print(f"Email de aprovação enviado para {email}")
        
    except Exception as e:
        print(f"Erro ao enviar email de aprovação: {e}")


async def send_partner_rejection_email(parceiro: dict, motivo: str = None):
    """Envia email de rejeição para o parceiro."""
    try:
        from email_module import send_email
        
        nome = parceiro.get("responsavel_nome", parceiro.get("nome_empresa"))
        email = parceiro.get("email")
        empresa = parceiro.get("nome_empresa")
        
        motivo_texto = motivo or "Não foi possível aprovar sua solicitação neste momento."
        
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #64748b; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">Atualização sobre sua Solicitação</h1>
            </div>
            <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px;">
                <p style="color: #334155; font-size: 16px;">Olá, <strong>{nome}</strong>!</p>
                
                <p style="color: #334155; font-size: 16px;">
                    Agradecemos seu interesse em se tornar um parceiro NR-1 SOCIAL.
                </p>
                
                <p style="color: #334155; font-size: 16px;">
                    Após análise, infelizmente não foi possível aprovar a solicitação da empresa 
                    <strong>{empresa}</strong> neste momento.
                </p>
                
                <div style="background: #FEE2E2; border-left: 4px solid #EF4444; padding: 15px; margin: 20px 0;">
                    <p style="color: #991B1B; margin: 0; font-size: 14px;">
                        <strong>Motivo:</strong> {motivo_texto}
                    </p>
                </div>
                
                <p style="color: #334155; font-size: 14px;">
                    Se você acredita que houve um engano ou deseja mais informações, 
                    entre em contato conosco respondendo este email.
                </p>
                
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">
                
                <p style="color: #64748b; font-size: 12px; text-align: center;">
                    NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1
                </p>
            </div>
        </div>
        """
        
        text_content = f"""
Olá, {nome}!

Agradecemos seu interesse em se tornar um parceiro NR-1 SOCIAL.

Após análise, infelizmente não foi possível aprovar a solicitação da empresa {empresa} neste momento.

Motivo: {motivo_texto}

Se você acredita que houve um engano, entre em contato conosco.

NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1
        """
        
        await send_email(
            to_email=email,
            to_name=nome,
            subject="Atualização sobre sua Solicitação de Parceria - NR-1 SOCIAL",
            html_content=html_content,
            text_content=text_content,
            template_type="partner_rejection",
            metadata={"parceiro_id": parceiro.get("id"), "empresa": empresa, "motivo": motivo_texto},
            db=db
        )
        
        print(f"Email de rejeição enviado para {email}")
        
    except Exception as e:
        print(f"Erro ao enviar email de rejeição: {e}")



async def send_referral_email_with_pdf(
    to_email: str,
    to_name: str,
    empresa_nome: str,
    parceiro_nome: str,
    parceiro_email: str,
    link_referencia: str,
    mensagem_personalizada: str = None,
    indicacao_id: str = None
):
    """
    Envia email de indicação para um cliente potencial com PDF anexo.
    O email é personalizado com os dados do parceiro que indicou.
    """
    import smtplib
    import os
    from email.mime.text import MIMEText
    from email.mime.multipart import MIMEMultipart
    from email.mime.application import MIMEApplication
    
    try:
        # Configurações SMTP
        smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com")
        smtp_port = int(os.environ.get("SMTP_PORT", "587"))
        smtp_user = os.environ.get("SMTP_USER", "")
        smtp_pass = os.environ.get("SMTP_PASS", "")
        from_name = os.environ.get("EMAIL_FROM_NAME", "NR-1 SOCIAL")
        from_address = os.environ.get("EMAIL_FROM_ADDRESS", "")
        app_url = os.environ.get("APP_URL", "https://nr1social.com.br")
        
        if not smtp_user or not smtp_pass:
            print("SMTP não configurado, simulando envio de email")
            return
        
        # Link completo
        link_completo = f"{app_url}{link_referencia}"
        
        # Mensagem personalizada ou padrão
        msg_personalizada = mensagem_personalizada or f"Através de nossa parceria com {parceiro_nome}, gostaríamos de apresentar a plataforma NR-1 SOCIAL para sua empresa."
        
        # Criar email
        msg = MIMEMultipart('mixed')
        msg['Subject'] = f"💼 {parceiro_nome} indica: Conformidade NR-1 para {empresa_nome}"
        msg['From'] = f"{from_name} <{from_address}>"
        msg['To'] = f"{to_name} <{to_email}>"
        msg['Reply-To'] = parceiro_email
        
        # HTML do email
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #0D9488 0%, #0F766E 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">Conformidade NR-1 Simplificada</h1>
                <p style="color: #E0F2F1; margin: 10px 0 0 0;">Telemedicina Empresarial + Saúde Mental</p>
            </div>
            <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px;">
                <p style="color: #334155; font-size: 16px;">Olá, <strong>{to_name}</strong>!</p>
                
                <div style="background: #E0F2F1; border-left: 4px solid #0D9488; padding: 15px; margin: 20px 0;">
                    <p style="color: #0F766E; margin: 0; font-size: 14px;">
                        <strong>{parceiro_nome}</strong> indicou a plataforma NR-1 SOCIAL para sua empresa <strong>{empresa_nome}</strong>.
                    </p>
                </div>
                
                <p style="color: #334155; font-size: 14px;">
                    {msg_personalizada}
                </p>
                
                <h3 style="color: #0D9488; margin-top: 25px;">Por que NR-1 SOCIAL?</h3>
                <ul style="color: #334155; font-size: 14px; line-height: 1.8;">
                    <li>✅ <strong>Conformidade NR-1</strong> garantida com a legislação trabalhista</li>
                    <li>✅ <strong>Telemedicina 24h</strong> para todos os colaboradores</li>
                    <li>✅ <strong>Avaliações de Saúde Mental</strong> com relatórios completos</li>
                    <li>✅ <strong>Canal de Denúncias</strong> anônimo e seguro</li>
                    <li>✅ <strong>Preço acessível:</strong> R$29,90/colaborador/mês</li>
                </ul>
                
                <div style="background: #FEF3C7; border-left: 4px solid #F59E0B; padding: 15px; margin: 20px 0;">
                    <p style="color: #92400E; margin: 0; font-size: 14px;">
                        <strong>🎁 OFERTA ESPECIAL:</strong> Por ter sido indicado por {parceiro_nome}, 
                        sua empresa tem direito a <strong>14 dias grátis</strong> para testar a plataforma!
                    </p>
                </div>
                
                <div style="text-align: center; margin-top: 30px;">
                    <a href="{link_completo}" 
                       style="background: #0D9488; color: white; padding: 15px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                        Começar Gratuitamente
                    </a>
                </div>
                
                <p style="color: #64748b; font-size: 12px; text-align: center; margin-top: 25px;">
                    Em anexo, você encontra nosso material de apresentação completo.
                </p>
                
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">
                
                <p style="color: #64748b; font-size: 12px; text-align: center;">
                    NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1<br>
                    <strong>Indicação de:</strong> {parceiro_nome} ({parceiro_email})
                </p>
            </div>
        </div>
        """
        
        text_content = f"""
Olá, {to_name}!

{parceiro_nome} indicou a plataforma NR-1 SOCIAL para sua empresa {empresa_nome}.

{msg_personalizada}

Por que NR-1 SOCIAL?
✅ Conformidade NR-1 garantida com a legislação trabalhista
✅ Telemedicina 24h para todos os colaboradores
✅ Avaliações de Saúde Mental com relatórios completos
✅ Canal de Denúncias anônimo e seguro
✅ Preço acessível: R$29,90/colaborador/mês

🎁 OFERTA ESPECIAL: Por ter sido indicado por {parceiro_nome}, sua empresa tem direito a 14 dias grátis!

Acesse: {link_completo}

Em anexo, você encontra nosso material de apresentação completo.

---
NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1
Indicação de: {parceiro_nome} ({parceiro_email})
        """
        
        # Anexar conteúdo
        msg_alternative = MIMEMultipart('alternative')
        msg_alternative.attach(MIMEText(text_content, 'plain', 'utf-8'))
        msg_alternative.attach(MIMEText(html_content, 'html', 'utf-8'))
        msg.attach(msg_alternative)
        
        # Anexar PDF
        pdf_path = "/app/backend/static/pdfs/nr1_social_apresentacao.pdf"
        if os.path.exists(pdf_path):
            with open(pdf_path, 'rb') as pdf_file:
                pdf_attachment = MIMEApplication(pdf_file.read(), _subtype='pdf')
                pdf_attachment.add_header(
                    'Content-Disposition', 
                    'attachment', 
                    filename='NR1_SOCIAL_Apresentacao.pdf'
                )
                msg.attach(pdf_attachment)
        
        # Enviar
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        
        print(f"Email de indicação enviado para {to_email}")
        
        # Registrar no log de emails
        await db.email_logs.insert_one({
            "id": str(uuid.uuid4()),
            "to_email": to_email,
            "to_name": to_name,
            "subject": msg['Subject'],
            "template_type": "partner_referral",
            "status": "sent",
            "metadata": {
                "indicacao_id": indicacao_id,
                "parceiro_nome": parceiro_nome,
                "empresa_indicada": empresa_nome
            },
            "created_at": datetime.now(timezone.utc).isoformat(),
            "sent_at": datetime.now(timezone.utc).isoformat()
        })
        
    except Exception as e:
        print(f"Erro ao enviar email de indicação: {e}")
        # Registrar falha
        await db.email_logs.insert_one({
            "id": str(uuid.uuid4()),
            "to_email": to_email,
            "to_name": to_name,
            "subject": f"Indicação de {parceiro_nome}",
            "template_type": "partner_referral",
            "status": "failed",
            "error_message": str(e),
            "metadata": {
                "indicacao_id": indicacao_id,
                "parceiro_nome": parceiro_nome,
                "empresa_indicada": empresa_nome
            },
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        raise
