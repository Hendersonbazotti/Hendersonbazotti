"""
Rotas para gerenciamento de Representantes Autônomos
- Cadastro público de representantes
- Aprovação/Rejeição pelo admin
- Dashboard do Representante com indicações de Empresas Parceiras
- Sistema de comissões diferenciado:
  - 15% sobre carteira dos parceiros indicados
  - R$200 por empresa ativada na carteira do parceiro  
  - 25% se vender direto ao cliente final
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import secrets

router = APIRouter(prefix="/api/representantes", tags=["representantes"])
security = HTTPBearer()

# Dependências injetadas
db = None
_current_user_dep = None

def set_dependencies(database, current_user_dep=None):
    global db, _current_user_dep
    db = database
    _current_user_dep = current_user_dep

# Constantes de comissão
BONUS_POR_EMPRESA_ATIVADA = 200.00  # R$200 por empresa que ativa na carteira do parceiro
PORCENTAGEM_SOBRE_CARTEIRA_PARCEIRO = 0.15  # 15% sobre carteira do parceiro indicado
PORCENTAGEM_VENDA_DIRETA = 0.25  # 25% se vender direto ao cliente final
VALOR_POR_FUNCIONARIO = 39.70

# Models
class RepresentanteCreate(BaseModel):
    nome: str
    cpf: str
    email: EmailStr
    telefone: str
    cidade: str
    estado: str  # UF de 2 caracteres
    experiencia_vendas: Optional[str] = None  # Descrição da experiência
    como_conheceu: Optional[str] = None  # Como conheceu a plataforma
    senha: str

class RepresentanteUpdate(BaseModel):
    nome: Optional[str] = None
    telefone: Optional[str] = None
    cidade: Optional[str] = None
    estado: Optional[str] = None

class RepresentanteApproval(BaseModel):
    status: str  # "aprovado" ou "rejeitado"
    motivo_rejeicao: Optional[str] = None

class IndicacaoParceiroCreate(BaseModel):
    empresa_nome: str
    empresa_cnpj: Optional[str] = None
    segmento: str  # ID do segmento do parceiro
    contato_nome: str
    contato_email: EmailStr
    contato_telefone: str
    cidade: str
    estado: str
    mensagem_personalizada: Optional[str] = None

class IndicacaoClienteCreate(BaseModel):
    """Para quando o representante vende direto ao cliente final"""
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
    pix_tipo: Optional[str] = None
    pix_chave: Optional[str] = None

# 8 Segmentos de Parceiros (mesmo da Empresas Parceiras)
SEGMENTOS_PARCEIROS = [
    # Consultorias e Serviços Técnicos
    {"id": "consultoria_sst", "nome": "Consultoria de SST"},
    {"id": "empresa_sst", "nome": "Empresa SST"},
    {"id": "consultoria_rh", "nome": "Consultoria de RH"},
    {"id": "consultoria_iso", "nome": "Consultoria ISO"},
    {"id": "sesmt", "nome": "SESMT"},
    
    # Profissionais e Engenharia
    {"id": "engenheiro_seguranca", "nome": "Engenheiros de Segurança do Trabalho"},
    {"id": "medicina_ocupacional", "nome": "Medicina Ocupacional"},
    
    # Jurídico e Seguros
    {"id": "advocacia_trabalhista", "nome": "Advocacia Trabalhista"},
    {"id": "corretora_seguros", "nome": "Corretora de Seguro Empresarial"},
    {"id": "seguros_empresariais", "nome": "Seguros Empresariais"},
    
    # Associações e Sindicatos
    {"id": "associacao_comercial", "nome": "Associação Comercial e Empresarial"},
    {"id": "sindicato_empresarial", "nome": "Sindicato Empresarial"},
    {"id": "sindicato_patronal", "nome": "Sindicato Patronal"},
    
    # Redes e Cooperativas
    {"id": "franqueadora", "nome": "Franqueadora"},
    {"id": "redes", "nome": "Redes"},
    {"id": "cooperativa_pme", "nome": "Cooperativa PME"},
    
    # Comercial e Representantes
    {"id": "consultores_comerciais", "nome": "Consultores Comerciais"},
    {"id": "representantes_b2b", "nome": "Representantes B2B"},
    {"id": "profissional_autonomo", "nome": "Profissionais Autônomos de Consultoria"},
    
    # Outros
    {"id": "contabilidade", "nome": "Contabilidade e Assessoria Contábil"},
    {"id": "treinamento_corporativo", "nome": "Treinamento Corporativo"},
    {"id": "recursos_humanos", "nome": "Recursos Humanos e DP"},
    {"id": "tecnologia_software", "nome": "Tecnologia e Software"},
    {"id": "saude_mental", "nome": "Bem-estar e Saúde Mental"},
]


# ==================== ROTAS PÚBLICAS ====================

@router.get("/segmentos")
async def get_segmentos():
    """Retorna a lista de segmentos para indicação de parceiros."""
    return {"segmentos": SEGMENTOS_PARCEIROS}


@router.post("/public/cadastro")
async def cadastrar_representante(data: RepresentanteCreate):
    """
    Cadastro público de novo representante autônomo.
    O cadastro fica pendente até aprovação do admin.
    Validação: Email e CPF únicos em todo o sistema.
    """
    from shared.helpers import validate_unique_registration
    
    # Verificar unicidade de email e CPF em todo o sistema
    validation = await validate_unique_registration(
        db,
        email=data.email,
        cpf=data.cpf
    )
    
    if not validation["valid"]:
        raise HTTPException(
            status_code=409,
            detail=validation["error_message"]
        )
    
    # Hash da senha
    from shared.helpers import hash_password
    hashed_password = hash_password(data.senha)
    
    # Gerar código de referência único
    referral_code = f"REP{secrets.token_urlsafe(6).upper()[:8]}"
    
    estado_normalized = data.estado.strip().upper()[:2]
    
    # Criar novo registro
    novo_representante = {
        "id": str(uuid.uuid4()),
        "nome": data.nome,
        "cpf": data.cpf,
        "email": data.email,
        "telefone": data.telefone,
        "cidade": data.cidade,
        "estado": estado_normalized,
        "experiencia_vendas": data.experiencia_vendas,
        "como_conheceu": data.como_conheceu,
        "senha_hash": hashed_password,
        "referral_code": referral_code,
        "status": "pendente",  # pendente, aprovado, rejeitado
        "ativo": True,
        "dados_bancarios": None,
        "total_indicacoes_parceiros": 0,
        "total_parceiros_aprovados": 0,
        "total_vendas_diretas": 0,
        "total_comissoes": 0.0,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "approved_at": None,
        "approved_by": None
    }
    
    await db.representantes.insert_one(novo_representante)
    
    # Criar notificação para admin
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "novo_representante",
        "title": "Novo Representante",
        "message": f"O representante {data.nome} ({data.cidade}/{estado_normalized}) solicitou cadastro.",
        "data": {"representante_id": novo_representante["id"]},
        "read": False,
        "for_role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "success": True,
        "message": "Cadastro realizado com sucesso! Seu cadastro será analisado em até 48 horas. Você receberá um email quando for aprovado.",
        "representante_id": novo_representante["id"]
    }


# ==================== ROTAS ADMIN ====================

@router.get("/admin/list")
async def list_representantes_admin(status: Optional[str] = None):
    """
    Lista todos os representantes para o admin.
    Pode filtrar por status: pendente, aprovado, rejeitado.
    """
    query = {}
    if status:
        # Handle status filter - 'aprovado' includes both 'aprovado' and 'ativo'
        if status == 'aprovado':
            query["status"] = {"$in": ["aprovado", "ativo"]}
        else:
            query["status"] = status
    
    representantes = await db.representantes.find(
        query,
        {"_id": 0, "senha_hash": 0}
    ).sort("created_at", -1).to_list(500)
    
    # Contar por status (sempre global para os stats, incluindo 'ativo' como aprovado)
    total_pendentes = await db.representantes.count_documents({"status": "pendente"})
    total_aprovados = await db.representantes.count_documents({"status": {"$in": ["aprovado", "ativo"]}})
    total_rejeitados = await db.representantes.count_documents({"status": "rejeitado"})
    total_geral = total_pendentes + total_aprovados + total_rejeitados
    
    return {
        "representantes": representantes,
        "stats": {
            "total": total_geral,
            "pendentes": total_pendentes,
            "aprovados": total_aprovados,
            "rejeitados": total_rejeitados
        }
    }


@router.get("/admin/pendentes")
async def get_pendentes_count():
    """Retorna o número de representantes pendentes de aprovação."""
    count = await db.representantes.count_documents({"status": "pendente"})
    return {"pendentes": count}


@router.put("/admin/{representante_id}/aprovar")
async def aprovar_representante(
    representante_id: str,
    data: RepresentanteApproval
):
    """
    Aprova ou rejeita um representante.
    Envia email de notificação.
    """
    representante = await db.representantes.find_one({"id": representante_id})
    if not representante:
        raise HTTPException(status_code=404, detail="Representante não encontrado")
    
    if data.status not in ["aprovado", "rejeitado"]:
        raise HTTPException(status_code=400, detail="Status inválido")
    
    update_data = {
        "status": data.status,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if data.status == "aprovado":
        update_data["approved_at"] = datetime.now(timezone.utc).isoformat()
        # Criar usuário para acesso ao dashboard
        await create_representante_user(db, representante)
        
        # Enviar email de aprovação
        try:
            await send_representante_approval_email(representante)
        except Exception as e:
            print(f"Erro ao enviar email de aprovação: {e}")
            
    elif data.status == "rejeitado":
        update_data["motivo_rejeicao"] = data.motivo_rejeicao
        
        # Enviar email de rejeição
        try:
            await send_representante_rejection_email(representante, data.motivo_rejeicao)
        except Exception as e:
            print(f"Erro ao enviar email de rejeição: {e}")
    
    await db.representantes.update_one(
        {"id": representante_id},
        {"$set": update_data}
    )
    
    return {
        "success": True,
        "message": f"Representante {data.status} com sucesso!",
        "status": data.status
    }


@router.get("/admin/{representante_id}")
async def get_representante_detail(representante_id: str):
    """Retorna detalhes de um representante."""
    representante = await db.representantes.find_one(
        {"id": representante_id},
        {"_id": 0, "senha_hash": 0}
    )
    if not representante:
        raise HTTPException(status_code=404, detail="Representante não encontrado")
    return representante


# ==================== HELPERS ====================

async def create_representante_user(db, representante: dict):
    """Cria um usuário para o representante acessar o dashboard."""
    from shared.helpers import hash_password
    import secrets
    
    # Verificar se já existe usuário
    existing = await db.users.find_one({"email": representante["email"]})
    if existing:
        # Se já existe, apenas atualizar o representante_id se necessário
        if not existing.get("representante_id"):
            await db.users.update_one(
                {"email": representante["email"]},
                {"$set": {"representante_id": representante["id"]}}
            )
        return
    
    # Se não tem senha_hash, gerar senha temporária
    if "senha_hash" not in representante or not representante.get("senha_hash"):
        # Gerar senha temporária: primeiras 4 letras do nome + 4 dígitos
        nome = representante.get("nome", "Representante")
        temp_password = nome[:4].capitalize() + secrets.token_hex(2)
        password_hash = hash_password(temp_password)
        # Nota: Em produção, enviar esta senha por email
    else:
        password_hash = representante["senha_hash"]
    
    user = {
        "id": str(uuid.uuid4()),
        "email": representante["email"],
        "name": representante.get("nome", "Representante"),
        "password": password_hash,
        "role": "representante",
        "representante_id": representante["id"],
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)


# ==================== DASHBOARD DO REPRESENTANTE ====================

async def get_current_representante(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Autentica e retorna o representante atual."""
    import jwt
    import os
    
    JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
    
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = payload.get("sub")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user or user.get("role") != "representante":
            raise HTTPException(status_code=403, detail="Acesso não autorizado")
        
        representante_id = user.get("representante_id")
        representante = await db.representantes.find_one({"id": representante_id}, {"_id": 0, "senha_hash": 0})
        
        if not representante:
            raise HTTPException(status_code=404, detail="Representante não encontrado")
        
        if representante.get("status") != "aprovado":
            raise HTTPException(status_code=403, detail="Representante não aprovado")
        
        return representante
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")


@router.get("/dashboard/me")
async def get_representante_dashboard(representante: dict = Depends(get_current_representante)):
    """Retorna dados do dashboard do representante logado."""
    representante_id = representante["id"]
    
    # Buscar indicações de parceiros
    indicacoes_parceiros = await db.representante_indicacoes_parceiros.find(
        {"representante_id": representante_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Buscar vendas diretas
    vendas_diretas = await db.representante_vendas_diretas.find(
        {"representante_id": representante_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Calcular estatísticas
    total_indicacoes = len(indicacoes_parceiros)
    parceiros_aprovados = len([i for i in indicacoes_parceiros if i.get("status") == "aprovado"])
    parceiros_ativos = len([i for i in indicacoes_parceiros if i.get("status") == "ativo"])
    
    total_vendas_diretas = len(vendas_diretas)
    vendas_ativas = len([v for v in vendas_diretas if v.get("status") == "ativo"])
    
    # Calcular comissões
    comissao_parceiros = 0.0
    bonus_ativacoes = 0.0
    comissao_vendas_diretas = 0.0
    
    for ind in indicacoes_parceiros:
        if ind.get("status") == "ativo":
            # 15% sobre a carteira do parceiro
            carteira_parceiro = ind.get("valor_carteira_mensal", 0)
            comissao_parceiros += carteira_parceiro * PORCENTAGEM_SOBRE_CARTEIRA_PARCEIRO
            # R$200 por empresa ativada na carteira do parceiro
            empresas_ativadas = ind.get("empresas_ativadas", 0)
            bonus_ativacoes += empresas_ativadas * BONUS_POR_EMPRESA_ATIVADA
    
    for venda in vendas_diretas:
        if venda.get("status") == "ativo":
            # 25% sobre valor mensal da empresa
            valor_mensal = venda.get("valor_mensal", 0)
            comissao_vendas_diretas += valor_mensal * PORCENTAGEM_VENDA_DIRETA
    
    comissao_total = comissao_parceiros + bonus_ativacoes + comissao_vendas_diretas
    
    # Buscar histórico de comissões
    comissoes = await db.representante_comissoes.find(
        {"representante_id": representante_id},
        {"_id": 0}
    ).sort("mes", -1).to_list(24)
    
    total_comissoes_pendentes = sum(c.get("valor", 0) for c in comissoes if c.get("status") == "pendente")
    total_comissoes_pagas = sum(c.get("valor", 0) for c in comissoes if c.get("status") == "pago")
    
    return {
        "representante": representante,
        "stats": {
            "total_indicacoes_parceiros": total_indicacoes,
            "parceiros_aprovados": parceiros_aprovados,
            "parceiros_ativos": parceiros_ativos,
            "total_vendas_diretas": total_vendas_diretas,
            "vendas_ativas": vendas_ativas,
            "comissao_parceiros": round(comissao_parceiros, 2),
            "bonus_ativacoes": round(bonus_ativacoes, 2),
            "comissao_vendas_diretas": round(comissao_vendas_diretas, 2),
            "comissao_mensal_projetada": round(comissao_total, 2),
            "total_comissoes_pendentes": round(total_comissoes_pendentes, 2),
            "total_comissoes_pagas": round(total_comissoes_pagas, 2)
        },
        "indicacoes_parceiros_recentes": indicacoes_parceiros[:10],
        "vendas_diretas_recentes": vendas_diretas[:10],
        "comissoes_recentes": comissoes[:6]
    }


@router.get("/dashboard/indicacoes-parceiros")
async def get_indicacoes_parceiros(representante: dict = Depends(get_current_representante)):
    """Lista todas as indicações de parceiros do representante."""
    indicacoes = await db.representante_indicacoes_parceiros.find(
        {"representante_id": representante["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    
    return {"indicacoes": indicacoes}


@router.post("/dashboard/indicacoes-parceiros")
async def criar_indicacao_parceiro(
    data: IndicacaoParceiroCreate,
    representante: dict = Depends(get_current_representante)
):
    """
    Cria uma nova indicação de empresa parceira.
    O representante indica empresas dos 7 segmentos para se tornarem parceiras.
    """
    # Validar segmento
    segmentos_validos = [s["id"] for s in SEGMENTOS_PARCEIROS]
    if data.segmento not in segmentos_validos:
        raise HTTPException(
            status_code=400, 
            detail=f"Segmento inválido. Escolha um dos seguintes: {', '.join(segmentos_validos)}"
        )
    
    # Gerar código único para a indicação
    indicacao_code = secrets.token_urlsafe(12)
    expira_em = datetime.now(timezone.utc) + timedelta(days=30)
    
    segmento_nome = next((s["nome"] for s in SEGMENTOS_PARCEIROS if s["id"] == data.segmento), data.segmento)
    
    indicacao = {
        "id": str(uuid.uuid4()),
        "representante_id": representante["id"],
        "representante_nome": representante["nome"],
        "code": indicacao_code,
        "empresa_nome": data.empresa_nome,
        "empresa_cnpj": data.empresa_cnpj,
        "segmento": data.segmento,
        "segmento_nome": segmento_nome,
        "contato_nome": data.contato_nome,
        "contato_email": data.contato_email,
        "contato_telefone": data.contato_telefone,
        "cidade": data.cidade,
        "estado": data.estado.upper()[:2],
        "mensagem_personalizada": data.mensagem_personalizada,
        "status": "enviado",  # enviado, cadastrado, aprovado, ativo, rejeitado, expirado
        "link_referencia": f"/cadastro-parceiro?rep={indicacao_code}",
        "expira_em": expira_em.isoformat(),
        "parceiro_id": None,  # ID da empresa parceira quando cadastrada
        "valor_carteira_mensal": 0.0,  # Valor da carteira do parceiro
        "empresas_ativadas": 0,  # Empresas ativas na carteira do parceiro
        "email_enviado": False,
        "email_enviado_em": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.representante_indicacoes_parceiros.insert_one(indicacao)
    
    # Atualizar contador do representante
    await db.representantes.update_one(
        {"id": representante["id"]},
        {"$inc": {"total_indicacoes_parceiros": 1}}
    )
    
    # Criar notificação para o representante
    await criar_notificacao_representante(
        representante_id=representante["id"],
        tipo="indicacao_enviada",
        titulo="Nova Indicação de Parceiro Criada",
        mensagem=f"Indicação para {data.empresa_nome} ({segmento_nome}) criada com sucesso. Link válido até {expira_em.strftime('%d/%m/%Y')}.",
        dados={"indicacao_id": indicacao["id"], "empresa_nome": data.empresa_nome}
    )
    
    return {
        "success": True,
        "indicacao": {k: v for k, v in indicacao.items() if k != "_id"},
        "link_completo": f"https://nr1social.com.br{indicacao['link_referencia']}",
        "expira_em": expira_em.isoformat()
    }


@router.post("/dashboard/indicacoes-parceiros/{indicacao_id}/enviar-email")
async def enviar_email_indicacao_parceiro(
    indicacao_id: str,
    representante: dict = Depends(get_current_representante)
):
    """
    Envia email para a empresa convidando-a a ser parceira.
    """
    indicacao = await db.representante_indicacoes_parceiros.find_one({
        "id": indicacao_id,
        "representante_id": representante["id"]
    })
    
    if not indicacao:
        raise HTTPException(status_code=404, detail="Indicação não encontrada")
    
    # Enviar email real com PDF
    try:
        await send_partner_recruitment_email(
            to_email=indicacao["contato_email"],
            to_name=indicacao["contato_nome"],
            empresa_nome=indicacao["empresa_nome"],
            representante_nome=representante["nome"],
            representante_email=representante["email"],
            link_referencia=indicacao["link_referencia"],
            mensagem_personalizada=indicacao.get("mensagem_personalizada"),
            indicacao_id=indicacao_id
        )
        
        await db.representante_indicacoes_parceiros.update_one(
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


@router.get("/dashboard/vendas-diretas")
async def get_vendas_diretas(representante: dict = Depends(get_current_representante)):
    """Lista todas as vendas diretas do representante."""
    vendas = await db.representante_vendas_diretas.find(
        {"representante_id": representante["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    
    return {"vendas": vendas}


@router.post("/dashboard/vendas-diretas")
async def criar_venda_direta(
    data: IndicacaoClienteCreate,
    representante: dict = Depends(get_current_representante)
):
    """
    Cria uma nova venda direta (representante vendendo direto ao cliente final).
    Comissão: 25% do valor mensal.
    """
    # Gerar código único
    venda_code = secrets.token_urlsafe(12)
    expira_em = datetime.now(timezone.utc) + timedelta(days=20)
    
    venda = {
        "id": str(uuid.uuid4()),
        "representante_id": representante["id"],
        "representante_nome": representante["nome"],
        "code": venda_code,
        "empresa_nome": data.empresa_nome,
        "empresa_cnpj": data.empresa_cnpj,
        "contato_nome": data.contato_nome,
        "contato_email": data.contato_email,
        "contato_telefone": data.contato_telefone,
        "mensagem_personalizada": data.mensagem_personalizada,
        "status": "enviado",  # enviado, cadastrado, ativo, expirado
        "link_referencia": f"/cadastro-empresa?rep_direct={venda_code}",
        "expira_em": expira_em.isoformat(),
        "empresa_id": None,  # ID da empresa quando cadastrada
        "num_funcionarios": 0,
        "valor_mensal": 0.0,
        "email_enviado": False,
        "email_enviado_em": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.representante_vendas_diretas.insert_one(venda)
    
    # Atualizar contador do representante
    await db.representantes.update_one(
        {"id": representante["id"]},
        {"$inc": {"total_vendas_diretas": 1}}
    )
    
    return {
        "success": True,
        "venda": {k: v for k, v in venda.items() if k != "_id"},
        "link_completo": f"https://nr1social.com.br{venda['link_referencia']}",
        "expira_em": expira_em.isoformat()
    }


@router.get("/dashboard/comissoes")
async def get_comissoes(representante: dict = Depends(get_current_representante)):
    """Lista todas as comissões do representante."""
    comissoes = await db.representante_comissoes.find(
        {"representante_id": representante["id"]},
        {"_id": 0}
    ).sort("mes", -1).to_list(100)
    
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
async def get_dados_bancarios(representante: dict = Depends(get_current_representante)):
    """Retorna os dados bancários do representante."""
    dados = representante.get("dados_bancarios")
    return {"dados_bancarios": dados}


@router.put("/dashboard/dados-bancarios")
async def update_dados_bancarios(
    data: DadosBancariosUpdate,
    representante: dict = Depends(get_current_representante)
):
    """Atualiza os dados bancários do representante para recebimento de comissões."""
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
    
    await db.representantes.update_one(
        {"id": representante["id"]},
        {"$set": {"dados_bancarios": dados_bancarios}}
    )
    
    return {
        "success": True,
        "message": "Dados bancários atualizados com sucesso"
    }


@router.get("/dashboard/link-referencia")
async def get_link_referencia(representante: dict = Depends(get_current_representante)):
    """Retorna o link de referência geral do representante."""
    referral_code = representante.get("referral_code")
    
    if not referral_code:
        # Gerar se não existir
        referral_code = f"REP{secrets.token_urlsafe(6).upper()[:8]}"
        await db.representantes.update_one(
            {"id": representante["id"]},
            {"$set": {"referral_code": referral_code}}
        )
    
    return {
        "referral_code": referral_code,
        "link_parceiro": f"/cadastro-parceiro?rep={referral_code}",
        "link_parceiro_completo": f"https://nr1social.com.br/cadastro-parceiro?rep={referral_code}",
        "link_direto": f"/cadastro-empresa?rep_direct={referral_code}",
        "link_direto_completo": f"https://nr1social.com.br/cadastro-empresa?rep_direct={referral_code}"
    }


@router.get("/dashboard/pdf-recrutamento")
async def get_pdf_recrutamento():
    """Retorna o link para o PDF de recrutamento de parceiros."""
    return {
        "pdf_url": "/api/pdfs/nr1_social_programa_parceiros.pdf",
        "nome": "NR-1 SOCIAL - Programa de Parceiros"
    }


# ==================== NOTIFICAÇÕES DO REPRESENTANTE ====================

@router.get("/dashboard/notificacoes")
async def get_notificacoes(
    representante: dict = Depends(get_current_representante),
    apenas_nao_lidas: bool = False
):
    """Retorna as notificações do representante."""
    query = {"representante_id": representante["id"]}
    if apenas_nao_lidas:
        query["lida"] = False
    
    notificacoes = await db.representante_notificacoes.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    # Contar não lidas
    nao_lidas = await db.representante_notificacoes.count_documents({
        "representante_id": representante["id"],
        "lida": False
    })
    
    return {
        "notificacoes": notificacoes,
        "nao_lidas": nao_lidas
    }


@router.put("/dashboard/notificacoes/{notificacao_id}/marcar-lida")
async def marcar_notificacao_lida(
    notificacao_id: str,
    representante: dict = Depends(get_current_representante)
):
    """Marca uma notificação como lida."""
    result = await db.representante_notificacoes.update_one(
        {"id": notificacao_id, "representante_id": representante["id"]},
        {"$set": {"lida": True, "lida_em": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    
    return {"success": True}


@router.put("/dashboard/notificacoes/marcar-todas-lidas")
async def marcar_todas_notificacoes_lidas(
    representante: dict = Depends(get_current_representante)
):
    """Marca todas as notificações como lidas."""
    result = await db.representante_notificacoes.update_many(
        {"representante_id": representante["id"], "lida": False},
        {"$set": {"lida": True, "lida_em": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"success": True, "marcadas": result.modified_count}


async def criar_notificacao_representante(
    representante_id: str,
    tipo: str,
    titulo: str,
    mensagem: str,
    dados: dict = None,
    icone: str = None
):
    """Cria uma notificação para o representante."""
    notificacao = {
        "id": str(uuid.uuid4()),
        "representante_id": representante_id,
        "tipo": tipo,
        "titulo": titulo,
        "mensagem": mensagem,
        "dados": dados or {},
        "icone": icone or get_icone_notificacao(tipo),
        "lida": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.representante_notificacoes.insert_one(notificacao)
    return notificacao


def get_icone_notificacao(tipo: str) -> str:
    """Retorna o ícone apropriado para o tipo de notificação."""
    icones = {
        "indicacao_enviada": "send",
        "parceiro_cadastrado": "user-plus",
        "parceiro_aprovado": "badge-check",
        "parceiro_ativo": "check-circle",
        "venda_cadastrada": "shopping-cart",
        "venda_ativa": "check-circle",
        "comissao_gerada": "dollar-sign",
        "comissao_paga": "wallet",
        "bonus_ativacao": "gift",
        "sistema": "bell"
    }
    return icones.get(tipo, "bell")


# ==================== EMAIL HELPERS ====================

async def send_representante_approval_email(representante: dict):
    """Envia email de aprovação para o representante."""
    try:
        from email_module import send_email
        
        nome = representante.get("nome")
        email = representante.get("email")
        referral_code = representante.get("referral_code", "")
        
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #6366F1 0%, #4F46E5 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">🎉 Parabéns! Você é um Representante NR-1 SOCIAL</h1>
            </div>
            <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px;">
                <p style="color: #334155; font-size: 16px;">Olá, <strong>{nome}</strong>!</p>
                
                <p style="color: #334155; font-size: 16px;">
                    Temos o prazer de informar que você foi aprovado como 
                    <strong>Representante Autônomo NR-1 SOCIAL</strong>!
                </p>
                
                <div style="background: #6366F1; color: white; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
                    <p style="margin: 0 0 10px 0; font-size: 14px;">Seu código de representante:</p>
                    <p style="margin: 0; font-size: 24px; font-weight: bold; letter-spacing: 2px;">{referral_code}</p>
                </div>
                
                <h3 style="color: #6366F1; margin-top: 30px;">Como funciona sua comissão:</h3>
                <ul style="color: #334155; font-size: 14px; line-height: 1.8;">
                    <li><strong>15%</strong> sobre a carteira dos parceiros que você indicar</li>
                    <li><strong>R$200</strong> de bônus por cada empresa que ativar na carteira do parceiro</li>
                    <li><strong>25%</strong> se você vender diretamente ao cliente final</li>
                </ul>
                
                <div style="background: #FEF3C7; border-left: 4px solid #F59E0B; padding: 15px; margin: 20px 0;">
                    <p style="color: #92400E; margin: 0; font-size: 14px;">
                        <strong>💰 Pagamento:</strong> Suas comissões são pagas via PIX todo dia 10!
                    </p>
                </div>
                
                <div style="text-align: center; margin-top: 30px;">
                    <a href="https://nr1social.com.br/login" 
                       style="background: #6366F1; color: white; padding: 15px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                        Acessar Painel do Representante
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

Você foi aprovado como Representante Autônomo NR-1 SOCIAL!

Seu código de representante: {referral_code}

Como funciona sua comissão:
- 15% sobre a carteira dos parceiros que você indicar
- R$200 de bônus por cada empresa que ativar na carteira do parceiro
- 25% se você vender diretamente ao cliente final

Pagamento via PIX todo dia 10!

Acesse: https://nr1social.com.br/login

NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1
        """
        
        await send_email(
            to_email=email,
            to_name=nome,
            subject="🎉 Você foi aprovado como Representante! - NR-1 SOCIAL",
            html_content=html_content,
            text_content=text_content,
            template_type="representante_approval",
            metadata={"representante_id": representante.get("id")},
            db=db
        )
        
        print(f"Email de aprovação enviado para {email}")
        
    except Exception as e:
        print(f"Erro ao enviar email de aprovação: {e}")


async def send_representante_rejection_email(representante: dict, motivo: str = None):
    """Envia email de rejeição para o representante."""
    try:
        from email_module import send_email
        
        nome = representante.get("nome")
        email = representante.get("email")
        
        motivo_texto = motivo or "Não foi possível aprovar sua solicitação neste momento."
        
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #64748b; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">Atualização sobre sua Solicitação</h1>
            </div>
            <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px;">
                <p style="color: #334155; font-size: 16px;">Olá, <strong>{nome}</strong>!</p>
                
                <p style="color: #334155; font-size: 16px;">
                    Agradecemos seu interesse em se tornar um Representante NR-1 SOCIAL.
                </p>
                
                <p style="color: #334155; font-size: 16px;">
                    Após análise, infelizmente não foi possível aprovar sua solicitação neste momento.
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

Agradecemos seu interesse em se tornar um Representante NR-1 SOCIAL.

Após análise, infelizmente não foi possível aprovar sua solicitação neste momento.

Motivo: {motivo_texto}

Se você acredita que houve um engano, entre em contato conosco.

NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1
        """
        
        await send_email(
            to_email=email,
            to_name=nome,
            subject="Atualização sobre sua Solicitação - NR-1 SOCIAL",
            html_content=html_content,
            text_content=text_content,
            template_type="representante_rejection",
            metadata={"representante_id": representante.get("id"), "motivo": motivo_texto},
            db=db
        )
        
        print(f"Email de rejeição enviado para {email}")
        
    except Exception as e:
        print(f"Erro ao enviar email de rejeição: {e}")


async def send_partner_recruitment_email(
    to_email: str,
    to_name: str,
    empresa_nome: str,
    representante_nome: str,
    representante_email: str,
    link_referencia: str,
    mensagem_personalizada: str = None,
    indicacao_id: str = None
):
    """
    Envia email convidando empresa a se tornar parceira.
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
        msg_personalizada = mensagem_personalizada or "Gostaria de apresentar a você uma oportunidade única de parceria com a NR-1 SOCIAL."
        
        # Criar email
        msg = MIMEMultipart('mixed')
        msg['Subject'] = f"💼 {representante_nome} convida: Seja Parceiro NR-1 SOCIAL"
        msg['From'] = f"{from_name} <{from_address}>"
        msg['To'] = f"{to_name} <{to_email}>"
        msg['Reply-To'] = representante_email
        
        # HTML do email
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #0D9488 0%, #0F766E 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">Seja Parceiro NR-1 SOCIAL</h1>
                <p style="color: #E0F2F1; margin: 10px 0 0 0;">Ganhe comissões indicando clientes</p>
            </div>
            <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px;">
                <p style="color: #334155; font-size: 16px;">Olá, <strong>{to_name}</strong>!</p>
                
                <div style="background: #E0F2F1; border-left: 4px solid #0D9488; padding: 15px; margin: 20px 0;">
                    <p style="color: #0F766E; margin: 0; font-size: 14px;">
                        <strong>{representante_nome}</strong> convida a <strong>{empresa_nome}</strong> para se tornar uma Empresa Parceira NR-1 SOCIAL.
                    </p>
                </div>
                
                <p style="color: #334155; font-size: 14px;">
                    {msg_personalizada}
                </p>
                
                <h3 style="color: #0D9488; margin-top: 25px;">Benefícios para Parceiros:</h3>
                <ul style="color: #334155; font-size: 14px; line-height: 1.8;">
                    <li>✅ <strong>Comissão de 25%</strong> sobre cada cliente indicado</li>
                    <li>✅ <strong>Comissão recorrente</strong> enquanto o cliente permanecer ativo</li>
                    <li>✅ <strong>Dashboard exclusivo</strong> para acompanhar indicações</li>
                    <li>✅ <strong>Material de marketing</strong> pronto para uso</li>
                    <li>✅ <strong>Pagamento via PIX</strong> todo dia 10</li>
                </ul>
                
                <div style="text-align: center; margin-top: 30px;">
                    <a href="{link_completo}" 
                       style="background: #0D9488; color: white; padding: 15px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                        Quero Ser Parceiro
                    </a>
                </div>
                
                <p style="color: #64748b; font-size: 12px; text-align: center; margin-top: 25px;">
                    Em anexo, você encontra nosso material completo sobre o Programa de Parceiros.
                </p>
                
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">
                
                <p style="color: #64748b; font-size: 12px; text-align: center;">
                    NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1<br>
                    <strong>Indicação de:</strong> {representante_nome} ({representante_email})
                </p>
            </div>
        </div>
        """
        
        text_content = f"""
Olá, {to_name}!

{representante_nome} convida a {empresa_nome} para se tornar uma Empresa Parceira NR-1 SOCIAL.

{msg_personalizada}

Benefícios para Parceiros:
✅ Comissão de 25% sobre cada cliente indicado
✅ Comissão recorrente enquanto o cliente permanecer ativo
✅ Dashboard exclusivo para acompanhar indicações
✅ Material de marketing pronto para uso
✅ Pagamento via PIX todo dia 10

Acesse: {link_completo}

Em anexo, você encontra nosso material completo sobre o Programa de Parceiros.

---
NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1
Indicação de: {representante_nome} ({representante_email})
        """
        
        # Anexar conteúdo
        msg_alternative = MIMEMultipart('alternative')
        msg_alternative.attach(MIMEText(text_content, 'plain', 'utf-8'))
        msg_alternative.attach(MIMEText(html_content, 'html', 'utf-8'))
        msg.attach(msg_alternative)
        
        # Anexar PDF de parceiros
        pdf_path = "/app/backend/static/pdfs/nr1_social_programa_parceiros.pdf"
        if os.path.exists(pdf_path):
            with open(pdf_path, 'rb') as pdf_file:
                pdf_attachment = MIMEApplication(pdf_file.read(), _subtype='pdf')
                pdf_attachment.add_header(
                    'Content-Disposition', 
                    'attachment', 
                    filename='NR1_SOCIAL_Programa_Parceiros.pdf'
                )
                msg.attach(pdf_attachment)
        
        # Enviar
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        
        print(f"Email de recrutamento enviado para {to_email}")
        
        # Registrar no log de emails
        await db.email_logs.insert_one({
            "id": str(uuid.uuid4()),
            "to_email": to_email,
            "to_name": to_name,
            "subject": msg['Subject'],
            "template_type": "partner_recruitment",
            "status": "sent",
            "metadata": {
                "indicacao_id": indicacao_id,
                "representante_nome": representante_nome,
                "empresa_convidada": empresa_nome
            },
            "created_at": datetime.now(timezone.utc).isoformat(),
            "sent_at": datetime.now(timezone.utc).isoformat()
        })
        
    except Exception as e:
        print(f"Erro ao enviar email de recrutamento: {e}")
        # Registrar falha
        await db.email_logs.insert_one({
            "id": str(uuid.uuid4()),
            "to_email": to_email,
            "to_name": to_name,
            "subject": f"Convite de {representante_nome}",
            "template_type": "partner_recruitment",
            "status": "failed",
            "error_message": str(e),
            "metadata": {
                "indicacao_id": indicacao_id,
                "representante_nome": representante_nome,
                "empresa_convidada": empresa_nome
            },
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        raise
