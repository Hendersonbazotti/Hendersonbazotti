# NR-1 SOCIAL - CHANGELOG

## [2026-03-18] Portal do Colaborador - Página de Documentos e Assinatura ✅

### Novas Funcionalidades

1. **Página de Documentos Completa** (`/portal-colaborador/documentos`)
   - Stats Cards: Pendentes, Assinados, Total
   - Lista de documentos pendentes com prazo e setor
   - Histórico de documentos assinados
   - Botão "Assinar" para cada documento

2. **Modal de Assinatura com SIM/NÃO**
   - Radio buttons: "SIM, confirmo" e "NÃO participei"
   - Justificativa obrigatória quando "NÃO" selecionado
   - Aviso legal sobre registro para auditoria NR-1
   - Botões "Cancelar" e "Confirmar Assinatura"

3. **Backend - Novos Endpoints**
   - `GET /api/portal-colaborador/documentos/{empresa_id}/{colaborador_id}`
   - `POST /api/portal-colaborador/documentos/assinar`
   - Suporte para assinatura de responsável e colaborador

4. **Notificações em Tempo Real** (ADICIONADO!)
   - Hook `usePortalNotifications` com polling inteligente (30s)
   - Badge animado no ícone de sino mostrando quantidade
   - Dropdown com card de "Documento pendente" e badge "NOVO"
   - Botão de refresh manual
   - Link direto para página de documentos
   - Toast notification quando novos documentos chegam
   - Som de alerta (opcional)

### Novos Arquivos
- `/app/frontend/src/hooks/usePortalNotifications.js`
- `/app/frontend/src/components/portal/NotificationComponents.jsx`

### Correções
- Fix: Duplicação de endpoints familiares
- Fix: Response de familiares no frontend
- Fix: Hash de senha colaborador (sha256)

### Testes
- **Testing Agent**: 100% backend, 100% frontend
- Relatório: `/app/test_reports/iteration_77.json`

---



## [2026-03-14] Bugs P3 Corrigidos ✅

### Bugs Corrigidos

1. **Cargos precisa dropdown como "setores"** ✅
   - Arquivo: `/app/frontend/src/pages/EmpresaConfiguracoes.js`
   - Adicionado:
     - Lista de 42 cargos pré-definidos em 6 categorias (Liderança, Administrativo, Operacional, Comercial, Técnico/TI, Serviços Gerais, Saúde/Segurança)
     - Modal de seleção de cargos (similar ao de setores)
     - Botão "Selecionar da Lista" na tab Cargos
     - Seleção por categoria com "Selecionar todos"
     - Indicador de cargos já existentes

2. **Segmentos - adicionar mais opções em "Empresas Parceiras"** ✅
   - Arquivos: `/app/backend/routes/empresas_parceiras.py`, `/app/backend/routes/representantes.py`, `/app/frontend/src/pages/EmpresasParceirasPage.jsx`
   - Adicionados 6 novos segmentos:
     - Advocacia Trabalhista
     - Recursos Humanos e DP
     - Tecnologia e Software
     - Bem-estar e Saúde Mental
     - Nutrição e Ergonomia
     - Psicologia Organizacional
   - Total: 14 segmentos disponíveis

3. **Turnos - não consegue selecionar na avaliação de campanha** ✅
   - **Status**: Funcional - NÃO ERA BUG
   - Os turnos são carregados corretamente do endpoint `/api/nr1/company/{id}/structure`
   - O modal de "Nova Campanha" exibe todos os turnos com checkboxes funcionando
   - Botão "Selecionar Todos" funciona corretamente

### Testado ✅
- Modal de seleção de cargos: Abre e exibe categorias corretamente
- Endpoint de segmentos: Retorna 14 opções
- Modal de nova campanha: Exibe setores e turnos corretamente

---

## [2026-03-14] Correção de Bugs P2 ✅

### Bugs Corrigidos

1. **Dossier PDF vazio nas campanhas arquivadas** ✅
   - Arquivo: `/app/backend/routes/arquivo_campanhas.py`
   - Correções:
     - Busca campanhas em ambas collections (`nr1_campaigns` e `campanhas_nr1`)
     - Busca empresa por `id` e `tenant_id`
     - Gera PDF informativo quando não há documentos (em vez de erro 404)
     - Usa `razao_social` além de `name` para nome da empresa

2. **Link do sidebar para Atas incorreto** ✅
   - Arquivo: `/app/frontend/src/components/EmpresaSidebar.jsx`
   - Correção: Alterado de `/empresa/reunioes` para `/dashboard/empresa/atas`

3. **Link de convite não encontrava empresa** ✅
   - Arquivo: `/app/backend/routes/auth.py`
   - Correção: Endpoint `/api/auth/invite/{token}` agora busca empresa por `id` primeiro, depois por `tenant_id`

4. **Erro ao salvar colaborador** ✅
   - **Status**: Funcional - o erro era relacionado à validação de CPF inválido
   - O endpoint `/api/empresa/{id}/colaboradores` está funcionando corretamente

### Testado ✅
- Dossier PDF: Gerado com sucesso (11KB vazio, 24KB com documentos)
- Página de Atas: Carrega corretamente via sidebar
- Link de convite: Mostra nome da empresa corretamente
- Formulário de colaborador: Abre e funciona corretamente

---

## [2026-03-14] Teste E2E Cooperativa Lar - COMPLETO ✅

### Fluxos Testados e Funcionando

1. **Painel da Ouvidoria** ✅
   - Bug do ObjectId corrigido
   - Login duplo (sistema + ouvidor) funcional
   - Lista, detalhes, status e mensagens funcionando
   - Denúncia de teste visível e com detalhes completos

2. **Caixa de Sugestões** ✅
   - Colaborador envia sugestão via API: FUNCIONAL
   - RH visualiza sugestões no Portal Colaborador Admin: FUNCIONAL
   - Tab "Sugestões" mostra sugestão com status "Nova"
   - Botão "Responder" disponível

3. **Plano de Ação NR-1** ✅
   - Página carrega corretamente com todas as instruções
   - Campanha NR-1 vinculada (Março 2026)
   - Setor "Produção" com risco alto exibido
   - 4 ações listadas com status "Pendente"
   - Botão "Coletar Assinaturas via WhatsApp" disponível
   - Botão "Registrar Evidência" disponível
   - Sistema de assinatura digital já implementado

4. **Documentos em Trânsito** ✅
   - Página carrega com estatísticas (3 arquivados)
   - Lista de documentos exibida corretamente:
     - Plano de Ação - Setor Comercial
     - Ata de Reunião de Teste
     - Ata de Abertura - Avaliação NR-1 2026
   - Filtros de busca e status funcionando

### Credenciais de Teste Atualizadas
- **Admin/RH**: `rh.assistente@cooperativalar.com.br` / `Lar@coop2026`
- **Ouvidor Sistema**: `ouvidor@cooperativalar.com.br` / `Lar@coop2026`
- **Ouvidor Panel**: `ouvidor.coop` / `Lar@coop2026`
- **Colaborador**: `carla.soares1@cooperativalar.com.br`

### Empresa de Teste
- **Nome**: Cooperativa Agroindustrial Lar
- **ID**: 4dd9d5be-d5c2-4b95-a676-b29891fb0470

---

## [2026-03-14] Painel da Ouvidoria - CORRIGIDO ✅

### Bug Corrigido
**Erro 500 ao carregar denúncias no Painel da Ouvidoria**

O endpoint `/api/ouvidoria/complaints/{id}` falhava ao tentar serializar o `ObjectId` do MongoDB para JSON, causando erro 500 quando o ouvidor tentava ver detalhes de uma denúncia.

### Correções Aplicadas

1. **Conversão de ObjectId** (`/app/backend/routes/denuncias.py`)
   - Endpoint `GET /api/ouvidoria/complaints/{id}`: Busca flexível por `_id` (ObjectId) ou `id` (string)
   - Serialização correta: `str(complaint.get("_id"))` no retorno JSON
   - Tratamento de campos ausentes com valores default

2. **Endpoints de Status e Mensagem**
   - `PUT /api/ouvidoria/complaints/{id}/status`: Mesma correção de busca
   - `POST /api/ouvidoria/complaints/{id}/message`: Mesma correção de busca

3. **Função de Audit Log**
   - `log_complaint_audit()`: Agora suporta busca por ObjectId ou string

4. **Ouvidor da Cooperativa Lar**
   - Senha do usuário corrigida para `Lar@coop2026`
   - Criado registro na collection `ouvidores` com usuario `ouvidor.coop`

### Testado ✅
- API: Lista de denúncias retorna corretamente
- API: Detalhes da denúncia retorna JSON válido
- API: Atualização de status funciona
- API: Adição de mensagem funciona
- Frontend: Dashboard carrega estatísticas
- Frontend: Lista de denúncias exibida
- Frontend: Detalhes da denúncia visíveis
- Frontend: Fluxo de login duplo (sistema + ouvidor) funcionando

### Credenciais de Teste
- **Login Sistema**: `ouvidor@cooperativalar.com.br` / `Lar@coop2026`
- **Login Ouvidor**: `ouvidor.coop` / `Lar@coop2026`

---


# NR-1 SOCIAL - CHANGELOG

## [2026-02-14] Dashboard do Advogado - COMPLETO ✅

### Implementado
**Backend (`/app/backend/routes/advogado.py`)**
- `GET /api/advogado/dashboard` - Dashboard completo com stats e empresas
- `GET/POST /api/advogado/casos` - Gestão de casos (ações trabalhistas)
- `POST /api/advogado/solicitar-campanhas` - Solicitar campanhas de empresas
- `GET /api/advogado/link-indicacao` - Link de indicação para CRM admin
- `GET /api/advogado/conexoes` - Conexões empresa-advogado
- `GET /api/advogado/documentos` - Documentos recebidos
- `GET /api/advogado/jurisprudencia` - Base de conhecimento jurídico

**Backend HR Workflow (`/app/backend/routes/campaign_results.py`)**
- `POST /api/campaign-results/{tenant_id}/connect-lawyer` - Conectar advogado
- `POST /api/campaign-results/{tenant_id}/send-to-lawyer` - Enviar campanhas
- `POST /api/campaign-results/{tenant_id}/campaign-requests/{id}/approve` - Aprovar
- `POST /api/campaign-results/{tenant_id}/campaign-requests/{id}/reject` - Rejeitar

**Frontend (`/app/frontend/src/pages/DashboardAdvogado.jsx`)**
- 5 tabs: Empresas, Casos, Documentos, Jurisprudência, Indicação
- Modal para criar casos
- Modal para solicitar campanhas
- Link de indicação com botão copiar

### Testado ✅
- 22/22 testes backend passaram
- Frontend 100% verificado

---

## [2026-02-14] Centro de Resultados de Campanha ✅

### Implementado
**Backend (`/app/backend/routes/campaign_results.py`)**
- `GET /api/campaign-results/{campaign_id}` - Página de resultados
- `POST /api/campaign-results/{campaign_id}/generate-all` - Gerar todos documentos
- `GET /api/campaign-results/{campaign_id}/download/{document_type}` - Download PDF
- `POST /api/campaign-results/{campaign_id}/sign/{document_type}` - Assinatura digital
- `POST /api/campaign-results/{campaign_id}/send-for-signature` - Enviar p/ assinatura
- `POST /api/campaign-results/{campaign_id}/notify-signer` - Notificar por email
- `POST /api/campaign-results/signature-request/{request_id}/return` - Devolver assinado
- `POST /api/campaign-results/{campaign_id}/archive` - Arquivar campanha
- `GET /api/campaign-results/signer-panel/{user_id}` - Painel do assinante

**Módulos**
- `/app/backend/modules/pdf_generator.py` - 6 tipos de PDF com ReportLab
- `/app/backend/modules/email_templates.py` - Templates de email

**Frontend**
- `/app/frontend/src/pages/CampaignResultsPage.jsx` - Centro de resultados
- `/app/frontend/src/pages/SignerPanelPage.jsx` - Painel do assinante (público)

### Documentos
1. Relatório de Risco Psicossocial
2. Dossiê de Evidências
3. Relatório de Plano de Ação
4. Ata de Reunião
5. Trilha de Evidências
6. Relatório de Recomendações

### Testado ✅
- 25/25 testes backend passaram
- Frontend 100% verificado
- PDFs válidos gerados

---


# Dr. Line Telemedicina - CHANGELOG

## [2026-02-04] MODO DEMO GUIADA - FASE 1 ✅

### Implementado
- **Backend**: Módulo completo `/app/backend/demo_mode_module.py`
  - Seed da empresa "Teste Guiado" com 10 setores e ~135 colaboradores únicos
  - Nomes brasileiros únicos (sem repetição global)
  - Motor de geração de respostas baseado em perfil de risco
  
- **Endpoints Demo**:
  - `POST /api/demo/seed` - Cria empresa demo (admin only)
  - `GET /api/demo/company` - Info da empresa demo
  - `GET /api/demo/sectors/{id}/employees` - Colaboradores por setor
  - `POST /api/demo/guide` - Criar/atualizar guia de campanha
  - `GET /api/demo/guide/{id}` - Buscar guia
  - `GET /api/demo/campaign/{id}/simulator-data` - Dados do simulador
  - `POST /api/demo/campaign/{id}/submit-response` - Submeter resposta demo

- **Frontend**: Página Simulador 10 Celulares
  - Grid 2x5 com celulares por setor
  - Respostas automáticas a cada 4 segundos
  - Progresso em tempo real
  - Submissão real ao banco de dados
  - Tela de conclusão

### Testado ✅
- 10 setores criados com 135 colaboradores
- Simulador visual funcionando com 10 celulares
- Respostas submetidas e registradas no banco real
- Relatórios gerados corretamente

### Usuário Demo
- **Email**: rh@testeguiado.demo
- **Senha**: demo123

---

## [2026-02-04] Relatório de Telepsicologia - COMPLETO ✅

### Implementado
- **Endpoint Consolidado**: `GET /api/telepsico/report/consolidated`
  - Resumo geral (total convocações, realizadas, taxa de adesão)
  - Tendência mensal (últimos 12 meses)
  - Análise por setor
  - Insights automáticos com recomendações
  
- **Endpoint Mensal**: `GET /api/telepsico/monthly-report`
  - Detalhamento de um mês específico
  - Breakdown por setor
  
- **Frontend**: `EmpresaRelatorioTelepsico.jsx`
  - Toggle Consolidado/Mensal
  - Gráfico de tendência visual
  - Cards de métricas
  - Análise por setor com progress bars
  - Seletor de mês/ano para visão mensal

### Testes
- API funcionando com dados reais
- Screenshots confirmam UI funcional

---

## [2026-01-29] Módulo 2: Setor Alto Risco → Telepsicologia - COMPLETO ✅

### Implementado
- **Backend APIs (18 endpoints)**:
  - `GET /api/nr1/high-risk-sectors` - Lista setores com alto risco psicossocial
  - `GET /api/company/telepsico-config` - Configuração de telepsicologia
  - `PUT /api/company/telepsico-config` - Atualizar configuração
  - `POST /api/nr1/preventive-plan/create` - Criar plano preventivo
  - `GET /api/nr1/preventive-plan/{id}` - Detalhes do plano
  - `GET /api/nr1/preventive-plan/{id}/colaboradores` - Colaboradores do setor
  - `POST /api/nr1/preventive-plan/{id}/invite` - Enviar convocações
  - `POST /api/nr1/preventive-plan/{id}/checklist/complete` - Completar item checklist
  - `PUT /api/nr1/convocation/{id}` - Atualizar convocação
  - `POST /api/nr1/convocation/{id}/complete` - Marcar como realizada
  - `GET /api/telepsico/my-appointments` - Consultas do colaborador

- **Frontend Pages**:
  - `EmpresaSetoresRisco.jsx` - Lista setores de alto risco com estatísticas
  - `EmpresaPlanoPreventivo.jsx` - Gestão completa do plano preventivo
  - `DashboardColaborador.jsx` - Portal do colaborador com consultas

### Fluxo Implementado
1. RH visualiza setores identificados como alto risco nas campanhas NR-1
2. RH cria plano preventivo para cada setor
3. RH envia convocações para colaboradores do setor
4. Colaboradores podem aceitar ou recusar acompanhamento
5. RH agenda consultas para colaboradores interessados
6. RH completa checklist operacional (4 items obrigatórios)
7. RH marca consultas como realizadas

### Testes
- **Backend**: 18/18 testes passaram
- **Frontend**: 100% funcional (Playwright)
- **Relatório**: `/app/test_reports/iteration_19.json`

---

## [2026-01-28] Módulo 1 P0: Evidências RH - COMPLETO ✅

### Implementado
- Políticas e Comunicados com Aceite Digital
- Plano de Ação com Evidências Obrigatórias
- Eventos e Presença Digital (QR Code)
- Alertas de Pendências

### Testes
- **Backend**: 28/28 testes passaram
- **Relatório**: `/app/test_reports/iteration_18.json`

---

## [2026-01-27] Canal de Denúncias (Ouvidoria) - COMPLETO ✅

### Implementado
- Formulário público de denúncias (anônimas/identificadas)
- Página de acompanhamento por protocolo
- Dashboard de gestão para role "ouvidoria"
- Atualização de status e interações

### Testes
- **Relatório**: `/app/test_reports/iteration_17.json`

---

## Issues Conhecidas

### 🔴 Crítica: Telas em Branco Intermitentes
- **Status**: NÃO RESOLVIDA
- **Descrição**: Usuários reportam telas em branco esporadicamente
- **Próximos passos**: Investigar logs, implementar job queue (Celery)

### 🟡 Menor: SMS/Email MOCKADOS
- **Status**: Planejado para P1
- **Afeta**: Convocações de telepsicologia, notificações de denúncias
