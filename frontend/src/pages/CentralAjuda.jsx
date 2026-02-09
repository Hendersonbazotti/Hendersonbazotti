import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  HelpCircle, Book, Video, FileText, MessageCircle, 
  ChevronRight, ChevronDown, Search, ExternalLink,
  Users, Building2, BarChart3, Shield, Calendar,
  ClipboardCheck, Download, Settings, Play, ArrowLeft, X
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

// Conteúdo completo dos artigos
const ARTICLE_CONTENT = {
  // Primeiros Passos
  1: {
    title: 'Como criar sua conta',
    content: `
## Criando sua conta no NR-1 SOCIAL

### Passo 1: Acesse a página de cadastro
Acesse [criar conta](/criar-conta) e selecione o tipo de conta que deseja criar.

### Passo 2: Preencha os dados da empresa
- **CNPJ**: Informe o CNPJ da empresa (obrigatório)
- **Razão Social**: Nome oficial da empresa
- **Nome Fantasia**: Nome comercial (como é conhecida)
- **Email corporativo**: Email do responsável pelo cadastro
- **Telefone**: Número para contato

### Passo 3: Defina sua senha
- Mínimo de 8 caracteres
- Inclua letras maiúsculas e minúsculas
- Inclua números e caracteres especiais

### Passo 4: Confirme seu email
Você receberá um email de confirmação. Clique no link para ativar sua conta.

### Passo 5: Primeiro acesso
Após confirmar o email, faça login e complete o assistente de configuração inicial.

> **Dica**: Tenha em mãos os dados da empresa e a estrutura organizacional (setores, cargos) para agilizar o cadastro.
    `
  },
  2: {
    title: 'Configurando sua empresa',
    content: `
## Configuração inicial da empresa

### Estrutura organizacional

#### Cadastro de Unidades
Se sua empresa possui múltiplas unidades (filiais, escritórios), cadastre cada uma:
1. Acesse **Configurações > Unidades**
2. Clique em **Nova Unidade**
3. Informe: Nome, Endereço, CNPJ (se diferente da matriz)

#### Cadastro de Setores/Departamentos
1. Acesse **Configurações > Setores**
2. Clique em **Novo Setor**
3. Informe: Nome do setor, Unidade vinculada, Gestor responsável

#### Cadastro de Cargos
1. Acesse **Configurações > Cargos**
2. Clique em **Novo Cargo**
3. Informe: Nome do cargo, Nível hierárquico

### Configurações de privacidade

#### Regra N_MIN (k-anonimato)
Defina o número mínimo de respostas para exibir resultados segmentados:
- **Padrão**: 5 respostas
- **Personalizado**: Mínimo de 3, máximo de 10

### Configurações de notificação
- Ative/desative notificações por email
- Configure alertas de campanha
- Defina destinatários de relatórios automáticos
    `
  },
  3: {
    title: 'Importando colaboradores',
    content: `
## Importação de colaboradores via CSV

### Preparando o arquivo CSV

#### Campos obrigatórios:
| Campo | Descrição | Exemplo |
|-------|-----------|---------|
| nome | Nome completo | João Silva |
| email | Email corporativo | joao@empresa.com |
| cpf | CPF (apenas números) | 12345678901 |
| setor | Nome do setor | Administrativo |
| cargo | Nome do cargo | Analista |

#### Campos opcionais:
| Campo | Descrição |
|-------|-----------|
| telefone | Celular com DDD |
| data_nascimento | Formato DD/MM/AAAA |
| data_admissao | Formato DD/MM/AAAA |
| matricula | Código interno |

### Passo a passo da importação

1. **Baixe o modelo**: Acesse Colaboradores > Importar > Baixar Modelo CSV
2. **Preencha os dados**: Use Excel ou Google Sheets
3. **Salve em CSV**: Arquivo > Salvar como > CSV UTF-8
4. **Faça upload**: Arraste o arquivo ou clique para selecionar
5. **Revise**: Confira os dados na prévia antes de confirmar
6. **Confirme**: Clique em "Importar Colaboradores"

### Tratamento de erros
- Emails duplicados são ignorados
- CPFs inválidos são sinalizados
- Setores não cadastrados são criados automaticamente

> **Importante**: O sistema valida o formato do CPF e email antes da importação.
    `
  },
  4: {
    title: 'Primeiro acesso do RH',
    content: `
## Guia de primeiro acesso para o RH

### Após receber suas credenciais

#### 1. Faça login
- Acesse [login](/login)
- Selecione o painel **Empresa**
- Informe email e senha recebidos

#### 2. Altere sua senha
No primeiro acesso, recomendamos alterar a senha:
1. Clique no seu nome no canto superior direito
2. Acesse **Minha Conta**
3. Clique em **Alterar Senha**

#### 3. Complete o Wizard de Configuração
O assistente guiará você pelos passos iniciais:
- ✅ Dados da empresa
- ✅ Cadastro de setores
- ✅ Importação de colaboradores
- ✅ Configuração de notificações

#### 4. Conheça o Dashboard
O painel principal mostra:
- **Resumo de colaboradores**: Total, por setor, status
- **Campanhas ativas**: Avaliações em andamento
- **Alertas**: Ações pendentes e notificações
- **Métricas**: Gráficos de risco e tendências

#### 5. Próximos passos recomendados
1. Cadastrar/importar todos os colaboradores
2. Criar a primeira campanha de avaliação
3. Configurar a telemedicina (se contratada)
4. Explorar a Trilha de Treinamentos
    `
  },

  // Avaliações NR-1
  5: {
    title: 'Criando uma campanha de avaliação',
    content: `
## Como criar uma campanha de avaliação NR-1

### Tipos de campanha

| Tipo | Descrição | Quando usar |
|------|-----------|-------------|
| **Baseline** | Diagnóstico inicial | Primeira avaliação |
| **Pulso** | Acompanhamento rápido | Monitoramento periódico |
| **Pós-Ação** | Após intervenções | Medir efetividade |

### Passo a passo

#### 1. Acesse o módulo de avaliações
Menu lateral > **Avaliações NR-1** > **Nova Campanha**

#### 2. Configure a campanha
- **Nome**: Ex: "Avaliação Q1 2026"
- **Tipo**: Baseline, Pulso ou Pós-Ação
- **Data início**: Quando os links serão liberados
- **Data fim**: Prazo para respostas
- **Público**: Todos ou setores específicos

#### 3. Selecione o questionário
- **Questionário padrão NR-1**: Validado cientificamente
- **Questionário personalizado**: Se houver criado anteriormente

#### 4. Configure lembretes
- Lembrete automático no meio do período
- Lembrete final 24h antes do encerramento
- Notificação para gestores

#### 5. Revise e publique
- Confira todas as configurações
- Clique em **Publicar Campanha**
- Os links serão gerados automaticamente

### Acompanhamento
Após publicar, acompanhe em tempo real:
- Taxa de resposta
- Respostas por setor
- Tempo médio de resposta
    `
  },
  6: {
    title: 'Enviando links para colaboradores',
    content: `
## Distribuição de links de avaliação

### Métodos de envio disponíveis

#### 1. Email automático
O sistema envia automaticamente para todos os emails cadastrados:
- Email personalizado com nome do colaborador
- Link único e seguro
- Lembretes programados

**Como ativar**: Na criação da campanha, marque "Enviar por email"

#### 2. WhatsApp/SMS
Para colaboradores sem email corporativo:
1. Acesse a campanha ativa
2. Clique em **Gerar Links Individuais**
3. Copie o link e envie via WhatsApp

#### 3. QR Code coletivo
Ideal para equipes operacionais:
1. Acesse a campanha
2. Clique em **Gerar QR Code**
3. Imprima e afixe em locais estratégicos
4. Colaboradores escaneiam e respondem

#### 4. Link público (com identificação)
1. Gere o link público da campanha
2. Ao acessar, o colaborador informa CPF ou matrícula
3. Sistema valida e libera o questionário

### Boas práticas
- ✅ Comunique previamente sobre a avaliação
- ✅ Explique a importância e confidencialidade
- ✅ Defina um período adequado (7-14 dias)
- ✅ Envie lembretes sem ser invasivo
- ❌ Não force ou pressione respostas
    `
  },
  7: {
    title: 'Entendendo a regra de privacidade',
    content: `
## Regra de Privacidade: k-anonimato (N_MIN)

### O que é k-anonimato?
É uma técnica de proteção de dados que garante que nenhum indivíduo possa ser identificado em um conjunto de dados. No contexto do NR-1 SOCIAL, isso significa que **resultados só são exibidos quando há um número mínimo de respostas**.

### Como funciona na prática?

#### Configuração padrão: N_MIN = 5
Se um setor tem menos de 5 respostas, os resultados **não serão exibidos individualmente**, sendo agrupados em uma categoria "Outros" ou no resultado geral da empresa.

#### Exemplo prático:
| Setor | Respostas | Resultado |
|-------|-----------|-----------|
| TI | 8 | ✅ Exibido |
| RH | 3 | ❌ Agrupado |
| Financeiro | 5 | ✅ Exibido |
| Comercial | 12 | ✅ Exibido |

### Por que isso é importante?

1. **Proteção do colaborador**: Ninguém pode deduzir quem respondeu o quê
2. **Respostas honestas**: Colaboradores se sentem seguros para responder
3. **Conformidade LGPD**: Dados sensíveis protegidos por design
4. **Validade científica**: Resultados mais confiáveis com amostras maiores

### Configuração personalizada
Você pode ajustar o N_MIN em **Configurações > Privacidade**:
- **Mínimo**: 3 (menor proteção, mais detalhes)
- **Padrão**: 5 (equilíbrio recomendado)
- **Máximo**: 10 (maior proteção, menos segmentação)

> **Recomendação**: Mantenha o padrão de 5 para equilibrar privacidade e utilidade dos dados.
    `
  },
  8: {
    title: 'Interpretando os resultados',
    content: `
## Como interpretar os resultados das avaliações

### Indicadores principais

#### Score de Risco (0-100)
| Faixa | Classificação | Ação recomendada |
|-------|---------------|------------------|
| 0-30 | 🟢 Baixo | Manter práticas atuais |
| 31-60 | 🟡 Médio | Monitorar e prevenir |
| 61-100 | 🔴 Alto | Intervenção prioritária |

#### Taxa de Participação
- **Ideal**: Acima de 70%
- **Aceitável**: 50-70%
- **Baixa**: Abaixo de 50% (resultados menos representativos)

### Visualizações disponíveis

#### 1. Heatmap (Mapa de Calor)
Mostra a distribuição de risco por setor/cargo:
- Cores mais quentes = maior risco
- Permite identificar focos rapidamente

#### 2. Gráfico de Tendência
Compara resultados ao longo do tempo:
- Linha ascendente = piora
- Linha descendente = melhora

#### 3. Distribuição por Dimensão
Detalha os fatores de risco:
- Carga de trabalho
- Autonomia
- Relacionamentos
- Reconhecimento
- Organização

### Análise comparativa
Compare resultados entre:
- Períodos diferentes (evolução temporal)
- Setores (identificar áreas críticas)
- Campanhas (baseline vs. pulso)

### Exportando resultados
- **PDF**: Relatório executivo para apresentações
- **Excel**: Dados brutos para análises customizadas
- **PGR**: Formato específico para Programa de Gerenciamento de Riscos
    `
  },

  // Planos de Ação
  9: {
    title: 'Criando planos de ação',
    content: `
## Como criar planos de ação efetivos

### Quando criar um plano de ação?
- Após identificar setores com risco médio ou alto
- Quando houver queda significativa nos indicadores
- Como medida preventiva em áreas sensíveis

### Estrutura de um plano de ação

#### 1. Diagnóstico
- Qual o problema identificado?
- Qual a gravidade (score de risco)?
- Quantos colaboradores afetados?

#### 2. Objetivo
- O que se espera alcançar?
- Em quanto tempo?
- Como será medido o sucesso?

#### 3. Ações
Para cada ação, defina:
- **O quê**: Descrição clara da ação
- **Por quê**: Justificativa baseada nos dados
- **Quem**: Responsável pela execução
- **Quando**: Prazo de início e conclusão
- **Como**: Recursos necessários

### Passo a passo no sistema

1. Acesse **Plano de Ação** no menu
2. Clique em **Novo Plano**
3. Selecione a campanha/setor relacionado
4. Adicione as ações necessárias
5. Defina responsáveis e prazos
6. Salve e acompanhe o progresso

### Biblioteca de Ações
Use a **Biblioteca de Ações** para acessar sugestões pré-definidas baseadas em melhores práticas de mercado.
    `
  },
  10: {
    title: 'Atribuindo responsáveis',
    content: `
## Delegando ações para gestores

### Níveis de responsabilidade

| Perfil | Permissões | Responsabilidades |
|--------|------------|-------------------|
| **Admin RH** | Total | Criar e gerenciar todos os planos |
| **Gestor** | Parcial | Executar e atualizar ações do seu setor |
| **Colaborador** | Visualização | Acompanhar ações que o afetam |

### Como atribuir um responsável

1. Acesse o Plano de Ação
2. Clique na ação desejada
3. No campo **Responsável**, selecione o gestor
4. Defina o prazo
5. Adicione observações se necessário
6. Salve

### Notificações automáticas
O responsável receberá:
- ✉️ Email de atribuição
- 🔔 Notificação no sistema
- ⏰ Lembretes de prazo

### Acompanhamento pelo gestor
O gestor pode:
- Visualizar suas ações pendentes
- Atualizar o status (Em andamento, Concluída, Bloqueada)
- Anexar evidências de execução
- Solicitar prorrogação de prazo

### Relatório de execução
Acompanhe a performance dos gestores:
- Taxa de conclusão no prazo
- Ações pendentes por responsável
- Histórico de atualizações
    `
  },
  11: {
    title: 'Registrando evidências',
    content: `
## Como documentar as ações realizadas

### Por que registrar evidências?
- Comprovação para auditorias
- Histórico de ações da empresa
- Demonstração de conformidade NR-1
- Base para relatório PGR

### Tipos de evidências aceitas

| Tipo | Exemplos | Formatos |
|------|----------|----------|
| **Documentos** | Políticas, procedimentos | PDF, DOCX |
| **Imagens** | Fotos de eventos, melhorias | JPG, PNG |
| **Listas de presença** | Treinamentos, reuniões | PDF, Excel |
| **Comunicados** | Emails, newsletters | PDF, imagem |
| **Relatórios** | Métricas, indicadores | PDF, Excel |

### Como anexar evidências

1. Acesse a ação no Plano de Ação
2. Clique em **Adicionar Evidência**
3. Selecione o tipo de evidência
4. Faça upload do arquivo (máx. 10MB)
5. Adicione uma descrição
6. Salve

### Boas práticas
- ✅ Nomeie os arquivos de forma clara
- ✅ Inclua data nos documentos
- ✅ Mantenha versões atualizadas
- ✅ Use a Biblioteca de Evidências como referência
- ❌ Evite arquivos muito pesados
- ❌ Não inclua dados pessoais desnecessários
    `
  },
  12: {
    title: 'Gerando dossiê de evidências',
    content: `
## Compilando documentação para auditoria

### O que é o Dossiê de Evidências?
É um documento consolidado que reúne todas as evidências de conformidade NR-1, pronto para apresentar em auditorias ou fiscalizações.

### Conteúdo do dossiê

1. **Capa e identificação**
   - Dados da empresa
   - Período de referência
   - Responsável técnico

2. **Resumo executivo**
   - Principais indicadores
   - Evolução temporal
   - Ações realizadas

3. **Resultados das avaliações**
   - Campanhas realizadas
   - Taxa de participação
   - Distribuição de risco

4. **Planos de ação**
   - Ações planejadas
   - Status de execução
   - Responsáveis

5. **Evidências anexas**
   - Documentos comprobatórios
   - Fotos e registros
   - Listas de presença

### Como gerar o dossiê

1. Acesse **Centro de Evidências** no menu
2. Selecione a campanha ou período
3. Revise os itens incluídos
4. Clique em **Gerar Dossiê**
5. Aguarde o processamento
6. Baixe o PDF gerado

### Personalização
Você pode:
- Selecionar quais seções incluir
- Adicionar logotipo da empresa
- Incluir assinatura digital
- Definir nível de detalhamento
    `
  },

  // Telemedicina
  13: {
    title: 'Cadastrando colaboradores',
    content: `
## Dados necessários para acesso à telemedicina

### Informações obrigatórias

| Campo | Descrição | Observação |
|-------|-----------|------------|
| Nome completo | Conforme documento | Sem abreviações |
| CPF | Apenas números | Validado automaticamente |
| Data de nascimento | DD/MM/AAAA | Para cálculo de idade |
| Email | Pessoal ou corporativo | Para envio de credenciais |
| Telefone | Celular com DDD | Para contato médico |

### Informações complementares
- Sexo biológico
- Estado civil
- Endereço completo
- Plano de saúde (se houver)

### Passo a passo

1. Acesse **Colaboradores** no menu
2. Clique em **Novo Colaborador** ou **Importar CSV**
3. Preencha todos os campos obrigatórios
4. Marque a opção **Incluir na Telemedicina**
5. Salve

### Prazo de liberação
- Cadastros individuais: até 5 dias úteis
- Importação em lote: até 10 dias úteis

### Status do acesso
Acompanhe o status em **Colaboradores > Status Telemedicina**:
- 🟡 Pendente: Aguardando processamento
- 🟢 Ativo: Acesso liberado
- 🔴 Erro: Verificar dados cadastrais
    `
  },
  14: {
    title: 'Adicionando familiares',
    content: `
## Como incluir dependentes no plano de telemedicina

### Quem pode ser incluído?
- Cônjuge ou companheiro(a)
- Filhos até 24 anos
- Filhos com deficiência (sem limite de idade)
- Pais (mediante análise)

### Custo adicional
- **R$ 29,90/mês** por dependente
- Descontado em folha de pagamento
- Sem carência para consultas

### Como cadastrar

1. Acesse **Colaboradores**
2. Localize o colaborador titular
3. Clique em **Adicionar Dependente**
4. Preencha os dados:
   - Nome completo
   - CPF
   - Data de nascimento
   - Grau de parentesco
   - Documento comprobatório
5. Salve e aguarde aprovação

### Documentos necessários
| Parentesco | Documento |
|------------|-----------|
| Cônjuge | Certidão de casamento |
| Companheiro | Declaração de união estável |
| Filho | Certidão de nascimento |
| Pai/Mãe | RG + comprovante de residência |

### Prazo de liberação
- 5 a 10 dias úteis após aprovação
- Notificação por email quando liberado
    `
  },
  15: {
    title: 'Acesso à plataforma médica',
    content: `
## Como colaboradores acessam a telemedicina

### Canais de acesso

#### 1. Aplicativo (Recomendado)
- Disponível para Android e iOS
- Baixe na loja de aplicativos
- Busque por "NR-1 SOCIAL Saúde"

#### 2. Portal Web
- Acesse: saude.nr1social.com.br
- Funciona em qualquer navegador
- Ideal para computadores

#### 3. WhatsApp
- Número: (11) 99999-9999
- Atendimento inicial por chatbot
- Encaminhamento para médico

### Primeiro acesso

1. **Receba suas credenciais** por email
2. **Acesse o app ou portal**
3. **Informe CPF e senha temporária**
4. **Crie uma nova senha**
5. **Complete seu perfil de saúde**

### Perfil de saúde
No primeiro acesso, preencha:
- Histórico médico
- Alergias conhecidas
- Medicamentos em uso
- Contato de emergência

### Suporte ao colaborador
- Chat no app: 24/7
- Telefone: 0800-XXX-XXXX
- Email: suporte@nr1social.com.br
    `
  },
  16: {
    title: 'Agendamento de consultas',
    content: `
## Passo a passo para agendar consultas

### Especialidades disponíveis
- Clínico Geral (24/7)
- Psicólogo (8h às 22h)
- Nutricionista
- Pediatra
- Ginecologista
- E mais 15 especialidades

### Como agendar

#### Pelo aplicativo
1. Abra o app e faça login
2. Toque em **Agendar Consulta**
3. Selecione a especialidade
4. Escolha data e horário disponível
5. Confirme o agendamento

#### Pelo portal
1. Acesse saude.nr1social.com.br
2. Clique em **Minhas Consultas > Nova**
3. Siga os mesmos passos do app

#### Por telefone
1. Ligue para 0800-XXX-XXXX
2. Informe CPF e data de nascimento
3. Solicite agendamento

### Consulta imediata
Para urgências (não emergências):
1. Clique em **Pronto Atendimento**
2. Aguarde na fila virtual
3. Tempo médio: 15 minutos

### Cancelamento
- Até 2h antes: sem custo
- Menos de 2h: pode haver cobrança
- Acesse **Minhas Consultas** para cancelar

### Após a consulta
- Receitas digitais disponíveis no app
- Atestados com QR Code de validação
- Histórico de consultas salvo
    `
  },

  // Relatórios
  17: {
    title: 'Gerando relatório PGR',
    content: `
## Relatório para Programa de Gerenciamento de Riscos

### O que é o relatório PGR?
Documento técnico que compila os resultados das avaliações de riscos psicossociais, atendendo às exigências da NR-1 para o Programa de Gerenciamento de Riscos.

### Conteúdo do relatório

1. **Identificação da empresa**
2. **Metodologia utilizada**
3. **Resultados das avaliações**
4. **Mapeamento de riscos por setor**
5. **Plano de ação**
6. **Cronograma de reavaliações**
7. **Anexos e evidências**

### Como gerar

1. Acesse **Relatórios** no menu
2. Clique em **Gerar Relatório PGR**
3. Selecione o período de referência
4. Escolha as campanhas a incluir
5. Configure opções:
   - Incluir gráficos detalhados
   - Anexar plano de ação
   - Adicionar assinatura do responsável
6. Clique em **Gerar PDF**

### Assinatura do responsável técnico
O relatório pode ser assinado digitalmente por:
- Médico do Trabalho
- Engenheiro de Segurança
- Psicólogo Organizacional

### Validade
- Recomendado atualizar anualmente
- Ou após mudanças significativas
- Manter histórico de versões
    `
  },
  18: {
    title: 'Exportando dados',
    content: `
## Como exportar resultados em diferentes formatos

### Formatos disponíveis

| Formato | Uso recomendado | Extensão |
|---------|-----------------|----------|
| PDF | Apresentações, arquivamento | .pdf |
| Excel | Análises customizadas | .xlsx |
| CSV | Integração com outros sistemas | .csv |
| JSON | Desenvolvedores, APIs | .json |

### Exportando resultados de campanha

1. Acesse a campanha desejada
2. Clique em **Exportar**
3. Selecione o formato
4. Configure filtros (opcional):
   - Por setor
   - Por período
   - Por nível de risco
5. Clique em **Baixar**

### Dados disponíveis para exportação
- Respostas agregadas (nunca individuais)
- Scores por dimensão
- Distribuição de risco
- Comparativos temporais
- Métricas de participação

### Exportação automática
Configure relatórios automáticos:
1. Acesse **Configurações > Relatórios Automáticos**
2. Defina frequência (semanal, mensal)
3. Selecione destinatários
4. Escolha formato preferido

### Proteção de dados
- Dados individuais **nunca** são exportados
- Respeitamos a regra N_MIN
- Logs de exportação são registrados
    `
  },
  19: {
    title: 'Relatório LGPD',
    content: `
## Documentação de conformidade com LGPD

### O que é o Relatório LGPD?
Documento que comprova as práticas de proteção de dados adotadas pela plataforma e pela empresa no tratamento de dados pessoais sensíveis dos colaboradores.

### Conteúdo do relatório

1. **Base legal para tratamento**
   - Consentimento
   - Cumprimento de obrigação legal (NR-1)

2. **Dados coletados**
   - Categorias de dados
   - Finalidade de cada dado
   - Tempo de retenção

3. **Medidas de segurança**
   - Criptografia
   - Controle de acesso
   - Logs de auditoria

4. **Direitos dos titulares**
   - Como exercer direitos
   - Prazos de atendimento

5. **Compartilhamento**
   - Com quem os dados são compartilhados
   - Finalidade do compartilhamento

### Como gerar

1. Acesse **Relatórios > LGPD**
2. Selecione o período
3. Revise as informações
4. Gere o PDF

### Encarregado de Dados (DPO)
O relatório inclui dados de contato do DPO da plataforma para comunicações sobre proteção de dados.
    `
  },
  20: {
    title: 'Histórico de campanhas',
    content: `
## Visualizando campanhas anteriores

### Acessando o histórico

1. Menu lateral > **Avaliações NR-1**
2. Clique em **Histórico de Campanhas**

### Informações disponíveis

Para cada campanha:
- **Status**: Ativa, Encerrada, Cancelada
- **Período**: Data início e fim
- **Participação**: Total de respostas / convidados
- **Score médio**: Resultado geral
- **Distribuição**: % por nível de risco

### Filtros disponíveis
- Por período
- Por tipo (Baseline, Pulso, Pós-Ação)
- Por setor
- Por status

### Comparativo entre campanhas
1. Selecione 2 ou mais campanhas
2. Clique em **Comparar**
3. Visualize a evolução dos indicadores

### Reabrindo campanhas
Campanhas encerradas não podem ser reabertas, mas você pode:
- Duplicar configurações para nova campanha
- Exportar dados para análise
- Gerar relatório consolidado

### Exclusão de campanhas
- Apenas campanhas canceladas podem ser excluídas
- Campanhas finalizadas são mantidas para histórico
- Retenção mínima: 5 anos (exigência legal)
    `
  },

  // Configurações
  21: {
    title: 'Gerenciando usuários',
    content: `
## Como adicionar e editar usuários do sistema

### Tipos de usuário

| Perfil | Acesso | Permissões |
|--------|--------|------------|
| Admin | Total | Todas as configurações |
| RH | Operacional | Colaboradores, campanhas, relatórios |
| Gestor | Setorial | Visualizar seu setor, executar ações |
| Visualizador | Leitura | Apenas consultar dados |

### Adicionando novo usuário

1. Acesse **Configurações > Usuários**
2. Clique em **Novo Usuário**
3. Preencha:
   - Nome completo
   - Email (será o login)
   - Perfil de acesso
   - Setores permitidos (se gestor)
4. Clique em **Enviar Convite**

### Convite por email
O novo usuário receberá:
- Link para criar senha
- Instruções de primeiro acesso
- Validade: 7 dias

### Editando usuário

1. Localize o usuário na lista
2. Clique em **Editar**
3. Altere os dados necessários
4. Salve

### Desativando usuário
Para remover acesso sem excluir:
1. Edite o usuário
2. Marque **Desativado**
3. Salve

O usuário perde acesso imediatamente, mas o histórico de ações é mantido.
    `
  },
  22: {
    title: 'Permissões e perfis',
    content: `
## Entendendo os níveis de acesso

### Matriz de permissões

| Recurso | Admin | RH | Gestor | Visualizador |
|---------|-------|-----|--------|--------------|
| Configurações | ✅ | ❌ | ❌ | ❌ |
| Usuários | ✅ | ❌ | ❌ | ❌ |
| Colaboradores | ✅ | ✅ | 👁️ | 👁️ |
| Campanhas | ✅ | ✅ | 👁️ | 👁️ |
| Plano de Ação | ✅ | ✅ | ✅ | 👁️ |
| Relatórios | ✅ | ✅ | ✅ | ✅ |
| Telemedicina | ✅ | ✅ | ❌ | ❌ |

Legenda: ✅ Total | 👁️ Visualização | ❌ Sem acesso

### Perfis customizados
Entre em contato para criar perfis personalizados com combinações específicas de permissões.

### Segregação por setor
Gestores podem ser limitados a setores específicos:
1. Edite o usuário gestor
2. Em **Setores**, selecione apenas os permitidos
3. Salve

O gestor só verá dados dos setores selecionados.

### Logs de acesso
Todas as ações são registradas:
- Quem acessou
- O que visualizou/alterou
- Quando
- De qual IP
    `
  },
  23: {
    title: 'Configurações de cobrança',
    content: `
## Gerenciando pagamentos e faturas

### Modelo de cobrança

| Item | Valor | Frequência |
|------|-------|------------|
| Colaborador | R$ 29,90 | Mensal |
| Dependente | R$ 29,90 | Mensal |
| Setup inicial | Variável | Único |

### Acessando faturas

1. Menu > **Financeiro**
2. Visualize faturas em aberto e pagas
3. Baixe boletos ou notas fiscais

### Formas de pagamento
- Boleto bancário
- Cartão de crédito
- PIX
- Débito automático

### Alterando forma de pagamento
1. Acesse **Financeiro > Dados de Pagamento**
2. Clique em **Alterar**
3. Informe os novos dados
4. Confirme

### Contestação de valores
Se identificar divergência:
1. Acesse a fatura
2. Clique em **Contestar**
3. Descreva o problema
4. Aguarde análise (até 5 dias úteis)

### Cancelamento
Para cancelar o serviço:
1. Acesse **Configurações > Plano**
2. Clique em **Solicitar Cancelamento**
3. Informe o motivo
4. Confirme

**Aviso**: Dados são mantidos por 30 dias após cancelamento.
    `
  },
  24: {
    title: 'Integrações',
    content: `
## Conectando com outras ferramentas

### Integrações disponíveis

| Sistema | Tipo | Status |
|---------|------|--------|
| SSO (SAML/OAuth) | Autenticação | ✅ Disponível |
| API REST | Dados | ✅ Disponível |
| Webhooks | Eventos | ✅ Disponível |
| eSocial | Governo | 🔜 Em breve |
| SAP | ERP | 📧 Sob demanda |
| TOTVS | ERP | 📧 Sob demanda |

### API REST
Documentação completa em: docs.nr1social.com.br/api

Recursos disponíveis:
- Colaboradores (CRUD)
- Campanhas (leitura)
- Resultados (leitura)
- Webhooks (configuração)

### Webhooks
Receba notificações em tempo real:
- Campanha iniciada/encerrada
- Nova resposta recebida
- Ação concluída
- Alerta de risco

### Configurando integração

1. Acesse **Configurações > Integrações**
2. Selecione o tipo de integração
3. Gere as credenciais (API Key)
4. Configure os endpoints
5. Teste a conexão

### Suporte técnico
Para integrações customizadas:
- Email: integracao@nr1social.com.br
- Documentação: docs.nr1social.com.br
    `
  }
};

// Help categories with articles
const HELP_CATEGORIES = [
  {
    id: 'primeiros-passos',
    title: 'Primeiros Passos',
    icon: Play,
    color: 'text-green-600 bg-green-100',
    articles: [
      { id: 1, title: 'Como criar sua conta', description: 'Guia completo para cadastrar sua empresa na plataforma' },
      { id: 2, title: 'Configurando sua empresa', description: 'Defina unidades, departamentos e cargos' },
      { id: 3, title: 'Importando colaboradores', description: 'Como importar colaboradores via CSV' },
      { id: 4, title: 'Primeiro acesso do RH', description: 'O que fazer após receber suas credenciais' }
    ]
  },
  {
    id: 'avaliacoes-nr1',
    title: 'Avaliações NR-1',
    icon: ClipboardCheck,
    color: 'text-blue-600 bg-blue-100',
    articles: [
      { id: 5, title: 'Criando uma campanha de avaliação', description: 'Como criar e configurar campanhas' },
      { id: 6, title: 'Enviando links para colaboradores', description: 'Distribuição via email, WhatsApp e QR Code' },
      { id: 7, title: 'Entendendo a regra de privacidade', description: 'Como funciona o k-anonimato (N_MIN)' },
      { id: 8, title: 'Interpretando os resultados', description: 'Heatmaps, médias e indicadores' }
    ]
  },
  {
    id: 'planos-acao',
    title: 'Planos de Ação',
    icon: BarChart3,
    color: 'text-purple-600 bg-purple-100',
    articles: [
      { id: 9, title: 'Criando planos de ação', description: 'Como criar ações baseadas nos resultados' },
      { id: 10, title: 'Atribuindo responsáveis', description: 'Delegando ações para gestores' },
      { id: 11, title: 'Registrando evidências', description: 'Como documentar as ações realizadas' },
      { id: 12, title: 'Gerando dossiê de evidências', description: 'Compilando documentação para auditoria' }
    ]
  },
  {
    id: 'telemedicina',
    title: 'Telemedicina',
    icon: Users,
    color: 'text-rose-600 bg-rose-100',
    articles: [
      { id: 13, title: 'Cadastrando colaboradores', description: 'Dados necessários para acesso médico' },
      { id: 14, title: 'Adicionando familiares', description: 'Como incluir dependentes no plano' },
      { id: 15, title: 'Acesso à plataforma médica', description: 'Como colaboradores acessam a telemedicina' },
      { id: 16, title: 'Agendamento de consultas', description: 'Passo a passo para agendar' }
    ]
  },
  {
    id: 'relatorios',
    title: 'Relatórios e PDFs',
    icon: FileText,
    color: 'text-amber-600 bg-amber-100',
    articles: [
      { id: 17, title: 'Gerando relatório PGR', description: 'Relatório completo para Programa de Gerenciamento de Riscos' },
      { id: 18, title: 'Exportando dados', description: 'Como exportar resultados em diferentes formatos' },
      { id: 19, title: 'Relatório LGPD', description: 'Documentação de conformidade com LGPD' },
      { id: 20, title: 'Histórico de campanhas', description: 'Visualizando campanhas anteriores' }
    ]
  },
  {
    id: 'configuracoes',
    title: 'Configurações',
    icon: Settings,
    color: 'text-slate-600 bg-slate-100',
    articles: [
      { id: 21, title: 'Gerenciando usuários', description: 'Como adicionar e editar usuários' },
      { id: 22, title: 'Permissões e perfis', description: 'Entendendo os níveis de acesso' },
      { id: 23, title: 'Configurações de cobrança', description: 'Gerenciando pagamentos e faturas' },
      { id: 24, title: 'Integrações', description: 'Conectando com outras ferramentas' }
    ]
  }
];

const FAQ_ITEMS = [
  {
    question: 'Quanto tempo leva para liberar o acesso à telemedicina?',
    answer: 'Após a confirmação do pagamento e cadastro dos colaboradores, o acesso médico é liberado em até 10 dias úteis. Você receberá uma notificação quando estiver pronto.'
  },
  {
    question: 'Como funciona a cobrança mensal?',
    answer: 'A cobrança é calculada com base no número de colaboradores ativos no mês. O valor é R$ 29,90 por colaborador/mês. Familiares adicionados ao plano também custam R$ 29,90 cada, descontados em folha de pagamento.'
  },
  {
    question: 'O que é a regra de privacidade k-anonimato?',
    answer: 'Para proteger a identidade dos respondentes, só mostramos resultados segmentados (por setor, cargo, etc.) quando há pelo menos 5 respostas no grupo. Isso garante que nenhuma resposta individual possa ser identificada.'
  },
  {
    question: 'Posso personalizar o questionário?',
    answer: 'Sim! Você pode criar questionários customizados ou usar nossos modelos validados cientificamente. É possível ajustar perguntas, adicionar novas seções e definir a frequência das avaliações.'
  },
  {
    question: 'Como gero o relatório para o PGR?',
    answer: 'Após finalizar uma campanha de avaliação, acesse "Relatórios" no painel e clique em "Gerar Relatório PGR". O sistema compilará automaticamente os resultados, planos de ação e evidências.'
  },
  {
    question: 'Preciso de treinamento para usar a plataforma?',
    answer: 'Oferecemos um treinamento inicial gratuito após a ativação da conta. Além disso, você tem acesso a tutoriais em vídeo e esta Central de Ajuda. Se precisar de suporte adicional, entre em contato conosco.'
  }
];

// Componente para renderizar markdown simples
function SimpleMarkdown({ content }) {
  const lines = content.trim().split('\n');
  const elements = [];
  let inTable = false;
  let tableRows = [];
  let inList = false;
  let listItems = [];
  let listType = 'ul';

  const processInlineStyles = (text) => {
    // Bold
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Italic
    text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
    // Code
    text = text.replace(/`(.*?)`/g, '<code class="bg-slate-200 px-1 rounded text-sm">$1</code>');
    // Links
    text = text.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" class="text-teal-600 hover:underline">$1</a>');
    return text;
  };

  const flushList = () => {
    if (listItems.length > 0) {
      const ListTag = listType === 'ol' ? 'ol' : 'ul';
      elements.push(
        <ListTag key={elements.length} className={`${listType === 'ol' ? 'list-decimal' : 'list-disc'} ml-6 mb-4 space-y-1`}>
          {listItems.map((item, i) => (
            <li key={i} className="text-slate-700" dangerouslySetInnerHTML={{ __html: processInlineStyles(item) }} />
          ))}
        </ListTag>
      );
      listItems = [];
      inList = false;
    }
  };

  const flushTable = () => {
    if (tableRows.length > 0) {
      const headers = tableRows[0];
      const body = tableRows.slice(2); // Skip header and separator
      elements.push(
        <div key={elements.length} className="overflow-x-auto mb-4">
          <table className="min-w-full border border-slate-200 rounded">
            <thead className="bg-slate-100">
              <tr>
                {headers.map((cell, i) => (
                  <th key={i} className="px-4 py-2 text-left text-sm font-semibold text-slate-700 border-b">
                    {cell.trim()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  {row.map((cell, j) => (
                    <td key={j} className="px-4 py-2 text-sm text-slate-600 border-b" dangerouslySetInnerHTML={{ __html: processInlineStyles(cell.trim()) }} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableRows = [];
      inTable = false;
    }
  };

  lines.forEach((line, index) => {
    // Table detection
    if (line.trim().startsWith('|')) {
      flushList();
      inTable = true;
      const cells = line.split('|').filter(c => c.trim() !== '');
      if (!line.includes('---')) {
        tableRows.push(cells);
      } else {
        tableRows.push('separator');
      }
      return;
    } else if (inTable) {
      flushTable();
    }

    // Headers
    if (line.startsWith('## ')) {
      flushList();
      elements.push(
        <h2 key={index} className="text-xl font-bold text-slate-900 mt-6 mb-3">
          {line.replace('## ', '')}
        </h2>
      );
      return;
    }
    if (line.startsWith('### ')) {
      flushList();
      elements.push(
        <h3 key={index} className="text-lg font-semibold text-slate-800 mt-4 mb-2">
          {line.replace('### ', '')}
        </h3>
      );
      return;
    }
    if (line.startsWith('#### ')) {
      flushList();
      elements.push(
        <h4 key={index} className="text-base font-semibold text-slate-700 mt-3 mb-2">
          {line.replace('#### ', '')}
        </h4>
      );
      return;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      flushList();
      elements.push(
        <blockquote key={index} className="border-l-4 border-teal-500 pl-4 py-2 my-4 bg-teal-50 text-slate-700 italic">
          <span dangerouslySetInnerHTML={{ __html: processInlineStyles(line.replace('> ', '')) }} />
        </blockquote>
      );
      return;
    }

    // Ordered list
    if (/^\d+\.\s/.test(line.trim())) {
      if (!inList || listType !== 'ol') {
        flushList();
        inList = true;
        listType = 'ol';
      }
      listItems.push(line.trim().replace(/^\d+\.\s/, ''));
      return;
    }

    // Unordered list
    if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      if (!inList || listType !== 'ul') {
        flushList();
        inList = true;
        listType = 'ul';
      }
      listItems.push(line.trim().replace(/^[-*]\s/, ''));
      return;
    }

    // Checkbox list
    if (line.trim().startsWith('- ✅') || line.trim().startsWith('- ❌')) {
      flushList();
      const isChecked = line.includes('✅');
      const text = line.replace(/^-\s[✅❌]\s/, '');
      elements.push(
        <div key={index} className={`flex items-start gap-2 my-1 ${isChecked ? 'text-green-700' : 'text-red-600'}`}>
          <span>{isChecked ? '✅' : '❌'}</span>
          <span dangerouslySetInnerHTML={{ __html: processInlineStyles(text) }} />
        </div>
      );
      return;
    }

    // Empty line
    if (line.trim() === '') {
      flushList();
      return;
    }

    // Paragraph
    flushList();
    if (line.trim()) {
      elements.push(
        <p key={index} className="text-slate-700 mb-3" dangerouslySetInnerHTML={{ __html: processInlineStyles(line) }} />
      );
    }
  });

  flushList();
  flushTable();

  return <div className="prose max-w-none">{elements}</div>;
}

function CentralAjuda() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedArticle, setSelectedArticle] = useState(null);

  const filteredCategories = HELP_CATEGORIES.filter(cat => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return cat.title.toLowerCase().includes(searchLower) ||
      cat.articles.some(a => 
        a.title.toLowerCase().includes(searchLower) || 
        a.description.toLowerCase().includes(searchLower)
      );
  });

  const openArticle = (articleId) => {
    setSelectedArticle(articleId);
  };

  const closeArticle = () => {
    setSelectedArticle(null);
  };

  // Find current article data
  const currentArticle = selectedArticle ? ARTICLE_CONTENT[selectedArticle] : null;
  const currentCategory = selectedArticle 
    ? HELP_CATEGORIES.find(cat => cat.articles.some(a => a.id === selectedArticle))
    : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      
      {/* Article Modal */}
      {selectedArticle && currentArticle && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center overflow-y-auto py-8">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full mx-4 my-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b px-6 py-4 rounded-t-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                {currentCategory && (
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${currentCategory.color}`}>
                    <currentCategory.icon className="h-5 w-5" />
                  </div>
                )}
                <div>
                  <p className="text-sm text-slate-500">{currentCategory?.title}</p>
                  <h2 className="text-xl font-bold text-slate-900">{currentArticle.title}</h2>
                </div>
              </div>
              <button 
                onClick={closeArticle}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-slate-500" />
              </button>
            </div>
            
            {/* Modal Content */}
            <div className="px-6 py-6">
              <SimpleMarkdown content={currentArticle.content} />
            </div>
            
            {/* Modal Footer */}
            <div className="border-t px-6 py-4 bg-slate-50 rounded-b-xl flex justify-between items-center">
              <p className="text-sm text-slate-500">
                Este artigo foi útil?
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={closeArticle}>
                  Voltar
                </Button>
                <Link to="/quero-contato">
                  <Button size="sm" className="bg-teal-600 hover:bg-teal-700">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Falar com Suporte
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Hero */}
      <section className="bg-gradient-to-b from-slate-900 to-slate-800 pt-24 pb-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <HelpCircle className="h-8 w-8 text-teal-400" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-4">Central de Ajuda</h1>
          <p className="text-xl text-slate-300 mb-8">
            Encontre tutoriais, guias e respostas para suas dúvidas
          </p>
          
          {/* Search */}
          <div className="relative max-w-xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar ajuda..."
              className="pl-12 h-14 text-lg bg-white border-0"
              data-testid="help-search"
            />
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 py-12">
        {/* Quick Links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          <Link to="/demonstracao" className="group">
            <Card className="h-full hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <Video className="h-8 w-8 text-teal-600 mx-auto mb-2" />
                <p className="font-medium text-slate-900 group-hover:text-teal-600">Ver Demonstração</p>
              </CardContent>
            </Card>
          </Link>
          <Link to="/metodologia" className="group">
            <Card className="h-full hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <Book className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <p className="font-medium text-slate-900 group-hover:text-blue-600">Metodologia</p>
              </CardContent>
            </Card>
          </Link>
          <Link to="/lgpd-seguranca" className="group">
            <Card className="h-full hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <Shield className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                <p className="font-medium text-slate-900 group-hover:text-purple-600">LGPD & Segurança</p>
              </CardContent>
            </Card>
          </Link>
          <Link to="/quero-contato" className="group">
            <Card className="h-full hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <MessageCircle className="h-8 w-8 text-rose-600 mx-auto mb-2" />
                <p className="font-medium text-slate-900 group-hover:text-rose-600">Falar com Suporte</p>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Categories */}
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Categorias</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {filteredCategories.map((category) => {
            const Icon = category.icon;
            return (
              <Card 
                key={category.id} 
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedCategory(selectedCategory === category.id ? null : category.id)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${category.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg">{category.title}</CardTitle>
                      <CardDescription>{category.articles.length} artigos</CardDescription>
                    </div>
                    <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform ${selectedCategory === category.id ? 'rotate-180' : ''}`} />
                  </div>
                </CardHeader>
                {selectedCategory === category.id && (
                  <CardContent className="pt-0">
                    <ul className="space-y-2 border-t pt-4">
                      {category.articles.map((article) => (
                        <li key={article.id}>
                          <button 
                            className="w-full text-left p-2 rounded hover:bg-slate-50 group"
                            onClick={(e) => {
                              e.stopPropagation();
                              openArticle(article.id);
                            }}
                          >
                            <p className="font-medium text-slate-900 group-hover:text-teal-600 flex items-center">
                              {article.title}
                              <ChevronRight className="h-4 w-4 ml-auto opacity-0 group-hover:opacity-100" />
                            </p>
                            <p className="text-sm text-slate-500">{article.description}</p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>

        {/* FAQ */}
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Perguntas Frequentes</h2>
        <Card className="mb-12">
          <CardContent className="pt-6">
            <Accordion type="single" collapsible className="w-full">
              {FAQ_ITEMS.map((item, index) => (
                <AccordionItem key={index} value={`item-${index}`}>
                  <AccordionTrigger className="text-left">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-slate-600">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>

        {/* Contact CTA */}
        <Card className="bg-gradient-to-r from-teal-500 to-blue-600 text-white border-0">
          <CardContent className="py-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <h3 className="text-2xl font-bold mb-2">Não encontrou o que procurava?</h3>
                <p className="text-white/80">Nossa equipe está pronta para ajudar você</p>
              </div>
              <Link to="/quero-contato">
                <Button size="lg" className="bg-white text-teal-600 hover:bg-slate-100">
                  <MessageCircle className="h-5 w-5 mr-2" />
                  Falar com Suporte
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      
      <PublicFooter />
    </div>
  );
}

export default CentralAjuda;
