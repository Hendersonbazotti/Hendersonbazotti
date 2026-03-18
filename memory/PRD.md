# NR-1 SOCIAL - PRD Atualizado (Março/2026)

## 📋 CHANGELOG (17/Março/2026) - VERIFICAÇÃO PÓS-LIMPEZA DO BANCO ✅

### Verificação Completa do Sistema Após Reset do Banco de Dados

**Ações Realizadas:**
1. ✅ Verificação de todos os dados piloto no MongoDB
2. ✅ Testes de login para todas as credenciais piloto
3. ✅ Correção de endpoints com erros async (admin_empresas.py)
4. ✅ Correção de modelo Pydantic (entidades.py - nome vs name)
5. ✅ Validação de APIs NR-1 (campanhas, setores, estrutura)
6. ✅ Exclusão de arquivo obsoleto (AdminParceirosPendentes.jsx)

**Dados Verificados:**
- 4 Empresas Piloto (2 ativas, 1 encerrada, 1 pendente)
- 180 Colaboradores total
- 14 Setores distribuídos entre empresas
- 12 Usuários funcionais (admin, gestores, RH, ouvidores)
- 2 Campanhas NR-1 (1 concluída, 1 em andamento)
- 2 Representantes

**Correções de Backend:**
- `/api/admin/empresas-clientes`: Convertido para operações async (await)
- `/api/representantes`: Modelo Pydantic atualizado para aceitar campos em português

**Taxa de Sucesso dos Testes:** 
- Backend: 93.75% → 100% (após correções)
- Frontend: 100%

---

## 📋 CHANGELOG (17/Março/2026) - DEMONSTRAÇÃO COMPLETA DO SISTEMA ✅

### TODAS AS FUNCIONALIDADES DE DEMONSTRAÇÃO CRIADAS:

#### 1. Página de Senhas no Admin (`/admin/senhas`)
- Lista de todas empresas ativas com usuários e senhas
- Botão para copiar individual ou todas credenciais
- Link destacado em amarelo no sidebar

#### 2. Campanhas NR-1 Completas
**Cooperativa Lar Piloto - Campanha CONCLUÍDA:**
- 10 perguntas sobre riscos psicossociais
- 100% de participação (100 respostas)
- Setor Produção identificado como **ALTO RISCO** (score 75)
- Relatórios e plano de ação gerados

**Supermercado Piloto - Campanha EM ANDAMENTO:**
- 60% de participação (48 respostas de 80)
- Perguntas visíveis no portal do colaborador
- Lembretes enviados

#### 3. Atas de Reunião Pré e Pós Campanha
- Ata de Abertura (PRE): texto explicativo, deliberações, compromissos
- Ata de Encerramento (POS): resultados, ações deliberadas, próximos passos
- Sistema de assinaturas de todos os usuários da empresa

#### 4. Trilha de Evidências - Setor de Alto Risco
- **Setor Produção** identificado com ALTO RISCO
- 10 agendamentos psicológicos criados
- Logs de acompanhamento na trilha de evidências
- Profissional responsável: Dra. Ana Paula - Psicóloga CRP 12/12345

#### 5. Treinamentos de Gestores com Certificados
- Treinamento "Liderança Humanizada" (8 horas)
- 5 gestores participantes
- Certificados emitidos com código único
- Lista de presença assinada
- Conteúdo programático documentado

#### 6. Denúncias na Ouvidoria
- **DEN-64B5FD58**: Assédio moral (anônima) - EM INVESTIGAÇÃO
- **DEN-2BECF116**: EPIs inadequados (identificada) - RESOLVIDA com 6 procedimentos
- **DEN-93144752**: Tratamento diferenciado (anônima) - PENDENTE
- Cada denúncia com histórico de procedimentos do ouvidor

#### 7. Eventos, Palestras e Notícias nos Portais
- 4 eventos (SIPAT 2026, Ginástica Laboral)
- 4 palestras (Estresse no trabalho, Comunicação Não-Violenta)
- 6 notícias (parceria saúde, resultado campanha, calendário)

#### 8. Famílias na Telemedicina
- 88 dependentes cadastrados (Cooperativa + Supermercado)
- Cônjuges, filhos, pais/mães
- Habilitados para usar telemedicina

---

## 📋 CHANGELOG (17/Março/2026) - EMPRESAS PILOTO E RESUMO GERAL ✅

### Criado: Página de Resumo Geral no Admin
- `/admin/resumo-geral` - Visão completa de todas empresas, parceiros e credenciais
- Exportação CSV de todas as credenciais
- Tabs: Empresas Clientes, Empresas Parceiras, Representantes, Parceiros Oficiais

### Criadas: Empresas Piloto Completas

**Senha padrão para todos os usuários piloto: `Piloto@2026`**

#### ADMIN GERAL
- Email: `admin@nr1.social`
- Senha: `Admin@2026`

#### EMPRESA PARCEIRA - Contabilidade Piloto
- Email: `contato@contabilidadepiloto.com.br`
- Senha: `Piloto@2026`
- Código: `PARC-245B47`
- **Empresas Indicadas:**
  - Cooperativa Lar Piloto (ATIVO)
  - Construtora Piloto (ENCERRADO)

#### REPRESENTANTE - Carlos Representante Piloto
- Email: `representante@piloto.com.br`
- Senha: `Piloto@2026`
- Código: `REP-F1AC9D`
- **Empresas Indicadas:**
  - Supermercado Piloto (ATIVO)
  - Incorporadora Piloto (PENDENTE)

#### EMPRESAS CLIENTES

**1. Cooperativa Lar Piloto (ATIVO - 100 colaboradores)**
   - Campanha: CONCLUÍDA com relatórios e evidências
   - Indicada por: Contabilidade Piloto
   - Usuários:
     - `admin@cooperativa.piloto.com` / `Piloto@2026` (Administrador Geral)
     - `comercial@cooperativa.piloto.com` / `Piloto@2026` (Gestor Comercial)
     - `producao@cooperativa.piloto.com` / `Piloto@2026` (Gestor Produção)
     - `rh.a@cooperativa.piloto.com` / `Piloto@2026` (RH a)
     - `ouvidor@cooperativa.piloto.com` / `Piloto@2026` (Ouvidor)
     - `rh.b@cooperativa.piloto.com` / `Piloto@2026` (RH b)
   - 100 colaboradores cadastrados com portal

**2. Supermercado Piloto (ATIVO - 80 colaboradores)**
   - Campanha: EM ANDAMENTO
   - Indicada por: Carlos Representante Piloto
   - Usuários:
     - `admin@supermercado.piloto.com` / `Piloto@2026` (Administrador Geral)
     - `comercial@supermercado.piloto.com` / `Piloto@2026` (Gestor Comercial)
     - `producao@supermercado.piloto.com` / `Piloto@2026` (Gestor Produção)
     - `rh.a@supermercado.piloto.com` / `Piloto@2026` (RH a)
     - `ouvidor@supermercado.piloto.com` / `Piloto@2026` (Ouvidor)
     - `rh.b@supermercado.piloto.com` / `Piloto@2026` (RH b)
   - 80 colaboradores cadastrados com portal

**3. Construtora Piloto (ENCERRADO)**
   - Indicada por: Contabilidade Piloto
   - Usuário: `admin@construtora.piloto.com` / `Piloto@2026`

**4. Incorporadora Piloto (PENDENTE)**
   - Indicada por: Carlos Representante Piloto
   - Usuário: `admin@incorporadora.piloto.com` / `Piloto@2026`

---

## 📋 CHANGELOG (17/Março/2026) - PARCEIROS OFICIAIS POR CONVITE ✅

### Nova Funcionalidade: Sistema de Parceiros Oficiais por Convite

**Status:** ✅ IMPLEMENTADO E TESTADO

**Componentes criados:**

1. **Backend** (`/app/backend/routes/parceiros_oficiais_convite.py`):
   - Cadastro de parceiro oficial
   - Login com autenticação
   - Dashboard com estatísticas
   - Sistema de links rastreáveis
   - Pipeline de controle (Enviados → Pendentes → Interessados → Ativos)
   - Admin: listar, aprovar/rejeitar, ativar/desativar

2. **Frontend - Páginas**:
   - `/cadastro-parceiro-oficial` - Formulário de criação de conta
   - `/dashboard/parceiro-oficial` - Dashboard do parceiro (sem comissão)
   - `/convite/{codigo}` - Página de convite rastreável
   - `/admin/parceiros-oficiais` - Painel admin para aprovar parceiros

3. **Frontend - Login**:
   - Nova aba "NR-1 Convite Parceiros Oficiais" no painel de login
   - Ícone Star diferenciando dos demais
   - Link "Criar Conta" para cadastro

**Campos do cadastro:**
- Nome Completo
- Email
- Telefone/WhatsApp
- Cidade
- Data de Nascimento
- Senha

**Funcionalidades do Dashboard:**
- Link de convite personalizado: `https://crisis-demo-ready.preview.emergentagent.com/convite/{codigo}`
- Botões: Compartilhar (WhatsApp/Email) e Registrar Envio
- Pipeline de controle: Enviados, Pendentes, Interessados, Ativos
- Vídeo de apresentação com slogan
- Sem comissão (diferente de Empresa Parceira)

**Credenciais de teste:**
- Parceiro Oficial: `joao.teste@parceiro.com` / `Teste123!`

---

## 📋 CHANGELOG (17/Março/2026) - VERIFICAÇÃO PÁGINA PARCEIROS ✅

### Tarefa Verificada: Página de Aquisição de Parceiros `/empresas-parceiras`

**Status:** ✅ CONCLUÍDA (já implementada pelo agente anterior)

**Elementos verificados via screenshot:**
- ✅ Título: "NR-1 SOCIAL" com "Group COMPLIANCE PARCEIROS OFICIAIS"
- ✅ Slogan: "Você já tem acesso ao cliente. Nós colocamos uma nova receita recorrente na sua mão."
- ✅ Tabela de Preços Escalonados:
  - Até 100 colaboradores: **R$ 39,70** (Comissão: R$ 9,93)
  - 101 a 500 colaboradores: **R$ 34,50** (Comissão: R$ 8,63)
  - 501 a 1.000 colaboradores: **R$ 29,90** (Comissão: R$ 7,47)
  - Acima de 1.001: **Condições Especiais** (botão "Falar com Gestor")
- ✅ Simulador de Ganhos interativo funcionando
- ✅ Vídeo de apresentação disponível
- ✅ Botão CTA "Quero Ser Parceiro Oficial"
- ✅ FAQ com perguntas frequentes atualizadas com os novos preços

**Arquivo:** `/app/frontend/src/pages/EmpresasParceirasPage.jsx`

---

## 📋 CHANGELOG (17/Março/2026) - ATUALIZAÇÃO GLOBAL DE PREÇOS ✅

### Preços Atualizados em TODOS os arquivos:

**Valor Atualizado:** R$ 29,90 → **R$ 39,70**

**Arquivos Frontend Corrigidos:**
- `CadastroRepresentantePage.jsx`
- `CampaignResultsPage.jsx`
- `DemoPage.js`
- `PortalTelemediciaAdesaoPage.jsx`
- `SejaRepresentantePageB2B.jsx`
- `CentralAjuda.jsx`
- `PrecosPage.jsx`
- `TelemedicinaPaginaB2B.jsx`
- `RegistrarEmpresaSelfService.js`
- `DashboardParceiro.jsx`
- `PortalColaborador.jsx`
- `EmpresasParceirasPage.jsx`

**Arquivos Backend Corrigidos:**
- `billing_module.py`
- `nr1_module.py`
- `routes/campaign_results.py`
- `routes/representantes.py`
- `routes/telemedicina_aceites.py`
- `routes/admin_empresas.py`
- `routes/telemedicina_adesao.py`
- `routes/empresas_parceiras.py`
- `routes/rh_features.py`
- `modules/pdf_generator.py`
- `scripts/generate_pdfs.py`
- `tests/test_parceiro_dashboard.py`

### Nova Landing Page de Parceiros (`/empresas-parceiras`):
- Layout escuro e verde moderno
- Hero com gradiente animado
- Simulador de ganhos interativo
- Vídeo de apresentação integrado
- Seções: Segmentos, Benefícios, O Que Oferece, Depoimentos, FAQ
- CTA "Quero Ser Parceiro"

### Vídeo de Apresentação Adicionado em:
- `/apresentacao/{codigo}` - Página de indicação
- `/` - Homepage
- `/dashboard/empresa` - Dashboard da empresa
- `/dashboard/parceiro` - Dashboard do parceiro
- `/empresas-parceiras` - Landing de parceiros

---

## 📋 CHANGELOG (16/Março/2026) - ATUALIZAÇÕES DE PREÇOS E FLUXO PARCEIROS ✅

### Alterações Implementadas:

| Item | Antes | Depois |
|------|-------|--------|
| Preço por colaborador | R$ 29,90 | **R$ 39,70** |
| Mínimo de colaboradores | 20 | **5** |
| Mínimo mensal | R$ 598,00 | **R$ 198,50** |
| Taxa de setup | R$ 297,00 | **R$ 499,00** |
| Período de teste | 15 dias | **7 dias** |
| Limite de colaboradores (piloto) | 20 | **Sem limite** |
| Limite de campanhas (piloto) | 1 | **Sem limite** |

### Arquivos Modificados:
- `/app/frontend/src/pages/RegistrarEmpresaSelfService.js` - Constantes e formulário
- `/app/frontend/src/pages/PrecosPage.jsx` - Página de preços
- `/app/frontend/src/pages/ApresentacaoParceiro.jsx` - Nova página com PDF + formulário de contato
- `/app/frontend/src/pages/admin/AdminFinanceiroParceiros.jsx` - Valor de comissão
- `/app/frontend/src/pages/PortalColaborador.jsx` - Preço de familiares

### Nova Página de Apresentação (ApresentacaoParceiro.jsx):
- **Tab Apresentação**: Informações sobre a plataforma + formulário de contato
- **Tab Ver PDF Completo**: Visualização do PDF com barra de rolagem
- **Formulário de Contato**: Nome da empresa, responsável, WhatsApp, cidade
- **Integração WhatsApp**: Botão para agendar demonstração
- **Email de contato**: contato@nr1.social.br
- **WhatsApp**: (49) 9 9914-2474

---

## 📋 CHANGELOG (16/Março/2026) - VERIFICAÇÃO FLUXO PARCEIROS ✅

### Fluxo de Aprovação de Parceiros - COMPLETO E FUNCIONANDO

O fluxo unificado de parceiros ("Empresa Parceira") está **100% funcional**:

**Funcionalidades Verificadas:**
| Feature | Status | Testado |
|---------|--------|---------|
| Landing page pública `/parceiros` | ✅ | Manual |
| Cadastro público de parceiro | ✅ | curl + E2E |
| Listagem admin com filtros (pendente/aprovado/rejeitado) | ✅ | curl + Screenshot |
| Aprovação/Rejeição pelo admin | ✅ | curl + E2E |
| Criação automática de usuário após aprovação | ✅ | curl + E2E |
| Email de aprovação enviado | ✅ | Logs |
| Login do parceiro aprovado | ✅ | curl + E2E |
| Dashboard do parceiro com código de referência | ✅ | curl + E2E |
| Desativar/Ativar parceiro aprovado | ✅ | Screenshot |

**Endpoints Funcionais:**
- `POST /api/empresas-parceiras/public/cadastro` - Cadastro público
- `GET /api/empresas-parceiras/admin/list?status=X` - Listagem com filtro
- `PUT /api/empresas-parceiras/admin/{id}/aprovar` - Aprovar/Rejeitar
- `PUT /api/empresas-parceiras/admin/{id}/toggle-ativo` - Ativar/Desativar
- `GET /api/empresas-parceiras/dashboard/me` - Dashboard do parceiro

**Página Admin:** `/admin/empresas-parceiras` → `AdminEmpresasParceirasPage.jsx`

**Nota:** A página `AdminParceirosPendentes.jsx` existe mas usa endpoints incorretos e não está roteada. A funcionalidade completa está em `AdminEmpresasParceirasPage.jsx`.

---

## 📋 CHANGELOG (15/Março/2026) - NOVA LÓGICA DE REPRESENTANTES ✅

### Regra de Comissão Atualizada
**Antes**: Representantes indicavam parceiros e ganhavam % sobre parceiros que indicassem empresas
**Agora**: Representantes indicam empresas diretamente e ganham 25% recorrente

### Nova Lógica:
- **Comissão**: 25% sobre R$39,70 por funcionário/mês
- **Recorrência**: Todo mês enquanto empresa estiver ativa
- **Pagamento**: Via PIX todo dia 10

### Dashboard do Representante Reformulado
**Rota**: `/dashboard/representante`
**Arquivo**: `/app/frontend/src/pages/DashboardRepresentanteNovo.jsx`

**Stats Cards:**
- Empresas Indicadas (total)
- Empresas Ativas (convertidas)
- A Receber (pendente confirmação admin)
- Confirmado (será pago no dia 10)

**Tabs:**
- Visão Geral - Resumo com indicações recentes e comissões
- Pendentes - Lista de empresas indicadas aguardando ativação
- Ativas - Lista de empresas gerando comissão (com detalhes)
- Comissões - Histórico e dados bancários

**Funcionalidades:**
- Link de indicação único com código de rastreamento
- Modal "Nova Indicação de Empresa"
- Modal "Dados Bancários / PIX"
- Notificações em tempo real
- Explicação clara de como funciona a comissão

### Backend de Representantes (novo)
**Arquivo**: `/app/backend/routes/representantes_empresas.py`

**Endpoints:**
- `GET /api/representantes-empresas/dashboard/{id}` - Dashboard completo
- `POST /api/representantes-empresas/indicar-empresa/{id}` - Criar indicação
- `PUT /api/representantes-empresas/dados-bancarios/{id}` - Atualizar PIX
- `GET /api/representantes-empresas/notificacoes/{id}` - Listar notificações
- `GET /api/representantes-empresas/admin/empresas-ativas` - Admin: listar empresas
- `POST /api/representantes-empresas/admin/confirmar-pagamento/{id}` - Admin: dar baixa
- `POST /api/representantes-empresas/webhook/empresa-ativada` - Webhook ativação

### Painel Financeiro Admin (novo)
**Rota**: `/admin/financeiro-representantes`
**Arquivo**: `/app/frontend/src/pages/AdminGestaoFinanceiraRepresentantes.jsx`

**Funcionalidades:**
- Lista empresas ativas agrupadas por representante
- Mostra valor a receber vs confirmado por representante
- Botão "Confirmar Pagamento" (dar baixa)
- Botão "Desfazer Confirmação"
- Busca por representante ou empresa

### Fluxo Completo Testado:
1. ✅ Representante indica empresa → Status "Enviado"
2. ✅ Empresa se cadastra e ativa → Status "Ativo", comissão calculada
3. ✅ Admin dá baixa no pagamento → Status "Confirmado"
4. ✅ Representante vê valor confirmado e recebe notificação
5. ✅ Dono deposita via PIX no dia 10

### Bug Fix: Textos Pretos no Modal
**Problema**: Labels e textos estavam pretos no tema escuro
**Solução**: Adicionado `className="text-white"` em todos os Labels
**Arquivos afetados**: `DashboardRepresentanteNovo.jsx`

---

## 📋 CHANGELOG (15/Março/2026) - BIBLIOTECA DE EVIDÊNCIAS COMPLETA ✅

### Biblioteca de Evidências - Frontend Implementado
**Rota**: `/dashboard/empresa/biblioteca-evidencias`

**Funcionalidades:**
- ✅ Header com título e botão "Atualizar"
- ✅ 3 Stats Cards: Campanhas, Documentos, Dossiês
- ✅ Campo de busca por campanha
- ✅ Lista de campanhas com collapsible
- ✅ Botão "Gerar Dossiê" / "Atualizar Dossiê"
- ✅ Botão "Ver Trilha" abre modal com timeline
- ✅ Lista de documentos arquivados por campanha

**Trilha de Evidências:**
- Timeline visual com eventos cronológicos
- Tipos de eventos: campaign_created, action_plan_generated, document_sent_to_responsible, responsible_signed, document_sent_to_collaborators, collaborator_confirmed, document_archived, dossier_generated
- Ícones coloridos por tipo de evento
- Timestamp em formato brasileiro

**Dossiê de Evidências:**
- Resumo executivo com estatísticas (setores, colaboradores, taxa de confirmação)
- Lista completa de assinaturas (responsáveis e colaboradores)
- Metadados (data de geração, total de eventos)

### Bug Fix: Login Admin Auto-Switch
**Problema**: Admin recebia erro se não clicasse na aba "NR-1 SOCIAL" antes de fazer login
**Solução**: Implementada detecção automática de email @nr1.social que auto-seleciona o painel NR-1 SOCIAL
**Arquivo**: `/app/frontend/src/pages/Login.js`

### Bug Fix: MongoDB ObjectId Serialization
**Problema**: Erro de serialização ao gerar dossiê
**Solução**: Removido campo _id antes de retornar resposta
**Arquivo**: `/app/backend/routes/biblioteca_evidencias.py`

### Testes (iteration_75)
- **Backend**: 11/11 testes passaram (100%)
- **Frontend**: Todas as features funcionando (100%)

### Dados de Teste Criados
- Script: `/app/backend/scripts/populate_biblioteca_evidencias.py`
- 3 evidências arquivadas (Produção, Administrativo, Logística)
- 33 eventos na trilha de evidências
- 50 assinaturas totais

---

## 📋 CHANGELOG (15/Março/2026) - TEMA ESCURO + DOCUMENTOS AUTO-GERADOS ✅

### 1. Tema Escuro na Página de Resultados
- Página `/empresa/nr1/resultados/{campaignId}` atualizada para tema escuro (dark theme)
- Consistente com o restante do sistema
- Cores: fundo slate-900, cards slate-800, textos white/slate-400

### 2. Documentos da Campanha - Reduzidos e Auto-Gerados
**Removidos:**
- ❌ Dossiê de Evidências
- ❌ Trilha de Evidências

**Mantidos (agora 4 documentos):**
- ✅ Relatório de Risco Psicossocial
- ✅ Relatório de Plano de Ação (vai para assinatura)
- ✅ Ata de Reunião
- ✅ Relatório de Recomendações

**Auto-geração:**
- Documentos são gerados automaticamente quando a página é carregada
- Status mostrado como "Gerado" em cada card
- Cada documento tem botões: Download, Assinar, Enviar

### 3. Fluxo de Evidências (conforme definido)
```
Plano de Ação Gerado → Assinatura Responsável → Assinatura Colaboradores
    → Documentos em Trânsito → Biblioteca de Evidências
```

---

## 📋 CHANGELOG (15/Março/2026) - CORREÇÕES FINAIS E TESTES COMPLETOS ✅

### Correções Implementadas:
1. **Endpoint de Resultados da Campanha** (`/api/nr1/campaigns/{id}/results`)
   - Agora retorna `by_department_shift` com estrutura completa para ranking
   - Inclui: department_name, shift_name, count, risk_level, avg_percentage, distribution_percent
   - Ordenação por risco (alto → médio → baixo)
   - Adicionado `company_aggregate.sufficient` para verificar mínimo de respostas

2. **Formato das Respostas no Banco**
   - Corrigido para usar formato `answers: {q1: valor, q2: valor...}` 
   - Compatível com o endpoint de geração de plano de ação

3. **Nova Rota para Plano de Ação por Setor**
   - Adicionada rota `/empresa/nr1/plano-acao/{campaignId}/department/{departmentId}`
   - Auto-seleção do setor quando navega via URL

### Testes Realizados (iteration_74):
- **Backend**: 100% (13/13 testes passaram)
- **Frontend**: 100% - Todos os componentes funcionais

### Features Verificadas pelo Testing Agent:
✅ Login RH (rh@cooperativa-exemplo.com.br / Rh@2026!)
✅ Página de resultados com ranking por setor
✅ Plano de Ação Visual com dimensões críticas e ações
✅ Botão "Enviar para Responsável Assinar" visível
✅ Seção de assinaturas funcionando

---

## 📋 CHANGELOG (15/Março/2026) - EMPRESA DE TESTE LIMPA + FLUXO DE ASSINATURA ✅

### Limpeza do Banco de Dados
- Todas as empresas de teste antigas foram excluídas
- Banco limpo para evitar conflitos com versões antigas

### Nova Empresa de Teste Criada:

**Script**: `/app/backend/scripts/seed_empresa_teste_assinatura.py`

**Credenciais:**
- **Admin Plataforma**: admin@nr1.social / Admin@2026 (Painel: NR-1 SOCIAL)
- **Empresa (RH)**: rh@cooperativa-exemplo.com.br / Rh@2026! (Painel: Painel Empresa)
- **Colaboradores (Portal)**:
  - carlos.silva@cooperativa-exemplo.com.br (Responsável Produção)
  - maria.santos@cooperativa-exemplo.com.br (Responsável Administrativo)
  - joao.oliveira@cooperativa-exemplo.com.br (Responsável Logística)
  - Senha para todos: Colab@2026

**Dados de teste inclusos:**
- 3 setores (Produção, Administrativo, Logística) com responsáveis configurados
- 1 campanha NR-1 ativa com 50 respostas simuladas
- 12 colaboradores no portal

---

## 📋 CHANGELOG (15/Março/2026) - FLUXO DE ASSINATURA DO PLANO DE AÇÃO V2.0 ✅

### Funcionalidades Implementadas:

#### 1. **Sistema de Assinatura em Duas Etapas**
Fluxo completo de assinatura digital para planos de ação NR-1 seguindo a especificação do usuário.

**Etapa 1 - Assinatura do Responsável do Setor:**
- Responsável do setor recebe notificação de documento para assinar
- Ao assinar, confirma que as ações foram executadas no setor
- Documento é automaticamente distribuído para colaboradores do setor

**Etapa 2 - Confirmação dos Colaboradores:**
- Todos os colaboradores do setor recebem o documento com assinatura do responsável
- Cada colaborador confirma participação: SIM ou NÃO
- Prazo de 10 dias para assinatura com countdown visível
- Documentos expirados permanecem com status "Expirado" na fila

#### 2. **Página Hierárquica "Documentos em Trânsito"**
Nova visualização organizada para RH acompanhar status de assinaturas.

- **Rota**: `/dashboard/empresa/documentos-transito-hierarquico`
- **Organização**: Campanha → Setor → Documentos individuais
- **Stats Cards**: Total, Aguardando Responsável, Aguardando Colaboradores, Concluídos, Expirados
- **Abas**: Visão Hierárquica e Lista Completa
- **Ações**: Visualizar detalhes, Reenviar notificação, Arquivar

#### 3. **Componente Portal do Colaborador - Documentos Pendentes**
Novo componente para colaboradores verem e assinarem documentos pendentes.

- **Componente**: `PortalDocumentosPendentes.jsx`
- **Localização**: Exibido após Quick Actions no Portal do Colaborador
- **Funcionalidades**:
  - Distingue entre documentos para Responsável e Colaborador
  - Modal de assinatura com opções SIM/NÃO
  - Campo de observação quando seleciona NÃO
  - Countdown de prazo visível

#### 4. **Endpoints de API Criados/Modificados**

**Backend - plano_acao_inteligente.py:**
- `GET /api/plano-acao-inteligente/documentos/hierarquico/{empresa_id}` - Visualização hierárquica
- `POST /api/plano-acao-inteligente/documentos/{id}/assinar-responsavel` - Assinatura do responsável
- `POST /api/plano-acao-inteligente/documentos/{id}/assinar-colaborador` - Confirmação do colaborador
- `POST /api/plano-acao-inteligente/documentos/{id}/arquivar` - Arquivar na biblioteca de evidências
- `POST /api/plano-acao-inteligente/documentos/{id}/reenviar-notificacao` - Reenviar lembretes

**Backend - portal_colaborador.py:**
- `GET /api/portal-colaborador/documentos-pendentes/{colaborador_id}` - Documentos pendentes de assinatura

### Arquivos Criados:
- `/app/frontend/src/pages/DocumentosTransitoHierarquicoPage.jsx`
- `/app/frontend/src/components/portal/PortalDocumentosPendentes.jsx`

### Arquivos Modificados:
- `/app/backend/routes/plano_acao_inteligente.py` - Novos endpoints
- `/app/backend/routes/portal_colaborador.py` - Endpoint documentos-pendentes
- `/app/frontend/src/pages/PortalColaboradorHomePage.jsx` - Integração do componente
- `/app/frontend/src/App.js` - Nova rota hierárquica

### Collections MongoDB:
- `documentos_plano_acao` - Documento principal do plano de ação
- `documentos_plano_acao_colaboradores` - Documento individual por colaborador
- `portal_notificacoes` - Notificações de documentos pendentes
- `biblioteca_evidencias` - Documentos arquivados

### Testes Realizados:
- ✅ Todos os 15 testes passaram (100%)
- ✅ Backend: APIs funcionando corretamente
- ✅ Frontend: Páginas carregando corretamente

### Notas:
- **Email MOCKADO**: Notificações de email simuladas via console.log
- **Próximo**: Integrar com serviço real de email (SendGrid/Zenvia)

---

## 📋 CHANGELOG (14/Março/2026) - MÓDULO EMPRESAS PARCEIRAS V2.0 ✅

### Funcionalidades Implementadas:

#### 1. **Trial Pipeline Completo**
Sistema automatizado para gerenciar o ciclo de vida de empresas indicadas por parceiros.

- **Visualização do Pipeline**: Página `/admin/trial-pipeline` com colunas:
  - Trial - Dia 1-2 (Cadastro)
  - Trial - Dia 3-6 (Testando)
  - Trial - Dia 7 (Aviso de bloqueio)
  - Trial - Dia 8-9 (Último prazo)
  - Trial - Dia 10+ (Bloqueado)
  - Dia 12+ (Excluir)
  - Ativado (Conversão)

- **Automação via Cron Job**: Scheduler APScheduler executando diariamente às 06:00
  - Dia 7: Marca empresa para aviso de término
  - Dia 10: Bloqueia acesso (usuários e empresa)
  - Dia 12+: Exclui empresa e todos os dados relacionados

- **Endpoints Criados**:
  - `GET /api/crm/trial-pipeline` - Visualiza pipeline por estágios
  - `POST /api/crm/trial-pipeline/processar-automatico` - Processa ciclo de vida
  - `GET /api/crm/trial-pipeline/stats` - Estatísticas do pipeline
  - `GET /api/crm/trial-pipeline/logs` - Logs de automação
  - `POST /api/crm/trial-pipeline/ativar/{empresa_id}` - Ativa empresa após pagamento

#### 2. **Dados Bancários para Parceiros**
Modal completo para parceiros cadastrarem dados de recebimento de comissões.

- Campos: Banco, Agência, Conta, Tipo de Conta, Titular, CPF/CNPJ
- Chave PIX: Tipo (CPF/CNPJ/Email/Telefone/Aleatória) + Valor
- Endpoint: `PUT /api/empresas-parceiras/dashboard/dados-bancarios`

#### 3. **Empresa Trial com Flags Automáticas**
Empresas cadastradas via link de parceiro recebem automaticamente:
- `trial_ativo: true`
- `indicada_por_parceiro: true`
- `parceiro_id`: ID do parceiro que indicou
- `trial_start_date`: Data de início do trial

#### 4. **Fluxo de Assinatura do Plano de Ação** (P1 - Verificado)
Sistema completo de assinatura digital para planos de ação NR-1.

- **Frontend** (`EmpresaPlanoAcao.jsx`):
  - Botão "Coletar Assinaturas via WhatsApp" em cada plano
  - Modal para selecionar funcionários com checkboxes
  - Geração de links únicos de assinatura
  - Botões para copiar link e abrir WhatsApp direto

- **Backend**:
  - `POST /api/assinaturas/solicitar` - Cria solicitação e gera link
  - `POST /api/assinaturas/solicitar-lote` - Para múltiplos funcionários
  - `POST /api/documentos-transito/criar-de-plano-acao` - Registra documento

- **Página Pública** (`/assinar/{token}`):
  - Mostra documento a ser assinado
  - Área para desenhar assinatura com dedo/caneta
  - Campo para confirmar nome
  - Aceite de termos

### Arquivos Modificados/Criados:
- `/app/backend/routes/crm.py` - Endpoints do Trial Pipeline
- `/app/backend/scheduler.py` - **NOVO** - Scheduler APScheduler
- `/app/backend/server.py` - Integração do scheduler
- `/app/backend/routes/cadastro_publico.py` - Flags de trial na criação
- `/app/frontend/src/pages/TrialPipelinePage.jsx` - Página do pipeline
- `/app/frontend/src/components/AdminSidebar.jsx` - Link para Trial Pipeline
- `/app/frontend/src/App.js` - Rota para `/admin/trial-pipeline`

### Dados de Teste Criados:
- **Parceiro**: Consultoria Teste Trial (`teste.trial@consultoriasst.com.br` / `Teste@123`)
- **Empresa Trial**: Empresa Trial Teste (25 funcionários, indicada pelo parceiro)

### Credenciais de Admin:
- `admin@nr1.social` / `Admin@2026`

---

## 📋 CHANGELOG (11/Março/2026) - RELATÓRIOS E DADOS NR-1 PARA DEMO ✅

### Funcionalidade Implementada:
**Dados NR-1 Completos para Empresa Demo - Relatórios Funcionais**

Adicionados dados completos de campanhas NR-1 com avaliações e respostas para que os relatórios funcionem na demonstração.

### O que foi implementado:

1. **Campanha NR-1 Completa**
   - Campanha "Avaliação de Riscos Psicossociais NR-1 - 2025"
   - 142 respostas de colaboradores (de 160)
   - Taxa de participação: 88.75%

2. **Setores de Risco Identificados**
   - Produção: Risco **Crítico** (Score 78)
   - Logística: Risco **Alto** (Score 68)
   - Manutenção: Risco **Alto** (Score 62)

3. **Planos de Ação por Setor**
   - Produção: 3 ações (Rodízio de Tarefas, Ginástica Laboral, Reunião de Feedback)
   - Logística: 2 ações (Otimização de Rotas, Treinamento de Ergonomia)
   - Manutenção: 2 ações (Check-list de Segurança, Pausas Programadas)

4. **Central de Evidências**
   - 7 documentos com status variados (Assinados, Rascunho, Parcialmente Assinado)
   - Tipos: Ata de Reunião, Plano de Ação, Relatório, Política, Lista de Presença, Dossiê

5. **Políticas e Comunicados**
   - 5 políticas criadas (4 publicadas, 1 rascunho)
   - Aceites registrados para políticas publicadas
   - Botão "Relatório" funcionando com taxa de aceite

6. **Dossiê PDF de Campanha**
   - Endpoint funcionando: `/api/arquivo-campanhas/{company}/campanha/{campaign}/dossie/pdf`
   - Gera PDF com sumário e todos os documentos

### Arquivos Modificados:
- `/app/backend/scripts/seed_demo_company.py` - Adicionadas funções de seed NR-1
- `/app/backend/routes/evidencias_rh.py` - Endpoint high-risk-sectors com fallback
- `/app/backend/routes/biblioteca_acoes.py` - Endpoint plano-acao com collection alternativa
- `/app/backend/routes/central_evidencias.py` - Endpoint documentos com collection alternativa

### Verificado pelo Testing Agent (Iteration 71):
- Backend: 100% (13/13 testes passaram)
- Frontend: 100% - Todas páginas carregam corretamente

---

## 📋 CHANGELOG (11/Março/2026) - CORREÇÕES DE BUGS CRÍTICOS ✅

### Bugs Corrigidos:

1. **Setores Duplicando ao "Selecionar Todos"**
   - Arquivo: `/app/frontend/src/pages/EmpresaConfiguracoes.js`
   - Correção: Limpeza da seleção após adicionar + validação de nomes case-insensitive

2. **Dropdowns de Setor/Turno/Cargo não Abriam**
   - Problema: Empresa de teste não tinha setores/turnos cadastrados
   - Solução: Populamos 10 setores, 5 turnos e 10 cargos na empresa teste

3. **Pesquisa Pública - Caixa de Seleção não Abria**
   - Arquivo: `/app/frontend/src/pages/ResponderCampanha.js`
   - Correção: Adicionado `z-index: 9999` e `bg-white` nos SelectContent

4. **Admin Representantes - Filtro por Tab não Funcionava**
   - Arquivo: `/app/frontend/src/pages/AdminRepresentantesPage.jsx`
   - Correção: Implementado filtro por status (pendentes/aprovado/todos)

5. **Admin Representantes - Texto Preto no Modal**
   - Arquivo: `/app/frontend/src/pages/AdminRepresentantesPage.jsx`
   - Correção: Adicionado `text-white` em todos os parágrafos do modal

6. **Admin Representantes - Botões de Aprovar no Modal**
   - Adicionados botões "Aprovar" e "Rejeitar" dentro do modal de detalhes

7. **Reunião - Botão para Arquivar Ata em Evidências**
   - Arquivo: `/app/frontend/src/pages/ReuniaoDetalhePage.jsx`
   - Adicionado botão "Arquivar Ata em Evidências" quando todas assinaturas completas

8. **Admin Empresas Parceiras - Scroll Horizontal**
   - Arquivo: `/app/frontend/src/pages/AdminEmpresasParceirasPage.jsx`
   - Correção: Adicionado `overflow-x-auto` e `min-w-[900px]`

9. **Admin Empresas Parceiras - Botão Ativar/Desativar**
   - Adicionado botão com ícone Power para ativar/desativar empresas aprovadas

---

## 📋 CHANGELOG (11/Março/2026) - MODO DEMONSTRAÇÃO COMPLETO ✅

### Funcionalidade Implementada:
**Modo Demonstração Navegável para Clientes Indicados**

Um ambiente demonstrativo completo que permite aos clientes indicados navegar pela plataforma sem risco de modificar dados.

### Componentes Implementados:

1. **Badge "Modo Demonstração"**
   - Exibido no sidebar quando usuário demo está logado
   - Texto: "Modo Demonstração - Navegue livremente"

2. **Navegação Livre**
   - Todas as páginas do sidebar são navegáveis
   - Sem cadeados ou restrições visuais
   - UX fluida e profissional

3. **Bloqueio de Ações**
   - Interceptor global no axios bloqueia requisições POST/PUT/DELETE
   - Toast elegante: "Ação bloqueada no modo demonstração"
   - Formulários funcionam visualmente mas não enviam dados

4. **Card de Captação Flutuante**
   - Aparece após 30 segundos de navegação
   - Campos: Nome, Cargo, E-mail, WhatsApp, Cidade, Estado, Nº funcionários
   - Leads salvos em collection `demo_leads`
   - Pode ser fechado, reaparece após 5 minutos

5. **Barra Informativa Institucional**
   - Fixa na parte inferior
   - Texto institucional sobre a plataforma
   - Expansível com mais detalhes

6. **Empresa Demo Populada**
   - 160 colaboradores fictícios
   - 10 setores, 10 cargos
   - 5 campanhas (ativas, finalizadas, agendadas)
   - 6 notícias
   - 10 treinamentos
   - 6 reuniões
   - 7 evidências
   - 5 certificados

### Credenciais de Acesso Demo:
- **Email**: `demo@nr1.social`
- **Senha**: `Demo123!`
- **Empresa**: Tech Solutions Brasil Ltda

### Arquivos Criados/Modificados:
- `/app/frontend/src/context/DemoModeContext.jsx` - Context de modo demo
- `/app/frontend/src/config/axiosConfig.js` - Interceptor global
- `/app/frontend/src/components/demo/` - Componentes demo (7 arquivos)
- `/app/frontend/src/hooks/useDemoAction.js` - Hook utilitário
- `/app/backend/scripts/seed_demo_company.py` - Script de população
- `/app/backend/routes/demo_mode.py` - Endpoints de leads

### Status:
- ✅ Implementado
- ✅ Testado via screenshot
- ✅ Bloqueio de ações funcionando
- ✅ Card de captação funcionando
- ✅ Dados populados

---

## 📋 CHANGELOG (11/Março/2026) - CONTEÚDO DASHBOARD EMPRESA ✅

### Tarefa Concluída:
**Adicionado conteúdo informativo completo ao Dashboard da Empresa Cliente**

O dashboard principal da empresa (`/dashboard/empresa`) foi preenchido com o texto institucional completo sobre a plataforma NR-1 Social, substituindo a página em branco anterior.

### Conteúdo Implementado:

1. **Header com Saudação**
   - "Olá, [nome]!" personalizado
   - Logo NR-1 Social
   - Nome da empresa

2. **Card Principal com Título**
   - "Plataforma inteligente, automatizada e preparada para a realidade da NR-1"
   - Gradiente teal profissional

3. **Seções Informativas:**
   - **Introdução**: Sobre evidências fiscais, trabalhistas, administrativas e jurídicas
   - **Governança e Compliance**: Rastreabilidade e planos de ação
   - **Portal do Colaborador**: Comunicação individualizada e documentada
   - **Simplicidade**: Operação prática com poucos cliques
   - **Trilha de Capacitação**: 10 vídeos de 30 min para treinamento de gestores
   - **Evidências Assinadas**: Assinatura digital e armazenamento por anos
   - **Call to Action**: "NR-1 Social existe para..." com ícone de foguete

4. **Cards de Acesso Rápido:**
   - Campanhas (ícone clipboard, link para `/dashboard/empresa/campanhas`)
   - Evidências (ícone shield, link para `/dashboard/empresa/evidencias`)
   - Colaboradores (ícone users, link para `/dashboard/empresa/colaboradores`)

### Arquivo Modificado:
- `/app/frontend/src/pages/DashboardEmpresa.js`

### Status:
- ✅ Implementado
- ✅ Testado via screenshot
- ✅ Lint passou sem erros

---

## 📋 CHANGELOG (11/Março/2026) - PAINEL EMPRESA PARCEIRA CORRIGIDO ✅

### Bugs Corrigidos:

| Bug | Descrição | Status |
|-----|-----------|--------|
| Link `parceiro=undefined` | Link de indicação mostrava undefined | ✅ CORRIGIDO |
| Link WhatsApp | Não funcionava corretamente | ✅ CORRIGIDO |
| Modal Nova Indicação | Dava erro ao criar | ✅ TESTADO E FUNCIONANDO |
| Página de cadastro via parceiro | 404 e sem banner de trial | ✅ CORRIGIDO |

### Funcionalidades Implementadas:

1. **Link de Indicação Corrigido**
   - Agora usa `/empresa/cadastro?parceiro={referral_code}`
   - Exibe código do parceiro: `DRNUUTX-KA`
   - Mostra mensagem "14 dias grátis sem cartão"

2. **Botão WhatsApp Funcional**
   - Abre WhatsApp com mensagem pré-formatada
   - Inclui nome da empresa parceira e link de cadastro

3. **Banner de 14 Dias Grátis**
   - Aparece na página de cadastro quando vem de parceiro
   - Mostra nome do parceiro indicador
   - Design visual atraente com contador de dias

4. **Rastreamento de Indicações**
   - Backend atualizado para processar `parceiro_ref`
   - Empresa cadastrada é vinculada ao parceiro
   - Status da indicação muda para "cadastrado"
   - Contador de convertidos incrementado

5. **Upload de PDF de Apresentação Personalizado** ✅ NOVO
   - Parceiro pode fazer upload de seu próprio PDF
   - Formato: PDF, tamanho máximo: 10MB
   - Botão "Enviar PDF" na aba Materiais
   - Opção de remover PDF e voltar ao padrão
   - Status visual indicando se está usando PDF personalizado ou padrão
   - Endpoints: GET/POST/DELETE `/api/empresas-parceiras/dashboard/pdf-apresentacao`

### Arquivos Modificados:
- `DashboardParceiro.jsx` - Link corrigido, botão WhatsApp, upload PDF
- `RegistrarEmpresaSelfService.js` - Banner de 14 dias e suporte a parceiro
- `cadastro_publico.py` - Endpoint origem-info e rastreamento de parceiro
- `empresas_parceiras.py` - Endpoints de upload/download/delete PDF
- `server.py` - Rota para servir PDFs de parceiros

### Dados Bancários:
- Modal funcional com campos: Banco, Agência, Conta, Tipo de Conta
- Nome do Titular, CPF/CNPJ
- Chave PIX (5 tipos: CPF, CNPJ, E-mail, Telefone, Chave Aleatória)

---

## 📋 CHANGELOG (10/Março/2026) - POPULAÇÃO DO PORTAL CONCLUÍDA ✅

### Conteúdo Realista Criado no Portal

O portal foi preenchido com conteúdo corporativo realista, incluindo:

| Módulo | Quantidade | Descrição |
|--------|------------|-----------|
| Campanhas | 4 | Janeiro Branco (saúde), SIPAT 2026 (segurança), Qualidade de Vida (bem-estar), Indique e Ganhe (engajamento) |
| Notícias | 6 | Great Place to Work, Telemedicina, Confraternização, Integração, Refeitório, Vendas |
| Avaliações | 3 | Pesquisa Clima, Avaliação Treinamento, Enquete café diretoria |
| Galerias | 4 | Confraternização (4 fotos), SIPAT (3 fotos), Almoço (3 fotos), Reuniões (4 fotos) |
| Posts Sociais | 6 | Reconhecimento, institucional, conquista, aniversários, comunicados |
| Notificações | 4 | Boas-vindas, campanha disponível, certificado, avaliação pendente |
| Certificados | 3 | Integração, NR-12, Workshop Comunicação |

**Arquivos criados:**
- `ShareButtons.jsx` - Componente de compartilhamento (Facebook, WhatsApp, Instagram, Copiar link)
- `/app/backend/scripts/populate_portal.py` - Script de população do banco

**Arquivos modificados:**
- `PortalNoticiasNR1.jsx` - Adicionados botões de compartilhamento no modal de detalhe
- `PortalGaleriaNR1.jsx` - Adicionados botões de compartilhamento no visualizador de fotos

**Funcionalidades de Compartilhamento:**
- Compartilhamento para Facebook (abre popup)
- Compartilhamento para WhatsApp (API oficial)
- Compartilhamento para Instagram (copia link + instrução)
- Copiar link para área de transferência
- Web Share API nativa em dispositivos móveis

**Imagens corporativas utilizadas (Unsplash):**
- Reuniões de equipe
- Celebrações e confraternizações
- Treinamentos e workshops
- Almoços corporativos

---

## 📋 CHANGELOG (10/Março/2026) - CORREÇÃO DE BUGS CONCLUÍDA ✅

### Bug Fixes - Reportados pelo Usuário (Mensagem #245)

| Bug | Descrição | Status |
|-----|-----------|--------|
| Notificações 404 | Página /portal-colaborador/notificacoes dava erro 404 | ✅ CORRIGIDO |
| Certificados 404 | Página /portal-colaborador/certificados dava erro 404 | ✅ CORRIGIDO |
| Botão Início | Botão não navegava corretamente no menu mobile | ✅ CORRIGIDO |
| Termo cancelamento | Dizia "30 dias" ao invés de "12 meses" | ✅ CORRIGIDO |
| Backend dormindo | Erros não tratados quando backend indisponível | ✅ CORRIGIDO |
| Meu Cadastro vazio | Dados não persistiam após preenchimento | ✅ CORRIGIDO |

**Arquivos criados:**
- `ErroConexao.jsx` - Componente de erro de conexão (3 variantes: page, card, inline)
- `ConnectionContext.jsx` - Context global para gerenciar estado de conexão
- `PortalNotificacoesPage.jsx` - Nova página de notificações

**Arquivos modificados:**
- `App.js` - Adicionado ConnectionProvider e rota de notificações
- `PortalMobileNav.jsx` - Link Alertas → /portal-colaborador/notificacoes
- `PortalMobileHomePage.jsx` - Botão Início → /portal-colaborador/home
- `PortalTelemediciaAdesaoPage.jsx` - Termo "30 dias" → "12 meses de permanência"

**Funcionalidades do ErroConexao:**
- Detecta erros de rede (ERR_NETWORK, timeout, 5xx)
- Exibe mensagem amigável com opção de retry
- Auto-retry com backoff exponencial
- Interceptor global do Axios

**Testes:**
- Backend: 100% (12/12 tests) - iteration_70.json
- Frontend: 100% - Todas rotas acessíveis e funcionais

---

## 📋 CHANGELOG (09/Março/2026) - AJUSTE MOBILE CONCLUÍDO ✅

### Ajuste Mobile - Portal e Telemedicina

| Item | Descrição | Status |
|------|-----------|--------|
| Tela inicial mobile | Dois botões principais: Portal e Telemedicina | ✅ |
| Detecção automática | Hook useIsMobile para detectar viewport < 768px | ✅ |
| Botão Portal | Verde/teal, ícone LayoutDashboard, navegação para /mobile | ✅ |
| Botão Telemedicina | Rosa/pink, ícone Heart, badge "Em atualização" | ✅ |
| URL provisória | Configuração em CONFIG_TELEMEDICINA para fácil substituição | ✅ |
| Página Portal Mobile | Tabs horizontais com scroll, bottom navigation | ✅ |
| Página Telemedicina Mobile | Status de adesão, benefícios, botão acessar/solicitar | ✅ |
| Área de toque | Botões 44px+ para conforto em touch | ✅ |
| Espaçamento | Padding adequado para leitura | ✅ |
| Visual limpo | Dark mode para nav inicial, light mode para conteúdo | ✅ |

**Arquivos criados/modificados:**
- `PortalMobileNav.jsx` - Navegação inicial mobile
- `PortalMobileHomePage.jsx` - Página de conteúdo do Portal mobile
- `PortalTelemedicinaMobilePage.jsx` - Página de Telemedicina mobile
- `PortalColaboradorHomePage.jsx` - Detecção automática de mobile

**Configuração da URL de Telemedicina (fácil substituição):**
```javascript
// Em PortalTelemedicinaMobilePage.jsx
const CONFIG_TELEMEDICINA = {
  url_consulta: null,           // URL definitiva quando disponível
  em_migracao: true,            // Sistema em migração?
  previsao_retorno: 'Em breve', // Mensagem de previsão
  mensagem_migracao: '...'      // Mensagem exibida
};
```

**Rotas mobile:**
- `/portal-colaborador` - Login + detecção mobile → PortalMobileNav
- `/portal-colaborador/mobile` - Conteúdo do Portal (tabs)
- `/portal-colaborador/telemedicina` - Telemedicina mobile

---

## 📋 CHANGELOG (09/Março/2026) - BLOCO 14 CONCLUÍDO ✅

### BLOCO 14 — Campanhas, Avaliações, Notícias, Galeria e Espaço Social

| Módulo | Descrição | Status |
|--------|-----------|--------|
| Campanhas | CRUD, publicar, encerrar, registrar ciência | ✅ |
| Avaliações | CRUD, publicar, responder, resultado agregado | ✅ |
| Notícias | CRUD, publicar, arquivar, visualizações | ✅ |
| Galeria | CRUD álbuns, adicionar/remover mídias, publicar | ✅ |
| Social | CRUD posts, curtir, comentar, destacar | ✅ |
| Feed Unificado | Combina campanhas, notícias e posts | ✅ |
| Dashboard Admin | Estatísticas agregadas | ✅ |
| UI Integrada | Todos componentes no Portal Home | ✅ |

**Collections criadas:**
- `campanhas_nr1`
- `avaliacoes_nr1`
- `respostas_avaliacoes_nr1`
- `noticias_nr1`
- `galerias_nr1`
- `midias_galeria_nr1`
- `posts_sociais_nr1`
- `interacoes_sociais_nr1`

**Endpoints criados (48+ endpoints):**
- Campanhas: criar, listar empresa/colaborador, detalhe, atualizar, publicar, encerrar, registrar-ciencia
- Avaliações: criar, listar empresa/colaborador, detalhe, publicar, responder, resultado, encerrar
- Notícias: criar, listar empresa/colaborador, detalhe, atualizar, publicar, arquivar
- Galeria: criar, listar empresa, detalhe, adicionar-midia, remover-midia, atualizar, publicar
- Social: postar, feed, detalhe, curtir, comentar, remover, destacar
- Agregados: feed-unificado, dashboard-admin

**Componentes criados:**
- `PortalCampanhasNR1.jsx` - Lista campanhas com ciência pendente
- `PortalAvaliacoes.jsx` - Wizard de perguntas com 4 tipos
- `PortalNoticiasNR1.jsx` - Lista com destaques e modal de leitura
- `PortalGaleriaNR1.jsx` - Grid de álbuns com visualizador de imagens
- `PortalSocial.jsx` - Feed com curtidas e comentários

**Tipos de pergunta em avaliações:**
- multipla_escolha, escala (1-5), sim_nao, texto_livre

**Integração com Bloco 12:**
- Campanhas e notícias podem solicitar ciência via trilha auditável

**Testes:**
- Backend: 100% (48/48 tests) - iteration_69.json
- Frontend: 100% - Todos componentes renderizando e funcionais

---

## 📋 CHANGELOG (09/Março/2026) - BLOCO 12 CONCLUÍDO ✅

### BLOCO 12 — Aceites com Trilha de Ciência

| Item | Descrição | Status |
|------|-----------|--------|
| Collection telemedicina_aceites | Estrutura completa com trilha de auditoria | ✅ |
| Listar tipos | GET /aceites/tipos - 9 tipos configurados | ✅ |
| Termo vigente | GET /aceites/termo-vigente/{tipo} - Textos versionados | ✅ |
| Registrar aceite | POST /aceites/registrar - Com IP, user_agent, hash | ✅ |
| Listar aceites | GET /aceites/colaborador/{id} - Com filtros e resumo | ✅ |
| Detalhe aceite | GET /aceites/detalhe/{id} - Com verificação integridade | ✅ |
| Último aceite | GET /aceites/ultimo/{id}/{tipo} - Verifica versão vigente | ✅ |
| Verificar obrigatórios | POST /aceites/verificar-obrigatorios - Pendências | ✅ |
| Revogar aceite | POST /aceites/revogar/{id} - Soft delete | ✅ |
| Estatísticas empresa | GET /aceites/estatisticas/{empresa_id} | ✅ |
| UI PortalAceites | Componente com collapsible e accordion | ✅ |
| UI Modal termo | ScrollArea, checkboxes de leitura/aceite | ✅ |
| UI Histórico | Accordion por categoria com badges | ✅ |
| UI Integridade | Verificação de hash na trilha de auditoria | ✅ |

**Tipos de Aceite Configurados (9):**
| Tipo | Nome | Categoria | Obrigatório | Bloqueia Fluxo |
|------|------|-----------|-------------|----------------|
| adesao_telemedicina | Adesão à Telemedicina | telemedicina | ✅ | ✅ |
| termos_uso | Termos de Uso | plataforma | ✅ | ✅ |
| politica_privacidade | Política de Privacidade | plataforma | ✅ | ✅ |
| cobranca_telemedicina | Aceite de Cobrança | financeiro | ✅ | ✅ |
| cobranca_familiares | Cobrança de Familiares | financeiro | ✅ | ✅ |
| convocacao | Ciência de Convocação | comunicacao | ✅ | ❌ |
| campanha | Ciência de Campanha | comunicacao | ❌ | ❌ |
| treinamento | Ciência de Treinamento | treinamento | ✅ | ❌ |
| documento_interno | Documento Interno | documento | ❌ | ❌ |

**Trilha de Auditoria (cada aceite registra):**
- colaborador_id, colaborador_nome, colaborador_email
- empresa_id, empresa_nome
- tipo_aceite, titulo_termo, versao_termo
- texto_snapshot (texto exato aceito)
- data_hora_aceite, ip, user_agent, origem
- hash_documento (SHA-256 para integridade)
- metadados, referencia_id (para convocações/campanhas)
- revogado, data_revogacao, motivo_revogacao

**Endpoints criados:**
- `GET /api/portal-colaborador/telemedicina/aceites/tipos`
- `GET /api/portal-colaborador/telemedicina/aceites/termo-vigente/{tipo}`
- `POST /api/portal-colaborador/telemedicina/aceites/registrar`
- `GET /api/portal-colaborador/telemedicina/aceites/colaborador/{id}`
- `GET /api/portal-colaborador/telemedicina/aceites/detalhe/{id}`
- `GET /api/portal-colaborador/telemedicina/aceites/ultimo/{id}/{tipo}`
- `POST /api/portal-colaborador/telemedicina/aceites/verificar-obrigatorios`
- `POST /api/portal-colaborador/telemedicina/aceites/revogar/{id}`
- `GET /api/portal-colaborador/telemedicina/aceites/estatisticas/{empresa_id}`

**Componente criado:**
- `/app/frontend/src/components/portal/PortalAceites.jsx`

**Testes:**
- Backend: 100% (22/22 tests) - iteration_68.json
- Frontend: 100% (todos componentes UI testados)

---

## 📋 CHANGELOG (09/Março/2026) - BLOCO 11 CONCLUÍDO ✅

### BLOCO 11 — Familiares e sua Cobrança

| Item | Descrição | Status |
|------|-----------|--------|
| Modelo Familiar | Collection `telemedicina_familiares` com campos completos | ✅ |
| Listar familiares | GET /api/portal-colaborador/telemedicina/familiares/{id} | ✅ |
| Adicionar familiar | POST /api/portal-colaborador/telemedicina/familiares/adicionar | ✅ |
| Atualizar familiar | PUT /api/portal-colaborador/telemedicina/familiares/{id} | ✅ |
| Remover familiar | DELETE /api/portal-colaborador/telemedicina/familiares/{id} (soft delete) | ✅ |
| Registrar aceite | POST /api/portal-colaborador/telemedicina/familiares/registrar-aceite | ✅ |
| Cobrança familiares | GET /api/portal-colaborador/telemedicina/familiares/cobranca/{id} | ✅ |
| Validação parentesco | Lista de parentescos permitidos validada | ✅ |
| Validação CPF | Impede duplicidade de CPF por colaborador | ✅ |
| UI Lista familiares | Card com nome, parentesco, data nascimento, status | ✅ |
| UI Modal adicionar | Formulário com campos obrigatórios e opcionais | ✅ |
| UI Modal remover | Confirmação antes de remover | ✅ |
| UI Modal aceite | Checkbox de termos e valor com resumo | ✅ |
| Integração | PortalFamiliares na PortalTelemediciaAdesaoPage | ✅ |

**Configuração de cobrança:**
| Aspecto | Valor |
|---------|-------|
| Valor por familiar | R$ 19,90/mês |
| Empresa custeia familiares | Não (sempre pago pelo colaborador) |
| Forma de cobrança | Desconto em folha ou Portal (depende do cenário do titular) |

**Parentescos permitidos:**
- Cônjuge
- Filho(a)
- Pai/Mãe
- Enteado(a)
- Companheiro(a)
- Outro

**Endpoints criados:**
- `GET /api/portal-colaborador/telemedicina/familiares/{id}` - Lista familiares com cobrança
- `POST /api/portal-colaborador/telemedicina/familiares/adicionar` - Adiciona familiar
- `PUT /api/portal-colaborador/telemedicina/familiares/{id}` - Atualiza familiar
- `DELETE /api/portal-colaborador/telemedicina/familiares/{id}` - Remove (soft delete)
- `POST /api/portal-colaborador/telemedicina/familiares/registrar-aceite` - Registra aceite
- `GET /api/portal-colaborador/telemedicina/familiares/cobranca/{id}` - Resumo de cobrança

**Componente criado:**
- `/app/frontend/src/components/portal/PortalFamiliares.jsx` - Componente modular

**Collection criada:**
- `telemedicina_familiares` - Armazena familiares por colaborador

**Testes:**
- Backend: 100% (13/13 tests) - iteration_67.json
- Frontend: 100% (todos componentes UI testados)

---

## 📋 CHANGELOG (09/Março/2026) - BLOCO 10 CONCLUÍDO ✅

### BLOCO 10 — Tratamento dos 3 Cenários de Cobrança da Telemedicina

| Item | Descrição | Status |
|------|-----------|--------|
| Cenário "Empresa Paga" | Card verde com valor corporativo | ✅ |
| Cenário "Desconto Folha" | Card azul com modal de aceite | ✅ |
| Cenário "Pagamento Portal" | Card roxo com PIX/Boleto | ✅ |
| Valores diferenciados | R$ 39,80 (até 500) / R$ 35,80 (acima 500) | ✅ |
| Composição do valor | R$ 29,90 telemedicina + R$ 9,90 plataforma | ✅ |
| Aceite obrigatório | Checkbox de termos + checkbox de valor | ✅ |
| Registro de aceite | ID, data, hora, cenário, status | ✅ |
| Formas de pagamento | PIX com copia/cola + Boleto | ✅ |

**3 Cenários implementados:**

| Cenário | Quem Paga | Valor | Aceite | Cor |
|---------|-----------|-------|--------|-----|
| empresa_paga | Empresa | R$ 0,00 para colaborador | Não | Verde |
| desconto_folha | Colaborador | R$ 29,90/mês | Sim | Azul |
| pagamento_portal | Colaborador | R$ 29,90/mês | Sim | Roxo |

**Endpoints criados:**
- `GET /api/portal-colaborador/telemedicina/cobranca/cenario/{id}` - Retorna cenário aplicável
- `POST /api/portal-colaborador/telemedicina/cobranca/registrar-aceite` - Registra aceite
- `GET /api/portal-colaborador/telemedicina/cobranca/pagamentos/{id}` - Dados de PIX/Boleto

**Componente criado:**
- `/app/frontend/src/components/portal/PortalCobranca.jsx` - Componente modular de cobrança

**Campos adicionados na solicitação:**
- `cenario_cobranca` - código do cenário
- `aceite_cobranca_registrado` - boolean
- `data_aceite_cobranca` - datetime
- `valor_mensalidade` - float
- `forma_pagamento` - string
- `aceites` - array de registros de aceite

**O que NÃO foi implementado (próximos blocos):**
- Notificações e comportamento mobile/PWA (BLOCO 15)

---

## 📋 CHANGELOG (09/Março/2026) - BLOCO 09 CONCLUÍDO ✅

### BLOCO 09 — Regra de Acessos Seguintes ao Botão "Consultar"

| Item | Descrição | Status |
|------|-----------|--------|
| Identificação de acesso recorrente | Distingue primeiro acesso vs acessos seguintes | ✅ |
| Acesso direto | Clique abre plataforma sem modal | ✅ |
| Textos simplificados | Mensagens curtas e diretas | ✅ |
| Contador de acessos | Mostra "X acessos" na interface | ✅ |
| Registro de acessos | Endpoint registra cada acesso em background | ✅ |
| Toast discreto | Feedback rápido "Abrindo plataforma médica..." | ✅ |
| UX mobile | Design responsivo e fluido | ✅ |

**Diferença entre primeiro acesso e acessos seguintes:**
| Aspecto | Primeiro Acesso | Acessos Seguintes |
|---------|-----------------|-------------------|
| Card | Roxo "Primeiro Acesso" | Verde "Plantão Médico 24h" |
| Ação | Modal com instruções | Abre direto |
| Feedback | Toast detalhado | Toast discreto |
| Subtítulo | "Seu acesso está liberado!" | "Pronto para consultar" |
| Mensagem | Instruções de credenciais | "Médicos disponíveis agora. Clique para iniciar." |

**Endpoints criados:**
- `POST /api/portal-colaborador/telemedicina/registrar-acesso/{id}` - Registra acesso recorrente

**Campos adicionados:**
- `total_acessos` - contador de acessos
- `ultimo_acesso` - data/hora do último acesso
- `historico_acessos` - array com registro de cada acesso

**O que NÃO foi implementado (próximos blocos):**
- Cobrança (BLOCO 10)
- Familiares (BLOCO 11)

---

## 📋 CHANGELOG (09/Março/2026) - BLOCO 08 CONCLUÍDO ✅

### BLOCO 08 — Regra de Primeiro Acesso com Credenciais Enviadas por E-mail

| Item | Descrição | Status |
|------|-----------|--------|
| Estado "primeiro_acesso" | Card roxo com badge "Novo" | ✅ |
| Modal de orientação | 3 passos claros para primeiro acesso | ✅ |
| Info de credenciais | Exibe e-mail onde credenciais foram enviadas | ✅ |
| Registro de primeiro acesso | Endpoint registra data/hora do acesso | ✅ |
| Transição de estado | primeiro_acesso → habilitado após acesso | ✅ |
| Link para plataforma | Abre em nova aba | ✅ |
| UX mobile | Design responsivo e claro | ✅ |

**Fluxo implementado:**
1. Colaborador com status `cadastrado_plataforma_medica` e `primeiro_acesso_realizado: false`
2. Frontend exibe card roxo "Primeiro Acesso" com badge "Novo"
3. Ao clicar em "Acessar Plataforma", modal de orientação é exibido
4. Modal mostra 3 passos e e-mail onde credenciais foram enviadas
5. Ao clicar em "Acessar Agora", backend registra primeiro acesso
6. Plataforma médica abre em nova aba
7. Estado muda para "habilitado" (card verde, acesso direto)

**Endpoints criados:**
- `POST /api/portal-colaborador/telemedicina/registrar-primeiro-acesso/{id}` - Registra primeiro acesso
- `GET /api/portal-colaborador/telemedicina/link-plataforma/{colaborador_id}` - Retorna link e instruções

**Campos adicionados:**
- `primeiro_acesso_realizado` - boolean
- `data_primeiro_acesso` - datetime
- `credenciais_enviadas` - boolean
- `email_credenciais` - string
- `link_plataforma_medica` - string

**O que NÃO foi implementado (próximos blocos):**
- Login automático / sessão persistente (BLOCO 09)
- Cobrança (BLOCO 10)
- Familiares (BLOCO 11)

---

## 📋 CHANGELOG (09/Março/2026) - BLOCO 07 CONCLUÍDO ✅

### BLOCO 07 — Regra de Habilitação do Botão "Consultar"

| Item | Descrição | Status |
|------|-----------|--------|
| Componente PortalTelemedicina | Reescrito com lógica completa de estados | ✅ |
| Estado "não_solicitado" | CTA para conhecer benefício | ✅ |
| Estado "cadastro_incompleto" | Orientação para completar cadastro | ✅ |
| Estado "aguardando_rh" | Status pendente com barra de progresso | ✅ |
| Estado "aprovado_rh" | Em encaminhamento | ✅ |
| Estado "em_processamento" | Preparando acesso (animado) | ✅ |
| Estado "habilitado" | Botão CONSULTAR verde e destacado | ✅ |
| Estado "rejeitado" | Status e orientação | ✅ |
| Visual premium | Design premium com badge "Ativo" | ✅ |
| Mobile-friendly | Layout responsivo | ✅ |

**Regra implementada:**
- Botão "Consultar" habilitado SOMENTE quando:
  - RH aprovou a adesão (passou por aprovado_rh)
  - Cadastro processado na plataforma (status = cadastrado_plataforma_medica)

**Backend atualizado:**
- Endpoint `/api/portal-colaborador/telemedicina/status-adesao/{id}` agora retorna:
  - `pode_consultar`: boolean
  - `estado_consultar`: string (nao_solicitado, aguardando_rh, habilitado, etc.)
  - `mensagem_consultar`: string amigável

**Componente atualizado:**
- `/app/frontend/src/components/portal/PortalTelemedicina.jsx` - Reescrito com 6 estados visuais

**O que NÃO foi implementado (próximos blocos):**
- Fluxo de primeiro login com credenciais por e-mail (BLOCO 08)
- Acessos seguintes (BLOCO 09)
- Cobrança (BLOCO 10)
- Familiares (BLOCO 11)

---

## 📋 CHANGELOG (09/Março/2026) - BLOCO 06 CONCLUÍDO ✅

### BLOCO 06 — Integração com Plataforma Médica e Status de Cadastro Processado

| Item | Descrição | Status |
|------|-----------|--------|
| Status "processando" | Admin pode marcar solicitação como em processamento | ✅ |
| Status "cadastrado_plataforma_medica" | Admin confirma cadastro na plataforma médica | ✅ |
| Modal de cadastro | Formulário para registrar código da plataforma e observações | ✅ |
| Histórico atualizado | Cada mudança registra data, responsável e observações | ✅ |
| Dashboard atualizado | Novo card "Cadastrados" com contador | ✅ |
| Filtro "Cadastrados" | Visualizar solicitações cadastradas na plataforma | ✅ |
| Visão do colaborador | Colaborador vê "Cadastro Processado!" | ✅ |

**Endpoints criados:**
- `POST /api/portal-colaborador/telemedicina/admin/geral/cadastrar-plataforma-medica/{id}` - Registra cadastro na plataforma

**Campos adicionados no registro:**
- `cadastrado_plataforma_em` - Data/hora do cadastro
- `cadastrado_plataforma_por_nome` - Nome do responsável
- `cadastrado_plataforma_por_email` - Email do responsável
- `cadastro_plataforma_observacoes` - Observações
- `codigo_plataforma_medica` - Código/ID gerado pela plataforma

**Fluxo de status do BLOCO 06:**
- `enviado_admin_geral` → `processando` → `cadastrado_plataforma_medica`

**O que NÃO foi implementado (pertence a blocos futuros):**
- Botão "Consultar" funcional (BLOCO 07)
- Primeiro login com credenciais por email (BLOCO 08)
- Acessos seguintes (BLOCO 09)
- Cobrança (BLOCO 10)
- Familiares (BLOCO 11)

---

## 📋 CHANGELOG (09/Março/2026) - BLOCO 05 CONCLUÍDO ✅

### BLOCO 05 — Aprovação do RH e Encaminhamento ao Administrador Geral

| Item | Descrição | Status |
|------|-----------|--------|
| Painel RH | Página para RH visualizar e aprovar solicitações de telemedicina | ✅ |
| Painel Admin Geral | Página para Admin processar solicitações aprovadas pelo RH | ✅ |
| Fluxo de Status | aguardando_rh → aprovado_rh → enviado_admin_geral → processando → ativo | ✅ |
| Histórico de Tramitação | Registro completo de cada mudança de status | ✅ |
| Contadores por Status | Dashboard com métricas em tempo real | ✅ |
| Filtros e Busca | Filtros por status + busca por nome/email/CPF/empresa | ✅ |
| Modais de Ação | Aprovar, Rejeitar, Encaminhar, Processar | ✅ |
| Visualização de Detalhes | Modal com dados completos do colaborador e histórico | ✅ |

**Endpoints criados:**
- `GET /api/portal-colaborador/telemedicina/admin/rh/solicitacoes` - Lista solicitações para RH
- `POST /api/portal-colaborador/telemedicina/admin/rh/aprovar` - RH aprova solicitação
- `POST /api/portal-colaborador/telemedicina/admin/rh/rejeitar` - RH rejeita solicitação
- `POST /api/portal-colaborador/telemedicina/admin/rh/encaminhar-admin` - RH encaminha ao admin
- `GET /api/portal-colaborador/telemedicina/admin/geral/solicitacoes` - Lista para admin geral
- `GET /api/portal-colaborador/telemedicina/admin/geral/dashboard` - Dashboard do admin
- `POST /api/portal-colaborador/telemedicina/admin/geral/marcar-processando/{id}` - Inicia processamento

**Páginas criadas:**
- `/app/frontend/src/pages/admin/TelemedicinaSolicitacoesRHPage.jsx`
- `/app/frontend/src/pages/admin/TelemedicinaSolicitacoesAdminPage.jsx`

**Rotas adicionadas:**
- `/admin/telemedicina/solicitacoes-rh` (roles: admin, empresa, rh)
- `/admin/telemedicina/solicitacoes-admin` (roles: admin, super_admin)
- `/dashboard/empresa/telemedicina/solicitacoes` (roles: empresa, rh)

**Credenciais de admin:**
- Email: `admin@nr1.social` / Senha: `Teste123!` / Painel: NR-1 SOCIAL

---

## 🔑 CREDENCIAIS DE TESTE FUNCIONAIS (Atualizado 06/03/2026)

### ⚠️ IMPORTANTE: Selecione o PAINEL CORRETO na página de login!

| PAINEL | EMAIL | SENHA |
|--------|-------|-------|
| **Painel Empresa** | `teste.empresa@nr1.social` | `Teste123!` |
| **Painel Empresa Parceira** | `teste.parceira@nr1.social` | `Teste123!` |
| **Painel Contabilidade** | `teste.contabilidade@nr1.social` | `Teste123!` |
| **Painel Representante** | `teste.representante@nr1.social` | `Teste123!` |
| **Painel Ouvidoria** | `teste.ouvidoria@nr1.social` | `Teste123!` |

### Credenciais Adicionais
| Role | Email | Password | Panel |
|---|---|---|---|
| Company Admin | `hendersonbazotti+nr1@gmail.com` | (ver backend/.env) | Painel Empresa |
| Colaborador | `hendersonbazotti+teste@gmail.com` | `Hb@2026!Portal` | Portal do Colaborador |
| Colaborador (teste troca) | `teste.trocasenha@email.com` | `NovaSenha2026!` | Portal do Colaborador |

**Login Portal do Colaborador:**
- Apenas E-mail e Senha são obrigatórios
- Empresa/Cidade são opcionais (colapsados)
- Se `deve_trocar_senha=true`, redireciona para `/portal-colaborador/alterar-senha`

| **Portal Colaborador** | `teste.colaborador@nr1.social` | `Teste123!` |

---

## 📋 CHANGELOG (09/Março/2026) - REFATORAÇÃO PORTAL DO COLABORADOR

### NOVA ARQUITETURA MODULAR DO PORTAL DO COLABORADOR ✅

| Componente | Descrição | Status |
|------------|-----------|--------|
| `PortalHeader` | Header responsivo com menu, notificações e user dropdown | ✅ |
| `PortalBanner` | Banner principal com avisos prioritários e slideshow | ✅ |
| `PortalQuickActions` | 6 atalhos visuais (Telemedicina, Cadastro, Certificados, etc.) | ✅ |
| `PortalComunicados` | Avisos, notícias e comunicados centralizados | ✅ |
| `PortalCampanhas` | Campanhas e enquetes pendentes | ✅ |
| `PortalTelemedicina` | Card destacado com cadastro de familiares | ✅ |
| `PortalCertificados` | Lista de certificados do colaborador | ✅ |
| `PortalGaleria` | Galeria de fotos e eventos | ✅ |
| `PortalSidebar` | Denúncias, sugestões e contato RH | ✅ |

**Arquivos criados:**
- `/app/frontend/src/components/portal/PortalHeader.jsx`
- `/app/frontend/src/components/portal/PortalBanner.jsx`
- `/app/frontend/src/components/portal/PortalQuickActions.jsx`
- `/app/frontend/src/components/portal/PortalComunicados.jsx`
- `/app/frontend/src/components/portal/PortalCampanhas.jsx`
- `/app/frontend/src/components/portal/PortalTelemedicina.jsx`
- `/app/frontend/src/components/portal/PortalCertificados.jsx`
- `/app/frontend/src/components/portal/PortalGaleria.jsx`
- `/app/frontend/src/components/portal/PortalSidebar.jsx`
- `/app/frontend/src/components/portal/index.js`

**Características:**
- Navegação intuitiva com poucos cliques
- Visual corporativo moderno e limpo
- 100% responsivo (desktop e mobile)
- Modular e escalável
- Funcionalidades existentes mantidas

---

## 📋 CHANGELOG (06/Março/2026) - CORREÇÕES PORTAL COLABORADORES

### CORREÇÃO 1 - Enquetes (Admin)
| Item | Status |
|------|--------|
| Modal de criação de enquete | ✅ Funcionando |
| Campos de data início/fim adicionados | ✅ |
| Validação de perguntas e opções | ✅ |
| Reset do formulário após criação | ✅ |

### CORREÇÃO 2 - Ouvidoria com Autenticação Completa
| Item | Status |
|------|--------|
| Modal de login separado para ouvidor | ✅ |
| Troca de senha obrigatória (primeira vez) | ✅ |
| Validação de força de senha (8+ chars, maiúscula, minúscula, número, especial) | ✅ |
| Termo jurídico obrigatório com checkbox | ✅ |
| Texto completo da declaração jurídica | ✅ |
| Registro de aceite do termo no banco | ✅ |
| Endpoint `POST /api/ouvidoria/login` | ✅ |
| Endpoint `POST /api/ouvidoria/trocar-senha` | ✅ |
| Endpoint `POST /api/ouvidoria/aceitar-termo` | ✅ |
| Endpoint `POST /api/ouvidoria/autorizar-ouvidor` | ✅ |
| Status "arquivada" adicionado às denúncias | ✅ |

**Texto Jurídico incluído:** Declaração completa com referências a CF/88, CLT, LGPD, Lei 13.460/2017, Lei 13.608/2018, CC art. 186/927

### CORREÇÃO 3 - Treinamento Gestores (Relatório e Certificado)
| Item | Status |
|------|--------|
| Endpoint `POST /api/gestores/{id}/gerar-relatorio-pdf` | ✅ |
| Relatório PDF enviado para Documentos em Trânsito | ✅ |
| Lista de participantes da turma | ✅ |
| Campo para assinatura dos participantes | ✅ |
| Endpoint `GET /api/gestores/{id}/certificado/pdf` | ✅ |
| Certificado PDF com WeasyPrint | ✅ |
| Auto-arquivamento em Evidências (já implementado anteriormente) | ✅ |
| Nomenclatura padronizada dos arquivos | ✅ |

**Arquivos modificados:**
- `/app/frontend/src/pages/PortalColaboradorAdminPage.jsx` - Campos de data na enquete
- `/app/frontend/src/pages/DashboardOuvidoria.jsx` - Login, termo jurídico, troca de senha
- `/app/backend/routes/denuncias.py` - Endpoints de autenticação do ouvidor
- `/app/backend/routes/treinamentos.py` - Relatório PDF e certificado
- `/app/frontend/src/App.js` - Suporte a array de roles no PrivateRoute

---

## 📋 CHANGELOG (05/Março/2026) - PADRONIZAÇÃO DE DOCUMENTOS

### PADRONIZAÇÃO DE DOCUMENTOS E EVIDÊNCIAS NR-1
| Item | Descrição | Status |
|------|-----------|--------|
| Inventário de Documentos | Mapeamento completo de todas as páginas que geram documentos | ✅ |
| Classificação | Cada documento classificado: é evidência? exige assinatura? | ✅ |
| Fluxo oficial em 10 passos | Gerar → Enviar Assinatura → Documentos em Trânsito → Arquivar em Evidências | ✅ |

**Documento de referência:** `/app/memory/INVENTARIO_DOCUMENTOS_NR1.md`

### CORREÇÃO 1 - Validação de Duplicidade (Colaboradores)
| Item | Status |
|------|--------|
| Bloqueio de CPF duplicado na mesma empresa | ✅ JÁ EXISTIA |
| Bloqueio de Email duplicado na mesma empresa | ✅ IMPLEMENTADO |
| Bloqueio de Telefone/WhatsApp duplicado na mesma empresa | ✅ IMPLEMENTADO |
| Mensagens de erro claras | ✅ IMPLEMENTADO |

**Arquivo:** `/app/backend/routes/empresa_colaboradores.py`

### CORREÇÃO 2 - Documentos em Trânsito (Hub de Monitoramento)
| Item | Status |
|------|--------|
| Botão "Gerar Documento" REMOVIDO | ✅ |
| Página agora é apenas HUB de acompanhamento | ✅ |
| Mensagem explicativa no header | ✅ |
| Lista vazia mostra orientação de onde gerar documentos | ✅ |

**Arquivo:** `/app/frontend/src/pages/DocumentosTransitoPage.jsx`

### CORREÇÃO 3 - Atas de Reunião → Documentos em Trânsito
| Item | Status |
|------|--------|
| Endpoint `POST /api/documentos-transito/criar-de-ata` | ✅ |
| Ao gerar PDF da ata, cria documento em Documentos em Trânsito | ✅ |
| Nomenclatura padronizada: `AAAA-MM-DD__ATA-TIPO__SETOR__ID.pdf` | ✅ |
| Participantes da reunião viram destinatários para assinatura | ✅ |

**Arquivos:**
- `/app/backend/routes/documentos_transito.py` - Novo endpoint
- `/app/frontend/src/pages/EmpresaAtasReuniao.jsx` - Integração com Documentos em Trânsito

### CORREÇÃO 4 - Plano de Ação → Documentos em Trânsito
| Item | Status |
|------|--------|
| Endpoint `POST /api/documentos-transito/criar-de-plano-acao` | ✅ |
| Ao enviar links de assinatura, cria documento em Documentos em Trânsito | ✅ |
| Nomenclatura padronizada: `AAAA-MM-DD__PLANO-ACAO__SETOR__ID.pdf` | ✅ |
| Funcionários do setor viram destinatários para assinatura | ✅ |
| Resumo das ações incluído na descrição do documento | ✅ |

**Arquivos:**
- `/app/backend/routes/documentos_transito.py` - Novo endpoint
- `/app/frontend/src/pages/EmpresaPlanoAcao.jsx` - Integração com Documentos em Trânsito

### CORREÇÃO 5 - Certificados de Treinamento → Auto-arquivar em Evidências
| Item | Status |
|------|--------|
| Ao concluir treinamento, certificado é arquivado automaticamente | ✅ |
| Documento criado na collection `evidencias_documentos` | ✅ |
| Status "arquivado" e flag `imutavel: true` | ✅ |
| Nomenclatura: `AAAA-MM-DD__CERTIFICADO-TREINAMENTO__NOME__ID.pdf` | ✅ |
| Código de validação incluído na observação | ✅ |

**Arquivo:** `/app/backend/routes/treinamentos.py`

---

### FEATURE - Página "Meu Cadastro" no Portal do Colaborador
| Item | Descrição | Status |
|------|-----------|--------|
| Página principal | `/portal-colaborador/meu-cadastro` com tabs | ✅ |
| Tab "Dados Pessoais" | Visualização e edição de dados pessoais | ✅ |
| Tab "Familiares" | Lista de familiares vinculados (telemedicina) | ✅ |
| Tab "Certificados" | Lista de certificados de treinamentos | ✅ |
| Header de perfil | Card com nome, empresa, email e badge de status | ✅ |
| Modo edição | Toggle entre visualização e edição | ✅ |
| Contato de emergência | Seção dedicada com nome, telefone e parentesco | ✅ |
| Link no header | Ícone de usuário no portal linka para Meu Cadastro | ✅ |

**Endpoints:**
- `GET /api/portal-colaborador/meu-cadastro/{id}` - Retorna dados completos
- `PUT /api/portal-colaborador/meu-cadastro/{id}` - Atualiza dados
- `PUT /api/portal-colaborador/meu-cadastro/{id}/foto` - Atualiza foto

**Arquivos:**
- `/app/frontend/src/pages/PortalMeuCadastroPage.jsx` - Página frontend
- `/app/backend/routes/portal_colaborador.py` - Endpoints backend

---

## 📋 CHANGELOG (04/Março/2026)

### FEATURE - PROMPT 2: Bloco Questionário Preview (Página NR-1 Avaliação)
| Item | Descrição | Status |
|------|-----------|--------|
| Bloco UI | Card colapsável com preview das 15 perguntas NR-1 | ✅ |
| Estado colapsado | Mostra apenas 1 pergunta com botão "Ver todas as 15 perguntas" | ✅ |
| Estado expandido | Mostra todas as 15 perguntas com opções de resposta | ✅ |
| Metodologia Científica | Card explicativo sobre a base científica das perguntas | ✅ |
| Badge | Mostra "15 perguntas" no header do card | ✅ |
| Nota de rodapé | Informação sobre anonimato quando expandido | ✅ |

**Página**: `/empresa/nr1/avaliacao`
**Arquivo**: `/app/frontend/src/pages/EmpresaAvaliacaoNR1.jsx`

---

### FEATURE - Troca de Senha Obrigatória no Primeiro Acesso
| Item | Descrição | Status |
|------|-----------|--------|
| Flag `deve_trocar_senha` | Setada quando usuário criado por convite ou senha resetada | ✅ |
| Redirect no login | Se flag=true, redireciona para `/alterar-senha` | ✅ |
| Página de troca | Com validações (min 8 chars, confirmação) | ✅ |
| Log `password_changed_at` | Registrado após troca | ✅ |
| Bloqueio de navegação | Não entra no portal sem trocar | ✅ |

**Endpoint**: `POST /api/portal-colaborador/alterar-senha`
**Página**: `/app/frontend/src/pages/PortalAlterarSenhaPage.jsx`

---

### BUG FIXES - PROMPT Correções Portal/Admin
| BUG | Descrição | Status |
|-----|-----------|--------|
| BUG A | Enquetes: contagem errada e perguntas sem opções | ✅ CORRIGIDO |
| BUG B | Sugestões: duplicou e veio sem texto | ✅ CORRIGIDO |
| BUG C | Telemedicina: familiar não aparece para aprovação | ✅ CORRIGIDO |
| BUG D | Ouvidoria/Denúncia: não aparece no admin | ✅ CORRIGIDO |
| BUG E | Login do Portal confuso (empresa/cidade obrigatórios) | ✅ CORRIGIDO |

**Detalhes das correções:**
- **BUG A**: Modelo de enquete reformulado para perguntas múltiplas com opções. Contagem única (1 submissão = 1 resposta). Distribuição por opção calculada.
- **BUG B**: Campo `mensagem` obrigatório. Proteção contra duplicação via idempotência (60s).
- **BUG C**: Endpoint `/api/portal-admin/{empresa_id}/familiares-pendentes` criado. Tab "Familiares" no admin.
- **BUG D**: Endpoint `/api/portal-admin/{empresa_id}/denuncias` criado. Tab "Ouvidoria" no admin. Anonimato protegido.
- **BUG E**: Login simplificado - apenas email/senha obrigatórios. Empresa/cidade opcionais.

---

## ✅ REFACTORING DASHBOARD EMPRESA - EM PROGRESSO

### Plano de Blocos Aprovado pelo Usuário

| Bloco | Descrição | Status |
|-------|-----------|--------|
| Bloco 1 | Sidebar (15 itens) + Header + Rotas | ✅ COMPLETO |
| Bloco 2 | Configurações da Empresa (ordenação alfabética) | ✅ COMPLETO |
| Bloco 3 | Gestão Colaboradores + Telemedicina Queue | ✅ COMPLETO (iteration_63) |
| Bloco 3.1 | Admin Telemedicina UI | ✅ COMPLETO (iteration_65) |
| Bloco 4 | Portal do Colaborador (Admin) - posts/enquetes | ✅ COMPLETO (iteration_64) |
| Bloco 5 | Entendendo a Metodologia | ✅ COMPLETO |
| Bloco 6 | +10 ações na Biblioteca de Ações | ✅ COMPLETO (40 total) |
| Bloco 7 | Templates Biblioteca de Evidências | ⏳ PENDENTE |
| Bloco 8 | Documentos em Trânsito | ⏳ PENDENTE |

### Bloco 6 - Biblioteca de Ações +10 (COMPLETO - CORRIGIDO)

| Feature | Status |
|---------|--------|
| 40 ações no sistema (backend) | ✅ |
| **16 ações ATIVAS na Fase 1** | ✅ |
| Flag ACOES_ATIVAS_FASE_1 implementada | ✅ |
| UI mostra apenas 16 ações | ✅ |
| Sugestões por risco filtradas | ✅ |
| Categorias filtradas (apenas das ativas) | ✅ |

**Ações ativas (Fase 1):**
- 6 originais: acao_001 a acao_006
- 10 novas: acao_031 a acao_040
- **Total visível: 16**

**Arquivos modificados:**
- `/app/backend/routes/biblioteca_acoes.py` (flag ACOES_ATIVAS_FASE_1, filtros)
- `/app/frontend/src/pages/BibliotecaAcoesPage.jsx` (categorias dinâmicas)

### Bloco 5 - Entendendo a Metodologia (COMPLETO)

| Feature | Status |
|---------|--------|
| Página /dashboard/empresa/metodologia | ✅ |
| 7 cards com links configuráveis | ✅ |
| Badge "Configurável" visual | ✅ |
| Aviso de links não configurados | ✅ |
| Constante LINKS_METODOLOGIA editável | ✅ |

**Arquivos modificados:**
- `/app/frontend/src/pages/MetodologiaEmpresaPage.jsx`

### Bloco 3.1 - Admin Telemedicina UI (COMPLETO - iteration_65)

| Feature | Status | Testado |
|---------|--------|---------|
| Página /admin/telemedicina | ✅ | iteration_65 |
| Stats cards dinâmicos | ✅ | iteration_65 |
| Lista de entregas com detalhes | ✅ | iteration_65 |
| Expandir Ver Itens | ✅ | iteration_65 |
| Processar individual com modal | ✅ | iteration_65 |
| Processar lote | ✅ | iteration_65 |
| Link no AdminSidebar | ✅ | iteration_65 |

**Arquivos criados:**
- `/app/frontend/src/pages/admin/AdminTelemedicinePage.jsx`
- Modificado: `/app/frontend/src/components/AdminSidebar.jsx`
- Modificado: `/app/frontend/src/App.js` (nova rota)

### Bloco 4 - Portal do Colaborador Admin (COMPLETO - iteration_64)

| Feature | Status | Testado |
|---------|--------|---------|
| Tab Publicações CRUD | ✅ | iteration_64 |
| Tab Enquetes com resultados (gráfico de barras) | ✅ | iteration_64 |
| Tab Sugestões com status | ✅ | iteration_64 |
| Evidência automática em enquetes | ✅ | iteration_64 |
| Stats cards dinâmicos | ✅ | iteration_64 |
| Backend portal_admin.py | ✅ | 25/25 tests |

**Arquivos criados:**
- `/app/backend/routes/portal_admin.py`
- `/app/backend/tests/test_portal_admin.py`
- `/app/frontend/src/pages/PortalColaboradorAdminPage.jsx` (atualizado)

### Bloco 3 - Telemedicina Queue (COMPLETO - iteration_63)

| Feature | Status | Testado |
|---------|--------|---------|
| QR Code modal com link copiável | ✅ | iteration_63 |
| Formulário público (/telemedicina-formulario/{id}) | ✅ | iteration_63 |
| Fila de cadastros com estatísticas | ✅ | iteration_63 |
| Seleção e envio ao Admin | ✅ | iteration_63 |
| Backend telemedicina_fila.py | ✅ | 13/13 tests |

**Arquivos criados:**
- `/app/backend/routes/telemedicina_fila.py`
- `/app/frontend/src/components/empresa/TelemedicinaSectionComponent.jsx`
- `/app/frontend/src/pages/TelemedicinFormularioPage.jsx`
- `/app/backend/tests/test_telemedicina_fila.py`

---

## ✅ GESTÃO DE USUÁRIOS (RBAC) - COMPLETO

### Funcionalidade Implementada (27/02/2026)

| Feature | Status | Testado |
|---------|--------|---------|
| Página /dashboard/empresa/gestao-usuarios | ✅ IMPLEMENTADA | iteration_62 |
| API GET /api/empresa-usuarios/roles | ✅ FUNCIONANDO | iteration_62 |
| API CRUD de usuários e convites | ✅ FUNCIONANDO | iteration_62 |
| Modal criação de usuário | ✅ FUNCIONANDO | iteration_62 |
| Tabs Usuários/Convites | ✅ FUNCIONANDO | iteration_62 |
| Validação setor para Gestor | ✅ FUNCIONANDO | iteration_62 |

### Roles Implementados
| Role | Label | Permissões |
|------|-------|------------|
| admin_empresa | Administrador | Acesso total |
| rh | RH | Gestão de usuários + ver todos documentos |
| diretor | Diretor | Ver todos documentos (sem criar usuários) |
| gestor | Gestor de Setor | Ver apenas documentos do seu setor |
| ouvidoria | Ouvidoria | Acesso ao painel de ouvidoria |

### Arquivos Criados
- `/app/backend/routes/empresa_usuarios.py` - Backend RBAC
- `/app/frontend/src/pages/GestaoUsuariosPage.jsx` - Frontend

---

## ✅ ARQUIVO CENTRAL DE CAMPANHAS - COMPLETO

### Nova Funcionalidade Implementada (27/02/2026)

| Feature | Status | Testado |
|---------|--------|---------|
| Página /dashboard/empresa/arquivo-campanhas | ✅ IMPLEMENTADA | iteration_61 |
| Cards de estatísticas | ✅ FUNCIONANDO | iteration_61 |
| Filtros (status, período, busca) | ✅ FUNCIONANDO | iteration_61 |
| Expansão de campanhas com documentos | ✅ FUNCIONANDO | iteration_61 |
| Download PDF por documento | ✅ FUNCIONANDO | iteration_61 |
| Download Dossiê completo em PDF | ✅ FUNCIONANDO | iteration_61 |
| Link no Sidebar (EVIDÊNCIAS NR-1) | ✅ FUNCIONANDO | iteration_61 |

### Arquivos Criados
- `/app/backend/routes/arquivo_campanhas.py` - Backend com endpoints de listagem e geração de PDF
- `/app/frontend/src/pages/ArquivoCampanhasPage.jsx` - Página do Arquivo Central

---

## ✅ BUGFIXES COMPLETOS

### Bugs Corrigidos nesta Sessão

| Bug | Status | Testado |
|-----|--------|---------|
| Edição de Turnos | ✅ CORRIGIDO | iteration_60 |
| Edição de Cargos | ✅ CORRIGIDO | iteration_60 |
| Colaboradores sem nome/setor/cargo/turno | ✅ CORRIGIDO | iteration_60 |
| Botão Editar (lápis) erro ao atualizar | ✅ CORRIGIDO | iteration_60 |
| Botão Copiar Convite erro | ✅ CORRIGIDO | iteration_60 |
| Link WhatsApp 404 | ✅ CORRIGIDO (rota /portal-colaborador) | iteration_60 |
| Rota /empresa/colaboradores incorreta | ✅ CORRIGIDO (/dashboard/empresa/colaboradores) | ✅ |
| Modal Trilha não avança | ✅ FUNCIONA (erro = trilha já existe para campanha) | - |

### Itens MOCKED (não são bugs)
| Item | Status |
|------|--------|
| Email | MOCKED via mailto: (SMTP não configurado) |
| SMS Zenvia | MOCKED (não configurado) |
| Telemedicina envio | MOCKED (endpoint mockado) |

---

## ✅ TRILHAS DE EVIDÊNCIAS - FASE 1-4 COMPLETAS

| FASE | Status | Testado |
|------|--------|---------|
| FASE 1 - Backend | ✅ | iteration_56 |
| FASE 2 - Integração Assinaturas | ✅ | iteration_57 |
| FASE 3 - Geração de PDF | ✅ | iteration_58 |
| FASE 4 - Timeline Visual | ✅ | iteration_59 |

---

## Credenciais de Teste

| Role | Email | Panel |
|------|-------|-------|
| Admin | hendersonbazotti@gmail.com | NR-1 SOCIAL |
| Empresa | hendersonbazotti+nr1@gmail.com | Painel Empresa |

---

## Testes Acumulados

| Iteração | Status | Escopo |
|----------|--------|--------|
| iteration_56 | ✅ | FASE 1 Trilhas |
| iteration_57 | ✅ | FASE 2 Assinaturas |
| iteration_58 | ✅ | FASE 3 PDF |
| iteration_59 | ✅ | FASE 4 Timeline |
| iteration_60 | ✅ | Bugfixes Colaboradores |
| iteration_61 | ✅ | Arquivo Central de Campanhas |
| iteration_62 | ✅ | Gestão de Usuários RBAC |
| iteration_63 | ✅ | Bloco 3 - Telemedicina Queue |
| iteration_64 | ✅ | Bloco 4 - Portal Admin (Publicações/Enquetes/Sugestões) |
| iteration_65 | ✅ | Bloco 3.1 - Admin Telemedicina UI |
| iteration_67 | ✅ | BLOCO 11 - Familiares e Cobrança (100% backend + frontend) |
| iteration_68 | ✅ | BLOCO 12 - Aceites com Trilha de Ciência (100% - 22/22 tests) |
| iteration_69 | ✅ | BLOCO 14 - Campanhas, Avaliações, Notícias, Galeria, Social (100% - 48/48 tests) |

**Total: 69+ testes PASSED**

---

## ✅ CORREÇÃO REAL vs DEMO (Blocos 1-7 COMPLETOS)

### Resumo da Correção (05/03/2026)
Transformação do fluxo de relatórios NR-1 de demo/mock para produção real.

| Bloco | Descrição | Status |
|-------|-----------|--------|
| Bloco 1 | Relatório como Documento Real (evidencias_documentos) | ✅ COMPLETO |
| Bloco 2 | Geração de PDF Real (WeasyPrint) | ✅ COMPLETO |
| Bloco 3 | Envio para Assinatura (solicitacoes_assinatura) | ✅ COMPLETO |
| Bloco 4 | Processamento de Assinaturas Multi-Party | ✅ COMPLETO |
| Bloco 5 | Arquivamento e Imutabilidade | ✅ COMPLETO |
| Bloco 6 | Hub "Documentos em Trânsito" | ✅ COMPLETO |
| **Bloco 7** | **Setores de Risco REAL** | ✅ COMPLETO (já implementado) |

### Bloco 7 - Setores de Risco REAL (05/03/2026)

| Feature | Status |
|---------|--------|
| Endpoint /api/nr1/campaigns/{id}/results | ✅ Funcional |
| Cálculo de risco por departamento (by_department) | ✅ Implementado |
| Frontend busca dados reais primeiro | ✅ Implementado |
| Fallback para dados de demonstração quando sem dados | ✅ Implementado |
| Badge "DEMONSTRAÇÃO" quando usando mock data | ✅ Implementado |

**Nota:** O código já está pronto para dados reais. Quando houver respostas válidas com `department_id` e `total_score`, os dados reais serão exibidos automaticamente.

### Bug Fix - Cookie Banner z-index (05/03/2026)

| Fix | Status |
|-----|--------|
| Cookie Banner z-index aumentado para z-[9999] | ✅ |
| Garantia de visibilidade sobre modais e overlays | ✅ |

**Arquivo:** `/app/frontend/src/components/CookieBanner.jsx`

### Bloco 6 - Documentos em Trânsito (05/03/2026)

| Feature | Status |
|---------|--------|
| Página /dashboard/empresa/documentos-transito | ✅ |
| Backend /api/documentos-transito (CRUD completo) | ✅ |
| Stats por status (Rascunho, Pendente, Enviado, Assinado, Arquivado) | ✅ |
| Geração automática de documentos (Ata, Relatório, Plano) | ✅ |
| Assinatura de documentos | ✅ |
| Arquivamento e envio para trilha | ✅ |
| Link no header da página NR-1 Avaliação | ✅ |

**Arquivos:**
- `/app/backend/routes/documentos_transito.py` - Backend completo
- `/app/frontend/src/pages/DocumentosTransitoPage.jsx` - UI completa
- `/app/frontend/src/pages/EmpresaAvaliacaoNR1.jsx` - Link adicionado no header

### Arquivos do Ciclo de Relatórios

| Arquivo | Função |
|---------|--------|
| `/app/backend/routes/nr1_relatorios.py` | Geração, assinatura, arquivamento de relatórios |
| `/app/backend/routes/documentos_transito.py` | Hub de documentos em trânsito |
| `/app/frontend/src/pages/DocumentosTransitoPage.jsx` | UI do Hub |

---

## Próximos Passos (P0)

Todos os blocos da correção REAL vs DEMO foram concluídos!

## ⏸️ BLOQUEADO - Clube de Indicação (10 Blocos)
- **Status**: PLANEJADO, aguardando comando `EXECUTAR CLUBE DE INDICAÇÃO — BLOCO X`
- Execução será feita bloco a bloco com validação do usuário

## Próximos Passos (P1)

1. **+14 ações na Biblioteca de Ações** (total 30)
2. **Templates completos de evidências** (30 para ações, 14 trilhas, PGR/PCMSO)
3. **Auto-avanço das Trilhas (Fase 5)**
4. **Página "Meu Cadastro"** - Perfil do colaborador no portal

## Backlog (P2)

- Integração Zenvia (SMS real)
- Integração SMTP (Email real)
- Integração Asaas (pagamentos)
- Filtro de documentos por setor para Gestores

---

**Última Atualização:** 09/03/2026
**Status:** AJUSTE MOBILE CONCLUÍDO - Portal e Telemedicina com navegação mobile otimizada!
