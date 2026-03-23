"""
Biblioteca de Templates de Evidências - Bloco 7
Templates instrucionais no formato obrigatório para coleta de evidências NR-1
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional, List
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/api/nr1/biblioteca-evidencias", tags=["Biblioteca de Evidências"])

# Importar lista de ações ativas
from routes.biblioteca_acoes import ACOES_ATIVAS_FASE_1, ACOES_ATIVAS_FASE_2, ACOES_CATALOGO_30, BIBLIOTECA_ACOES, get_acoes_ativas_atual, FASE_ATUAL

# ============================================================
# TEMPLATES DE EVIDÊNCIAS - FASE 1
# ============================================================

# Template base para modelo de texto
def criar_modelo_texto_acao(titulo_acao: str, tipo: str = "registro"):
    """Gera modelo de texto padrão para evidências de ações"""
    return f"""
REGISTRO DE IMPLEMENTAÇÃO DE AÇÃO NR-1
========================================

EMPRESA: {{empresa_nome}}
CNPJ: {{cnpj}}

AÇÃO: {titulo_acao}
DATA DE IMPLEMENTAÇÃO: {{data_implementacao}}
SETOR(ES) ENVOLVIDO(S): {{setor_nome}}

RESPONSÁVEL PELA IMPLEMENTAÇÃO:
Nome: {{responsavel_nome}}
Cargo: {{responsavel_cargo}}

PARTICIPANTES / PÚBLICO-ALVO:
{{participantes}}

DESCRIÇÃO DA IMPLEMENTAÇÃO:
{{descricao_implementacao}}

RESULTADOS OBSERVADOS:
{{resultados}}

ANEXOS:
{{anexos}}

ASSINATURAS:
_________________________
{{responsavel_nome}}
Responsável pela Ação

_________________________
{{gestor_rh}}
RH / Gestão de Pessoas

Data: {{data_assinatura}}
""".strip()


# ============================================================
# TEMPLATES POR AÇÃO (16 templates - apenas ações ativas)
# ============================================================
TEMPLATES_POR_ACAO = [
    # --- 6 AÇÕES ORIGINAIS ---
    {
        "codigo": "EV-ACAO-001",
        "nome": "Evidência: Revisão da Distribuição de Tarefas",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_001",
        "descricao": "Documentação da revisão e redistribuição de tarefas para redução de sobrecarga de trabalho.",
        "como_coletar": "1. Registrar reunião com gestores para mapear tarefas\n2. Documentar a distribuição anterior e nova\n3. Coletar assinaturas dos envolvidos\n4. Anexar planilha de alocação atualizada",
        "modelo_texto": """
RELATÓRIO DE REDISTRIBUIÇÃO DE TAREFAS
======================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
DATA: {data_implementacao}
SETOR: {setor_nome}

SITUAÇÃO ANTERIOR:
- Colaboradores sobrecarregados: {qtd_sobrecarregados}
- Média de horas extras/mês: {media_horas_extras}
- Principais gargalos identificados: {gargalos}

NOVA DISTRIBUIÇÃO:
{nova_distribuicao}

PARTICIPANTES DA REUNIÃO:
{participantes}

RESULTADOS ESPERADOS:
- Redução de {percentual_reducao}% na carga individual
- Eliminação de horas extras não programadas
- Melhoria no indicador de sobrecarga

ANEXOS:
{anexos}

________________________
{responsavel_nome}
Gestor do Setor

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "XLSX", "assinatura_digital"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Mapeamento das tarefas por colaborador",
            "Comparativo antes x depois",
            "Assinatura do gestor responsável",
            "Data da implementação",
            "Lista de colaboradores afetados"
        ]
    },
    {
        "codigo": "EV-ACAO-002",
        "nome": "Evidência: Contratação de Reforço Temporário",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_002",
        "descricao": "Documentação da contratação de pessoal temporário para redução de sobrecarga.",
        "como_coletar": "1. Registrar justificativa da contratação\n2. Anexar contrato ou ordem de serviço\n3. Documentar período e setor de atuação\n4. Registrar avaliação de efetividade",
        "modelo_texto": """
REGISTRO DE CONTRATAÇÃO - REFORÇO TEMPORÁRIO
============================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
DATA: {data_contratacao}

JUSTIFICATIVA:
Setor: {setor_nome}
Motivo: Redução de sobrecarga identificada na avaliação NR-1
Nível de risco identificado: {risco_percentual}%

DADOS DA CONTRATAÇÃO:
Quantidade de profissionais: {qtd_contratados}
Período: {data_inicio} a {data_fim}
Função: {funcao}
Modalidade: {modalidade_contrato}

IMPACTO ESPERADO:
{impacto_esperado}

ANEXOS:
- Contrato de trabalho/prestação de serviço
- Justificativa técnica
{anexos}

________________________
{responsavel_nome}
RH / Gestão de Pessoas

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "contrato_assinado"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Contrato ou ordem de serviço",
            "Justificativa vinculada ao risco identificado",
            "Período de contratação",
            "Setor de alocação",
            "Assinatura do RH"
        ]
    },
    {
        "codigo": "EV-ACAO-003",
        "nome": "Evidência: Implementação de Pausas Programadas",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_003",
        "descricao": "Documentação da política de pausas durante a jornada de trabalho.",
        "como_coletar": "1. Criar política/procedimento de pausas\n2. Comunicar aos colaboradores\n3. Registrar adesão\n4. Coletar feedback após implementação",
        "modelo_texto": """
POLÍTICA DE PAUSAS PROGRAMADAS
==============================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
VIGÊNCIA: A partir de {data_vigencia}

1. OBJETIVO
Estabelecer pausas regulares durante a jornada para prevenção de fadiga e estresse ocupacional.

2. APLICAÇÃO
Setores: {setores_aplicaveis}
Colaboradores abrangidos: {qtd_colaboradores}

3. REGRAS DAS PAUSAS
- Frequência: {frequencia_pausas}
- Duração: {duracao_pausa} minutos
- Horários sugeridos: {horarios}

4. LOCAL DE DESCANSO
{descricao_local}

5. COMUNICAÇÃO
Data da divulgação: {data_comunicacao}
Meio utilizado: {meio_comunicacao}

CIÊNCIA DOS COLABORADORES:
{lista_ciencia}

________________________
{responsavel_nome}
Direção / RH

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "assinatura_digital", "termo_ciencia"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Política documentada",
            "Frequência e duração das pausas",
            "Comunicado aos colaboradores",
            "Termo de ciência assinado",
            "Data de início da vigência"
        ]
    },
    {
        "codigo": "EV-ACAO-004",
        "nome": "Evidência: Treinamento sobre Assédio Moral",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_004",
        "descricao": "Documentação de treinamento de prevenção ao assédio moral no trabalho.",
        "como_coletar": "1. Planejar conteúdo do treinamento\n2. Realizar treinamento presencial/online\n3. Coletar lista de presença assinada\n4. Aplicar avaliação de aprendizagem\n5. Emitir certificados",
        "modelo_texto": """
REGISTRO DE TREINAMENTO
=======================
TEMA: PREVENÇÃO AO ASSÉDIO MORAL NO TRABALHO

EMPRESA: {empresa_nome}
CNPJ: {cnpj}

DADOS DO TREINAMENTO:
Data: {data_treinamento}
Horário: {horario_inicio} às {horario_fim}
Carga horária: {carga_horaria} horas
Local/Modalidade: {local_modalidade}

INSTRUTOR/FACILITADOR:
Nome: {instrutor_nome}
Qualificação: {instrutor_qualificacao}

CONTEÚDO PROGRAMÁTICO:
{conteudo_programatico}

PARTICIPANTES ({qtd_participantes} colaboradores):
{lista_participantes}

AVALIAÇÃO DE REAÇÃO:
Nota média: {nota_avaliacao}/10
Principais feedbacks: {feedbacks}

ANEXOS:
- Lista de presença assinada
- Material do treinamento
- Avaliações aplicadas
- Certificados emitidos
{anexos}

________________________
{responsavel_nome}
RH / Gestão de Pessoas

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "lista_presenca", "certificado", "PPT"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Lista de presença assinada",
            "Conteúdo programático",
            "Carga horária mínima de 2h",
            "Identificação do instrutor",
            "Avaliação de aprendizagem"
        ]
    },
    {
        "codigo": "EV-ACAO-005",
        "nome": "Evidência: Criação de Canal de Denúncias",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_005",
        "descricao": "Documentação da implementação de canal de denúncias/ouvidoria.",
        "como_coletar": "1. Definir canais disponíveis (email, telefone, formulário)\n2. Criar política de tratamento\n3. Comunicar aos colaboradores\n4. Garantir sigilo e não retaliação",
        "modelo_texto": """
IMPLEMENTAÇÃO DO CANAL DE DENÚNCIAS
===================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
DATA DE IMPLEMENTAÇÃO: {data_implementacao}

1. CANAIS DISPONIBILIZADOS:
{canais_disponiveis}

2. RESPONSÁVEL PELO TRATAMENTO:
Nome: {responsavel_nome}
Cargo: {responsavel_cargo}
Contato: {responsavel_contato}

3. GARANTIAS AO DENUNCIANTE:
- Sigilo absoluto da identidade
- Proteção contra retaliação
- Prazo de resposta: {prazo_resposta} dias úteis
- Possibilidade de denúncia anônima: {permite_anonimo}

4. FLUXO DE TRATAMENTO:
{fluxo_tratamento}

5. COMUNICAÇÃO:
Data da divulgação: {data_divulgacao}
Meios utilizados: {meios_comunicacao}

ANEXOS:
- Política de tratamento de denúncias
- Comunicado aos colaboradores
- Prints/fotos dos canais
{anexos}

________________________
{responsavel_nome}
Comitê de Ética / RH

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "print_sistema", "email", "comunicado"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Descrição dos canais disponíveis",
            "Política de sigilo documentada",
            "Responsável pelo tratamento identificado",
            "Comunicado de divulgação",
            "Fluxo de tratamento definido"
        ]
    },
    {
        "codigo": "EV-ACAO-006",
        "nome": "Evidência: Reuniões de Feedback Individual",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_006",
        "descricao": "Documentação de programa de feedback individual entre gestores e colaboradores.",
        "como_coletar": "1. Definir periodicidade das reuniões\n2. Criar roteiro/pauta padrão\n3. Registrar as reuniões realizadas\n4. Coletar assinatura de ambas as partes",
        "modelo_texto": """
PROGRAMA DE FEEDBACK INDIVIDUAL
===============================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}

CONFIGURAÇÃO DO PROGRAMA:
Periodicidade: {periodicidade}
Duração média: {duracao_media} minutos
Início do programa: {data_inicio_programa}

REGISTRO DE REUNIÃO:
Data: {data_reuniao}
Horário: {horario}
Gestor: {gestor_nome}
Colaborador: {colaborador_nome}
Setor: {setor_nome}

PAUTA ABORDADA:
{pauta_abordada}

PONTOS POSITIVOS DESTACADOS:
{pontos_positivos}

PONTOS DE DESENVOLVIMENTO:
{pontos_desenvolvimento}

ACORDOS E COMPROMISSOS:
{acordos}

PRÓXIMA REUNIÃO: {proxima_reuniao}

________________________     ________________________
{gestor_nome}                {colaborador_nome}
Gestor                       Colaborador

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "formulario_assinado", "sistema_rh"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Data e participantes da reunião",
            "Pauta/temas abordados",
            "Assinatura do gestor",
            "Assinatura do colaborador",
            "Acordos registrados"
        ]
    },
    
    # --- 10 NOVAS AÇÕES DO BLOCO 6 ---
    {
        "codigo": "EV-ACAO-031",
        "nome": "Evidência: Treinamento de Liderança Humanizada",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_031",
        "descricao": "Documentação de capacitação de gestores em liderança humanizada e feedback.",
        "como_coletar": "1. Contratar facilitador especializado\n2. Realizar workshop\n3. Coletar lista de presença\n4. Aplicar avaliação de reação\n5. Criar plano de desenvolvimento individual",
        "modelo_texto": """
TREINAMENTO DE LIDERANÇA HUMANIZADA
===================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}

DADOS DO TREINAMENTO:
Data: {data_treinamento}
Carga horária: {carga_horaria} horas
Modalidade: {modalidade}

FACILITADOR:
Nome: {facilitador_nome}
Empresa/Instituição: {facilitador_empresa}
Qualificação: {facilitador_qualificacao}

CONTEÚDO PROGRAMÁTICO:
- Princípios da liderança humanizada
- Escuta ativa e empática
- Técnicas de feedback construtivo
- Gestão de conflitos
- Saúde mental da equipe
{conteudo_adicional}

LÍDERES PARTICIPANTES ({qtd_participantes}):
{lista_lideres}

AVALIAÇÃO DE REAÇÃO:
Satisfação geral: {nota_satisfacao}/10
Aplicabilidade: {nota_aplicabilidade}/10

PLANO DE DESENVOLVIMENTO:
{plano_desenvolvimento}

ANEXOS:
{anexos}

________________________
{responsavel_rh}
RH / Desenvolvimento

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "lista_presenca", "certificado", "avaliacao"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Lista de presença assinada",
            "Conteúdo sobre liderança humanizada",
            "Avaliação de reação",
            "Identificação do facilitador",
            "Plano de desenvolvimento"
        ]
    },
    {
        "codigo": "EV-ACAO-032",
        "nome": "Evidência: Triagem Psicológica Voluntária",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_032",
        "descricao": "Documentação do programa de triagem psicológica e acompanhamento.",
        "como_coletar": "1. Formalizar parceria com profissional/clínica\n2. Comunicar programa de forma não estigmatizante\n3. Garantir sigilo absoluto\n4. Manter registro estatístico anônimo",
        "modelo_texto": """
PROGRAMA DE TRIAGEM PSICOLÓGICA VOLUNTÁRIA
==========================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
VIGÊNCIA: {data_inicio} a {data_fim}

PROFISSIONAL/PARCEIRO:
Nome/Razão Social: {profissional_nome}
CRP/CNPJ: {registro_profissional}
Especialização: {especializacao}

ESTRUTURA DO PROGRAMA:
- Triagens disponíveis: {qtd_vagas}/mês
- Duração da triagem: {duracao_triagem} minutos
- Local: {local_atendimento}
- Horários: {horarios_disponiveis}

GARANTIAS:
- Participação 100% voluntária
- Sigilo absoluto garantido
- Sem impacto em avaliações de desempenho
- Encaminhamento quando necessário

COMUNICAÇÃO:
{descricao_comunicacao}

RELATÓRIO ESTATÍSTICO (ANÔNIMO):
Período: {periodo_relatorio}
Triagens realizadas: {qtd_triagens}
Encaminhamentos: {qtd_encaminhamentos}
*Dados agregados sem identificação individual

ANEXOS:
- Contrato com profissional/clínica
- Comunicado do programa
- Termo de confidencialidade
{anexos}

________________________
{responsavel_rh}
RH / Saúde Ocupacional

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "contrato", "comunicado", "relatorio_estatistico"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Contrato com profissional habilitado",
            "Comunicado do programa",
            "Termo de confidencialidade",
            "Relatório estatístico anônimo",
            "Garantia de voluntariedade"
        ]
    },
    {
        "codigo": "EV-ACAO-033",
        "nome": "Evidência: Campanha de Prevenção ao Assédio",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_033",
        "descricao": "Documentação de campanha interna de prevenção ao assédio e respeito.",
        "como_coletar": "1. Criar materiais da campanha\n2. Divulgar em múltiplos canais\n3. Realizar eventos/palestras\n4. Medir alcance e recall",
        "modelo_texto": """
CAMPANHA DE PREVENÇÃO AO ASSÉDIO E RESPEITO
===========================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
PERÍODO: {data_inicio} a {data_fim}

TEMA DA CAMPANHA:
"{slogan_campanha}"

MATERIAIS PRODUZIDOS:
{lista_materiais}

CANAIS DE DIVULGAÇÃO:
{canais_divulgacao}

EVENTOS REALIZADOS:
{eventos_realizados}

ALCANCE:
- Colaboradores impactados: {qtd_impactados}
- Visualizações/Acessos: {visualizacoes}
- Participantes em eventos: {participantes_eventos}

PESQUISA DE RECALL:
- Colaboradores que lembram da campanha: {percentual_recall}%
- Principais mensagens absorvidas: {mensagens_absorvidas}

CANAIS DE DENÚNCIA DIVULGADOS:
{canais_denuncia}

ANEXOS:
- Fotos dos materiais
- Prints de divulgação
- Listas de presença em eventos
- Resultado da pesquisa de recall
{anexos}

________________________
{responsavel_comunicacao}
Comunicação Interna / RH

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "JPG", "PNG", "video", "lista_presenca"],
        "retencao_anos": 2,
        "requisitos_minimos": [
            "Materiais da campanha",
            "Fotos/prints de divulgação",
            "Período da campanha",
            "Alcance medido",
            "Canais de denúncia divulgados"
        ]
    },
    {
        "codigo": "EV-ACAO-034",
        "nome": "Evidência: Revisão de Carga e Metas por Setor",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_034",
        "descricao": "Documentação da análise e ajuste de carga de trabalho e metas por setor.",
        "como_coletar": "1. Reunir com gestores de cada setor\n2. Mapear demandas vs capacidade\n3. Identificar gargalos\n4. Propor ajustes\n5. Documentar acordo",
        "modelo_texto": """
REVISÃO DE CARGA, METAS E PRIORIDADES
=====================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
DATA DA REVISÃO: {data_revisao}

SETOR ANALISADO: {setor_nome}
GESTOR: {gestor_nome}
EQUIPE: {qtd_colaboradores} colaboradores

DIAGNÓSTICO:
Carga atual média: {carga_atual}%
Horas extras médias/mês: {horas_extras}
Principais gargalos: {gargalos}
Nível de estresse reportado: {nivel_estresse}

METAS ANTERIORES:
{metas_anteriores}

METAS AJUSTADAS:
{metas_ajustadas}

AÇÕES DE REDISTRIBUIÇÃO:
{acoes_redistribuicao}

RESULTADO ESPERADO:
- Redução de carga para: {carga_meta}%
- Eliminação de gargalos em: {prazo_eliminacao}
- Meta de horas extras: máximo {meta_horas_extras}h/mês

ACEITE DAS PARTES:

________________________     ________________________
{gestor_nome}                {diretor_area}
Gestor do Setor              Diretor da Área

________________________
{responsavel_rh}
RH

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "XLSX", "assinatura_digital"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Diagnóstico da situação atual",
            "Metas anteriores e ajustadas",
            "Ações de redistribuição",
            "Assinaturas das partes",
            "Prazo para resultados"
        ]
    },
    {
        "codigo": "EV-ACAO-035",
        "nome": "Evidência: Espaço de Descompressão",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_035",
        "descricao": "Documentação da criação/melhoria de espaço de descanso e política de pausas.",
        "como_coletar": "1. Identificar/preparar local\n2. Equipar adequadamente\n3. Criar regras de uso\n4. Comunicar aos colaboradores\n5. Monitorar utilização",
        "modelo_texto": """
IMPLEMENTAÇÃO DE ESPAÇO DE DESCOMPRESSÃO
========================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
DATA DE INAUGURAÇÃO: {data_inauguracao}

LOCAL:
Endereço/Andar: {endereco_local}
Área: {area_m2} m²
Capacidade: {capacidade} pessoas

ESTRUTURA DISPONÍVEL:
{itens_estrutura}

REGRAS DE USO:
{regras_uso}

POLÍTICA DE PAUSAS:
- Pausas permitidas: {qtd_pausas}/dia
- Duração: {duracao_pausa} minutos
- Horários recomendados: {horarios_recomendados}

COMUNICAÇÃO:
Data da divulgação: {data_divulgacao}
Meios: {meios_divulgacao}

MONITORAMENTO:
Utilização média/dia: {utilizacao_media}
Satisfação dos usuários: {satisfacao}/10

ANEXOS:
- Fotos do espaço
- Política de pausas
- Comunicado de inauguração
{anexos}

________________________
{responsavel_facilities}
Facilities / RH

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "JPG", "PNG", "comunicado"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Fotos do espaço",
            "Política de pausas documentada",
            "Comunicado aos colaboradores",
            "Regras de uso",
            "Data de implementação"
        ]
    },
    {
        "codigo": "EV-ACAO-036",
        "nome": "Evidência: Protocolo de Acolhimento Pós-Incidente",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_036",
        "descricao": "Documentação do protocolo de acolhimento após incidentes críticos.",
        "como_coletar": "1. Definir tipos de incidentes cobertos\n2. Criar fluxo de atendimento\n3. Treinar equipe responsável\n4. Documentar protocolo\n5. Testar procedimento",
        "modelo_texto": """
PROTOCOLO DE ACOLHIMENTO PÓS-INCIDENTE
======================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
VIGÊNCIA: A partir de {data_vigencia}

1. INCIDENTES COBERTOS:
{tipos_incidentes}

2. EQUIPE DE ACOLHIMENTO:
{equipe_acolhimento}

3. FLUXO DE ATENDIMENTO:
Passo 1: {passo_1}
Passo 2: {passo_2}
Passo 3: {passo_3}
Passo 4: {passo_4}

4. TEMPO DE RESPOSTA:
- Acionamento: até {tempo_acionamento} horas
- Primeiro contato: até {tempo_primeiro_contato} horas
- Acompanhamento: {periodo_acompanhamento}

5. PARCEIRO EXTERNO (se aplicável):
{parceiro_externo}

6. GARANTIAS:
- Sigilo absoluto
- Não há penalização
- Afastamento remunerado se necessário

TREINAMENTO DA EQUIPE:
Data: {data_treinamento}
Participantes: {participantes_treinamento}

ANEXOS:
- Protocolo completo
- Lista de equipe treinada
- Contato do parceiro externo
{anexos}

________________________
{responsavel_sesmt}
SESMT / RH

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "fluxograma", "lista_presenca"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Protocolo documentado",
            "Tipos de incidentes definidos",
            "Equipe treinada identificada",
            "Fluxo de atendimento",
            "Contato de emergência"
        ]
    },
    {
        "codigo": "EV-ACAO-037",
        "nome": "Evidência: Treinamento CNV",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_037",
        "descricao": "Documentação de treinamento em Comunicação Não Violenta.",
        "como_coletar": "1. Contratar facilitador de CNV\n2. Realizar workshop teórico-prático\n3. Incluir role-playing\n4. Coletar avaliações\n5. Fornecer material de apoio",
        "modelo_texto": """
TREINAMENTO DE COMUNICAÇÃO NÃO VIOLENTA (CNV)
=============================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}

DADOS DO TREINAMENTO:
Data: {data_treinamento}
Carga horária: {carga_horaria} horas
Modalidade: {modalidade}

FACILITADOR:
Nome: {facilitador_nome}
Certificação: {certificacao_cnv}
Experiência: {experiencia}

CONTEÚDO:
- Os 4 componentes da CNV
- Observação vs Julgamento
- Identificação de sentimentos
- Necessidades universais
- Pedidos claros
- Prática com role-playing
{conteudo_adicional}

PARTICIPANTES ({qtd_participantes}):
{lista_participantes}

AVALIAÇÃO:
Nota geral: {nota_geral}/10
Principais aprendizados: {aprendizados}

MATERIAL DISTRIBUÍDO:
{material_distribuido}

ANEXOS:
{anexos}

________________________
{responsavel_dho}
DHO / RH

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "lista_presenca", "certificado", "material_apoio"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Lista de presença assinada",
            "Conteúdo programático",
            "Certificação do facilitador",
            "Avaliação dos participantes",
            "Material de apoio fornecido"
        ]
    },
    {
        "codigo": "EV-ACAO-038",
        "nome": "Evidência: Educação em Sono e Hábitos",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_038",
        "descricao": "Documentação de ações educativas sobre sono, rotina e hábitos saudáveis.",
        "como_coletar": "1. Contratar profissional de saúde\n2. Realizar palestra/workshop\n3. Distribuir material educativo\n4. Avaliar engajamento",
        "modelo_texto": """
PROGRAMA DE EDUCAÇÃO EM SAÚDE
=============================
TEMA: SONO, ROTINA E HÁBITOS SAUDÁVEIS

EMPRESA: {empresa_nome}
CNPJ: {cnpj}

EVENTO:
Data: {data_evento}
Duração: {duracao} horas
Modalidade: {modalidade}

PROFISSIONAL:
Nome: {profissional_nome}
Especialidade: {especialidade}
Registro: {registro_profissional}

CONTEÚDO ABORDADO:
- Importância do sono para saúde mental
- Higiene do sono
- Alimentação e bem-estar
- Atividade física
- Gestão do estresse
{conteudo_adicional}

PARTICIPANTES: {qtd_participantes}
{lista_participantes}

MATERIAL DISTRIBUÍDO:
{material_distribuido}

AVALIAÇÃO:
Satisfação: {satisfacao}/10
Intenção de aplicar: {intencao_aplicar}%

ANEXOS:
{anexos}

________________________
{responsavel_saude}
Saúde Ocupacional / RH

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "lista_presenca", "material_educativo", "fotos"],
        "retencao_anos": 2,
        "requisitos_minimos": [
            "Lista de presença",
            "Material educativo",
            "Identificação do profissional",
            "Fotos do evento",
            "Avaliação de satisfação"
        ]
    },
    {
        "codigo": "EV-ACAO-039",
        "nome": "Evidência: Política de Desconexão",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_039",
        "descricao": "Documentação da política de direito à desconexão fora do expediente.",
        "como_coletar": "1. Definir horários de não-perturbação\n2. Criar regras para urgências\n3. Treinar gestores\n4. Comunicar a todos\n5. Monitorar cumprimento",
        "modelo_texto": """
POLÍTICA DE DESCONEXÃO
======================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
VIGÊNCIA: A partir de {data_vigencia}

1. OBJETIVO
Garantir o direito do colaborador de não ser acionado para assuntos de trabalho fora do horário de expediente.

2. HORÁRIOS DE NÃO-PERTURBAÇÃO
Dias úteis: após as {horario_fim_util}h
Finais de semana: integralmente
Feriados: integralmente

3. EXCEÇÕES (URGÊNCIAS):
{definicao_urgencias}

4. CANAIS PARA URGÊNCIAS:
{canais_urgencia}

5. RESPONSABILIDADES DOS GESTORES:
{responsabilidades_gestores}

6. ORIENTAÇÕES PRÁTICAS:
- Não enviar emails fora do horário (agendar envio)
- Não fazer ligações/mensagens fora do horário
- Respeitar férias e folgas
{orientacoes_adicionais}

COMUNICAÇÃO:
Data: {data_comunicacao}
Meios: {meios_comunicacao}

TERMO DE CIÊNCIA:
{termo_ciencia}

________________________
{diretor_rh}
Diretor de RH

________________________
{diretor_geral}
Diretor Geral

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "assinatura_digital", "comunicado"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Política documentada",
            "Horários definidos",
            "Exceções claras",
            "Comunicado oficial",
            "Assinatura da direção"
        ]
    },
    {
        "codigo": "EV-ACAO-040",
        "nome": "Evidência: Comitê de Indicadores Psicossociais",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_040",
        "descricao": "Documentação do comitê de acompanhamento de indicadores psicossociais.",
        "como_coletar": "1. Definir membros do comitê\n2. Estabelecer indicadores\n3. Criar agenda de reuniões\n4. Registrar atas\n5. Acompanhar planos de ação",
        "modelo_texto": """
COMITÊ DE INDICADORES PSICOSSOCIAIS
===================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}

CONSTITUIÇÃO DO COMITÊ:
Data de criação: {data_criacao}
Periodicidade: Reuniões {periodicidade}

MEMBROS:
{lista_membros}

INDICADORES MONITORADOS:
1. {indicador_1}
2. {indicador_2}
3. {indicador_3}
4. {indicador_4}
5. {indicador_5}

--- ATA DE REUNIÃO ---

DATA: {data_reuniao}
HORÁRIO: {horario}
LOCAL: {local}

PRESENTES:
{presentes}

INDICADORES APRESENTADOS:
{indicadores_apresentados}

ALERTAS/DESVIOS:
{alertas}

PLANO DE AÇÃO:
{plano_acao}

PRÓXIMA REUNIÃO: {proxima_reuniao}

ANEXOS:
- Dashboard de indicadores
- Relatórios setoriais
{anexos}

________________________
{coordenador_comite}
Coordenador do Comitê

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "ata_assinada", "dashboard", "XLSX"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Ata de constituição do comitê",
            "Lista de indicadores",
            "Atas de reuniões mensais",
            "Planos de ação documentados",
            "Assinaturas dos membros"
        ]
    },
    # ============================================================
    # TEMPLATES EXTRAS PARA CATÁLOGO (30) - ações 007 a 020
    # ============================================================
    {
        "codigo": "EV-ACAO-007",
        "nome": "Evidência: Programa de Reconhecimento",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_007",
        "descricao": "Documentação do programa de reconhecimento de colaboradores.",
        "como_coletar": "Registrar critérios, premiações e colaboradores reconhecidos.",
        "modelo_texto": "PROGRAMA DE RECONHECIMENTO\n\nEMPRESA: {empresa_nome}\nDATA: {data}\n\nCRITÉRIOS: {criterios}\nCOLABORADORES RECONHECIDOS: {lista_reconhecidos}\nPREMIAÇÕES: {premiacoes}",
        "formatos_aceitos": ["PDF", "fotos", "certificados"],
        "retencao_anos": 2,
        "requisitos_minimos": ["Critérios definidos", "Lista de reconhecidos", "Evidência das premiações"]
    },
    {
        "codigo": "EV-ACAO-008",
        "nome": "Evidência: Workshop de Gestão do Estresse",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_008",
        "descricao": "Documentação de workshops sobre gestão do estresse.",
        "como_coletar": "Registrar conteúdo, participantes e avaliações.",
        "modelo_texto": "WORKSHOP GESTÃO DO ESTRESSE\n\nEMPRESA: {empresa_nome}\nDATA: {data}\nFACILITADOR: {facilitador}\n\nCONTEÚDO: {conteudo}\nPARTICIPANTES: {total}\nAVALIAÇÃO: {avaliacao_media}",
        "formatos_aceitos": ["PDF", "lista_presenca", "fotos"],
        "retencao_anos": 2,
        "requisitos_minimos": ["Material apresentado", "Lista de presença", "Avaliação dos participantes"]
    },
    {
        "codigo": "EV-ACAO-009",
        "nome": "Evidência: Flexibilização de Horários",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_009",
        "descricao": "Política e registros de flexibilização de jornada.",
        "como_coletar": "Documentar política aprovada e adesões.",
        "modelo_texto": "PROGRAMA DE FLEXIBILIZAÇÃO DE HORÁRIOS\n\nEMPRESA: {empresa_nome}\n\nPOLÍTICA: {politica}\nMODALIDADES: {modalidades}\nCOLABORADORES ADERENTES: {total_aderentes}",
        "formatos_aceitos": ["PDF", "XLSX"],
        "retencao_anos": 5,
        "requisitos_minimos": ["Política formalizada", "Lista de aderentes", "Regras de flexibilização"]
    },
    {
        "codigo": "EV-ACAO-010",
        "nome": "Evidência: Pesquisa de Clima Organizacional",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_010",
        "descricao": "Resultados e análises da pesquisa de clima.",
        "como_coletar": "Consolidar resultados e elaborar relatório.",
        "modelo_texto": "PESQUISA DE CLIMA ORGANIZACIONAL\n\nEMPRESA: {empresa_nome}\nPERÍODO: {periodo}\n\nPARTICIPAÇÃO: {percentual_participacao}%\nÍNDICE GERAL: {indice_geral}\nPONTOS FORTES: {pontos_fortes}\nOPORTUNIDADES: {oportunidades}",
        "formatos_aceitos": ["PDF", "XLSX", "dashboard"],
        "retencao_anos": 5,
        "requisitos_minimos": ["Taxa de participação", "Resultados consolidados", "Plano de ação derivado"]
    },
    {
        "codigo": "EV-ACAO-011",
        "nome": "Evidência: Mentoria entre Pares",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_011",
        "descricao": "Programa de mentoria e desenvolvimento entre colaboradores.",
        "como_coletar": "Registrar duplas de mentoria e sessões realizadas.",
        "modelo_texto": "PROGRAMA DE MENTORIA ENTRE PARES\n\nEMPRESA: {empresa_nome}\n\nDUPLAS FORMADAS: {total_duplas}\nSESSÕES REALIZADAS: {sessoes}\nTEMAS ABORDADOS: {temas}",
        "formatos_aceitos": ["PDF", "XLSX"],
        "retencao_anos": 2,
        "requisitos_minimos": ["Lista de mentores/mentorados", "Registro de sessões", "Feedback dos participantes"]
    },
    {
        "codigo": "EV-ACAO-012",
        "nome": "Evidência: Ginástica Laboral",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_012",
        "descricao": "Programa de ginástica laboral e atividades físicas.",
        "como_coletar": "Registrar sessões, participação e profissional responsável.",
        "modelo_texto": "PROGRAMA DE GINÁSTICA LABORAL\n\nEMPRESA: {empresa_nome}\n\nFREQUÊNCIA: {frequencia}\nPROFISSIONAL: {profissional}\nMÉDIA PARTICIPANTES: {media_participantes}",
        "formatos_aceitos": ["PDF", "fotos", "lista_presenca"],
        "retencao_anos": 2,
        "requisitos_minimos": ["Cronograma de sessões", "Registro de participação", "Qualificação do profissional"]
    },
    {
        "codigo": "EV-ACAO-013",
        "nome": "Evidência: Programa de Qualidade de Vida",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_013",
        "descricao": "Iniciativas de qualidade de vida no trabalho.",
        "como_coletar": "Documentar ações realizadas e impacto.",
        "modelo_texto": "PROGRAMA DE QUALIDADE DE VIDA\n\nEMPRESA: {empresa_nome}\nPERÍODO: {periodo}\n\nAÇÕES REALIZADAS: {acoes}\nCOLABORADORES BENEFICIADOS: {beneficiados}\nRESULTADOS: {resultados}",
        "formatos_aceitos": ["PDF", "fotos", "relatorios"],
        "retencao_anos": 2,
        "requisitos_minimos": ["Lista de ações", "Métricas de participação", "Avaliação de impacto"]
    },
    {
        "codigo": "EV-ACAO-014",
        "nome": "Evidência: Canal de Sugestões Anônimas",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_014",
        "descricao": "Implementação e gestão do canal de sugestões.",
        "como_coletar": "Registrar sugestões recebidas e tratamento dado.",
        "modelo_texto": "CANAL DE SUGESTÕES ANÔNIMAS\n\nEMPRESA: {empresa_nome}\nPERÍODO: {periodo}\n\nSUGESTÕES RECEBIDAS: {total}\nSUGESTÕES IMPLEMENTADAS: {implementadas}\nEM ANÁLISE: {em_analise}",
        "formatos_aceitos": ["PDF", "XLSX"],
        "retencao_anos": 2,
        "requisitos_minimos": ["Estatísticas de sugestões", "Tratamento dado", "Feedback aos colaboradores"]
    },
    {
        "codigo": "EV-ACAO-015",
        "nome": "Evidência: Treinamento em Inteligência Emocional",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_015",
        "descricao": "Capacitação em inteligência emocional.",
        "como_coletar": "Registrar treinamentos e avaliações.",
        "modelo_texto": "TREINAMENTO INTELIGÊNCIA EMOCIONAL\n\nEMPRESA: {empresa_nome}\nDATA: {data}\n\nCONTEÚDO: {conteudo}\nPARTICIPANTES: {participantes}\nAVALIAÇÃO: {avaliacao}",
        "formatos_aceitos": ["PDF", "lista_presenca", "certificados"],
        "retencao_anos": 5,
        "requisitos_minimos": ["Conteúdo programático", "Lista de presença", "Avaliação de aprendizado"]
    },
    {
        "codigo": "EV-ACAO-016",
        "nome": "Evidência: Mediação de Conflitos",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_016",
        "descricao": "Processos de mediação de conflitos interpessoais.",
        "como_coletar": "Registrar casos mediados (de forma anônima) e resultados.",
        "modelo_texto": "RELATÓRIO DE MEDIAÇÃO DE CONFLITOS\n\nEMPRESA: {empresa_nome}\nPERÍODO: {periodo}\n\nCASOS ATENDIDOS: {total_casos}\nRESOLVIDOS: {resolvidos}\nEM ACOMPANHAMENTO: {acompanhamento}",
        "formatos_aceitos": ["PDF"],
        "retencao_anos": 5,
        "requisitos_minimos": ["Estatísticas anônimas", "Taxa de resolução", "Metodologia utilizada"]
    },
    {
        "codigo": "EV-ACAO-017",
        "nome": "Evidência: Programa de Desenvolvimento de Carreira",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_017",
        "descricao": "Planos de desenvolvimento individual de carreira.",
        "como_coletar": "Documentar PDIs elaborados e acompanhamento.",
        "modelo_texto": "PROGRAMA DE DESENVOLVIMENTO DE CARREIRA\n\nEMPRESA: {empresa_nome}\nPERÍODO: {periodo}\n\nPDIs ELABORADOS: {total_pdis}\nEM EXECUÇÃO: {em_execucao}\nCONCLUÍDOS: {concluidos}",
        "formatos_aceitos": ["PDF", "XLSX"],
        "retencao_anos": 5,
        "requisitos_minimos": ["Metodologia de PDI", "Estatísticas de acompanhamento", "Evolução dos colaboradores"]
    },
    {
        "codigo": "EV-ACAO-018",
        "nome": "Evidência: Espaços de Convivência",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_018",
        "descricao": "Criação ou melhoria de espaços de convivência.",
        "como_coletar": "Documentar espaços criados/reformados e utilização.",
        "modelo_texto": "ESPAÇOS DE CONVIVÊNCIA\n\nEMPRESA: {empresa_nome}\n\nESPAÇOS DISPONÍVEIS: {espacos}\nCAPACIDADE: {capacidade}\nUTILIZAÇÃO MÉDIA: {utilizacao}",
        "formatos_aceitos": ["PDF", "fotos", "plantas"],
        "retencao_anos": 2,
        "requisitos_minimos": ["Fotos dos espaços", "Regras de utilização", "Feedback dos colaboradores"]
    },
    {
        "codigo": "EV-ACAO-019",
        "nome": "Evidência: Apoio Psicológico Profissional",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_019",
        "descricao": "Programa de apoio psicológico aos colaboradores.",
        "como_coletar": "Registrar parceria/convênio e estatísticas de uso (anônimas).",
        "modelo_texto": "PROGRAMA DE APOIO PSICOLÓGICO\n\nEMPRESA: {empresa_nome}\nPERÍODO: {periodo}\n\nPARCEIRO: {parceiro}\nATENDIMENTOS: {total_atendimentos}\nSATISFAÇÃO: {satisfacao}%",
        "formatos_aceitos": ["PDF", "contrato"],
        "retencao_anos": 5,
        "requisitos_minimos": ["Contrato/parceria formalizada", "Estatísticas anônimas de uso", "Avaliação de satisfação"]
    },
    {
        "codigo": "EV-ACAO-020",
        "nome": "Evidência: Revisão de Processos de Trabalho",
        "relacionado_tipo": "acao",
        "relacionado_id": "acao_020",
        "descricao": "Mapeamento e otimização de processos de trabalho.",
        "como_coletar": "Documentar processos revisados e melhorias implementadas.",
        "modelo_texto": "REVISÃO DE PROCESSOS DE TRABALHO\n\nEMPRESA: {empresa_nome}\nSETOR: {setor}\n\nPROCESSOS MAPEADOS: {mapeados}\nMELHORIAS IMPLEMENTADAS: {melhorias}\nIMPACTO: {impacto}",
        "formatos_aceitos": ["PDF", "fluxogramas", "BPMN"],
        "retencao_anos": 5,
        "requisitos_minimos": ["Mapeamento antes/depois", "Lista de melhorias", "Métricas de impacto"]
    },
]

# ============================================================
# TEMPLATES DA TRILHA DE CAMPANHA (14 templates)
# ============================================================
TEMPLATES_TRILHA_CAMPANHA = [
    {
        "codigo": "EV-TRILHA-001",
        "nome": "Abertura de Campanha NR-1",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "abertura_campanha",
        "descricao": "Registro formal da abertura de campanha de avaliação de riscos psicossociais.",
        "como_coletar": "Gerar automaticamente ao iniciar campanha na plataforma ou registrar manualmente.",
        "modelo_texto": """
TERMO DE ABERTURA DE CAMPANHA NR-1
==================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}

CAMPANHA: {nome_campanha}
DATA DE ABERTURA: {data_abertura}
PERÍODO DE AVALIAÇÃO: {data_inicio} a {data_fim}

SETORES PARTICIPANTES:
{setores_participantes}

TOTAL DE COLABORADORES: {total_colaboradores}

RESPONSÁVEL PELA CAMPANHA:
Nome: {responsavel_nome}
Cargo: {responsavel_cargo}

OBJETIVOS:
{objetivos}

________________________
{responsavel_nome}
Responsável pela Campanha

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "assinatura_digital"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Data de abertura",
            "Setores participantes",
            "Responsável identificado",
            "Período definido"
        ]
    },
    {
        "codigo": "EV-TRILHA-002",
        "nome": "Envio de Link de Participação",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "envio_link",
        "descricao": "Registro do envio do link de avaliação aos colaboradores.",
        "como_coletar": "Exportar log de envios da plataforma ou registrar comunicados enviados.",
        "modelo_texto": """
REGISTRO DE ENVIO DE CONVITES
=============================

EMPRESA: {empresa_nome}
CAMPANHA: {nome_campanha}

DATA DO ENVIO: {data_envio}
HORA: {hora_envio}

DESTINATÁRIOS:
- Total de colaboradores: {total_colaboradores}
- Emails enviados: {emails_enviados}
- SMS enviados: {sms_enviados}

CONTEÚDO DO CONVITE:
{conteudo_convite}

LINK DISPONIBILIZADO:
{link_avaliacao}

PRAZO PARA RESPOSTA: {prazo_resposta}

ANEXOS:
- Print do email/comunicado
- Log de envios
{anexos}

________________________
{responsavel_envio}
Responsável pelo Envio

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "print_email", "log_sistema"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Data e hora do envio",
            "Quantidade de destinatários",
            "Conteúdo do convite",
            "Log de envios"
        ]
    },
    {
        "codigo": "EV-TRILHA-003",
        "nome": "Taxa de Participação",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "participacao",
        "descricao": "Registro da taxa de adesão à avaliação de riscos psicossociais.",
        "como_coletar": "Extrair relatório de participação da plataforma ao final da campanha.",
        "modelo_texto": """
RELATÓRIO DE PARTICIPAÇÃO
=========================

EMPRESA: {empresa_nome}
CAMPANHA: {nome_campanha}
PERÍODO: {data_inicio} a {data_fim}

MÉTRICAS DE PARTICIPAÇÃO:
- Total de convidados: {total_convidados}
- Respostas recebidas: {total_respostas}
- Taxa de participação: {taxa_participacao}%

PARTICIPAÇÃO POR SETOR:
{participacao_por_setor}

ANÁLISE:
{analise_participacao}

AÇÕES PARA AUMENTAR ADESÃO (se < 70%):
{acoes_adesao}

ANEXOS:
- Relatório detalhado
- Gráficos de participação
{anexos}

________________________
{responsavel_campanha}
Responsável pela Campanha

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "relatorio_sistema"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Taxa de participação",
            "Participação por setor",
            "Total de respostas",
            "Período da campanha"
        ]
    },
    {
        "codigo": "EV-TRILHA-004",
        "nome": "Relatório de Resultados",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "relatorio_resultados",
        "descricao": "Relatório consolidado dos resultados da avaliação de riscos psicossociais.",
        "como_coletar": "Gerar automaticamente pela plataforma ou consolidar dados manualmente.",
        "modelo_texto": """
RELATÓRIO DE RESULTADOS - AVALIAÇÃO NR-1
========================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
CAMPANHA: {nome_campanha}
DATA DO RELATÓRIO: {data_relatorio}

RESUMO EXECUTIVO:
{resumo_executivo}

NÍVEL DE RISCO GERAL: {nivel_risco_geral}

RESULTADOS POR DIMENSÃO:
{resultados_dimensoes}

RESULTADOS POR SETOR:
{resultados_setores}

PRINCIPAIS FATORES DE RISCO:
{fatores_risco}

PONTOS DE ATENÇÃO:
{pontos_atencao}

RECOMENDAÇÕES:
{recomendacoes}

________________________
{responsavel_analise}
Responsável pela Análise

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "relatorio_sistema"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Nível de risco geral",
            "Resultados por setor",
            "Fatores de risco identificados",
            "Recomendações"
        ]
    },
    {
        "codigo": "EV-TRILHA-005",
        "nome": "Plano de Ação",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "plano_acao",
        "descricao": "Plano de ação para tratamento dos riscos identificados.",
        "como_coletar": "Registrar plano definido pela empresa com base nos resultados.",
        "modelo_texto": """
PLANO DE AÇÃO - TRATAMENTO DE RISCOS
====================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
DATA: {data_plano}
CAMPANHA DE ORIGEM: {campanha_origem}

AÇÕES DEFINIDAS:

AÇÃO 1:
- Descrição: {acao_1_descricao}
- Responsável: {acao_1_responsavel}
- Prazo: {acao_1_prazo}
- Status: {acao_1_status}

AÇÃO 2:
- Descrição: {acao_2_descricao}
- Responsável: {acao_2_responsavel}
- Prazo: {acao_2_prazo}
- Status: {acao_2_status}

{acoes_adicionais}

CRONOGRAMA GERAL:
{cronograma}

RECURSOS NECESSÁRIOS:
{recursos}

INDICADORES DE ACOMPANHAMENTO:
{indicadores}

________________________
{responsavel_plano}
Responsável pelo Plano

________________________
{diretor_aprovacao}
Diretor Aprovador

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "XLSX", "sistema"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Ações específicas",
            "Responsáveis definidos",
            "Prazos estabelecidos",
            "Assinatura de aprovação"
        ]
    },
    {
        "codigo": "EV-TRILHA-006",
        "nome": "Ata de Apresentação de Resultados",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "ata_apresentacao",
        "descricao": "Ata da reunião de apresentação dos resultados à direção.",
        "como_coletar": "Registrar reunião onde resultados foram apresentados e discutidos.",
        "modelo_texto": """
ATA DE REUNIÃO - APRESENTAÇÃO DE RESULTADOS NR-1
================================================

EMPRESA: {empresa_nome}
DATA: {data_reuniao}
HORÁRIO: {horario_inicio} às {horario_fim}
LOCAL: {local}

PARTICIPANTES:
{lista_participantes}

PAUTA:
1. Apresentação dos resultados da avaliação NR-1
2. Discussão dos principais achados
3. Definição de próximos passos

RESULTADOS APRESENTADOS:
{resumo_resultados}

DISCUSSÕES:
{discussoes}

DELIBERAÇÕES:
{deliberacoes}

PRÓXIMOS PASSOS:
{proximos_passos}

ANEXOS:
- Apresentação utilizada
- Relatório de resultados
{anexos}

________________________
{secretario}
Secretário da Reunião

Assinaturas dos participantes:
{assinaturas}

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "assinatura_digital"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Lista de participantes",
            "Resultados apresentados",
            "Deliberações",
            "Assinaturas"
        ]
    },
    {
        "codigo": "EV-TRILHA-007",
        "nome": "Registro de Comunicação no Portal",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "comunicacao_portal",
        "descricao": "Registro de comunicados publicados no Portal do Colaborador.",
        "como_coletar": "Exportar logs/prints das publicações feitas no portal.",
        "modelo_texto": """
REGISTRO DE COMUNICAÇÃO - PORTAL DO COLABORADOR
===============================================

EMPRESA: {empresa_nome}
DATA DA PUBLICAÇÃO: {data_publicacao}

TIPO: {tipo_publicacao}
TÍTULO: {titulo_publicacao}

CONTEÚDO:
{conteudo_publicacao}

ALCANCE:
- Visualizações: {visualizacoes}
- Interações: {interacoes}

PÚBLICO-ALVO:
{publico_alvo}

ANEXOS:
- Print da publicação
- Métricas de engajamento
{anexos}

________________________
{responsavel_comunicacao}
Comunicação Interna

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "print_portal", "relatorio_metricas"],
        "retencao_anos": 2,
        "requisitos_minimos": [
            "Data da publicação",
            "Conteúdo publicado",
            "Métricas de alcance"
        ]
    },
    {
        "codigo": "EV-TRILHA-008",
        "nome": "Registros de Telemedicina",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "telemedicina",
        "descricao": "Registro estatístico (anônimo) dos atendimentos de telemedicina.",
        "como_coletar": "Exportar relatório estatístico da fila de telemedicina processada.",
        "modelo_texto": """
RELATÓRIO DE TELEMEDICINA - DADOS ESTATÍSTICOS
==============================================

EMPRESA: {empresa_nome}
PERÍODO: {data_inicio} a {data_fim}

MÉTRICAS GERAIS:
- Cadastros recebidos: {cadastros_recebidos}
- Cadastros processados: {cadastros_processados}
- Taxa de processamento: {taxa_processamento}%

DISTRIBUIÇÃO POR SETOR:
{distribuicao_setores}

TEMPO MÉDIO DE PROCESSAMENTO: {tempo_medio_processamento}

OBSERVAÇÕES:
{observacoes}

*Este relatório contém apenas dados estatísticos agregados,
sem identificação individual de colaboradores.

________________________
{responsavel_saude}
Saúde Ocupacional

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "relatorio_sistema"],
        "retencao_anos": 20,
        "requisitos_minimos": [
            "Período do relatório",
            "Métricas agregadas",
            "Sem identificação individual",
            "Assinatura do responsável"
        ]
    },
    {
        "codigo": "EV-TRILHA-009",
        "nome": "Eventos e Ações de Bem-estar",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "eventos_bem_estar",
        "descricao": "Registro de eventos e ações de bem-estar realizados.",
        "como_coletar": "Documentar cada evento com fotos, lista de presença e avaliação.",
        "modelo_texto": """
REGISTRO DE EVENTO DE BEM-ESTAR
===============================

EMPRESA: {empresa_nome}
DATA DO EVENTO: {data_evento}

NOME DO EVENTO: {nome_evento}
TIPO: {tipo_evento}
LOCAL: {local}

DESCRIÇÃO:
{descricao_evento}

PARTICIPANTES: {qtd_participantes}
{lista_participantes}

AVALIAÇÃO:
Satisfação média: {satisfacao}/10
Feedbacks: {feedbacks}

ANEXOS:
- Fotos do evento
- Lista de presença
{anexos}

________________________
{organizador}
Organizador

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "JPG", "PNG", "lista_presenca"],
        "retencao_anos": 2,
        "requisitos_minimos": [
            "Data e descrição do evento",
            "Fotos",
            "Lista de participantes",
            "Avaliação"
        ]
    },
    {
        "codigo": "EV-TRILHA-010",
        "nome": "Dossiê da Campanha",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "dossie_campanha",
        "descricao": "Dossiê consolidado com todas as evidências da campanha.",
        "como_coletar": "Compilar todas as evidências da trilha em um documento único.",
        "modelo_texto": """
DOSSIÊ DE CAMPANHA NR-1
=======================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
CAMPANHA: {nome_campanha}
PERÍODO: {data_inicio} a {data_fim}

ÍNDICE DO DOSSIÊ:

1. Termo de Abertura
2. Comunicados de Convite
3. Relatório de Participação
4. Relatório de Resultados
5. Plano de Ação
6. Atas de Reunião
7. Evidências de Implementação
8. Relatório de Acompanhamento

RESUMO DA CAMPANHA:
{resumo_campanha}

PRINCIPAIS RESULTADOS:
{principais_resultados}

AÇÕES IMPLEMENTADAS:
{acoes_implementadas}

STATUS ATUAL: {status_atual}

________________________
{responsavel_campanha}
Responsável pela Campanha

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Índice completo",
            "Todas as evidências anexas",
            "Resumo da campanha",
            "Assinatura do responsável"
        ]
    },
    {
        "codigo": "EV-TRILHA-011",
        "nome": "Agenda de Pulso/Acompanhamento",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "agenda_pulso",
        "descricao": "Cronograma de avaliações de pulso e acompanhamento.",
        "como_coletar": "Documentar agenda definida e registrar cada pulso realizado.",
        "modelo_texto": """
AGENDA DE ACOMPANHAMENTO - PULSOS NR-1
======================================

EMPRESA: {empresa_nome}
ANO: {ano}

CRONOGRAMA DE PULSOS:
{cronograma_pulsos}

REGISTRO DE PULSO:
Data: {data_pulso}
Tipo: {tipo_pulso}
Participação: {participacao}%

RESULTADOS:
{resultados_pulso}

COMPARATIVO COM ANTERIOR:
{comparativo}

TENDÊNCIAS:
{tendencias}

PRÓXIMO PULSO: {proximo_pulso}

________________________
{responsavel_pulsos}
Responsável

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "relatorio_sistema"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Cronograma definido",
            "Resultados de cada pulso",
            "Comparativo histórico"
        ]
    },
    {
        "codigo": "EV-TRILHA-012",
        "nome": "Feedback de Colaboradores",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "feedback_colaboradores",
        "descricao": "Registro de feedbacks recebidos dos colaboradores sobre ações implementadas.",
        "como_coletar": "Consolidar feedbacks de enquetes, sugestões e canais de comunicação.",
        "modelo_texto": """
CONSOLIDAÇÃO DE FEEDBACK - COLABORADORES
========================================

EMPRESA: {empresa_nome}
PERÍODO: {data_inicio} a {data_fim}

FONTES DE FEEDBACK:
- Enquetes do portal: {qtd_enquetes}
- Caixa de sugestões: {qtd_sugestoes}
- Reuniões de feedback: {qtd_reunioes}

TEMAS MAIS FREQUENTES:
{temas_frequentes}

PERCEPÇÃO SOBRE AÇÕES IMPLEMENTADAS:
{percepcao_acoes}

SUGESTÕES DE MELHORIA:
{sugestoes_melhoria}

AÇÕES TOMADAS COM BASE NO FEEDBACK:
{acoes_tomadas}

________________________
{responsavel_feedback}
Responsável

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "relatorio_sistema", "planilha"],
        "retencao_anos": 2,
        "requisitos_minimos": [
            "Fontes de feedback",
            "Consolidação dos temas",
            "Ações tomadas"
        ]
    },
    {
        "codigo": "EV-TRILHA-013",
        "nome": "Relatório de Encerramento",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "encerramento_campanha",
        "descricao": "Relatório final de encerramento da campanha com lições aprendidas.",
        "como_coletar": "Elaborar ao final da campanha consolidando resultados e aprendizados.",
        "modelo_texto": """
RELATÓRIO DE ENCERRAMENTO DE CAMPANHA
=====================================

EMPRESA: {empresa_nome}
CAMPANHA: {nome_campanha}
PERÍODO: {data_inicio} a {data_fim}

RESUMO EXECUTIVO:
{resumo_executivo}

OBJETIVOS ALCANÇADOS:
{objetivos_alcancados}

MÉTRICAS FINAIS:
- Participação: {participacao_final}%
- Ações implementadas: {acoes_implementadas}
- Redução de risco: {reducao_risco}

LIÇÕES APRENDIDAS:
{licoes_aprendidas}

RECOMENDAÇÕES PARA PRÓXIMA CAMPANHA:
{recomendacoes}

STATUS: ENCERRADA

________________________
{responsavel_campanha}
Responsável pela Campanha

________________________
{diretor_aprovacao}
Diretor

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "assinatura_digital"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Métricas finais",
            "Objetivos alcançados",
            "Lições aprendidas",
            "Assinaturas"
        ]
    },
    {
        "codigo": "EV-TRILHA-014",
        "nome": "Registro de Indicadores",
        "relacionado_tipo": "trilha_campanha",
        "relacionado_id": "indicadores",
        "descricao": "Registro periódico dos indicadores de saúde psicossocial.",
        "como_coletar": "Exportar dashboard de indicadores mensalmente.",
        "modelo_texto": """
REGISTRO DE INDICADORES PSICOSSOCIAIS
=====================================

EMPRESA: {empresa_nome}
PERÍODO: {mes}/{ano}

INDICADORES PRINCIPAIS:
1. Nível de risco geral: {risco_geral}%
2. Taxa de absenteísmo: {absenteismo}%
3. Turnover: {turnover}%
4. Afastamentos por CID-F: {afastamentos_cid_f}
5. Denúncias recebidas: {denuncias}
6. Satisfação média: {satisfacao}/10

COMPARATIVO MÊS ANTERIOR:
{comparativo}

SETORES EM ALERTA:
{setores_alerta}

AÇÕES EM ANDAMENTO:
{acoes_andamento}

________________________
{responsavel_indicadores}
Responsável

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "dashboard", "XLSX"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Indicadores do período",
            "Comparativo histórico",
            "Setores em alerta"
        ]
    },
]

# ============================================================
# TEMPLATES OBRIGATÓRIOS
# ============================================================
TEMPLATES_OBRIGATORIOS = [
    {
        "codigo": "EV-OBR-001",
        "nome": "PGR - Programa de Gerenciamento de Riscos",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "pgr",
        "descricao": "Documento obrigatório que identifica e avalia riscos ocupacionais, incluindo psicossociais.",
        "como_coletar": "Elaborar ou atualizar PGR incluindo seção de riscos psicossociais conforme NR-1.",
        "modelo_texto": """
PGR - PROGRAMA DE GERENCIAMENTO DE RISCOS
=========================================
(Seção: Riscos Psicossociais - NR-1)

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
DATA DE ELABORAÇÃO: {data_elaboracao}
RESPONSÁVEL TÉCNICO: {responsavel_tecnico}
REGISTRO: {registro_profissional}

1. IDENTIFICAÇÃO DE RISCOS PSICOSSOCIAIS

1.1 Metodologia utilizada: {metodologia}
1.2 Riscos identificados:
{riscos_identificados}

2. AVALIAÇÃO DE RISCOS

{matriz_riscos}

3. MEDIDAS DE CONTROLE

{medidas_controle}

4. PLANO DE AÇÃO

{plano_acao}

5. MONITORAMENTO

{plano_monitoramento}

________________________
{responsavel_tecnico}
Responsável Técnico

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "documento_tecnico"],
        "retencao_anos": 20,
        "requisitos_minimos": [
            "Identificação de riscos psicossociais",
            "Matriz de avaliação",
            "Medidas de controle",
            "Plano de monitoramento",
            "Assinatura do responsável técnico"
        ]
    },
    {
        "codigo": "EV-OBR-002",
        "nome": "Política de Prevenção ao Assédio",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "politica_assedio",
        "descricao": "Política formal de prevenção ao assédio moral e sexual.",
        "como_coletar": "Elaborar política, aprovar com diretoria, comunicar aos colaboradores.",
        "modelo_texto": """
POLÍTICA DE PREVENÇÃO AO ASSÉDIO
================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
VERSÃO: {versao}
APROVAÇÃO: {data_aprovacao}

1. OBJETIVO
{objetivo}

2. DEFINIÇÕES
2.1 Assédio Moral: {definicao_assedio_moral}
2.2 Assédio Sexual: {definicao_assedio_sexual}

3. ABRANGÊNCIA
{abrangencia}

4. CANAIS DE DENÚNCIA
{canais_denuncia}

5. PROCEDIMENTO DE APURAÇÃO
{procedimento_apuracao}

6. SANÇÕES
{sancoes}

7. PROTEÇÃO AO DENUNCIANTE
{protecao_denunciante}

8. RESPONSABILIDADES
{responsabilidades}

APROVAÇÕES:

________________________
{diretor_rh}
Diretor de RH

________________________
{diretor_juridico}
Diretor Jurídico

________________________
{ceo}
CEO

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "assinatura_digital"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Definições claras",
            "Canais de denúncia",
            "Procedimento de apuração",
            "Sanções previstas",
            "Assinaturas da direção"
        ]
    },
    {
        "codigo": "EV-OBR-003",
        "nome": "PCMSO - Riscos Psicossociais",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "pcmso",
        "descricao": "Seção do PCMSO dedicada aos riscos psicossociais e saúde mental.",
        "como_coletar": "Solicitar ao médico do trabalho inclusão/atualização da seção de riscos psicossociais.",
        "modelo_texto": """
PCMSO - SEÇÃO RISCOS PSICOSSOCIAIS
==================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
MÉDICO COORDENADOR: {medico_coordenador}
CRM: {crm}

1. RISCOS PSICOSSOCIAIS IDENTIFICADOS
{riscos_identificados}

2. EXAMES E AVALIAÇÕES
{exames_previstos}

3. CRITÉRIOS DE APTIDÃO
{criterios_aptidao}

4. AFASTAMENTOS CID-F (HISTÓRICO)
{historico_afastamentos}

5. AÇÕES PREVENTIVAS
{acoes_preventivas}

6. ENCAMINHAMENTOS
{procedimentos_encaminhamento}

________________________
{medico_coordenador}
Médico do Trabalho
CRM: {crm}

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "documento_medico"],
        "retencao_anos": 20,
        "requisitos_minimos": [
            "Assinatura do médico do trabalho",
            "Riscos psicossociais incluídos",
            "Exames previstos",
            "Histórico de afastamentos"
        ]
    },
    {
        "codigo": "EV-OBR-004",
        "nome": "Relatório NR-1 Anual",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "relatorio_anual",
        "descricao": "Relatório anual consolidado de gestão de riscos psicossociais.",
        "como_coletar": "Consolidar ao final de cada ano todas as ações e resultados.",
        "modelo_texto": """
RELATÓRIO ANUAL NR-1 - RISCOS PSICOSSOCIAIS
===========================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
ANO: {ano}

1. RESUMO EXECUTIVO
{resumo_executivo}

2. CAMPANHAS REALIZADAS
{campanhas_realizadas}

3. PRINCIPAIS RESULTADOS
{principais_resultados}

4. AÇÕES IMPLEMENTADAS
{acoes_implementadas}

5. INDICADORES
{indicadores_anuais}

6. INVESTIMENTOS
{investimentos}

7. CONCLUSÕES
{conclusoes}

8. PLANO PARA PRÓXIMO ANO
{plano_proximo_ano}

________________________
{responsavel_nr1}
Responsável NR-1

________________________
{diretor}
Diretor

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Resumo do ano",
            "Campanhas e resultados",
            "Ações implementadas",
            "Indicadores",
            "Assinaturas"
        ]
    },
    {
        "codigo": "EV-OBR-005",
        "nome": "Registro de Ouvidoria/Denúncias",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "ouvidoria",
        "descricao": "Registro formal de todas as denúncias recebidas e seu tratamento.",
        "como_coletar": "Manter registro atualizado de todas as manifestações recebidas.",
        "modelo_texto": """
REGISTRO DE OUVIDORIA/DENÚNCIAS
===============================

EMPRESA: {empresa_nome}
PERÍODO: {periodo}

RESUMO ESTATÍSTICO:
- Total de manifestações: {total_manifestacoes}
- Denúncias: {qtd_denuncias}
- Sugestões: {qtd_sugestoes}
- Reclamações: {qtd_reclamacoes}
- Elogios: {qtd_elogios}

STATUS DE TRATAMENTO:
- Resolvidas: {qtd_resolvidas}
- Em andamento: {qtd_andamento}
- Prazo médio de resolução: {prazo_medio} dias

PRINCIPAIS TEMAS:
{principais_temas}

AÇÕES TOMADAS:
{acoes_tomadas}

*Registro individual das manifestações em arquivo separado (sigilo)

________________________
{responsavel_ouvidoria}
Responsável pela Ouvidoria

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "sistema", "planilha_sigilosa"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Estatísticas de manifestações",
            "Status de tratamento",
            "Principais temas",
            "Ações tomadas"
        ]
    },
    # --- TEMPLATES OBRIGATÓRIOS ADICIONAIS (7.1) ---
    {
        "codigo": "EV-OBR-006",
        "nome": "Plano de Ação de Conformidade NR-1",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "plano_conformidade",
        "descricao": "Plano de ação documentado para adequação e conformidade com a NR-1.",
        "como_coletar": "Elaborar plano com base nos resultados da avaliação de riscos psicossociais.",
        "modelo_texto": """
PLANO DE AÇÃO DE CONFORMIDADE NR-1
==================================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}
DATA DE ELABORAÇÃO: {data_elaboracao}
RESPONSÁVEL: {responsavel_nome}

DIAGNÓSTICO INICIAL:
- Campanha de origem: {campanha_origem}
- Nível de risco identificado: {nivel_risco_geral}%
- Setores críticos: {setores_criticos}

AÇÕES PLANEJADAS:

1. {acao_1}
   - Responsável: {resp_1}
   - Prazo: {prazo_1}
   - Status: {status_1}

2. {acao_2}
   - Responsável: {resp_2}
   - Prazo: {prazo_2}
   - Status: {status_2}

3. {acao_3}
   - Responsável: {resp_3}
   - Prazo: {prazo_3}
   - Status: {status_3}

{acoes_adicionais}

CRONOGRAMA GERAL:
{cronograma}

INDICADORES DE ACOMPANHAMENTO:
{indicadores}

PRÓXIMA REVISÃO: {data_revisao}

________________________
{responsavel_nome}
Responsável pelo Plano

________________________
{diretor_aprovador}
Diretor Aprovador

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "XLSX", "assinatura_digital"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Diagnóstico inicial com campanha de origem",
            "Lista de ações com responsáveis e prazos",
            "Cronograma de implementação",
            "Indicadores de acompanhamento",
            "Assinatura do responsável e diretor"
        ]
    },
    {
        "codigo": "EV-OBR-007",
        "nome": "Ata de Reunião do Comitê NR-1",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "ata_comite",
        "descricao": "Atas das reuniões do comitê de acompanhamento de riscos psicossociais.",
        "como_coletar": "Registrar cada reunião do comitê com pauta, participantes e deliberações.",
        "modelo_texto": """
ATA DE REUNIÃO - COMITÊ NR-1
============================

EMPRESA: {empresa_nome}
DATA: {data_reuniao}
HORÁRIO: {horario_inicio} às {horario_fim}
LOCAL: {local}

PARTICIPANTES:
{lista_participantes}

AUSENTES JUSTIFICADOS:
{ausentes}

PAUTA:
{pauta}

INDICADORES APRESENTADOS:
{indicadores_apresentados}

DISCUSSÕES:
{discussoes}

DELIBERAÇÕES:
{deliberacoes}

ENCAMINHAMENTOS:
{encaminhamentos}

PRÓXIMA REUNIÃO: {proxima_reuniao}

________________________
{secretario}
Secretário da Reunião

Assinaturas dos participantes:
{assinaturas}

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "assinatura_digital"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Data, local e participantes",
            "Pauta da reunião",
            "Indicadores apresentados",
            "Deliberações documentadas",
            "Assinaturas dos participantes"
        ]
    },
    {
        "codigo": "EV-OBR-008",
        "nome": "Ata de Reunião da CIPA (Riscos Psicossociais)",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "ata_cipa",
        "descricao": "Atas das reuniões da CIPA com pauta sobre riscos psicossociais.",
        "como_coletar": "Incluir riscos psicossociais na pauta regular da CIPA e registrar.",
        "modelo_texto": """
ATA DE REUNIÃO ORDINÁRIA DA CIPA
================================
(Pauta: Riscos Psicossociais - NR-1)

EMPRESA: {empresa_nome}
DATA: {data_reuniao}
HORÁRIO: {horario}
LOCAL: {local}

MEMBROS PRESENTES:
Representantes do Empregador:
{rep_empregador}

Representantes dos Empregados:
{rep_empregados}

PAUTA ESPECÍFICA - RISCOS PSICOSSOCIAIS:
{pauta_psicossocial}

INDICADORES APRESENTADOS:
{indicadores}

DENÚNCIAS/RECLAMAÇÕES RECEBIDAS:
{denuncias_periodo}

AÇÕES EM ANDAMENTO:
{acoes_andamento}

NOVAS PROPOSTAS:
{propostas}

DELIBERAÇÕES:
{deliberacoes}

________________________
{presidente_cipa}
Presidente da CIPA

________________________
{secretario_cipa}
Secretário da CIPA

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "assinatura_digital"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Data e participantes",
            "Pauta sobre riscos psicossociais",
            "Indicadores apresentados",
            "Deliberações",
            "Assinatura do presidente e secretário"
        ]
    },
    {
        "codigo": "EV-OBR-009",
        "nome": "Lista de Presença de Treinamentos",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "lista_presenca",
        "descricao": "Listas de presença assinadas de todos os treinamentos realizados.",
        "como_coletar": "Coletar assinatura de cada participante em cada treinamento.",
        "modelo_texto": """
LISTA DE PRESENÇA - TREINAMENTO
===============================

EMPRESA: {empresa_nome}
CNPJ: {cnpj}

DADOS DO TREINAMENTO:
Tema: {tema_treinamento}
Data: {data_treinamento}
Horário: {horario_inicio} às {horario_fim}
Carga horária: {carga_horaria}
Local/Modalidade: {local_modalidade}

INSTRUTOR/FACILITADOR:
Nome: {instrutor_nome}
Qualificação: {instrutor_qualificacao}

PARTICIPANTES:

| Nº | Nome Completo | Matrícula | Setor | Assinatura |
|----|---------------|-----------|-------|------------|
| 01 | {nome_1} | {mat_1} | {setor_1} | __________ |
| 02 | {nome_2} | {mat_2} | {setor_2} | __________ |
| 03 | {nome_3} | {mat_3} | {setor_3} | __________ |
{lista_participantes}

TOTAL DE PARTICIPANTES: {total_participantes}

________________________
{instrutor_nome}
Instrutor/Facilitador

________________________
{responsavel_rh}
RH / Gestão de Pessoas

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["PDF", "formulario_assinado"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Tema e data do treinamento",
            "Identificação do instrutor",
            "Nome completo dos participantes",
            "Assinatura de cada participante",
            "Carga horária"
        ]
    },
    {
        "codigo": "EV-OBR-010",
        "nome": "Certificados de Treinamento",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "certificados",
        "descricao": "Certificados emitidos aos participantes de treinamentos obrigatórios.",
        "como_coletar": "Emitir certificado individual para cada participante aprovado.",
        "modelo_texto": """
CERTIFICADO DE CONCLUSÃO
========================

Certificamos que

{nome_colaborador}

concluiu com aproveitamento o treinamento:

"{titulo_treinamento}"

realizado em {data_treinamento}
com carga horária de {carga_horaria} horas.

CONTEÚDO PROGRAMÁTICO:
{conteudo_programatico}

EMPRESA: {empresa_nome}
CNPJ: {cnpj}

________________________
{instrutor_nome}
Instrutor/Facilitador
{registro_instrutor}

________________________
{responsavel_rh}
RH / Gestão de Pessoas

{cidade}, {data_emissao}

Código de validação: {codigo_validacao}
""".strip(),
        "formatos_aceitos": ["PDF", "certificado_digital"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Nome completo do participante",
            "Título do treinamento",
            "Data e carga horária",
            "Conteúdo programático",
            "Assinaturas e código de validação"
        ]
    },
    {
        "codigo": "EV-OBR-011",
        "nome": "Material de Treinamento",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "material_treinamento",
        "descricao": "Material didático utilizado nos treinamentos (apresentações, apostilas).",
        "como_coletar": "Arquivar cópia do material utilizado em cada treinamento.",
        "modelo_texto": """
REGISTRO DE MATERIAL DE TREINAMENTO
===================================

EMPRESA: {empresa_nome}
TREINAMENTO: {titulo_treinamento}
DATA: {data_treinamento}

MATERIAIS UTILIZADOS:

1. Tipo: {tipo_material_1}
   Título: {titulo_1}
   Formato: {formato_1}
   Páginas/Slides: {qtd_1}

2. Tipo: {tipo_material_2}
   Título: {titulo_2}
   Formato: {formato_2}
   Páginas/Slides: {qtd_2}

{materiais_adicionais}

REFERÊNCIAS BIBLIOGRÁFICAS:
{referencias}

AUTOR/ELABORADOR:
{autor_material}

APROVADO POR:
{aprovador}

________________________
{responsavel_treinamento}
Responsável pelo Treinamento

Data: {data_registro}
""".strip(),
        "formatos_aceitos": ["PDF", "PPT", "PPTX", "DOC", "DOCX"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Identificação do treinamento",
            "Lista de materiais utilizados",
            "Formato e quantidade de páginas/slides",
            "Autor/elaborador identificado"
        ]
    },
    {
        "codigo": "EV-OBR-012",
        "nome": "Comunicado de Canais de Denúncia",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "comunicado_canais",
        "descricao": "Comunicado oficial divulgando os canais de denúncia disponíveis.",
        "como_coletar": "Publicar e arquivar comunicado com todos os canais disponíveis.",
        "modelo_texto": """
COMUNICADO INTERNO
==================
ASSUNTO: Canais de Denúncia e Ouvidoria

A {empresa_nome} informa a todos os colaboradores os canais disponíveis para manifestações, denúncias, sugestões e reclamações:

CANAIS DISPONÍVEIS:

1. E-MAIL CONFIDENCIAL
   {email_ouvidoria}

2. TELEFONE/WHATSAPP
   {telefone_ouvidoria}

3. FORMULÁRIO ONLINE
   {link_formulario}

4. CAIXA DE SUGESTÕES
   Localização: {local_caixa}

5. PRESENCIAL
   {atendimento_presencial}

GARANTIAS:
- Sigilo absoluto da identidade
- Proteção contra retaliação
- Resposta em até {prazo_resposta} dias úteis
- Possibilidade de denúncia anônima

RESPONSÁVEL PELO TRATAMENTO:
{responsavel_ouvidoria}

Dúvidas: {contato_duvidas}

{cidade}, {data_comunicado}

________________________
{diretor_rh}
Diretor de RH

________________________
{diretor_geral}
Diretor Geral
""".strip(),
        "formatos_aceitos": ["PDF", "email", "intranet", "mural"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Lista de todos os canais",
            "Garantias de sigilo",
            "Prazo de resposta",
            "Assinatura da direção",
            "Data de divulgação"
        ]
    },
    {
        "codigo": "EV-OBR-013",
        "nome": "Campanha de Conscientização",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "campanha_conscientizacao",
        "descricao": "Materiais e registros de campanhas de conscientização sobre saúde mental.",
        "como_coletar": "Documentar cada campanha com materiais, fotos e métricas de alcance.",
        "modelo_texto": """
REGISTRO DE CAMPANHA DE CONSCIENTIZAÇÃO
=======================================

EMPRESA: {empresa_nome}
PERÍODO: {data_inicio} a {data_fim}

TEMA DA CAMPANHA:
"{tema_campanha}"

OBJETIVO:
{objetivo_campanha}

MATERIAIS PRODUZIDOS:
{lista_materiais}

CANAIS DE DIVULGAÇÃO:
{canais_divulgacao}

EVENTOS REALIZADOS:
{eventos}

MÉTRICAS DE ALCANCE:
- Colaboradores impactados: {qtd_impactados}
- Visualizações digitais: {visualizacoes}
- Participantes em eventos: {participantes_eventos}

PESQUISA DE RECALL:
- % que lembram da campanha: {percentual_recall}%
- Principais mensagens absorvidas: {mensagens}

INVESTIMENTO:
{investimento}

ANEXOS:
- Fotos dos materiais
- Prints de divulgação
- Métricas detalhadas
{anexos}

________________________
{responsavel_campanha}
Comunicação Interna / RH

Data: {data_registro}
""".strip(),
        "formatos_aceitos": ["PDF", "JPG", "PNG", "MP4"],
        "retencao_anos": 2,
        "requisitos_minimos": [
            "Tema e período da campanha",
            "Materiais produzidos",
            "Métricas de alcance",
            "Fotos/prints de divulgação"
        ]
    },
    {
        "codigo": "EV-OBR-014",
        "nome": "Fotos de Eventos e Treinamentos",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "fotos_eventos",
        "descricao": "Registro fotográfico de eventos, treinamentos e ações de bem-estar.",
        "como_coletar": "Fotografar cada evento/treinamento e organizar em pasta identificada.",
        "modelo_texto": """
REGISTRO FOTOGRÁFICO - EVENTO/TREINAMENTO
=========================================

EMPRESA: {empresa_nome}
EVENTO: {nome_evento}
DATA: {data_evento}
LOCAL: {local}

DESCRIÇÃO DO EVENTO:
{descricao_evento}

FOTOS ANEXAS:
{qtd_fotos} fotos

DESCRIÇÃO DAS FOTOS:

Foto 1: {descricao_foto_1}
Foto 2: {descricao_foto_2}
Foto 3: {descricao_foto_3}
{fotos_adicionais}

PARTICIPANTES IDENTIFICADOS:
{participantes_visiveis}

OBSERVAÇÕES:
{observacoes}

AUTORIZAÇÃO DE USO DE IMAGEM:
{status_autorizacao}

________________________
{fotografo_responsavel}
Responsável pelo Registro

Data: {data_registro}
""".strip(),
        "formatos_aceitos": ["JPG", "PNG", "PDF_album"],
        "retencao_anos": 2,
        "requisitos_minimos": [
            "Identificação do evento",
            "Data e local",
            "Descrição das fotos",
            "Autorização de uso de imagem"
        ]
    },
    {
        "codigo": "EV-OBR-015",
        "nome": "Fotos de Murais e Comunicados Físicos",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "fotos_murais",
        "descricao": "Registro fotográfico de murais, cartazes e comunicados físicos.",
        "como_coletar": "Fotografar murais e comunicados afixados nos locais de trabalho.",
        "modelo_texto": """
REGISTRO DE MURAIS E COMUNICADOS FÍSICOS
========================================

EMPRESA: {empresa_nome}
DATA DO REGISTRO: {data_registro}
LOCAL: {local_mural}

TIPO DE MATERIAL:
{tipo_material}

CONTEÚDO DO MURAL/COMUNICADO:
{conteudo}

PERÍODO DE EXPOSIÇÃO:
De {data_inicio} a {data_fim}

LOCAIS DE AFIXAÇÃO:
{locais_afixacao}

PÚBLICO-ALVO:
{publico_alvo}

FOTOS ANEXAS:
{qtd_fotos} fotos

ESTADO DE CONSERVAÇÃO:
{estado_conservacao}

OBSERVAÇÕES:
{observacoes}

________________________
{responsavel_comunicacao}
Comunicação Interna

Data: {data_assinatura}
""".strip(),
        "formatos_aceitos": ["JPG", "PNG", "PDF"],
        "retencao_anos": 2,
        "requisitos_minimos": [
            "Identificação do local",
            "Conteúdo do comunicado",
            "Fotos legíveis",
            "Período de exposição"
        ]
    },
    {
        "codigo": "EV-OBR-016",
        "nome": "Termo de Ciência do Colaborador",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "termo_ciencia",
        "descricao": "Termo assinado pelo colaborador confirmando ciência das políticas NR-1.",
        "como_coletar": "Coletar assinatura de cada colaborador em termo padronizado.",
        "modelo_texto": """
TERMO DE CIÊNCIA - POLÍTICAS NR-1
=================================

Eu, {nome_colaborador}, portador do CPF {cpf}, colaborador da empresa {empresa_nome}, declaro que:

1. RECEBI e LI os seguintes documentos:
   [ ] Política de Prevenção ao Assédio Moral e Sexual
   [ ] Política de Saúde Mental no Trabalho
   [ ] Informativo sobre Canais de Denúncia
   [ ] Código de Conduta
   {documentos_adicionais}

2. ESTOU CIENTE de que:
   - A empresa possui canais de denúncia confidenciais
   - Tenho direito a um ambiente de trabalho saudável
   - Posso reportar irregularidades sem medo de retaliação
   - A empresa realiza avaliações periódicas de riscos psicossociais

3. COMPROMETO-ME a:
   - Respeitar as políticas da empresa
   - Colaborar com as avaliações de risco
   - Reportar situações inadequadas
   - Participar dos treinamentos obrigatórios

DADOS DO COLABORADOR:
Nome: {nome_colaborador}
Matrícula: {matricula}
Setor: {setor}
Cargo: {cargo}
Data de admissão: {data_admissao}

________________________
{nome_colaborador}
Colaborador

Data: {data_assinatura}
Local: {local}
""".strip(),
        "formatos_aceitos": ["PDF", "assinatura_digital", "formulario_assinado"],
        "retencao_anos": 5,
        "requisitos_minimos": [
            "Identificação completa do colaborador",
            "Lista de documentos recebidos",
            "Declaração de ciência",
            "Assinatura do colaborador",
            "Data e local"
        ]
    },
    {
        "codigo": "EV-OBR-017",
        "nome": "Registro de ASO com Avaliação Psicológica",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "aso_psicologico",
        "descricao": "Atestado de Saúde Ocupacional com avaliação de saúde mental.",
        "como_coletar": "Incluir avaliação psicológica nos exames ocupacionais.",
        "modelo_texto": """
ATESTADO DE SAÚDE OCUPACIONAL (ASO)
===================================
(Com Avaliação de Saúde Mental - NR-1)

EMPRESA: {empresa_nome}
CNPJ: {cnpj}

DADOS DO TRABALHADOR:
Nome: {nome_colaborador}
Data de nascimento: {data_nascimento}
RG: {rg}
Setor: {setor}
Cargo/Função: {cargo}

TIPO DE EXAME:
[ ] Admissional
[ ] Periódico
[ ] Retorno ao trabalho
[ ] Mudança de função
[ ] Demissional

RISCOS OCUPACIONAIS:
{riscos_ocupacionais}

EXAMES REALIZADOS:
{exames_realizados}

AVALIAÇÃO DE SAÚDE MENTAL:
Questionário aplicado: {questionario}
Resultado: {resultado_psicologico}
Observações: {observacoes_psicologicas}

CONCLUSÃO:
{conclusao}

[ ] APTO para a função
[ ] APTO com restrições: {restricoes}
[ ] INAPTO para a função

________________________
{medico_nome}
Médico do Trabalho
CRM: {crm}

Data: {data_exame}
""".strip(),
        "formatos_aceitos": ["PDF", "sistema_sso"],
        "retencao_anos": 20,
        "requisitos_minimos": [
            "Identificação do trabalhador",
            "Tipo de exame",
            "Avaliação de saúde mental incluída",
            "Conclusão e aptidão",
            "Assinatura do médico com CRM"
        ]
    },
    {
        "codigo": "EV-OBR-018",
        "nome": "Relatório de Afastamentos por Saúde Mental",
        "relacionado_tipo": "obrigatoria",
        "relacionado_id": "afastamentos_saude_mental",
        "descricao": "Relatório estatístico de afastamentos relacionados a transtornos mentais.",
        "como_coletar": "Consolidar dados de afastamentos por CID F (transtornos mentais).",
        "modelo_texto": """
RELATÓRIO DE AFASTAMENTOS - SAÚDE MENTAL
========================================

EMPRESA: {empresa_nome}
PERÍODO: {data_inicio} a {data_fim}

RESUMO ESTATÍSTICO:
- Total de afastamentos no período: {total_afastamentos}
- Afastamentos por CID F: {afastamentos_cid_f}
- Percentual do total: {percentual_cid_f}%

DISTRIBUIÇÃO POR CID:
{distribuicao_cid}

DISTRIBUIÇÃO POR SETOR:
{distribuicao_setor}

TEMPO MÉDIO DE AFASTAMENTO:
- Geral: {tempo_medio_geral} dias
- CID F: {tempo_medio_cid_f} dias

COMPARATIVO COM PERÍODO ANTERIOR:
{comparativo}

ANÁLISE:
{analise}

AÇÕES RECOMENDADAS:
{acoes_recomendadas}

*Dados estatísticos e anônimos - sem identificação individual

________________________
{medico_trabalho}
Médico do Trabalho

________________________
{responsavel_rh}
RH

Data: {data_relatorio}
""".strip(),
        "formatos_aceitos": ["PDF", "XLSX"],
        "retencao_anos": 20,
        "requisitos_minimos": [
            "Período do relatório",
            "Dados estatísticos anônimos",
            "Distribuição por CID",
            "Comparativo histórico",
            "Assinatura do médico"
        ]
    },
]

# ============================================================
# FUNÇÃO PARA OBTER TODOS OS TEMPLATES
# ============================================================
def get_all_templates():
    """Retorna todos os templates organizados"""
    return {
        "por_acao": TEMPLATES_POR_ACAO,
        "trilha_campanha": TEMPLATES_TRILHA_CAMPANHA,
        "obrigatorios": TEMPLATES_OBRIGATORIOS,
        "totais": {
            "por_acao": len(TEMPLATES_POR_ACAO),
            "trilha_campanha": len(TEMPLATES_TRILHA_CAMPANHA),
            "obrigatorios": len(TEMPLATES_OBRIGATORIOS),
            "total": len(TEMPLATES_POR_ACAO) + len(TEMPLATES_TRILHA_CAMPANHA) + len(TEMPLATES_OBRIGATORIOS)
        }
    }


# ============================================================
# ENDPOINTS DA API
# ============================================================

@router.get("/templates")
async def get_templates(tipo: Optional[str] = None, modo: str = "ativas"):
    """
    Retorna todos os templates de evidências.
    tipo: 'acao', 'trilha', 'trilha_campanha', 'obrigatoria' ou None para todos
    modo: 'ativas' (30 na fase 2) ou 'catalogo' (30 para impacto comercial)
    """
    all_templates = get_all_templates()
    
    # Filtrar templates por ação baseado no modo
    templates_acao = all_templates["por_acao"]
    if modo == "catalogo":
        # Incluir templates das 30 ações do catálogo
        templates_acao = [t for t in TEMPLATES_POR_ACAO if t.get("relacionado_id") in ACOES_CATALOGO_30]
    else:
        # Apenas templates das ações ativas na fase atual (30 na fase 2)
        acoes_ativas = get_acoes_ativas_atual()
        templates_acao = [t for t in TEMPLATES_POR_ACAO if t.get("relacionado_id") in acoes_ativas]
    
    if tipo == "acao":
        return {"templates": templates_acao, "total": len(templates_acao), "modo": modo}
    elif tipo in ["trilha", "trilha_campanha"]:
        return {"templates": all_templates["trilha_campanha"], "total": all_templates["totais"]["trilha_campanha"]}
    elif tipo == "obrigatoria":
        return {"templates": all_templates["obrigatorios"], "total": all_templates["totais"]["obrigatorios"]}
    else:
        return {
            "templates": {
                "por_acao": templates_acao,
                "trilha_campanha": all_templates["trilha_campanha"],
                "obrigatorios": all_templates["obrigatorios"]
            },
            "totais": {
                "por_acao": len(templates_acao),
                "trilha_campanha": all_templates["totais"]["trilha_campanha"],
                "obrigatorios": all_templates["totais"]["obrigatorios"],
                "total": len(templates_acao) + all_templates["totais"]["trilha_campanha"] + all_templates["totais"]["obrigatorios"]
            },
            "modo": modo
        }


@router.get("/templates/{codigo}")
async def get_template_by_codigo(codigo: str):
    """Retorna um template específico pelo código"""
    all_templates = get_all_templates()
    
    # Buscar em todas as listas
    for template in all_templates["por_acao"]:
        if template["codigo"] == codigo:
            return template
    
    for template in all_templates["trilha_campanha"]:
        if template["codigo"] == codigo:
            return template
    
    for template in all_templates["obrigatorios"]:
        if template["codigo"] == codigo:
            return template
    
    raise HTTPException(status_code=404, detail="Template não encontrado")


@router.get("/templates/por-acao/{acao_id}")
async def get_template_por_acao(acao_id: str):
    """Retorna o template vinculado a uma ação específica"""
    for template in TEMPLATES_POR_ACAO:
        if template["relacionado_id"] == acao_id:
            return template
    
    raise HTTPException(status_code=404, detail="Template não encontrado para esta ação")


@router.get("/stats")
async def get_stats():
    """Retorna estatísticas dos templates"""
    all_templates = get_all_templates()
    
    # Calcular retenções
    retencoes = {"5_anos": 0, "20_anos": 0, "2_anos": 0}
    for templates_list in [all_templates["por_acao"], all_templates["trilha_campanha"], all_templates["obrigatorios"]]:
        for t in templates_list:
            ret = t.get("retencao_anos", 5)
            if ret == 20:
                retencoes["20_anos"] += 1
            elif ret == 2:
                retencoes["2_anos"] += 1
            else:
                retencoes["5_anos"] += 1
    
    acoes_ativas = get_acoes_ativas_atual()
    return {
        "totais": all_templates["totais"],
        "por_retencao": retencoes,
        "fase_atual": FASE_ATUAL,
        "acoes_ativas": len(acoes_ativas)
    }


@router.get("/resumo")
async def get_resumo():
    """Retorna contagem resumida dos templates por tipo - Bloco 7"""
    all_templates = get_all_templates()
    acoes_ativas = get_acoes_ativas_atual()
    
    return {
        "fase_atual": FASE_ATUAL,
        "templates_por_acao": {
            "total": all_templates["totais"]["por_acao"],
            "descricao": f"Templates para as {len(acoes_ativas)} ações ativas da Fase {FASE_ATUAL}"
        },
        "templates_trilha": {
            "total": all_templates["totais"]["trilha_campanha"],
            "descricao": "Templates da trilha de campanha NR-1"
        },
        "templates_obrigatorios": {
            "total": all_templates["totais"]["obrigatorios"],
            "descricao": "Documentos obrigatórios (PGR, PCMSO, Políticas, etc.)"
        },
        "total_geral": all_templates["totais"]["total"],
        "acoes_ativas_fase_atual": acoes_ativas
    }

