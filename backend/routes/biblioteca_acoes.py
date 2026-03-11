"""
Biblioteca de Ações NR-1 - Ações pré-definidas vinculadas a riscos psicossociais
"""

from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timezone
import uuid
import os
import shutil
from pathlib import Path

router = APIRouter(prefix="/api/nr1", tags=["biblioteca-acoes"])

# ============================================================
# CONFIGURAÇÃO DE FASES - AÇÕES ATIVAS
# ============================================================
# Fase 1: 16 ações ativas (6 originais + 10 novas do Bloco 6)
# As demais ações existem no sistema mas ficam INATIVAS/OCULTAS
# Quando liberar Fase 2, adicionar mais IDs a esta lista
# ============================================================
ACOES_ATIVAS_FASE_1 = [
    # 6 ações originais
    "acao_001",  # Revisão da Distribuição de Tarefas
    "acao_002",  # Contratação de Reforço Temporário
    "acao_003",  # Implementação de Pausas Programadas
    "acao_004",  # Treinamento sobre Assédio Moral
    "acao_005",  # Criação de Canal de Denúncias
    "acao_006",  # Reuniões de Feedback Individual
    # 10 novas ações - Bloco 6
    "acao_031",  # Treinamento de Liderança Humanizada e Feedback
    "acao_032",  # Triagem Psicológica Voluntária + Acompanhamento
    "acao_033",  # Campanha Interna de Prevenção ao Assédio e Respeito
    "acao_034",  # Revisão de Carga, Metas e Prioridades por Setor
    "acao_035",  # Espaço de Descompressão + Pausas Programadas
    "acao_036",  # Protocolo de Acolhimento Pós-Incidente
    "acao_037",  # Treinamento de Comunicação Não Violenta (CNV)
    "acao_038",  # Educação em Sono, Rotina e Hábitos Saudáveis
    "acao_039",  # Política de Desconexão
    "acao_040",  # Comitê Mensal de Indicadores Psicossociais
]

# FASE 2: 30 ações ativas (16 da fase 1 + 14 extras)
ACOES_ATIVAS_FASE_2 = ACOES_ATIVAS_FASE_1 + [
    "acao_007",  # Programa de Reconhecimento
    "acao_008",  # Workshop de Gestão do Estresse
    "acao_009",  # Flexibilização de Horários
    "acao_010",  # Pesquisa de Clima Organizacional
    "acao_011",  # Mentoria entre Pares
    "acao_012",  # Ginástica Laboral
    "acao_013",  # Programa de Qualidade de Vida
    "acao_014",  # Canal de Sugestões Anônimas
    "acao_015",  # Treinamento em Inteligência Emocional
    "acao_016",  # Mediação de Conflitos
    "acao_017",  # Programa de Desenvolvimento de Carreira
    "acao_018",  # Espaços de Convivência
    "acao_019",  # Apoio Psicológico Profissional
    "acao_020",  # Revisão de Processos de Trabalho
]

# CATÁLOGO (30 ações) - Alias para compatibilidade
ACOES_CATALOGO_30 = ACOES_ATIVAS_FASE_2

# Fase atual do sistema (controla quais ações são ativas)
# FASE 1 = 16 ações | FASE 2 = 30 ações
FASE_ATUAL = 2

def get_acoes_ativas_atual():
    """Retorna a lista de IDs das ações ativas na fase atual"""
    if FASE_ATUAL == 1:
        return ACOES_ATIVAS_FASE_1
    return ACOES_ATIVAS_FASE_2

def get_acoes_ativas():
    """Retorna apenas as ações ativas na fase atual"""
    acoes_ids = get_acoes_ativas_atual()
    return [a for a in BIBLIOTECA_ACOES if a["id"] in acoes_ids]

def get_acoes_catalogo():
    """Retorna as ações do catálogo (30) para impacto comercial"""
    return [a for a in BIBLIOTECA_ACOES if a["id"] in ACOES_CATALOGO_30]

def is_acao_ativa(acao_id: str) -> bool:
    """Verifica se uma ação está ativa na fase atual"""
    return acao_id in get_acoes_ativas_atual()
# ============================================================

# Diretório para salvar evidências
EVIDENCE_UPLOAD_DIR = Path("/app/backend/static/evidencias")
EVIDENCE_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Variável global para injeção de dependência
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep

# Biblioteca de Ações Pré-definidas
# Cada ação está vinculada a categorias de risco NR-1
BIBLIOTECA_ACOES = [
    # ============ SOBRECARGA DE TRABALHO ============
    {
        "id": "acao_001",
        "categoria_risco": "sobrecarga_trabalho",
        "titulo": "Revisão da Distribuição de Tarefas",
        "descricao": "Realizar levantamento das tarefas de cada colaborador e redistribuir de forma equilibrada, considerando competências e capacidade.",
        "como_implementar": "1. Listar todas as tarefas do setor\n2. Mapear quem executa cada tarefa\n3. Identificar sobrecarga\n4. Redistribuir considerando habilidades\n5. Comunicar mudanças à equipe",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Planilha de redistribuição", "Ata de reunião com equipe", "Assinaturas dos colaboradores"],
        "prioridade": "alta"
    },
    {
        "id": "acao_002",
        "categoria_risco": "sobrecarga_trabalho",
        "titulo": "Contratação de Reforço Temporário",
        "descricao": "Avaliar necessidade de contratação temporária ou redistribuição de pessoal de outros setores para períodos de pico.",
        "como_implementar": "1. Identificar períodos de pico\n2. Calcular necessidade de pessoal\n3. Solicitar autorização ao RH\n4. Realizar contratação/remanejamento",
        "prazo_sugerido_dias": 45,
        "evidencias_necessarias": ["Justificativa de contratação", "Aprovação do RH", "Contrato ou termo de remanejamento"],
        "prioridade": "media"
    },
    {
        "id": "acao_003",
        "categoria_risco": "sobrecarga_trabalho",
        "titulo": "Implementação de Pausas Programadas",
        "descricao": "Estabelecer intervalos regulares durante a jornada para descanso físico e mental.",
        "como_implementar": "1. Definir intervalos (ex: 10min a cada 2h)\n2. Comunicar política à equipe\n3. Criar espaço de descanso\n4. Monitorar adesão",
        "prazo_sugerido_dias": 15,
        "evidencias_necessarias": ["Comunicado da política", "Registro de pausas", "Assinaturas de ciência"],
        "prioridade": "alta"
    },
    
    # ============ ASSÉDIO MORAL ============
    {
        "id": "acao_004",
        "categoria_risco": "assedio_moral",
        "titulo": "Treinamento sobre Assédio Moral",
        "descricao": "Realizar treinamento obrigatório para todos os colaboradores sobre o que caracteriza assédio moral e como denunciar.",
        "como_implementar": "1. Contratar palestrante ou preparar material\n2. Agendar treinamento\n3. Garantir participação de todos\n4. Aplicar avaliação de compreensão",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Lista de presença assinada", "Material do treinamento", "Avaliação aplicada", "Certificados"],
        "prioridade": "alta"
    },
    {
        "id": "acao_005",
        "categoria_risco": "assedio_moral",
        "titulo": "Criação de Canal de Denúncias",
        "descricao": "Implementar canal confidencial para recebimento de denúncias de assédio moral.",
        "como_implementar": "1. Definir formato (email, formulário, caixa física)\n2. Garantir confidencialidade\n3. Definir fluxo de apuração\n4. Comunicar a todos",
        "prazo_sugerido_dias": 20,
        "evidencias_necessarias": ["Procedimento documentado", "Comunicado aos colaboradores", "Termo de confidencialidade"],
        "prioridade": "alta"
    },
    {
        "id": "acao_006",
        "categoria_risco": "assedio_moral",
        "titulo": "Reuniões de Feedback Individual",
        "descricao": "Implementar reuniões periódicas entre gestor e colaborador para feedback construtivo.",
        "como_implementar": "1. Definir periodicidade (quinzenal/mensal)\n2. Criar roteiro de feedback\n3. Treinar gestores\n4. Registrar reuniões",
        "prazo_sugerido_dias": 15,
        "evidencias_necessarias": ["Cronograma de reuniões", "Roteiro utilizado", "Registros das reuniões"],
        "prioridade": "media"
    },
    
    # ============ FALTA DE RECONHECIMENTO ============
    {
        "id": "acao_007",
        "categoria_risco": "falta_reconhecimento",
        "titulo": "Programa de Reconhecimento",
        "descricao": "Criar programa formal de reconhecimento de bom desempenho e contribuições.",
        "como_implementar": "1. Definir critérios de reconhecimento\n2. Estabelecer formas de premiação\n3. Criar comitê avaliador\n4. Comunicar programa",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Regulamento do programa", "Comunicado aos colaboradores", "Registro de premiações"],
        "prioridade": "media"
    },
    {
        "id": "acao_008",
        "categoria_risco": "falta_reconhecimento",
        "titulo": "Plano de Carreira Transparente",
        "descricao": "Divulgar critérios claros para promoção e crescimento na empresa.",
        "como_implementar": "1. Documentar critérios de promoção\n2. Criar trilhas de carreira\n3. Apresentar em reunião geral\n4. Disponibilizar material",
        "prazo_sugerido_dias": 45,
        "evidencias_necessarias": ["Documento de plano de carreira", "Ata de apresentação", "Assinaturas de ciência"],
        "prioridade": "media"
    },
    
    # ============ CONFLITOS INTERPESSOAIS ============
    {
        "id": "acao_009",
        "categoria_risco": "conflitos_interpessoais",
        "titulo": "Dinâmicas de Integração",
        "descricao": "Realizar atividades de integração para melhorar relacionamento entre colegas.",
        "como_implementar": "1. Planejar atividades (coffee break, confraternização)\n2. Agendar datas\n3. Garantir participação\n4. Avaliar feedback",
        "prazo_sugerido_dias": 15,
        "evidencias_necessarias": ["Cronograma de atividades", "Fotos/registros", "Pesquisa de satisfação"],
        "prioridade": "baixa"
    },
    {
        "id": "acao_010",
        "categoria_risco": "conflitos_interpessoais",
        "titulo": "Mediação de Conflitos",
        "descricao": "Realizar mediação profissional para resolver conflitos existentes.",
        "como_implementar": "1. Identificar conflitos\n2. Contratar mediador ou treinar RH\n3. Realizar sessões de mediação\n4. Acompanhar evolução",
        "prazo_sugerido_dias": 20,
        "evidencias_necessarias": ["Registro de mediações realizadas", "Termo de compromisso das partes"],
        "prioridade": "alta"
    },
    
    # ============ FALTA DE AUTONOMIA ============
    {
        "id": "acao_011",
        "categoria_risco": "falta_autonomia",
        "titulo": "Delegação de Responsabilidades",
        "descricao": "Revisar processos para dar mais autonomia aos colaboradores em suas funções.",
        "como_implementar": "1. Mapear decisões centralizadas\n2. Identificar o que pode ser delegado\n3. Treinar colaboradores\n4. Implementar gradualmente",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Matriz de delegação", "Treinamentos realizados", "Assinaturas"],
        "prioridade": "media"
    },
    {
        "id": "acao_012",
        "categoria_risco": "falta_autonomia",
        "titulo": "Comitê Participativo",
        "descricao": "Criar comitê com representantes de cada área para participar de decisões.",
        "como_implementar": "1. Definir composição do comitê\n2. Estabelecer periodicidade\n3. Definir escopo de atuação\n4. Registrar decisões",
        "prazo_sugerido_dias": 20,
        "evidencias_necessarias": ["Ata de criação do comitê", "Atas de reuniões", "Lista de membros"],
        "prioridade": "media"
    },
    
    # ============ COMUNICAÇÃO DEFICIENTE ============
    {
        "id": "acao_013",
        "categoria_risco": "comunicacao_deficiente",
        "titulo": "Reuniões de Alinhamento Semanal",
        "descricao": "Implementar reuniões semanais de alinhamento entre equipe e gestão.",
        "como_implementar": "1. Definir dia/horário fixo\n2. Criar pauta padrão\n3. Garantir participação de todos\n4. Registrar decisões",
        "prazo_sugerido_dias": 7,
        "evidencias_necessarias": ["Cronograma de reuniões", "Atas semanais", "Lista de presença"],
        "prioridade": "alta"
    },
    {
        "id": "acao_014",
        "categoria_risco": "comunicacao_deficiente",
        "titulo": "Mural de Comunicação",
        "descricao": "Criar mural físico ou digital para comunicados importantes.",
        "como_implementar": "1. Definir local/plataforma\n2. Estabelecer responsável\n3. Definir frequência de atualização\n4. Comunicar existência",
        "prazo_sugerido_dias": 10,
        "evidencias_necessarias": ["Foto do mural", "Registro de atualizações"],
        "prioridade": "baixa"
    },
    
    # ============ INSEGURANÇA NO EMPREGO ============
    {
        "id": "acao_015",
        "categoria_risco": "inseguranca_emprego",
        "titulo": "Comunicação Transparente sobre Situação da Empresa",
        "descricao": "Realizar reunião para esclarecer situação financeira e planos da empresa.",
        "como_implementar": "1. Preparar apresentação\n2. Agendar reunião geral\n3. Abrir espaço para perguntas\n4. Documentar compromissos",
        "prazo_sugerido_dias": 15,
        "evidencias_necessarias": ["Apresentação realizada", "Ata da reunião", "Lista de presença"],
        "prioridade": "alta"
    },
    {
        "id": "acao_016",
        "categoria_risco": "inseguranca_emprego",
        "titulo": "Programa de Capacitação",
        "descricao": "Oferecer treinamentos para desenvolvimento profissional dos colaboradores.",
        "como_implementar": "1. Identificar necessidades de capacitação\n2. Planejar treinamentos\n3. Executar programa\n4. Avaliar resultados",
        "prazo_sugerido_dias": 60,
        "evidencias_necessarias": ["Plano de capacitação", "Certificados", "Avaliações"],
        "prioridade": "media"
    },
    
    # ============ CONDIÇÕES FÍSICAS INADEQUADAS ============
    {
        "id": "acao_017",
        "categoria_risco": "condicoes_fisicas",
        "titulo": "Avaliação Ergonômica",
        "descricao": "Realizar avaliação ergonômica dos postos de trabalho e implementar melhorias.",
        "como_implementar": "1. Contratar profissional de ergonomia\n2. Avaliar todos os postos\n3. Elaborar relatório\n4. Implementar ajustes",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Laudo ergonômico", "Fotos antes/depois", "Notas fiscais de equipamentos"],
        "prioridade": "alta"
    },
    {
        "id": "acao_018",
        "categoria_risco": "condicoes_fisicas",
        "titulo": "Melhoria do Ambiente de Trabalho",
        "descricao": "Realizar melhorias no ambiente físico (iluminação, ventilação, ruído).",
        "como_implementar": "1. Identificar problemas\n2. Orçar melhorias\n3. Executar obras/ajustes\n4. Validar com colaboradores",
        "prazo_sugerido_dias": 45,
        "evidencias_necessarias": ["Relatório de melhorias", "Fotos", "Notas fiscais"],
        "prioridade": "media"
    },
    
    # ============ JORNADA EXCESSIVA ============
    {
        "id": "acao_019",
        "categoria_risco": "jornada_excessiva",
        "titulo": "Controle de Horas Extras",
        "descricao": "Implementar política de controle e limitação de horas extras.",
        "como_implementar": "1. Definir limite de horas extras\n2. Criar processo de aprovação\n3. Comunicar política\n4. Monitorar cumprimento",
        "prazo_sugerido_dias": 15,
        "evidencias_necessarias": ["Política documentada", "Comunicado", "Relatório de horas extras"],
        "prioridade": "alta"
    },
    {
        "id": "acao_020",
        "categoria_risco": "jornada_excessiva",
        "titulo": "Banco de Horas",
        "descricao": "Implementar sistema de banco de horas para compensação.",
        "como_implementar": "1. Negociar com sindicato se necessário\n2. Criar regulamento\n3. Implementar sistema de controle\n4. Treinar gestores",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Acordo de banco de horas", "Comunicado", "Registros do sistema"],
        "prioridade": "media"
    },
    
    # ============ PRESSÃO POR METAS ============
    {
        "id": "acao_021",
        "categoria_risco": "pressao_metas",
        "titulo": "Revisão de Metas",
        "descricao": "Revisar metas estabelecidas para garantir que sejam alcançáveis.",
        "como_implementar": "1. Analisar metas atuais\n2. Comparar com capacidade real\n3. Ajustar metas\n4. Comunicar mudanças",
        "prazo_sugerido_dias": 20,
        "evidencias_necessarias": ["Análise de metas", "Novas metas definidas", "Comunicado"],
        "prioridade": "alta"
    },
    {
        "id": "acao_022",
        "categoria_risco": "pressao_metas",
        "titulo": "Treinamento de Gestão de Tempo",
        "descricao": "Oferecer treinamento sobre técnicas de gestão de tempo e produtividade.",
        "como_implementar": "1. Contratar instrutor ou curso\n2. Agendar treinamento\n3. Garantir participação\n4. Avaliar aplicação",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Lista de presença", "Material do treinamento", "Certificados"],
        "prioridade": "media"
    },
    
    # ============ APOIO PSICOLÓGICO ============
    {
        "id": "acao_023",
        "categoria_risco": "saude_mental",
        "titulo": "Parceria com Psicólogo",
        "descricao": "Estabelecer parceria com profissional de psicologia para atendimento aos colaboradores.",
        "como_implementar": "1. Identificar profissional/clínica\n2. Negociar condições\n3. Comunicar disponibilidade\n4. Facilitar acesso",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Contrato de parceria", "Comunicado aos colaboradores"],
        "prioridade": "alta"
    },
    {
        "id": "acao_024",
        "categoria_risco": "saude_mental",
        "titulo": "Programa de Qualidade de Vida",
        "descricao": "Implementar programa de qualidade de vida com atividades de bem-estar.",
        "como_implementar": "1. Definir atividades (ginástica laboral, meditação)\n2. Estabelecer cronograma\n3. Comunicar programa\n4. Avaliar adesão",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Programa documentado", "Cronograma", "Fotos das atividades"],
        "prioridade": "media"
    },
    
    # ============ LIDERANÇA ============
    {
        "id": "acao_025",
        "categoria_risco": "lideranca_inadequada",
        "titulo": "Treinamento de Liderança",
        "descricao": "Capacitar gestores em técnicas de liderança humanizada.",
        "como_implementar": "1. Identificar necessidades\n2. Selecionar treinamento\n3. Garantir participação\n4. Avaliar aplicação",
        "prazo_sugerido_dias": 45,
        "evidencias_necessarias": ["Lista de presença", "Certificados", "Avaliação 360"],
        "prioridade": "alta"
    },
    {
        "id": "acao_026",
        "categoria_risco": "lideranca_inadequada",
        "titulo": "Avaliação de Clima por Gestor",
        "descricao": "Realizar avaliação de clima específica para cada gestor.",
        "como_implementar": "1. Criar questionário anônimo\n2. Aplicar por equipe\n3. Analisar resultados\n4. Dar feedback aos gestores",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Questionário aplicado", "Relatório de resultados", "Plano de ação individual"],
        "prioridade": "media"
    },
    
    # ============ MAIS AÇÕES GENÉRICAS ============
    {
        "id": "acao_027",
        "categoria_risco": "geral",
        "titulo": "Pesquisa de Clima Organizacional",
        "descricao": "Realizar pesquisa de clima para identificar outros pontos de melhoria.",
        "como_implementar": "1. Elaborar questionário\n2. Garantir anonimato\n3. Aplicar pesquisa\n4. Analisar e divulgar resultados",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Questionário", "Relatório de resultados", "Plano de ação"],
        "prioridade": "media"
    },
    {
        "id": "acao_028",
        "categoria_risco": "geral",
        "titulo": "Criação da CIPA ou Comissão de Saúde Mental",
        "descricao": "Criar ou ativar comissão para acompanhar questões de saúde mental.",
        "como_implementar": "1. Definir membros\n2. Estabelecer atribuições\n3. Criar cronograma de reuniões\n4. Documentar atuação",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Ata de criação", "Lista de membros", "Atas de reuniões"],
        "prioridade": "media"
    },
    {
        "id": "acao_029",
        "categoria_risco": "geral",
        "titulo": "Revisão de Processos de Trabalho",
        "descricao": "Mapear e otimizar processos para reduzir retrabalho e estresse.",
        "como_implementar": "1. Mapear processos atuais\n2. Identificar gargalos\n3. Propor melhorias\n4. Implementar mudanças",
        "prazo_sugerido_dias": 45,
        "evidencias_necessarias": ["Mapeamento de processos", "Proposta de melhorias", "Processos revisados"],
        "prioridade": "media"
    },
    {
        "id": "acao_030",
        "categoria_risco": "geral",
        "titulo": "Política de Trabalho Flexível",
        "descricao": "Avaliar possibilidade de implementar horário flexível ou home office.",
        "como_implementar": "1. Analisar viabilidade\n2. Definir regras\n3. Criar política\n4. Implementar piloto",
        "prazo_sugerido_dias": 45,
        "evidencias_necessarias": ["Política documentada", "Comunicado", "Termo de adesão"],
        "prioridade": "baixa"
    },
    
    # ============ NOVAS AÇÕES - FASE 1 BLOCO 6 (31-40) ============
    {
        "id": "acao_031",
        "categoria_risco": "lideranca",
        "titulo": "Treinamento de Liderança Humanizada e Feedback",
        "descricao": "Capacitar gestores em técnicas de liderança humanizada, escuta ativa e feedback construtivo para criar ambiente de trabalho mais acolhedor.",
        "como_implementar": "1. Identificar necessidades de desenvolvimento dos líderes\n2. Contratar facilitador especializado\n3. Realizar workshop presencial ou online\n4. Aplicar avaliação de reação e aprendizagem\n5. Acompanhar aplicação prática",
        "prazo_sugerido_dias": 45,
        "evidencias_necessarias": ["Lista de presença assinada", "Material do treinamento", "Avaliação de reação", "Plano de desenvolvimento individual"],
        "prioridade": "alta"
    },
    {
        "id": "acao_032",
        "categoria_risco": "saude_mental",
        "titulo": "Triagem Psicológica Voluntária + Acompanhamento",
        "descricao": "Oferecer triagem psicológica voluntária aos colaboradores com encaminhamento para acompanhamento quando indicado.",
        "como_implementar": "1. Contratar psicólogo ou parceria com clínica\n2. Comunicar programa de forma não estigmatizante\n3. Disponibilizar horários para triagem\n4. Garantir sigilo absoluto\n5. Encaminhar casos quando necessário",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Contrato com profissional/clínica", "Comunicado do programa", "Termo de confidencialidade", "Relatório estatístico anônimo"],
        "prioridade": "alta"
    },
    {
        "id": "acao_033",
        "categoria_risco": "comunicacao",
        "titulo": "Campanha Interna de Prevenção ao Assédio e Respeito",
        "descricao": "Realizar campanha de conscientização sobre respeito no ambiente de trabalho e prevenção a todas as formas de assédio.",
        "como_implementar": "1. Criar materiais visuais (cartazes, banners)\n2. Produzir conteúdo para comunicação interna\n3. Realizar palestras ou workshops\n4. Divulgar canais de denúncia\n5. Manter campanha ativa periodicamente",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Materiais da campanha", "Fotos da divulgação", "Lista de presença em eventos", "Pesquisa de recall"],
        "prioridade": "alta"
    },
    {
        "id": "acao_034",
        "categoria_risco": "organizacao_trabalho",
        "titulo": "Revisão de Carga, Metas e Prioridades por Setor",
        "descricao": "Analisar e ajustar a carga de trabalho, metas e prioridades de cada setor para garantir equilíbrio e produtividade saudável.",
        "como_implementar": "1. Reunir com cada gestor de setor\n2. Mapear demandas atuais vs capacidade\n3. Identificar gargalos e sobrecarga\n4. Propor ajustes de metas e prazos\n5. Documentar acordo com equipe",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Mapeamento de demandas por setor", "Ata de reunião com gestores", "Novo planejamento de metas", "Assinaturas de aceite"],
        "prioridade": "alta"
    },
    {
        "id": "acao_035",
        "categoria_risco": "bem_estar",
        "titulo": "Espaço de Descompressão + Pausas Programadas",
        "descricao": "Criar ou melhorar espaço físico para descanso e implementar política de pausas durante a jornada.",
        "como_implementar": "1. Identificar local adequado\n2. Equipar com mobiliário confortável\n3. Definir política de pausas (horários, duração)\n4. Comunicar regras de uso\n5. Monitorar utilização",
        "prazo_sugerido_dias": 45,
        "evidencias_necessarias": ["Fotos do espaço", "Política de pausas documentada", "Comunicado aos colaboradores", "Registro de utilização"],
        "prioridade": "media"
    },
    {
        "id": "acao_036",
        "categoria_risco": "processos",
        "titulo": "Protocolo de Acolhimento Pós-Incidente",
        "descricao": "Criar procedimento estruturado para acolhimento de colaboradores após incidentes críticos, acidentes ou situações de alto estresse.",
        "como_implementar": "1. Definir o que caracteriza incidente crítico\n2. Criar fluxo de comunicação imediata\n3. Treinar equipe de RH/SESMT\n4. Estabelecer parceria com psicólogo\n5. Documentar protocolo",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Protocolo documentado", "Treinamento da equipe", "Fluxograma de atendimento", "Termo de confidencialidade"],
        "prioridade": "alta"
    },
    {
        "id": "acao_037",
        "categoria_risco": "capacitacao",
        "titulo": "Treinamento de Comunicação Não Violenta (CNV)",
        "descricao": "Capacitar colaboradores e líderes em técnicas de Comunicação Não Violenta para melhorar relacionamentos interpessoais.",
        "como_implementar": "1. Contratar facilitador especializado em CNV\n2. Realizar workshop teórico-prático\n3. Incluir exercícios e role-playing\n4. Fornecer material de apoio\n5. Promover prática contínua",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Lista de presença assinada", "Material do treinamento", "Avaliação de aprendizagem", "Certificados de participação"],
        "prioridade": "media"
    },
    {
        "id": "acao_038",
        "categoria_risco": "saude",
        "titulo": "Educação em Sono, Rotina e Hábitos Saudáveis",
        "descricao": "Promover palestras e materiais educativos sobre importância do sono, alimentação e hábitos para saúde mental.",
        "como_implementar": "1. Contratar profissional de saúde\n2. Realizar palestra ou série de encontros\n3. Distribuir material educativo\n4. Criar grupo de apoio opcional\n5. Avaliar engajamento",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Lista de presença", "Material educativo distribuído", "Fotos do evento", "Pesquisa de satisfação"],
        "prioridade": "baixa"
    },
    {
        "id": "acao_039",
        "categoria_risco": "qualidade_vida",
        "titulo": "Política de Desconexão",
        "descricao": "Implementar política que garanta o direito do colaborador de se desconectar fora do horário de trabalho.",
        "como_implementar": "1. Definir horários de não-perturbação\n2. Criar regras para comunicação urgente\n3. Treinar gestores sobre a política\n4. Comunicar a todos colaboradores\n5. Monitorar cumprimento",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Política documentada", "Comunicado oficial", "Treinamento de gestores", "Termo de ciência assinado"],
        "prioridade": "media"
    },
    {
        "id": "acao_040",
        "categoria_risco": "gestao",
        "titulo": "Comitê Mensal de Indicadores Psicossociais",
        "descricao": "Criar comitê multidisciplinar para acompanhamento mensal de indicadores de saúde psicossocial da empresa.",
        "como_implementar": "1. Definir membros do comitê (RH, SESMT, gestores)\n2. Estabelecer indicadores a monitorar\n3. Criar agenda de reuniões mensais\n4. Definir formato de relatório\n5. Estabelecer plano de ação para desvios",
        "prazo_sugerido_dias": 30,
        "evidencias_necessarias": ["Ata de constituição do comitê", "Lista de indicadores", "Atas de reuniões mensais", "Relatórios de acompanhamento"],
        "prioridade": "media"
    },
]

# Mapeamento de riscos NR-1 para categorias de ação
MAPEAMENTO_RISCOS = {
    "sobrecarga_trabalho": ["acao_001", "acao_002", "acao_003", "acao_019", "acao_020"],
    "assedio_moral": ["acao_004", "acao_005", "acao_006", "acao_010", "acao_033"],
    "falta_reconhecimento": ["acao_007", "acao_008"],
    "conflitos_interpessoais": ["acao_009", "acao_010", "acao_006", "acao_037"],
    "falta_autonomia": ["acao_011", "acao_012"],
    "comunicacao_deficiente": ["acao_013", "acao_014", "acao_037"],
    "inseguranca_emprego": ["acao_015", "acao_016"],
    "condicoes_fisicas": ["acao_017", "acao_018", "acao_035"],
    "jornada_excessiva": ["acao_019", "acao_020", "acao_001", "acao_039"],
    "pressao_metas": ["acao_021", "acao_022", "acao_034"],
    "saude_mental": ["acao_023", "acao_024", "acao_032", "acao_036"],
    "lideranca_inadequada": ["acao_025", "acao_026", "acao_031"],
    "risco_alto": ["acao_004", "acao_005", "acao_023", "acao_025", "acao_001", "acao_032", "acao_036"],
    "risco_moderado": ["acao_013", "acao_007", "acao_027", "acao_037", "acao_040"],
    "risco_baixo": ["acao_009", "acao_014", "acao_030", "acao_038"],
    # Novas categorias do Bloco 6
    "lideranca": ["acao_031", "acao_025", "acao_026"],
    "comunicacao": ["acao_033", "acao_013", "acao_014"],
    "organizacao_trabalho": ["acao_034", "acao_001", "acao_021"],
    "bem_estar": ["acao_035", "acao_003", "acao_024"],
    "processos": ["acao_036", "acao_005"],
    "capacitacao": ["acao_037", "acao_004", "acao_016"],
    "saude": ["acao_038", "acao_023", "acao_024"],
    "qualidade_vida": ["acao_039", "acao_030", "acao_024"],
    "gestao": ["acao_040", "acao_027", "acao_012"],
}


@router.get("/biblioteca-acoes")
async def get_biblioteca_acoes(modo: str = "ativas"):
    """
    Retorna ações da biblioteca.
    modo: 'ativas' (16 da fase 1) ou 'catalogo' (30 para impacto comercial)
    """
    if modo == "catalogo":
        acoes = get_acoes_catalogo()
        return {
            "total": len(acoes),
            "modo": "catalogo",
            "fase_atual": FASE_ATUAL,
            "total_ativas": len(get_acoes_ativas()),
            "total_no_sistema": len(BIBLIOTECA_ACOES),
            "acoes": acoes
        }
    else:
        acoes_ativas = get_acoes_ativas()
        return {
            "total": len(acoes_ativas),
            "modo": "ativas",
            "fase_atual": FASE_ATUAL,
            "total_no_sistema": len(BIBLIOTECA_ACOES),
            "acoes": acoes_ativas
        }


@router.get("/biblioteca-acoes/por-risco/{categoria_risco}")
async def get_acoes_por_risco(categoria_risco: str):
    """Retorna ações recomendadas para uma categoria de risco (apenas ativas)"""
    acoes_ids = MAPEAMENTO_RISCOS.get(categoria_risco, [])
    # Filtrar apenas ações ativas E que estão no mapeamento
    acoes = [a for a in BIBLIOTECA_ACOES if a["id"] in acoes_ids and is_acao_ativa(a["id"])]
    return {
        "categoria_risco": categoria_risco,
        "total": len(acoes),
        "acoes": acoes
    }


@router.get("/biblioteca-acoes/categorias")
async def get_categorias_risco():
    """Retorna categorias de risco das ações ATIVAS na fase atual"""
    # Pegar categorias apenas das ações ativas
    acoes_ativas = get_acoes_ativas()
    categorias = list(set([a["categoria_risco"] for a in acoes_ativas]))
    return {
        "categorias": sorted(categorias)
    }


# ============ PLANO DE AÇÃO - CRUD E EVIDÊNCIAS ============

class PlanoAcaoCreate(BaseModel):
    """Modelo para criar um plano de ação para uma campanha"""
    campaign_id: str
    setor_id: str
    setor_name: str
    nivel_risco: str
    acoes: List[str]  # Lista de IDs de ações da biblioteca


class EvidenciaRegistro(BaseModel):
    """Modelo para registrar uma evidência (sem arquivo)"""
    descricao_realizado: str
    data_execucao: str
    responsavel: str


@router.get("/plano-acao/{empresa_id}")
async def get_planos_acao(empresa_id: str):
    """Retorna todos os planos de ação de uma empresa"""
    if db is None:
        return {"planos": [], "message": "Database não inicializado"}
    
    planos = await db.planos_acao.find(
        {"empresa_id": empresa_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"planos": planos}


@router.get("/plano-acao/{empresa_id}/campanha/{campaign_id}")
async def get_plano_campanha(empresa_id: str, campaign_id: str):
    """Retorna o plano de ação de uma campanha específica"""
    if db is None:
        return {"planos_por_setor": {}}
    
    # Buscar em planos_acao (collection padrão)
    planos = await db.planos_acao.find(
        {"empresa_id": empresa_id, "campaign_id": campaign_id},
        {"_id": 0}
    ).to_list(100)
    
    # Se não encontrar, buscar em planos_acao_nr1 (usado pelo demo seed)
    if not planos:
        planos = await db.planos_acao_nr1.find(
            {"empresa_id": empresa_id, "campaign_id": campaign_id},
            {"_id": 0}
        ).to_list(100)
    
    # Organizar por setor
    planos_por_setor = {}
    for plano in planos:
        setor_id = plano.get("setor_id")
        if setor_id:
            planos_por_setor[setor_id] = plano
    
    return {"planos_por_setor": planos_por_setor}


@router.post("/plano-acao/{empresa_id}")
async def criar_plano_acao(empresa_id: str, plano: PlanoAcaoCreate):
    """Cria um novo plano de ação para um setor"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Buscar ações da biblioteca
    acoes_completas = []
    for acao_id in plano.acoes:
        acao = next((a for a in BIBLIOTECA_ACOES if a["id"] == acao_id), None)
        if acao:
            acoes_completas.append({
                **acao,
                "status": "pendente",
                "evidencias": [],
                "data_conclusao": None
            })
    
    plano_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    plano_doc = {
        "id": plano_id,
        "empresa_id": empresa_id,
        "campaign_id": plano.campaign_id,
        "setor_id": plano.setor_id,
        "setor_name": plano.setor_name,
        "nivel_risco": plano.nivel_risco,
        "acoes": acoes_completas,
        "created_at": now,
        "updated_at": now
    }
    
    await db.planos_acao.insert_one(plano_doc)
    
    return {
        "success": True,
        "plano_id": plano_id,
        "message": f"Plano de ação criado com {len(acoes_completas)} ações"
    }


@router.post("/plano-acao/{plano_id}/acao/{acao_id}/evidencia")
async def registrar_evidencia(plano_id: str, acao_id: str, evidencia: EvidenciaRegistro):
    """Registra uma evidência de execução para uma ação"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    now = datetime.now(timezone.utc).isoformat()
    evidencia_id = str(uuid.uuid4())
    
    evidencia_doc = {
        "id": evidencia_id,
        "descricao_realizado": evidencia.descricao_realizado,
        "data_execucao": evidencia.data_execucao,
        "responsavel": evidencia.responsavel,
        "data_registro": now,
        "arquivo_url": None,
        "arquivo_nome": None
    }
    
    # Atualizar plano adicionando evidência à ação
    result = await db.planos_acao.update_one(
        {"id": plano_id, "acoes.id": acao_id},
        {
            "$push": {"acoes.$.evidencias": evidencia_doc},
            "$set": {
                "acoes.$.status": "em_andamento",
                "updated_at": now
            }
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Plano ou ação não encontrado")
    
    return {
        "success": True,
        "evidencia_id": evidencia_id,
        "message": "Evidência registrada com sucesso"
    }


@router.post("/plano-acao/{plano_id}/acao/{acao_id}/evidencia-arquivo")
async def upload_evidencia_arquivo(
    plano_id: str,
    acao_id: str,
    descricao_realizado: str = Form(...),
    data_execucao: str = Form(...),
    responsavel: str = Form(...),
    arquivo: UploadFile = File(None)
):
    """Upload de arquivo de evidência (PDF, imagem) para uma ação"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    now = datetime.now(timezone.utc).isoformat()
    evidencia_id = str(uuid.uuid4())
    
    arquivo_url = None
    arquivo_nome = None
    
    if arquivo and arquivo.filename:
        # Validar tipo de arquivo
        allowed_types = ['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx']
        ext = os.path.splitext(arquivo.filename)[1].lower()
        if ext not in allowed_types:
            raise HTTPException(status_code=400, detail=f"Tipo de arquivo não permitido. Use: {', '.join(allowed_types)}")
        
        # Limitar tamanho (10MB)
        content = await arquivo.read()
        if len(content) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Arquivo muito grande. Máximo: 10MB")
        
        # Salvar arquivo
        safe_filename = f"{evidencia_id}{ext}"
        file_path = EVIDENCE_UPLOAD_DIR / safe_filename
        
        with open(file_path, "wb") as f:
            f.write(content)
        
        arquivo_url = f"/static/evidencias/{safe_filename}"
        arquivo_nome = arquivo.filename
    
    evidencia_doc = {
        "id": evidencia_id,
        "descricao_realizado": descricao_realizado,
        "data_execucao": data_execucao,
        "responsavel": responsavel,
        "data_registro": now,
        "arquivo_url": arquivo_url,
        "arquivo_nome": arquivo_nome
    }
    
    # Atualizar plano
    result = await db.planos_acao.update_one(
        {"id": plano_id, "acoes.id": acao_id},
        {
            "$push": {"acoes.$.evidencias": evidencia_doc},
            "$set": {
                "acoes.$.status": "em_andamento",
                "updated_at": now
            }
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Plano ou ação não encontrado")
    
    return {
        "success": True,
        "evidencia_id": evidencia_id,
        "arquivo_url": arquivo_url,
        "message": "Evidência com arquivo registrada com sucesso"
    }


@router.put("/plano-acao/{plano_id}/acao/{acao_id}/concluir")
async def marcar_acao_concluida(plano_id: str, acao_id: str):
    """Marca uma ação como concluída"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    result = await db.planos_acao.update_one(
        {"id": plano_id, "acoes.id": acao_id},
        {
            "$set": {
                "acoes.$.status": "concluida",
                "acoes.$.data_conclusao": now,
                "updated_at": now
            }
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Plano ou ação não encontrado")
    
    return {
        "success": True,
        "message": "Ação marcada como concluída"
    }


@router.delete("/plano-acao/{plano_id}/acao/{acao_id}/evidencia/{evidencia_id}")
async def remover_evidencia(plano_id: str, acao_id: str, evidencia_id: str):
    """Remove uma evidência de uma ação"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Primeiro buscar para pegar o arquivo
    plano = await db.planos_acao.find_one({"id": plano_id}, {"_id": 0})
    if plano:
        for acao in plano.get("acoes", []):
            if acao.get("id") == acao_id:
                for ev in acao.get("evidencias", []):
                    if ev.get("id") == evidencia_id:
                        # Remover arquivo se existir
                        if ev.get("arquivo_url"):
                            try:
                                file_path = Path("/app/backend") / ev["arquivo_url"].lstrip("/")
                                if file_path.exists():
                                    file_path.unlink()
                            except Exception:
                                pass
                        break
    
    now = datetime.now(timezone.utc).isoformat()
    
    result = await db.planos_acao.update_one(
        {"id": plano_id, "acoes.id": acao_id},
        {
            "$pull": {"acoes.$.evidencias": {"id": evidencia_id}},
            "$set": {"updated_at": now}
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Evidência não encontrada")
    
    return {
        "success": True,
        "message": "Evidência removida com sucesso"
    }


@router.get("/plano-acao/{plano_id}/estatisticas")
async def get_estatisticas_plano(plano_id: str):
    """Retorna estatísticas de um plano de ação"""
    if db is None:
        return {"erro": "Database não inicializado"}
    
    plano = await db.planos_acao.find_one({"id": plano_id}, {"_id": 0})
    if not plano:
        raise HTTPException(status_code=404, detail="Plano não encontrado")
    
    acoes = plano.get("acoes", [])
    total = len(acoes)
    pendentes = len([a for a in acoes if a.get("status") == "pendente"])
    em_andamento = len([a for a in acoes if a.get("status") == "em_andamento"])
    concluidas = len([a for a in acoes if a.get("status") == "concluida"])
    
    total_evidencias = sum(len(a.get("evidencias", [])) for a in acoes)
    
    return {
        "plano_id": plano_id,
        "setor_name": plano.get("setor_name"),
        "nivel_risco": plano.get("nivel_risco"),
        "total_acoes": total,
        "pendentes": pendentes,
        "em_andamento": em_andamento,
        "concluidas": concluidas,
        "percentual_conclusao": round((concluidas / total * 100) if total > 0 else 0, 1),
        "total_evidencias": total_evidencias
    }
