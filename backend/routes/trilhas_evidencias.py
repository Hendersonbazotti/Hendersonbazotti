"""
Trilhas de Evidências NR-1 - Backend
Sistema de automação de geração de documentos ao longo do ciclo de uma campanha NR-1

Uma trilha é uma sequência de etapas que gera documentos automaticamente:
1. Início de Campanha -> Gera documento de configuração
2. Término de Campanha -> Gera relatório de resultados
3. Análise de Riscos -> Gera plano de ação
4. Execução do Plano -> Gera ata de acompanhamento
5. Conclusão -> Gera dossiê final com assinaturas

Cada etapa pode ter assinaturas obrigatórias antes de avançar.
"""

from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from enum import Enum
import uuid
import hashlib

router = APIRouter(prefix="/api/trilhas-evidencias", tags=["Trilhas de Evidências NR-1"])
security = HTTPBearer()

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============ ENUMS ============

class TrilhaStatus(str, Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class EtapaStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    AWAITING_SIGNATURE = "awaiting_signature"
    COMPLETED = "completed"
    SKIPPED = "skipped"

class TrilhaTipo(str, Enum):
    NR1_PADRAO = "nr1_padrao"
    NR1_PULSO = "nr1_pulso"
    CUSTOMIZADA = "customizada"

class DocumentoTipo(str, Enum):
    ATA_ABERTURA = "ata_abertura"
    CONFIG_CAMPANHA = "config_campanha"
    RELATORIO_RESULTADOS = "relatorio_resultados"
    ANALISE_RISCOS = "analise_riscos"
    PLANO_ACAO = "plano_acao"
    ATA_ACOMPANHAMENTO = "ata_acompanhamento"
    RELATORIO_PULSO = "relatorio_pulso"
    ATA_ENCERRAMENTO = "ata_encerramento"
    DOSSIE_FINAL = "dossie_final"


# ============ TEMPLATES DE TRILHA ============

TRILHA_NR1_PADRAO = {
    "id": "nr1_padrao",
    "nome": "Trilha NR-1 Padrão",
    "descricao": "Ciclo completo de avaliação psicossocial NR-1",
    "etapas": [
        {
            "ordem": 1,
            "id": "abertura",
            "nome": "Abertura da Campanha",
            "descricao": "Registro formal do início da avaliação",
            "documento_tipo": "ata_abertura",
            "documento_titulo": "Ata de Abertura - Avaliação NR-1",
            "requer_assinatura": True,
            "assinaturas_obrigatorias": ["rh"],
            "gatilho": "campaign_created",
            "prazo_dias": 0
        },
        {
            "ordem": 2,
            "id": "configuracao",
            "nome": "Configuração da Campanha",
            "descricao": "Documentação da configuração e setores avaliados",
            "documento_tipo": "config_campanha",
            "documento_titulo": "Configuração da Campanha de Avaliação",
            "requer_assinatura": False,
            "assinaturas_obrigatorias": [],
            "gatilho": "campaign_started",
            "prazo_dias": 0
        },
        {
            "ordem": 3,
            "id": "resultados",
            "nome": "Relatório de Resultados",
            "descricao": "Consolidação dos resultados da avaliação",
            "documento_tipo": "relatorio_resultados",
            "documento_titulo": "Relatório de Resultados - Avaliação NR-1",
            "requer_assinatura": True,
            "assinaturas_obrigatorias": ["rh", "gestor"],
            "gatilho": "campaign_completed",
            "prazo_dias": 7
        },
        {
            "ordem": 4,
            "id": "analise_riscos",
            "nome": "Análise de Riscos",
            "descricao": "Análise detalhada dos riscos identificados",
            "documento_tipo": "analise_riscos",
            "documento_titulo": "Análise de Riscos Psicossociais",
            "requer_assinatura": True,
            "assinaturas_obrigatorias": ["rh"],
            "gatilho": "etapa_anterior_concluida",
            "prazo_dias": 14
        },
        {
            "ordem": 5,
            "id": "plano_acao",
            "nome": "Plano de Ação",
            "descricao": "Definição das ações corretivas e preventivas",
            "documento_tipo": "plano_acao",
            "documento_titulo": "Plano de Ação - Riscos Psicossociais",
            "requer_assinatura": True,
            "assinaturas_obrigatorias": ["rh", "gestor"],
            "gatilho": "etapa_anterior_concluida",
            "prazo_dias": 30
        },
        {
            "ordem": 6,
            "id": "acompanhamento",
            "nome": "Acompanhamento Mensal",
            "descricao": "Registro de acompanhamento das ações",
            "documento_tipo": "ata_acompanhamento",
            "documento_titulo": "Ata de Acompanhamento do Plano de Ação",
            "requer_assinatura": True,
            "assinaturas_obrigatorias": ["rh"],
            "gatilho": "mensal",
            "prazo_dias": 30,
            "recorrente": True,
            "max_recorrencias": 6
        },
        {
            "ordem": 7,
            "id": "encerramento",
            "nome": "Encerramento do Ciclo",
            "descricao": "Fechamento formal do ciclo de avaliação",
            "documento_tipo": "ata_encerramento",
            "documento_titulo": "Ata de Encerramento - Ciclo NR-1",
            "requer_assinatura": True,
            "assinaturas_obrigatorias": ["rh", "gestor"],
            "gatilho": "plano_acao_concluido",
            "prazo_dias": 7
        },
        {
            "ordem": 8,
            "id": "dossie_final",
            "nome": "Dossiê Final",
            "descricao": "Compilação de todas as evidências do ciclo",
            "documento_tipo": "dossie_final",
            "documento_titulo": "Dossiê de Evidências NR-1",
            "requer_assinatura": True,
            "assinaturas_obrigatorias": ["rh", "gestor", "diretoria"],
            "gatilho": "etapa_anterior_concluida",
            "prazo_dias": 7
        }
    ]
}

TRILHA_NR1_PULSO = {
    "id": "nr1_pulso",
    "nome": "Trilha NR-1 Pulso",
    "descricao": "Reavaliação periódica (Pulso) entre campanhas completas",
    "etapas": [
        {
            "ordem": 1,
            "id": "abertura_pulso",
            "nome": "Abertura do Pulso",
            "descricao": "Registro do início da reavaliação",
            "documento_tipo": "ata_abertura",
            "documento_titulo": "Ata de Abertura - Avaliação Pulso",
            "requer_assinatura": False,
            "assinaturas_obrigatorias": [],
            "gatilho": "campaign_created",
            "prazo_dias": 0
        },
        {
            "ordem": 2,
            "id": "resultados_pulso",
            "nome": "Relatório do Pulso",
            "descricao": "Resultados da reavaliação com comparativo",
            "documento_tipo": "relatorio_pulso",
            "documento_titulo": "Relatório de Pulso - Avaliação NR-1",
            "requer_assinatura": True,
            "assinaturas_obrigatorias": ["rh"],
            "gatilho": "campaign_completed",
            "prazo_dias": 7
        },
        {
            "ordem": 3,
            "id": "atualizacao_plano",
            "nome": "Atualização do Plano",
            "descricao": "Ajustes no plano de ação se necessário",
            "documento_tipo": "plano_acao",
            "documento_titulo": "Atualização do Plano de Ação",
            "requer_assinatura": True,
            "assinaturas_obrigatorias": ["rh"],
            "gatilho": "etapa_anterior_concluida",
            "prazo_dias": 14
        }
    ]
}

TEMPLATES_TRILHA = {
    "nr1_padrao": TRILHA_NR1_PADRAO,
    "nr1_pulso": TRILHA_NR1_PULSO
}


# ============ MODELOS PYDANTIC ============

class TrilhaCreate(BaseModel):
    campaign_id: str
    tipo: TrilhaTipo = TrilhaTipo.NR1_PADRAO
    nome_customizado: Optional[str] = None
    responsavel_id: Optional[str] = None

class EtapaUpdate(BaseModel):
    status: Optional[EtapaStatus] = None
    observacoes: Optional[str] = None
    documento_id: Optional[str] = None

class TrilhaUpdate(BaseModel):
    status: Optional[TrilhaStatus] = None
    observacoes: Optional[str] = None


# ============ HELPERS ============

async def get_user_from_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Wrapper para obter usuário atual"""
    return await get_current_user(credentials)


async def log_audit(company_id: str, trilha_id: str, action: str, details: Dict[str, Any], user_id: str = None):
    """Registra ação no log de auditoria"""
    if db is None:
        return
    
    await db.audit_logs_trilhas.insert_one({
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "trilha_id": trilha_id,
        "action": action,
        "details": details,
        "user_id": user_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "created_at": datetime.now(timezone.utc)
    })


def calcular_prazo(prazo_dias: int) -> str:
    """Calcula data de prazo a partir de hoje"""
    return (datetime.now(timezone.utc) + timedelta(days=prazo_dias)).isoformat()


async def gerar_documento_automatico(
    company_id: str,
    trilha_id: str,
    etapa: dict,
    campaign_data: dict,
    user_id: str
) -> str:
    """Gera documento automaticamente para uma etapa da trilha"""
    
    document_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    # Gerar conteúdo HTML baseado no tipo de documento
    content = await gerar_conteudo_html(
        etapa["documento_tipo"],
        company_id,
        campaign_data
    )
    
    # Calcular hash do conteúdo
    content_hash = hashlib.sha256(content.encode()).hexdigest()
    
    # Criar documento na coleção de evidências
    doc = {
        "id": document_id,
        "company_id": company_id,
        "trilha_id": trilha_id,
        "etapa_id": etapa["id"],
        "type": etapa["documento_tipo"],
        "title": etapa["documento_titulo"],
        "description": etapa.get("descricao", ""),
        "content": content,
        "content_source": "html",
        "content_hash_sha256": content_hash,
        "status": "draft",
        "version": 1,
        "created_by_user_id": user_id,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
        "period_ref": now.strftime("%Y-%m"),
        "campaign_id": campaign_data.get("id"),
        "tags": ["trilha_automatica", etapa["id"]],
        "required_signatures": len(etapa.get("assinaturas_obrigatorias", [])),
        "completed_signatures": 0,
        "auto_generated": True
    }
    
    await db.evidencias_documentos.insert_one(doc)
    
    return document_id


async def gerar_conteudo_html(tipo: str, company_id: str, campaign_data: dict) -> str:
    """Gera conteúdo HTML para cada tipo de documento"""
    
    # Buscar dados da empresa
    empresa = await db.empresas.find_one({"id": company_id}, {"_id": 0})
    empresa_nome = empresa.get("name", "Empresa") if empresa else "Empresa"
    
    now = datetime.now(timezone.utc)
    data_formatada = now.strftime("%d/%m/%Y")
    hora_formatada = now.strftime("%H:%M")
    
    campaign_name = campaign_data.get("name", "Campanha NR-1")
    
    # Templates HTML para cada tipo de documento
    templates = {
        "ata_abertura": f"""
<div class="documento-nr1">
    <header class="doc-header">
        <h1>ATA DE ABERTURA</h1>
        <h2>Avaliação de Riscos Psicossociais - NR-1</h2>
        <p class="empresa">{empresa_nome}</p>
    </header>
    
    <section class="doc-body">
        <h3>1. IDENTIFICAÇÃO</h3>
        <table class="info-table">
            <tr><td><strong>Empresa:</strong></td><td>{empresa_nome}</td></tr>
            <tr><td><strong>Campanha:</strong></td><td>{campaign_name}</td></tr>
            <tr><td><strong>Data de Abertura:</strong></td><td>{data_formatada} às {hora_formatada}</td></tr>
            <tr><td><strong>Período de Referência:</strong></td><td>{now.strftime("%B/%Y")}</td></tr>
        </table>
        
        <h3>2. OBJETIVO</h3>
        <p>Esta ata registra o início formal do ciclo de avaliação de riscos psicossociais, 
        em conformidade com a Norma Regulamentadora NR-1 e suas atualizações referentes 
        à gestão de riscos ocupacionais, incluindo os de natureza psicossocial.</p>
        
        <h3>3. COMPROMISSO</h3>
        <p>A empresa compromete-se a:</p>
        <ul>
            <li>Garantir a participação dos colaboradores de forma anônima e voluntária</li>
            <li>Analisar os resultados com responsabilidade e sigilo</li>
            <li>Elaborar plano de ação para os riscos identificados</li>
            <li>Acompanhar a execução das ações preventivas e corretivas</li>
        </ul>
        
        <h3>4. RESPONSÁVEIS</h3>
        <p>O acompanhamento deste ciclo será realizado pelo setor de Recursos Humanos, 
        com apoio da gestão e, quando necessário, de especialistas em saúde ocupacional.</p>
    </section>
    
    <footer class="doc-footer">
        <p class="timestamp">Documento gerado automaticamente em {data_formatada} às {hora_formatada} UTC</p>
        <div class="assinatura-area">
            <p>Responsável RH: _________________________________</p>
            <p>Data: ____/____/________</p>
        </div>
    </footer>
</div>
""",
        "config_campanha": f"""
<div class="documento-nr1">
    <header class="doc-header">
        <h1>CONFIGURAÇÃO DA CAMPANHA</h1>
        <h2>Avaliação de Riscos Psicossociais - NR-1</h2>
        <p class="empresa">{empresa_nome}</p>
    </header>
    
    <section class="doc-body">
        <h3>1. DADOS DA CAMPANHA</h3>
        <table class="info-table">
            <tr><td><strong>Nome:</strong></td><td>{campaign_name}</td></tr>
            <tr><td><strong>Tipo:</strong></td><td>{campaign_data.get('type', 'Avaliação Completa')}</td></tr>
            <tr><td><strong>Criada em:</strong></td><td>{data_formatada}</td></tr>
            <tr><td><strong>Status:</strong></td><td>{campaign_data.get('status', 'Ativa')}</td></tr>
        </table>
        
        <h3>2. SETORES INCLUÍDOS</h3>
        <p>A avaliação abrange os seguintes setores da empresa:</p>
        <ul>
            <li>Todos os setores ativos cadastrados no sistema</li>
        </ul>
        
        <h3>3. METODOLOGIA</h3>
        <p>A avaliação utiliza questionário validado com 15 questões sobre fatores de risco 
        psicossocial no ambiente de trabalho, abrangendo:</p>
        <ul>
            <li>Carga e ritmo de trabalho</li>
            <li>Autonomia e controle</li>
            <li>Relações interpessoais</li>
            <li>Suporte organizacional</li>
            <li>Equilíbrio vida-trabalho</li>
        </ul>
        
        <h3>4. ANONIMATO E PRIVACIDADE</h3>
        <p>As respostas são coletadas de forma anônima, seguindo as diretrizes da LGPD 
        e as regras de k-anonimato configuradas para a empresa.</p>
    </section>
    
    <footer class="doc-footer">
        <p class="timestamp">Documento gerado automaticamente em {data_formatada} às {hora_formatada} UTC</p>
    </footer>
</div>
""",
        "relatorio_resultados": f"""
<div class="documento-nr1">
    <header class="doc-header">
        <h1>RELATÓRIO DE RESULTADOS</h1>
        <h2>Avaliação de Riscos Psicossociais - NR-1</h2>
        <p class="empresa">{empresa_nome}</p>
    </header>
    
    <section class="doc-body">
        <h3>1. RESUMO EXECUTIVO</h3>
        <table class="info-table">
            <tr><td><strong>Campanha:</strong></td><td>{campaign_name}</td></tr>
            <tr><td><strong>Período:</strong></td><td>{now.strftime("%B/%Y")}</td></tr>
            <tr><td><strong>Total de Respostas:</strong></td><td>{campaign_data.get('response_count', 'N/A')}</td></tr>
            <tr><td><strong>Taxa de Adesão:</strong></td><td>{campaign_data.get('adhesion_rate', 'N/A')}%</td></tr>
        </table>
        
        <h3>2. RESULTADO GERAL</h3>
        <p>Os resultados consolidados da avaliação indicam o nível de risco psicossocial 
        da organização, classificado conforme metodologia padrão:</p>
        <ul>
            <li><strong>Risco Baixo:</strong> Score acima de 70%</li>
            <li><strong>Risco Médio:</strong> Score entre 40% e 70%</li>
            <li><strong>Risco Alto:</strong> Score abaixo de 40%</li>
        </ul>
        
        <h3>3. ÁREAS DE ATENÇÃO</h3>
        <p>Este relatório deve ser analisado em conjunto com os dados detalhados 
        disponíveis no painel da plataforma para identificação das áreas que 
        requerem intervenção prioritária.</p>
        
        <h3>4. PRÓXIMOS PASSOS</h3>
        <ol>
            <li>Análise detalhada dos resultados por setor</li>
            <li>Identificação dos fatores de risco críticos</li>
            <li>Elaboração do plano de ação</li>
            <li>Definição de responsáveis e prazos</li>
        </ol>
    </section>
    
    <footer class="doc-footer">
        <p class="timestamp">Documento gerado automaticamente em {data_formatada} às {hora_formatada} UTC</p>
        <div class="assinatura-area">
            <p>Responsável RH: _________________________________</p>
            <p>Gestor: _________________________________</p>
            <p>Data: ____/____/________</p>
        </div>
    </footer>
</div>
""",
        "plano_acao": f"""
<div class="documento-nr1">
    <header class="doc-header">
        <h1>PLANO DE AÇÃO</h1>
        <h2>Gestão de Riscos Psicossociais - NR-1</h2>
        <p class="empresa">{empresa_nome}</p>
    </header>
    
    <section class="doc-body">
        <h3>1. OBJETIVO</h3>
        <p>Este plano estabelece as ações corretivas e preventivas para mitigação 
        dos riscos psicossociais identificados na avaliação da campanha "{campaign_name}".</p>
        
        <h3>2. AÇÕES PRIORITÁRIAS</h3>
        <p>As ações devem ser definidas com base nos resultados da análise de riscos, 
        considerando os setores e fatores mais críticos identificados.</p>
        
        <table class="action-table">
            <tr>
                <th>Ação</th>
                <th>Responsável</th>
                <th>Prazo</th>
                <th>Status</th>
            </tr>
            <tr>
                <td>Definir ações específicas com base na análise de riscos</td>
                <td>RH</td>
                <td>30 dias</td>
                <td>Pendente</td>
            </tr>
        </table>
        
        <h3>3. ACOMPANHAMENTO</h3>
        <p>O progresso das ações será acompanhado mensalmente através de reuniões 
        de follow-up e registrado na plataforma NR-1 Social.</p>
        
        <h3>4. INDICADORES DE SUCESSO</h3>
        <ul>
            <li>Redução do score de risco na próxima avaliação</li>
            <li>Aumento da taxa de participação</li>
            <li>Melhoria nos indicadores de clima organizacional</li>
        </ul>
    </section>
    
    <footer class="doc-footer">
        <p class="timestamp">Documento gerado automaticamente em {data_formatada} às {hora_formatada} UTC</p>
        <div class="assinatura-area">
            <p>Responsável RH: _________________________________</p>
            <p>Gestor Responsável: _________________________________</p>
            <p>Data: ____/____/________</p>
        </div>
    </footer>
</div>
""",
        "ata_acompanhamento": f"""
<div class="documento-nr1">
    <header class="doc-header">
        <h1>ATA DE ACOMPANHAMENTO</h1>
        <h2>Plano de Ação - Riscos Psicossociais</h2>
        <p class="empresa">{empresa_nome}</p>
    </header>
    
    <section class="doc-body">
        <h3>1. IDENTIFICAÇÃO</h3>
        <table class="info-table">
            <tr><td><strong>Data da Reunião:</strong></td><td>{data_formatada}</td></tr>
            <tr><td><strong>Campanha de Referência:</strong></td><td>{campaign_name}</td></tr>
            <tr><td><strong>Tipo:</strong></td><td>Acompanhamento Mensal</td></tr>
        </table>
        
        <h3>2. PAUTA</h3>
        <ul>
            <li>Revisão do status das ações em andamento</li>
            <li>Identificação de bloqueios e impedimentos</li>
            <li>Ajustes necessários no plano de ação</li>
            <li>Definição de próximos passos</li>
        </ul>
        
        <h3>3. STATUS DAS AÇÕES</h3>
        <p>O detalhamento do status de cada ação deve ser registrado na plataforma 
        NR-1 Social para manter o histórico completo de execução.</p>
        
        <h3>4. ENCAMINHAMENTOS</h3>
        <p>Registrar aqui os principais encaminhamentos definidos na reunião.</p>
        
        <h3>5. PRÓXIMA REUNIÃO</h3>
        <p>Data prevista: {(now + timedelta(days=30)).strftime("%d/%m/%Y")}</p>
    </section>
    
    <footer class="doc-footer">
        <p class="timestamp">Documento gerado automaticamente em {data_formatada} às {hora_formatada} UTC</p>
        <div class="assinatura-area">
            <p>Responsável RH: _________________________________</p>
            <p>Data: ____/____/________</p>
        </div>
    </footer>
</div>
""",
        "ata_encerramento": f"""
<div class="documento-nr1">
    <header class="doc-header">
        <h1>ATA DE ENCERRAMENTO</h1>
        <h2>Ciclo de Avaliação NR-1</h2>
        <p class="empresa">{empresa_nome}</p>
    </header>
    
    <section class="doc-body">
        <h3>1. IDENTIFICAÇÃO DO CICLO</h3>
        <table class="info-table">
            <tr><td><strong>Campanha:</strong></td><td>{campaign_name}</td></tr>
            <tr><td><strong>Data de Encerramento:</strong></td><td>{data_formatada}</td></tr>
            <tr><td><strong>Duração do Ciclo:</strong></td><td>Conforme registros da plataforma</td></tr>
        </table>
        
        <h3>2. RESUMO DO CICLO</h3>
        <p>Este documento formaliza o encerramento do ciclo de avaliação e gestão 
        de riscos psicossociais iniciado com a campanha "{campaign_name}".</p>
        
        <h3>3. RESULTADOS ALCANÇADOS</h3>
        <ul>
            <li>Avaliação de riscos psicossociais realizada</li>
            <li>Plano de ação elaborado e executado</li>
            <li>Acompanhamento mensal documentado</li>
            <li>Evidências arquivadas na plataforma</li>
        </ul>
        
        <h3>4. CONFORMIDADE</h3>
        <p>Declaramos que as atividades realizadas neste ciclo seguiram as diretrizes 
        da NR-1 para gestão de riscos ocupacionais, incluindo os riscos psicossociais.</p>
        
        <h3>5. PRÓXIMO CICLO</h3>
        <p>A próxima avaliação completa deve ser realizada conforme cronograma 
        definido pela empresa, respeitando a periodicidade recomendada.</p>
    </section>
    
    <footer class="doc-footer">
        <p class="timestamp">Documento gerado automaticamente em {data_formatada} às {hora_formatada} UTC</p>
        <div class="assinatura-area">
            <p>Responsável RH: _________________________________</p>
            <p>Gestor: _________________________________</p>
            <p>Data: ____/____/________</p>
        </div>
    </footer>
</div>
""",
        "dossie_final": f"""
<div class="documento-nr1 dossie">
    <header class="doc-header">
        <h1>DOSSIÊ DE EVIDÊNCIAS NR-1</h1>
        <h2>Compilação do Ciclo de Avaliação</h2>
        <p class="empresa">{empresa_nome}</p>
    </header>
    
    <section class="doc-body">
        <h3>1. APRESENTAÇÃO</h3>
        <p>Este dossiê compila todas as evidências geradas durante o ciclo de avaliação 
        de riscos psicossociais da campanha "{campaign_name}", servindo como documentação 
        oficial para fins de auditoria e fiscalização.</p>
        
        <h3>2. DOCUMENTOS INCLUÍDOS</h3>
        <ol>
            <li>Ata de Abertura da Campanha</li>
            <li>Configuração da Campanha</li>
            <li>Relatório de Resultados</li>
            <li>Análise de Riscos</li>
            <li>Plano de Ação</li>
            <li>Atas de Acompanhamento</li>
            <li>Ata de Encerramento</li>
        </ol>
        
        <h3>3. PERÍODO DE REFERÊNCIA</h3>
        <p>Data de início: Conforme registros da plataforma</p>
        <p>Data de encerramento: {data_formatada}</p>
        
        <h3>4. DECLARAÇÃO DE CONFORMIDADE</h3>
        <p>Declaramos que a empresa manteve durante todo o período documentado um 
        processo estruturado de gestão de riscos psicossociais, em conformidade com 
        as exigências da NR-1 e suas atualizações.</p>
        
        <h3>5. RESPONSÁVEIS</h3>
        <p>Este dossiê foi preparado e validado pelos responsáveis abaixo identificados, 
        que atestam a veracidade das informações aqui contidas.</p>
    </section>
    
    <footer class="doc-footer">
        <p class="timestamp">Dossiê gerado automaticamente em {data_formatada} às {hora_formatada} UTC</p>
        <div class="assinatura-area">
            <p>Responsável RH: _________________________________</p>
            <p>Gestor: _________________________________</p>
            <p>Diretoria: _________________________________</p>
            <p>Data: ____/____/________</p>
        </div>
    </footer>
</div>
"""
    }
    
    # Retorna o template correspondente ou um template genérico
    return templates.get(tipo, f"""
<div class="documento-nr1">
    <header class="doc-header">
        <h1>DOCUMENTO DE EVIDÊNCIA</h1>
        <h2>{empresa_nome}</h2>
    </header>
    <section class="doc-body">
        <p>Documento gerado automaticamente em {data_formatada}.</p>
        <p>Campanha: {campaign_name}</p>
    </section>
    <footer class="doc-footer">
        <p class="timestamp">Gerado em {data_formatada} às {hora_formatada} UTC</p>
    </footer>
</div>
""")


# ============ ENDPOINTS ============

@router.get("/templates")
async def listar_templates():
    """Lista todos os templates de trilha disponíveis"""
    return {
        "templates": [
            {
                "id": t["id"],
                "nome": t["nome"],
                "descricao": t["descricao"],
                "total_etapas": len(t["etapas"])
            }
            for t in TEMPLATES_TRILHA.values()
        ]
    }


@router.get("/templates/{template_id}")
async def obter_template(template_id: str):
    """Obtém detalhes de um template específico"""
    template = TEMPLATES_TRILHA.get(template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template não encontrado")
    
    return template


@router.post("/iniciar")
async def iniciar_trilha(
    trilha: TrilhaCreate,
    background_tasks: BackgroundTasks,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Inicia uma nova trilha de evidências para uma campanha"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    user_id = user.get("id") or user.get("_id")
    
    # Buscar campanha
    campaign = await db.nr1_campaigns.find_one({"id": trilha.campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    company_id = campaign.get("company_id")
    
    # Verificar se já existe trilha para esta campanha
    existing = await db.trilhas_evidencias.find_one({
        "campaign_id": trilha.campaign_id,
        "status": {"$nin": ["cancelled", "completed"]}
    })
    if existing:
        raise HTTPException(status_code=400, detail="Já existe uma trilha ativa para esta campanha")
    
    # Obter template
    template = TEMPLATES_TRILHA.get(trilha.tipo.value, TRILHA_NR1_PADRAO)
    
    now = datetime.now(timezone.utc)
    trilha_id = str(uuid.uuid4())
    
    # Criar etapas baseadas no template
    etapas = []
    for etapa_template in template["etapas"]:
        etapa = {
            "id": f"{trilha_id}_{etapa_template['id']}",
            "ordem": etapa_template["ordem"],
            "etapa_id": etapa_template["id"],
            "nome": etapa_template["nome"],
            "descricao": etapa_template["descricao"],
            "documento_tipo": etapa_template["documento_tipo"],
            "documento_titulo": etapa_template["documento_titulo"],
            "requer_assinatura": etapa_template["requer_assinatura"],
            "assinaturas_obrigatorias": etapa_template["assinaturas_obrigatorias"],
            "gatilho": etapa_template["gatilho"],
            "prazo": calcular_prazo(etapa_template["prazo_dias"]),
            "status": "pending",
            "documento_id": None,
            "assinaturas_concluidas": 0,
            "observacoes": None,
            "iniciada_em": None,
            "concluida_em": None,
            "recorrente": etapa_template.get("recorrente", False),
            "recorrencia_atual": 0,
            "max_recorrencias": etapa_template.get("max_recorrencias", 1)
        }
        etapas.append(etapa)
    
    # Criar trilha
    trilha_doc = {
        "id": trilha_id,
        "company_id": company_id,
        "campaign_id": trilha.campaign_id,
        "tipo": trilha.tipo.value,
        "nome": trilha.nome_customizado or template["nome"],
        "descricao": template["descricao"],
        "status": TrilhaStatus.ACTIVE.value,
        "responsavel_id": trilha.responsavel_id or user_id,
        "etapas": etapas,
        "etapa_atual": 1,
        "total_etapas": len(etapas),
        "etapas_concluidas": 0,
        "progresso_percentual": 0,
        "created_at": now.isoformat(),
        "created_by_user_id": user_id,
        "updated_at": now.isoformat(),
        "started_at": now.isoformat(),
        "completed_at": None
    }
    
    await db.trilhas_evidencias.insert_one(trilha_doc)
    
    # Log de auditoria
    await log_audit(
        company_id,
        trilha_id,
        "trilha_iniciada",
        {"tipo": trilha.tipo.value, "campaign_id": trilha.campaign_id},
        user_id
    )
    
    # Gerar documento da primeira etapa automaticamente
    primeira_etapa = etapas[0]
    doc_id = await gerar_documento_automatico(
        company_id,
        trilha_id,
        template["etapas"][0],
        campaign,
        user_id
    )
    
    # Atualizar etapa com documento gerado
    await db.trilhas_evidencias.update_one(
        {"id": trilha_id, "etapas.id": primeira_etapa["id"]},
        {"$set": {
            "etapas.$.documento_id": doc_id,
            "etapas.$.status": "in_progress",
            "etapas.$.iniciada_em": now.isoformat()
        }}
    )
    
    return {
        "success": True,
        "trilha_id": trilha_id,
        "message": f"Trilha '{trilha_doc['nome']}' iniciada com sucesso",
        "etapa_atual": {
            "nome": primeira_etapa["nome"],
            "documento_id": doc_id
        }
    }


@router.get("/{company_id}")
async def listar_trilhas(
    company_id: str,
    status: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista todas as trilhas de uma empresa"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    filtro = {"company_id": company_id}
    if status:
        filtro["status"] = status
    
    trilhas = await db.trilhas_evidencias.find(
        filtro,
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Estatísticas
    total = len(trilhas)
    ativas = len([t for t in trilhas if t.get("status") == "active"])
    concluidas = len([t for t in trilhas if t.get("status") == "completed"])
    
    return {
        "trilhas": trilhas,
        "stats": {
            "total": total,
            "ativas": ativas,
            "concluidas": concluidas
        }
    }


@router.get("/{company_id}/{trilha_id}")
async def obter_trilha(
    company_id: str,
    trilha_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Obtém detalhes completos de uma trilha"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    trilha = await db.trilhas_evidencias.find_one(
        {"id": trilha_id, "company_id": company_id},
        {"_id": 0}
    )
    
    if not trilha:
        raise HTTPException(status_code=404, detail="Trilha não encontrada")
    
    # Buscar documentos gerados
    documentos = await db.evidencias_documentos.find(
        {"trilha_id": trilha_id},
        {"_id": 0}
    ).to_list(100)
    
    # Buscar logs de auditoria
    logs = await db.audit_logs_trilhas.find(
        {"trilha_id": trilha_id},
        {"_id": 0}
    ).sort("timestamp", -1).limit(50).to_list(50)
    
    return {
        "trilha": trilha,
        "documentos": documentos,
        "audit_logs": logs
    }


@router.post("/{company_id}/{trilha_id}/avancar")
async def avancar_etapa(
    company_id: str,
    trilha_id: str,
    background_tasks: BackgroundTasks,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Avança para a próxima etapa da trilha"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    user_id = user.get("id") or user.get("_id")
    
    trilha = await db.trilhas_evidencias.find_one(
        {"id": trilha_id, "company_id": company_id}
    )
    
    if not trilha:
        raise HTTPException(status_code=404, detail="Trilha não encontrada")
    
    if trilha.get("status") != "active":
        raise HTTPException(status_code=400, detail="Trilha não está ativa")
    
    etapa_atual_num = trilha.get("etapa_atual", 1)
    etapas = trilha.get("etapas", [])
    
    # Encontrar etapa atual
    etapa_atual = next((e for e in etapas if e.get("ordem") == etapa_atual_num), None)
    
    if not etapa_atual:
        raise HTTPException(status_code=400, detail="Etapa atual não encontrada")
    
    # Validação de assinaturas DESABILITADA para permitir avanço manual
    # Se precisar habilitar novamente, descomente o bloco abaixo:
    # if etapa_atual.get("requer_assinatura"):
    #     doc = await db.evidencias_documentos.find_one({"id": etapa_atual.get("documento_id")})
    #     if doc and doc.get("required_signatures", 0) > doc.get("completed_signatures", 0):
    #         raise HTTPException(
    #             status_code=400, 
    #             detail="Etapa atual requer assinaturas pendentes antes de avançar"
    #         )
    
    now = datetime.now(timezone.utc)
    
    # Marcar etapa atual como concluída
    await db.trilhas_evidencias.update_one(
        {"id": trilha_id, "etapas.id": etapa_atual["id"]},
        {"$set": {
            "etapas.$.status": "completed",
            "etapas.$.concluida_em": now.isoformat()
        }}
    )
    
    # Verificar se há próxima etapa
    proxima_etapa = next((e for e in etapas if e.get("ordem") == etapa_atual_num + 1), None)
    
    if proxima_etapa:
        # Buscar campanha para gerar documento
        campaign = await db.nr1_campaigns.find_one({"id": trilha.get("campaign_id")}, {"_id": 0})
        
        # Obter template da etapa
        template = TEMPLATES_TRILHA.get(trilha.get("tipo"), TRILHA_NR1_PADRAO)
        etapa_template = next((e for e in template["etapas"] if e["id"] == proxima_etapa["etapa_id"]), None)
        
        # Gerar documento da próxima etapa
        doc_id = await gerar_documento_automatico(
            company_id,
            trilha_id,
            etapa_template or proxima_etapa,
            campaign or {},
            user_id
        )
        
        # Atualizar trilha
        etapas_concluidas = trilha.get("etapas_concluidas", 0) + 1
        progresso = int((etapas_concluidas / trilha.get("total_etapas", 1)) * 100)
        
        await db.trilhas_evidencias.update_one(
            {"id": trilha_id},
            {
                "$set": {
                    "etapa_atual": etapa_atual_num + 1,
                    "etapas_concluidas": etapas_concluidas,
                    "progresso_percentual": progresso,
                    "updated_at": now.isoformat()
                }
            }
        )
        
        # Atualizar próxima etapa
        await db.trilhas_evidencias.update_one(
            {"id": trilha_id, "etapas.id": proxima_etapa["id"]},
            {"$set": {
                "etapas.$.documento_id": doc_id,
                "etapas.$.status": "in_progress",
                "etapas.$.iniciada_em": now.isoformat()
            }}
        )
        
        await log_audit(
            company_id,
            trilha_id,
            "etapa_avancada",
            {"de": etapa_atual["nome"], "para": proxima_etapa["nome"]},
            user_id
        )
        
        return {
            "success": True,
            "message": f"Avançado para: {proxima_etapa['nome']}",
            "etapa_atual": etapa_atual_num + 1,
            "proxima_etapa": {
                "nome": proxima_etapa["nome"],
                "documento_id": doc_id
            },
            "progresso": progresso
        }
    else:
        # Trilha concluída
        await db.trilhas_evidencias.update_one(
            {"id": trilha_id},
            {
                "$set": {
                    "status": "completed",
                    "etapas_concluidas": len(etapas),
                    "progresso_percentual": 100,
                    "completed_at": now.isoformat(),
                    "updated_at": now.isoformat()
                }
            }
        )
        
        await log_audit(
            company_id,
            trilha_id,
            "trilha_concluida",
            {"total_etapas": len(etapas)},
            user_id
        )
        
        return {
            "success": True,
            "message": "Trilha concluída com sucesso!",
            "status": "completed",
            "progresso": 100
        }


@router.put("/{company_id}/{trilha_id}/etapa/{etapa_id}")
async def atualizar_etapa(
    company_id: str,
    trilha_id: str,
    etapa_id: str,
    update: EtapaUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Atualiza uma etapa específica"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    now = datetime.now(timezone.utc)
    update_data = {}
    
    if update.status:
        update_data["etapas.$.status"] = update.status.value
        if update.status == EtapaStatus.COMPLETED:
            update_data["etapas.$.concluida_em"] = now.isoformat()
    
    if update.observacoes:
        update_data["etapas.$.observacoes"] = update.observacoes
    
    if update.documento_id:
        update_data["etapas.$.documento_id"] = update.documento_id
    
    if not update_data:
        raise HTTPException(status_code=400, detail="Nenhum campo para atualizar")
    
    result = await db.trilhas_evidencias.update_one(
        {"id": trilha_id, "company_id": company_id, "etapas.id": etapa_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Trilha ou etapa não encontrada")
    
    return {"success": True, "message": "Etapa atualizada"}


@router.put("/{company_id}/{trilha_id}")
async def atualizar_trilha(
    company_id: str,
    trilha_id: str,
    update: TrilhaUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Atualiza status ou observações da trilha"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    now = datetime.now(timezone.utc)
    update_data = {"updated_at": now.isoformat()}
    
    if update.status:
        update_data["status"] = update.status.value
        if update.status == TrilhaStatus.COMPLETED:
            update_data["completed_at"] = now.isoformat()
    
    if update.observacoes:
        update_data["observacoes"] = update.observacoes
    
    result = await db.trilhas_evidencias.update_one(
        {"id": trilha_id, "company_id": company_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Trilha não encontrada")
    
    await log_audit(
        company_id,
        trilha_id,
        "trilha_atualizada",
        update_data,
        user.get("id") or user.get("_id")
    )
    
    return {"success": True, "message": "Trilha atualizada"}


@router.delete("/{company_id}/{trilha_id}")
async def cancelar_trilha(
    company_id: str,
    trilha_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Cancela uma trilha (não deleta, apenas muda status)"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    now = datetime.now(timezone.utc)
    
    result = await db.trilhas_evidencias.update_one(
        {"id": trilha_id, "company_id": company_id},
        {"$set": {
            "status": "cancelled",
            "cancelled_at": now.isoformat(),
            "cancelled_by": user.get("id") or user.get("_id"),
            "updated_at": now.isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Trilha não encontrada")
    
    await log_audit(
        company_id,
        trilha_id,
        "trilha_cancelada",
        {},
        user.get("id") or user.get("_id")
    )
    
    return {"success": True, "message": "Trilha cancelada"}


@router.get("/{company_id}/{trilha_id}/timeline")
async def obter_timeline(
    company_id: str,
    trilha_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Retorna linha do tempo completa da trilha"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    trilha = await db.trilhas_evidencias.find_one(
        {"id": trilha_id, "company_id": company_id},
        {"_id": 0}
    )
    
    if not trilha:
        raise HTTPException(status_code=404, detail="Trilha não encontrada")
    
    # Buscar todos os logs de auditoria
    logs = await db.audit_logs_trilhas.find(
        {"trilha_id": trilha_id},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(200)
    
    # Construir timeline
    timeline = []
    
    # Adicionar criação da trilha
    timeline.append({
        "tipo": "inicio",
        "data": trilha.get("created_at"),
        "titulo": "Trilha Iniciada",
        "descricao": f"Trilha '{trilha.get('nome')}' criada",
        "icone": "play"
    })
    
    # Adicionar etapas
    for etapa in trilha.get("etapas", []):
        if etapa.get("iniciada_em"):
            timeline.append({
                "tipo": "etapa_iniciada",
                "data": etapa.get("iniciada_em"),
                "titulo": f"Etapa Iniciada: {etapa.get('nome')}",
                "descricao": etapa.get("descricao"),
                "icone": "file",
                "status": etapa.get("status")
            })
        
        if etapa.get("concluida_em"):
            timeline.append({
                "tipo": "etapa_concluida",
                "data": etapa.get("concluida_em"),
                "titulo": f"Etapa Concluída: {etapa.get('nome')}",
                "descricao": "Etapa finalizada com sucesso",
                "icone": "check",
                "status": "completed"
            })
    
    # Adicionar conclusão se houver
    if trilha.get("completed_at"):
        timeline.append({
            "tipo": "conclusao",
            "data": trilha.get("completed_at"),
            "titulo": "Trilha Concluída",
            "descricao": "Todas as etapas foram finalizadas",
            "icone": "flag"
        })
    
    # Ordenar por data
    timeline.sort(key=lambda x: x.get("data", ""))
    
    return {
        "trilha_id": trilha_id,
        "nome": trilha.get("nome"),
        "status": trilha.get("status"),
        "progresso": trilha.get("progresso_percentual", 0),
        "timeline": timeline
    }


# ============ PDF GENERATION ============

from fastapi.responses import StreamingResponse
import io

# CSS profissional para os documentos PDF
PDF_CSS = """
@page {
    size: A4;
    margin: 2cm;
}

body {
    font-family: 'Helvetica', 'Arial', sans-serif;
    font-size: 11pt;
    line-height: 1.5;
    color: #333;
}

.documento-nr1 {
    max-width: 100%;
}

.doc-header {
    text-align: center;
    border-bottom: 2px solid #0d9488;
    padding-bottom: 20px;
    margin-bottom: 30px;
}

.doc-header h1 {
    color: #0d9488;
    font-size: 20pt;
    margin: 0;
    font-weight: bold;
}

.doc-header h2 {
    color: #666;
    font-size: 14pt;
    margin: 8px 0;
    font-weight: normal;
}

.doc-header .empresa {
    font-size: 12pt;
    color: #999;
    margin-top: 10px;
}

.doc-body {
    margin-bottom: 30px;
}

.doc-body h3 {
    color: #0d9488;
    font-size: 13pt;
    border-bottom: 1px solid #ddd;
    padding-bottom: 5px;
    margin-top: 25px;
    margin-bottom: 15px;
}

.doc-body p {
    text-align: justify;
    margin: 10px 0;
}

.doc-body ul, .doc-body ol {
    margin: 10px 0;
    padding-left: 30px;
}

.doc-body li {
    margin: 5px 0;
}

.info-table {
    width: 100%;
    border-collapse: collapse;
    margin: 15px 0;
}

.info-table td {
    padding: 8px 10px;
    border-bottom: 1px solid #eee;
}

.info-table td:first-child {
    width: 40%;
    color: #666;
}

.action-table {
    width: 100%;
    border-collapse: collapse;
    margin: 15px 0;
}

.action-table th, .action-table td {
    padding: 10px;
    border: 1px solid #ddd;
    text-align: left;
}

.action-table th {
    background: #f5f5f5;
    font-weight: bold;
    color: #333;
}

.doc-footer {
    margin-top: 40px;
    padding-top: 20px;
    border-top: 1px solid #ddd;
}

.doc-footer .timestamp {
    font-size: 9pt;
    color: #999;
    text-align: center;
    margin-bottom: 30px;
}

.assinatura-area {
    margin-top: 50px;
}

.assinatura-area p {
    margin: 30px 0;
    padding-top: 10px;
    border-top: 1px solid #333;
    max-width: 300px;
}

.dossie .doc-body ol {
    background: #f9f9f9;
    padding: 20px 40px;
    border-radius: 5px;
}

/* Signatures section */
.signatures-section {
    margin-top: 30px;
    page-break-inside: avoid;
}

.signature-item {
    display: inline-block;
    width: 45%;
    margin: 10px 2%;
    text-align: center;
    vertical-align: top;
}

.signature-item img {
    max-width: 150px;
    max-height: 60px;
    margin-bottom: 5px;
}

.signature-item .signer-name {
    font-weight: bold;
    font-size: 10pt;
}

.signature-item .signed-at {
    font-size: 8pt;
    color: #666;
}

/* Header logo placeholder */
.header-logo {
    text-align: right;
    margin-bottom: 20px;
}

.header-logo img {
    max-height: 50px;
}

/* Status badge */
.status-badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 3px;
    font-size: 9pt;
    font-weight: bold;
}

.status-badge.signed {
    background: #dcfce7;
    color: #166534;
}

.status-badge.pending {
    background: #fef3c7;
    color: #92400e;
}
"""


@router.get("/{company_id}/{trilha_id}/documento/{documento_id}/pdf")
async def gerar_pdf_documento(
    company_id: str,
    trilha_id: str,
    documento_id: str,
    include_signatures: bool = True,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Gera PDF de um documento da trilha"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Buscar documento
    doc = await db.evidencias_documentos.find_one(
        {"id": documento_id, "trilha_id": trilha_id},
        {"_id": 0}
    )
    
    if not doc:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    # Buscar assinaturas se solicitado
    signatures_html = ""
    if include_signatures:
        signatures = await db.assinaturas_digitais.find(
            {"document_id": documento_id, "status": "signed"},
            {"_id": 0}
        ).to_list(50)
        
        if signatures:
            signatures_html = """
            <div class="signatures-section">
                <h3>Assinaturas Digitais</h3>
                <div style="display: flex; flex-wrap: wrap; justify-content: space-around;">
            """
            for sig in signatures:
                sig_img = ""
                if sig.get("signature_image_path"):
                    # Se for base64
                    if sig["signature_image_path"].startswith("data:image"):
                        sig_img = f'<img src="{sig["signature_image_path"]}" alt="Assinatura" />'
                
                signed_at = sig.get("signed_at", "")
                if signed_at:
                    try:
                        dt = datetime.fromisoformat(signed_at.replace("Z", "+00:00"))
                        signed_at = dt.strftime("%d/%m/%Y às %H:%M")
                    except:
                        pass
                
                signatures_html += f"""
                <div class="signature-item">
                    {sig_img}
                    <div class="signer-name">{sig.get('signer_name', 'Assinante')}</div>
                    <div class="signed-at">Assinado em: {signed_at}</div>
                    <div class="status-badge signed">ASSINADO</div>
                </div>
                """
            
            signatures_html += "</div></div>"
    
    # Construir HTML completo
    content = doc.get("content", "<p>Conteúdo não disponível</p>")
    
    html_content = f"""
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
        <meta charset="UTF-8">
        <title>{doc.get('title', 'Documento NR-1')}</title>
        <style>{PDF_CSS}</style>
    </head>
    <body>
        {content}
        {signatures_html}
    </body>
    </html>
    """
    
    try:
        from weasyprint import HTML, CSS
        
        # Gerar PDF
        pdf_buffer = io.BytesIO()
        HTML(string=html_content).write_pdf(pdf_buffer)
        pdf_buffer.seek(0)
        
        # Nome do arquivo
        safe_title = doc.get('title', 'documento').replace(' ', '_').replace('/', '-')[:50]
        filename = f"{safe_title}_{documento_id[:8]}.pdf"
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"'
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar PDF: {str(e)}")


@router.get("/{company_id}/{trilha_id}/dossie/pdf")
async def gerar_dossie_pdf(
    company_id: str,
    trilha_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Gera PDF do dossiê completo com todos os documentos da trilha"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Buscar trilha
    trilha = await db.trilhas_evidencias.find_one(
        {"id": trilha_id, "company_id": company_id},
        {"_id": 0}
    )
    
    if not trilha:
        raise HTTPException(status_code=404, detail="Trilha não encontrada")
    
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": company_id}, {"_id": 0})
    empresa_nome = empresa.get("name", "Empresa") if empresa else "Empresa"
    
    # Buscar todos os documentos da trilha
    documentos = await db.evidencias_documentos.find(
        {"trilha_id": trilha_id},
        {"_id": 0}
    ).sort("created_at", 1).to_list(100)
    
    now = datetime.now(timezone.utc)
    data_formatada = now.strftime("%d/%m/%Y")
    
    # Construir capa do dossiê
    capa_html = f"""
    <div class="documento-nr1 dossie">
        <header class="doc-header" style="margin-top: 100px; margin-bottom: 100px;">
            <h1 style="font-size: 28pt;">DOSSIÊ DE EVIDÊNCIAS</h1>
            <h2 style="font-size: 18pt;">Gestão de Riscos Psicossociais - NR-1</h2>
            <p class="empresa" style="font-size: 16pt; margin-top: 30px;">{empresa_nome}</p>
            <p style="margin-top: 50px; font-size: 12pt; color: #666;">
                Trilha: {trilha.get('nome')}<br/>
                Gerado em: {data_formatada}
            </p>
        </header>
    </div>
    <div style="page-break-after: always;"></div>
    """
    
    # Sumário
    sumario_html = """
    <div class="documento-nr1">
        <h2 style="text-align: center; color: #0d9488;">SUMÁRIO</h2>
        <ol style="font-size: 12pt; line-height: 2;">
    """
    
    for i, doc in enumerate(documentos, 1):
        sumario_html += f"<li>{doc.get('title', 'Documento')}</li>"
    
    sumario_html += """
        </ol>
    </div>
    <div style="page-break-after: always;"></div>
    """
    
    # Conteúdo de cada documento
    docs_html = ""
    for i, doc in enumerate(documentos, 1):
        # Buscar assinaturas
        signatures = await db.assinaturas_digitais.find(
            {"document_id": doc.get("id"), "status": "signed"},
            {"_id": 0}
        ).to_list(50)
        
        signatures_html = ""
        if signatures:
            signatures_html = """
            <div class="signatures-section">
                <h3>Assinaturas</h3>
                <div style="display: flex; flex-wrap: wrap; justify-content: space-around;">
            """
            for sig in signatures:
                sig_img = ""
                if sig.get("signature_image_path") and sig["signature_image_path"].startswith("data:image"):
                    sig_img = f'<img src="{sig["signature_image_path"]}" alt="Assinatura" />'
                
                signed_at = sig.get("signed_at", "")
                if signed_at:
                    try:
                        dt = datetime.fromisoformat(signed_at.replace("Z", "+00:00"))
                        signed_at = dt.strftime("%d/%m/%Y às %H:%M")
                    except:
                        pass
                
                signatures_html += f"""
                <div class="signature-item">
                    {sig_img}
                    <div class="signer-name">{sig.get('signer_name', 'Assinante')}</div>
                    <div class="signed-at">{signed_at}</div>
                </div>
                """
            signatures_html += "</div></div>"
        
        content = doc.get("content", "<p>Conteúdo não disponível</p>")
        
        docs_html += f"""
        <div style="margin-bottom: 20px;">
            <p style="font-size: 10pt; color: #999;">Documento {i} de {len(documentos)}</p>
        </div>
        {content}
        {signatures_html}
        <div style="page-break-after: always;"></div>
        """
    
    # HTML completo
    html_content = f"""
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
        <meta charset="UTF-8">
        <title>Dossiê NR-1 - {empresa_nome}</title>
        <style>{PDF_CSS}</style>
    </head>
    <body>
        {capa_html}
        {sumario_html}
        {docs_html}
    </body>
    </html>
    """
    
    try:
        from weasyprint import HTML
        
        pdf_buffer = io.BytesIO()
        HTML(string=html_content).write_pdf(pdf_buffer)
        pdf_buffer.seek(0)
        
        safe_name = empresa_nome.replace(' ', '_')[:30]
        filename = f"Dossie_NR1_{safe_name}_{trilha_id[:8]}.pdf"
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"'
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar PDF: {str(e)}")

