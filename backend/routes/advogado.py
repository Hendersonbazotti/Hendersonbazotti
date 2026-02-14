"""
Advogado Routes - Painel jurídico completo para advogados vinculados às empresas
Inclui: Gestão de casos, solicitação de campanhas, conexão empresa-advogado
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import Optional, List
from pydantic import BaseModel, EmailStr
from datetime import datetime, timezone
import uuid
import hashlib

router = APIRouter(prefix="/api/advogado", tags=["advogado"])

db = None
get_current_user = None

def set_dependencies(database, auth_func):
    global db, get_current_user
    db = database
    get_current_user = auth_func


# ==================== MODELOS ====================

class CaseModel(BaseModel):
    nome: str
    tipo: str  # acao_trabalhista, indenizacao, assedio, acidente, etc
    numero_processo: Optional[str] = None
    vara: Optional[str] = None
    empresa_id: str
    data_recebimento: Optional[str] = None
    descricao: Optional[str] = None
    peticao_inicial: Optional[str] = None  # resumo da petição
    status: str = "em_andamento"  # em_andamento, arquivado, sentenciado

class CampaignRequestModel(BaseModel):
    empresa_id: str
    periodo_inicio: str  # formato: YYYY-MM
    periodo_fim: str  # formato: YYYY-MM
    motivo: Optional[str] = None
    case_id: Optional[str] = None  # caso associado (opcional)

class ReferralLinkModel(BaseModel):
    codigo: str
    url: str
    created_at: str


# ==================== ENDPOINTS - DASHBOARD ====================

@router.get("/dashboard")
async def get_advogado_dashboard(user_id: Optional[str] = None):
    """Get dashboard completo do advogado com empresas, casos e solicitações"""
    
    if db is None:
        # Retorna dados mock se db não estiver inicializado
        return _get_mock_dashboard()
    
    # Buscar advogado
    advogado = None
    if user_id:
        advogado = await db.users.find_one({"id": user_id, "role": "advogado"}, {"_id": 0})
    
    advogado_id = user_id or "mock_advogado"
    
    # Buscar empresas vinculadas (conexões aprovadas)
    empresas_vinculadas = await db.advogado_empresas.find(
        {"advogado_id": advogado_id, "status": "aprovado"},
        {"_id": 0}
    ).to_list(100)
    
    empresa_ids = [e["empresa_id"] for e in empresas_vinculadas]
    
    # Buscar dados das empresas
    empresas = []
    for emp_id in empresa_ids:
        empresa = await db.empresas.find_one({"id": emp_id}, {"_id": 0})
        if empresa:
            # Contar campanhas
            campaign_count = await db.nr1_campaigns.count_documents({"company_id": emp_id})
            # Contar documentos recebidos
            doc_count = await db.advogado_documentos.count_documents({
                "advogado_id": advogado_id,
                "empresa_id": emp_id
            })
            
            empresas.append({
                "id": empresa.get("id"),
                "name": empresa.get("name") or empresa.get("razao_social"),
                "cnpj": empresa.get("cnpj"),
                "status": "connected",
                "campaign_count": campaign_count,
                "document_count": doc_count,
                "connected_at": next((e.get("connected_at") for e in empresas_vinculadas if e["empresa_id"] == emp_id), None)
            })
    
    # Buscar casos do advogado
    casos = await db.advogado_casos.find(
        {"advogado_id": advogado_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    # Buscar solicitações pendentes
    solicitacoes_pendentes = await db.campaign_requests.find(
        {"advogado_id": advogado_id, "status": "pending"},
        {"_id": 0}
    ).to_list(50)
    
    # Buscar documentos recebidos recentes
    documentos_recentes = await db.advogado_documentos.find(
        {"advogado_id": advogado_id},
        {"_id": 0}
    ).sort("received_at", -1).limit(10).to_list(10)
    
    # Buscar link de indicação
    referral = await db.advogado_referrals.find_one({"advogado_id": advogado_id}, {"_id": 0})
    if not referral:
        # Criar link de indicação
        codigo = hashlib.sha256(f"{advogado_id}-{datetime.now().isoformat()}".encode()).hexdigest()[:12].upper()
        referral = {
            "id": str(uuid.uuid4()),
            "advogado_id": advogado_id,
            "codigo": codigo,
            "url": f"https://nr1social.com.br/indicacao/{codigo}",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "empresas_indicadas": 0
        }
        await db.advogado_referrals.insert_one(referral)
    
    # Estatísticas
    casos_ativos = len([c for c in casos if c.get("status") == "em_andamento"])
    casos_sentenciados = len([c for c in casos if c.get("status") == "sentenciado"])
    
    return {
        "advogado": {
            "id": advogado.get("id") if advogado else advogado_id,
            "name": advogado.get("name") if advogado else "Dr. Advogado",
            "email": advogado.get("email") if advogado else None,
            "oab": advogado.get("oab") if advogado else None,
            "status": advogado.get("status") if advogado else "pending"
        },
        "stats": {
            "empresas_vinculadas": len(empresas),
            "casos_ativos": casos_ativos,
            "casos_sentenciados": casos_sentenciados,
            "solicitacoes_pendentes": len(solicitacoes_pendentes),
            "documentos_recebidos": len(documentos_recentes)
        },
        "empresas": empresas,
        "casos": casos,
        "solicitacoes_pendentes": solicitacoes_pendentes,
        "documentos_recentes": documentos_recentes,
        "referral": {
            "codigo": referral.get("codigo"),
            "url": referral.get("url"),
            "empresas_indicadas": referral.get("empresas_indicadas", 0)
        }
    }


def _get_mock_dashboard():
    """Retorna dados mock para demonstração"""
    return {
        "advogado": {
            "id": "mock",
            "name": "Dr. João Silva",
            "email": "advogado@teste.com",
            "oab": "SC 12345",
            "status": "approved"
        },
        "stats": {
            "empresas_vinculadas": 3,
            "casos_ativos": 2,
            "casos_sentenciados": 1,
            "solicitacoes_pendentes": 1,
            "documentos_recebidos": 5
        },
        "empresas": [
            {"id": "1", "name": "Indústria ABC Ltda", "cnpj": "12.345.678/0001-99", "status": "connected", "campaign_count": 3, "document_count": 12},
            {"id": "2", "name": "Comércio XYZ S.A.", "cnpj": "98.765.432/0001-11", "status": "connected", "campaign_count": 2, "document_count": 8}
        ],
        "casos": [],
        "solicitacoes_pendentes": [],
        "documentos_recentes": [],
        "referral": {"codigo": "ABC123XYZ", "url": "https://nr1social.com.br/indicacao/ABC123XYZ", "empresas_indicadas": 0}
    }


# ==================== ENDPOINTS - CASOS ====================

@router.get("/casos")
async def list_cases(user_id: Optional[str] = None, status: Optional[str] = None):
    """Lista todos os casos do advogado"""
    
    if db is None:
        return []
    
    advogado_id = user_id or "mock_advogado"
    
    query = {"advogado_id": advogado_id}
    if status:
        query["status"] = status
    
    casos = await db.advogado_casos.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return casos


@router.post("/casos")
async def create_case(case_data: CaseModel, user_id: Optional[str] = None):
    """Cria um novo caso"""
    
    if db is None:
        raise HTTPException(status_code=500, detail="Database not initialized")
    
    advogado_id = user_id or "mock_advogado"
    now = datetime.now(timezone.utc)
    
    # Verificar se a empresa está vinculada
    vinculo = await db.advogado_empresas.find_one({
        "advogado_id": advogado_id,
        "empresa_id": case_data.empresa_id,
        "status": "aprovado"
    })
    
    if not vinculo:
        raise HTTPException(status_code=400, detail="Empresa não vinculada ao advogado")
    
    # Buscar dados da empresa
    empresa = await db.empresas.find_one({"id": case_data.empresa_id}, {"_id": 0})
    
    case_id = str(uuid.uuid4())
    case = {
        "id": case_id,
        "advogado_id": advogado_id,
        "empresa_id": case_data.empresa_id,
        "empresa_nome": empresa.get("name") or empresa.get("razao_social") if empresa else None,
        "nome": case_data.nome,
        "tipo": case_data.tipo,
        "numero_processo": case_data.numero_processo,
        "vara": case_data.vara,
        "data_recebimento": case_data.data_recebimento,
        "descricao": case_data.descricao,
        "peticao_inicial": case_data.peticao_inicial,
        "status": case_data.status,
        "campanhas_vinculadas": [],
        "documentos": [],
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    
    await db.advogado_casos.insert_one(case)
    
    # Remove _id before returning
    case.pop("_id", None)
    
    return {"success": True, "case_id": case_id, "case": case}


@router.get("/casos/{case_id}")
async def get_case_details(case_id: str, user_id: Optional[str] = None):
    """Obtém detalhes de um caso específico"""
    
    if db is None:
        raise HTTPException(status_code=404, detail="Caso não encontrado")
    
    case = await db.advogado_casos.find_one({"id": case_id}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Caso não encontrado")
    
    # Buscar campanhas vinculadas
    campanhas = []
    for camp_id in case.get("campanhas_vinculadas", []):
        camp = await db.nr1_campaigns.find_one({"id": camp_id}, {"_id": 0})
        if camp:
            campanhas.append(camp)
    
    return {
        **case,
        "campanhas": campanhas
    }


@router.put("/casos/{case_id}")
async def update_case(case_id: str, case_data: CaseModel, user_id: Optional[str] = None):
    """Atualiza um caso"""
    
    if db is None:
        raise HTTPException(status_code=500, detail="Database not initialized")
    
    now = datetime.now(timezone.utc)
    
    result = await db.advogado_casos.update_one(
        {"id": case_id},
        {"$set": {
            "nome": case_data.nome,
            "tipo": case_data.tipo,
            "numero_processo": case_data.numero_processo,
            "vara": case_data.vara,
            "descricao": case_data.descricao,
            "peticao_inicial": case_data.peticao_inicial,
            "status": case_data.status,
            "updated_at": now.isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Caso não encontrado")
    
    return {"success": True, "message": "Caso atualizado"}


@router.post("/casos/{case_id}/vincular-campanha")
async def link_campaign_to_case(case_id: str, campaign_id: str, user_id: Optional[str] = None):
    """Vincula uma campanha recebida a um caso"""
    
    if db is None:
        raise HTTPException(status_code=500, detail="Database not initialized")
    
    result = await db.advogado_casos.update_one(
        {"id": case_id},
        {"$addToSet": {"campanhas_vinculadas": campaign_id}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Caso não encontrado")
    
    return {"success": True, "message": "Campanha vinculada ao caso"}


# ==================== ENDPOINTS - SOLICITAÇÃO DE CAMPANHAS ====================

@router.get("/solicitacoes")
async def list_campaign_requests(user_id: Optional[str] = None, status: Optional[str] = None):
    """Lista solicitações de campanhas do advogado"""
    
    if db is None:
        return []
    
    advogado_id = user_id or "mock_advogado"
    
    query = {"advogado_id": advogado_id}
    if status:
        query["status"] = status
    
    solicitacoes = await db.campaign_requests.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return solicitacoes


@router.post("/solicitar-campanhas")
async def request_campaigns(request: CampaignRequestModel, user_id: Optional[str] = None):
    """Advogado solicita campanhas de uma empresa para um período"""
    
    if db is None:
        raise HTTPException(status_code=500, detail="Database not initialized")
    
    advogado_id = user_id or "mock_advogado"
    now = datetime.now(timezone.utc)
    
    # Verificar vínculo
    vinculo = await db.advogado_empresas.find_one({
        "advogado_id": advogado_id,
        "empresa_id": request.empresa_id,
        "status": "aprovado"
    })
    
    if not vinculo:
        raise HTTPException(status_code=400, detail="Empresa não vinculada ao advogado")
    
    # Buscar dados da empresa
    empresa = await db.empresas.find_one({"id": request.empresa_id}, {"_id": 0})
    
    # Criar solicitação
    request_id = str(uuid.uuid4())
    solicitacao = {
        "id": request_id,
        "advogado_id": advogado_id,
        "empresa_id": request.empresa_id,
        "empresa_nome": empresa.get("name") or empresa.get("razao_social") if empresa else None,
        "periodo_inicio": request.periodo_inicio,
        "periodo_fim": request.periodo_fim,
        "motivo": request.motivo,
        "case_id": request.case_id,
        "status": "pending",
        "created_at": now.isoformat()
    }
    
    await db.campaign_requests.insert_one(solicitacao)
    
    # Criar notificação para o RH da empresa
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": request.empresa_id,
        "type": "campaign_request",
        "title": "Solicitação de Campanhas",
        "message": f"O advogado solicitou acesso às campanhas do período {request.periodo_inicio} a {request.periodo_fim}",
        "data": {"request_id": request_id, "advogado_id": advogado_id},
        "read": False,
        "created_at": now.isoformat()
    })
    
    return {"success": True, "request_id": request_id, "message": "Solicitação enviada para aprovação do RH"}


# ==================== ENDPOINTS - DOCUMENTOS RECEBIDOS ====================

@router.get("/documentos")
async def list_received_documents(user_id: Optional[str] = None, empresa_id: Optional[str] = None):
    """Lista documentos recebidos das empresas"""
    
    if db is None:
        return []
    
    advogado_id = user_id or "mock_advogado"
    
    query = {"advogado_id": advogado_id}
    if empresa_id:
        query["empresa_id"] = empresa_id
    
    documentos = await db.advogado_documentos.find(query, {"_id": 0}).sort("received_at", -1).to_list(200)
    return documentos


@router.get("/empresas/{empresa_id}/campanhas")
async def get_empresa_campaigns(empresa_id: str, user_id: Optional[str] = None):
    """Lista campanhas de uma empresa que foram compartilhadas com o advogado"""
    
    if db is None:
        return {"empresa": None, "campanhas": []}
    
    advogado_id = user_id or "mock_advogado"
    
    # Verificar vínculo
    vinculo = await db.advogado_empresas.find_one({
        "advogado_id": advogado_id,
        "empresa_id": empresa_id,
        "status": "aprovado"
    })
    
    if not vinculo:
        raise HTTPException(status_code=403, detail="Sem acesso a esta empresa")
    
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    
    # Buscar documentos compartilhados (campanhas enviadas pelo RH)
    documentos = await db.advogado_documentos.find(
        {"advogado_id": advogado_id, "empresa_id": empresa_id},
        {"_id": 0}
    ).sort("received_at", -1).to_list(100)
    
    return {
        "empresa": {
            "id": empresa.get("id") if empresa else empresa_id,
            "name": empresa.get("name") or empresa.get("razao_social") if empresa else "Empresa",
            "cnpj": empresa.get("cnpj") if empresa else None
        },
        "campanhas": documentos
    }


# ==================== ENDPOINTS - CONEXÃO EMPRESA-ADVOGADO ====================

@router.get("/conexoes")
async def list_connections(user_id: Optional[str] = None):
    """Lista todas as conexões do advogado com empresas"""
    
    if db is None:
        return []
    
    advogado_id = user_id or "mock_advogado"
    
    conexoes = await db.advogado_empresas.find(
        {"advogado_id": advogado_id},
        {"_id": 0}
    ).to_list(100)
    
    # Enriquecer com dados das empresas
    for conn in conexoes:
        empresa = await db.empresas.find_one({"id": conn.get("empresa_id")}, {"_id": 0})
        if empresa:
            conn["empresa_nome"] = empresa.get("name") or empresa.get("razao_social")
            conn["empresa_cnpj"] = empresa.get("cnpj")
    
    return conexoes


@router.get("/link-indicacao")
async def get_referral_link(user_id: Optional[str] = None):
    """Obtém ou cria link de indicação do advogado"""
    
    if db is None:
        return {"codigo": "DEMO123", "url": "https://nr1social.com.br/indicacao/DEMO123"}
    
    advogado_id = user_id or "mock_advogado"
    
    referral = await db.advogado_referrals.find_one({"advogado_id": advogado_id}, {"_id": 0})
    
    if not referral:
        codigo = hashlib.sha256(f"{advogado_id}-{datetime.now().isoformat()}".encode()).hexdigest()[:12].upper()
        referral = {
            "id": str(uuid.uuid4()),
            "advogado_id": advogado_id,
            "codigo": codigo,
            "url": f"https://nr1social.com.br/indicacao/{codigo}",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "empresas_indicadas": 0
        }
        await db.advogado_referrals.insert_one(referral)
    
    return {
        "codigo": referral.get("codigo"),
        "url": referral.get("url"),
        "empresas_indicadas": referral.get("empresas_indicadas", 0),
        "created_at": referral.get("created_at")
    }


# ==================== JURISPRUDÊNCIA (mantido do original) ====================

@router.get("/jurisprudencia")
def get_jurisprudencia():
    """Get NR-1 related jurisprudence and legal references"""
    return {
        "sumulas": [
            {"id": "1", "titulo": "Súmulas TST sobre Assédio Moral", "descricao": "Compilado de súmulas do Tribunal Superior do Trabalho relacionadas a assédio moral no ambiente de trabalho", "tipo": "sumula"},
            {"id": "2", "titulo": "Súmula 443 TST - Dispensa Discriminatória", "descricao": "Presume-se discriminatória a despedida de empregado portador de doença grave", "tipo": "sumula"}
        ],
        "decisoes": [
            {"id": "1", "titulo": "TRT-12 - Riscos Psicossociais", "descricao": "Decisões recentes sobre responsabilidade do empregador em riscos psicossociais", "tipo": "decisao"},
            {"id": "2", "titulo": "TST - Indenização por Burnout", "descricao": "Jurisprudência sobre síndrome de burnout como doença ocupacional", "tipo": "decisao"}
        ],
        "pareceres": [
            {"id": "1", "titulo": "Parecer MTE sobre NR-1", "descricao": "Interpretação oficial do Ministério do Trabalho sobre implementação da NR-1", "tipo": "parecer"}
        ],
        "modelos": [
            {"id": "1", "titulo": "Modelo de Defesa - Processo Trabalhista", "descricao": "Template de contestação para ações envolvendo riscos psicossociais", "tipo": "modelo"},
            {"id": "2", "titulo": "Parecer Técnico NR-1", "descricao": "Modelo de parecer jurídico sobre conformidade NR-1", "tipo": "modelo"}
        ]
    }


# ==================== TIPOS DE CASO ====================

CASE_TYPES = {
    "acao_trabalhista": "Ação Trabalhista",
    "indenizacao": "Indenização por Danos Morais",
    "assedio": "Assédio Moral/Sexual",
    "acidente": "Acidente de Trabalho",
    "doenca_ocupacional": "Doença Ocupacional",
    "burnout": "Síndrome de Burnout",
    "perseguicao": "Perseguição no Trabalho",
    "discriminacao": "Discriminação",
    "outros": "Outros"
}

@router.get("/tipos-caso")
def get_case_types():
    """Retorna os tipos de caso disponíveis"""
    return CASE_TYPES
