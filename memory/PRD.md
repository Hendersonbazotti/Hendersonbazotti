# PRD - NR-1 SOCIAL - Plataforma de Conformidade NR-1 Psicossocial

## Visão Geral
Plataforma SaaS de **Conformidade NR-1 Psicossocial** para empresas de todos os portes. Marca: **NR-1 SOCIAL**.

## Última Atualização: 14/02/2026

---

### ✅ GERENCIAMENTO DE SUB-USUÁRIOS RH - 14/02/2026
**Implementado sistema para criar até 4 sub-usuários de visualização**

**Funcionalidades:**
- HR admin pode criar até 4 sub-usuários com acesso de visualização
- Sub-usuários recebem senha temporária automaticamente
- Login funciona via /api/auth/login (verifica viewer_users_auth)
- Tipos de acesso: Visualizador ou Assinante (pode assinar documentos)

**Backend:**
- `GET /api/campaign-results/{tenant_id}/viewer-users` - Lista sub-usuários
- `POST /api/campaign-results/{tenant_id}/viewer-users` - Cria com senha temporária
- `PUT /api/campaign-results/{tenant_id}/viewer-users/{id}` - Atualiza
- `DELETE /api/campaign-results/{tenant_id}/viewer-users/{id}` - Remove (soft delete)

**Frontend:**
- Página: `/dashboard/empresa/sub-usuarios`
- Componente: `/app/frontend/src/pages/ViewerUsersPage.jsx`
- Link no sidebar do Dashboard Empresa

**Testado:** ✅ 100% (13/13 testes backend + UI verificada)

---

### ✅ APROVAÇÃO ADMIN CONEXÃO ADVOGADO-EMPRESA - 14/02/2026
**Implementado fluxo de aprovação para conexões entre advogados e empresas**

**Funcionalidades:**
- RH solicita conexão com advogado → status="pendente"
- Admin aprova ou rejeita a conexão
- Notificações enviadas para advogado e empresa
- Badge no sidebar do admin mostra pendentes

**Backend:**
- `GET /api/admin/lawyer-connections` - Lista todas conexões
- `GET /api/admin/lawyer-connections/stats` - Estatísticas
- `POST /api/admin/lawyer-connections/{id}/approve` - Aprovar/rejeitar
- `GET /api/admin/sidebar-badges` - Inclui lawyer_connections

**Frontend:**
- Página: `/admin/lawyer-approvals`
- Componente: `/app/frontend/src/pages/LawyerApprovalPage.jsx`
- Link no sidebar do Dashboard Admin

**Testado:** ✅ 100% (14/14 testes backend)

---

### ✅ LINK DE INDICAÇÃO DO ADVOGADO - 14/02/2026
**Melhorado sistema de indicação para notificar admin via CRM**

**Funcionalidades:**
- Advogado tem link de indicação único (ex: /indicacao/B5A024DFB780)
- Quando empresa cadastra via link, admin recebe notificação
- Contador de empresas indicadas atualizado automaticamente
- Tab "Indicação" no dashboard do advogado

**Backend:**
- `GET /api/advogado/link-indicacao` - Retorna código e URL
- `GET /api/origem-info?advogado_ref={codigo}` - Valida código
- `POST /api/empresas/cadastro-publico` - Aceita advogado_ref

**Testado:** ✅ Backend verificado

---

### ✅ INTEGRAÇÃO ZENVIA SMS - CORRIGIDA 14/02/2026
**Configurado e TESTADO envio de SMS transacionais via Zenvia API v1**

**Configurações Corretas:**
- API: https://api.zenvia.com/v1/channels/sms/messages
- Token: `o99aWoIqPFUFYb3GPHNpDhAjwwQYIvMl3Oki`
- Sender ID: `lava-saxophone`
- Organization ID: `OQ2AS3B`
- Formato do número: `5549999142474` (SEM o + no início)

**Correções aplicadas:**
- Atualizado API Token para o novo token da conta
- Atualizado Sender ID para `lava-saxophone` (nome da conta SMS)
- Corrigido formato do telefone: removido o "+" do início (Zenvia requer apenas dígitos)
- Adicionado endpoint de teste: `/api/sms/test` (POST)
- Adicionado endpoint de config: `/api/sms/config` (GET)

**IMPORTANTE - Modo Sandbox:**
- Conta está em modo **Sandbox** (100 SMS gratuitos/mês)
- Para receber SMS, o número precisa ser registrado enviando a palavra-chave `lava-saxophone` para `28577`
- Para produção: adicionar créditos e sair do modo sandbox

**Funcionalidades de SMS Disponíveis:**
- Confirmação de cadastro com código
- Senhas temporárias
- Códigos OTP para verificação
- Convites para colaboradores
- Lembretes de campanha NR-1
- Alertas de prazo

**Templates implementados:**
1. `sms_confirmacao_cadastro` - Código de confirmação
2. `sms_senha_temporaria` - Senha temporária
3. `sms_codigo_otp` - Código OTP
4. `sms_convite_colaborador` - Convite para avaliação
5. `sms_lembrete_campanha` - Lembrete de campanha
6. `sms_alerta_prazo` - Alerta de prazo

**Arquivos:**
- `/app/backend/sms_module.py` - Módulo completo de SMS
- `/app/backend/.env` - Credenciais Zenvia

**Status:** ✅ TESTADO E FUNCIONANDO (SMS enviado e recebido em 5549999142474)

---

### ✅ INTEGRAÇÃO EMAIL GOOGLE WORKSPACE - 13/02/2026
**Configurado envio de emails transacionais via SMTP Google Workspace**

**Configurações:**
- Servidor: smtp.gmail.com:587
- Email: contato@nr1.social.br
- Autenticação: Senha de App do Google

**Funcionalidades de Email Disponíveis:**
- Confirmação de cadastro de leads
- Aceite LGPD com link de confirmação
- Contratos de parceria (Contabilidade/Representante)
- Convites para empresas com senha temporária
- Follow-up automático
- Kit de boas-vindas

**Templates implementados:**
1. `template_lead_empresa_confirmacao` - Confirmação de lead
2. `template_lgpd_consent` - Link de aceite LGPD
3. `template_contrato_contabilidade` - Contrato parceiro contabilidade
4. `template_contrato_representante` - Contrato representante
5. `template_convite_empresa_rh` - Convite com senha temporária
6. `template_followup` - Follow-up automático
7. `template_kit_boas_vindas` - Kit de marketing

**Arquivo configurado:**
- `/app/backend/.env` - Credenciais SMTP

**Status:** ✅ TESTADO E FUNCIONANDO

---

### ✅ MELHORIAS UI/UX PÁGINAS PÚBLICAS - 13/02/2026
**Implementadas melhorias de UI/UX solicitadas pelo usuário**

**1. PWA Desativado:**
- Removido link do manifest.json em `/app/frontend/public/index.html`
- Ícone "Instalar App" não aparece mais no navegador

**2. Header/Footer nas páginas de Login e Registro:**
- Login (`/login`) agora usa `PublicNavbar` e `PublicFooter`
- Registro (`/registrar`) já tinha, confirmado funcionamento

**3. Login Simplificado na Navegação:**
- Removido dropdown com "Empresa/Parceiro" e "Portal do Colaborador"
- Botão único "Login" que direciona para `/login`
- Usuário escolhe o painel diretamente na página de login

**4. Botão "Demonstração Interativa" com contador:**
- Adicionado nas páginas: Login, Registro e Preços
- Texto: "Demonstração Interativa" com "Já foram mais de 2.800 tours virtuais"
- Estilo igual ao botão de "Atendimento" (fundo branco, arredondado, sombra)
- Direciona para `/credenciais-teste`

**5. Faixa de Logos de Empresas (Página de Preços):**
- Fundo cinza escuro (`bg-slate-800`)
- Logos em cinza claro passando da esquerda para direita (animação infinita)
- Itaú com logo colorido (azul/laranja)
- Empresas: Nubank, Itaú, Shell, Vivo, Sadia, Skol, Localiza, Carrefour, BRF, Natura, Magazine Luiza, Ambev, Embraer, JBS, Suzano

**6. Logo Atualizada (DL → NR):**
- Trocado "DL" para "NR" no ícone do footer (`PublicFooter.jsx`)
- Trocado "DL" para "NR" na página de demonstração (`DemoPage.js`)
- Ícone: quadrado azul/verde com "NR" + texto "NR-1 SOCIAL"

**Arquivos modificados:**
- `/app/frontend/public/index.html` - Manifest comentado
- `/app/frontend/src/components/PublicNavbar.jsx` - Login simplificado
- `/app/frontend/src/components/PublicFooter.jsx` - Logo NR
- `/app/frontend/src/pages/Login.js` - PublicNavbar, PublicFooter, botão demo
- `/app/frontend/src/pages/RegistrarEmpresaSelfService.js` - Botão demo
- `/app/frontend/src/pages/PrecosPage.jsx` - Botão demo + faixa de logos
- `/app/frontend/src/pages/DemoPage.js` - Logo NR

**Componente criado:**
- `LogosCarousel` (inline em PrecosPage.jsx) - Carrossel animado de logos

---

### ✅ DASHBOARD ADVOGADO REAL - 13/02/2026
**Criado o dashboard real do advogado com backend e frontend**

**Backend:**
- Arquivo: `/app/backend/routes/advogado.py`
- Endpoints:
  - `GET /api/advogado/dashboard` - Dados do painel
  - `GET /api/advogado/empresas/{id}/documentos` - Documentos por empresa
  - `GET /api/advogado/jurisprudencia` - Base de conhecimento jurídico

**Frontend:**
- Arquivo: `/app/frontend/src/pages/DashboardAdvogado.jsx`
- Rota protegida: `/dashboard/advogado`
- Funcionalidades: Empresas clientes, Documentos NR-1, Jurisprudência

**Login atualizado:**
- Adicionado "Painel Advogado" na página de login (6º painel)
- Redirecionamento automático para `/dashboard/advogado`

**Dados são MOCKED no backend para demonstração**

---

### ✅ TOUR GUIADO INTERATIVO - 13/02/2026
**Implementado tour guiado no Demo Empresa**

**Componente:** `/app/frontend/src/components/TourGuide.jsx`

**Funcionalidades:**
- Botão flutuante "Tour Guiado" com animação pulse
- 9 passos explicativos sobre o fluxo de campanha NR-1
- Navegação anterior/próximo com indicador de progresso
- Overlay escuro para foco no conteúdo

**Passos do Tour:**
1. Boas-vindas
2. Barra de Progresso
3. Iniciar Campanha
4. Dados por Setor
5. Respostas em Tempo Real
6. Análise de Riscos
7. Documentação Automática
8. Notificação aos Colaboradores
9. Pronto para Fiscalização

---

### ✅ SISTEMA DE DEMONSTRAÇÃO INTERATIVA - 13/02/2026
**6 páginas de demo público para todos os tipos de usuário do sistema**
**Status: TESTADO E APROVADO (100% - 10/10 features)**

**Hub de Demonstração (`/credenciais-teste`):**
- Página pública sem senha
- 6 cards com credenciais de teste
- Clique em qualquer card leva direto ao demo

**Páginas de Demo Criadas:**
| Página | Rota | Funcionalidades |
|--------|------|-----------------|
| Demo Empresa | `/demo/empresa` | Simulação completa de campanha NR-1 com 11 etapas |
| Demo Contabilidade | `/demo/contabilidade` | Painel de parceiro com clientes e comissões |
| Demo Representante | `/demo/representante` | Painel de indicações e materiais de vendas |
| Demo Colaborador | `/demo/colaborador` | Portal com telemedicina 24h e certificados |
| Demo Ouvidoria | `/demo/ouvidoria` | Gestão de denúncias anônimas |
| Demo Advogado | `/demo/advogado` | Painel jurídico com documentação NR-1 |

**Demo Empresa - Fluxo Completo (11 etapas):**
1. Criar Campanha → 2. Enviando → 3. Respostas (tempo real)
4. Análise de Riscos → 5. Evidências → 6. Relatório
7. Plano de Ação → 8. Ata → 9. Reavaliação
10. Notificação (simula celular) → 11. Dossiê Final

**Dados Fictícios:**
- 325 colaboradores em 8 setores
- Riscos distribuídos: Alto/Médio/Baixo
- Setores: Administrativo, Produção, Comercial, Logística, RH, TI, Financeiro, Manutenção

**Arquivos criados:**
- `/app/frontend/src/pages/DemoEmpresaPage.jsx` (já existia - completo)
- `/app/frontend/src/pages/DemoContabilidadePage.jsx` ✅
- `/app/frontend/src/pages/DemoRepresentantePage.jsx` ✅
- `/app/frontend/src/pages/DemoColaboradorPage.jsx` ✅
- `/app/frontend/src/pages/DemoOuvidoriaPage.jsx` ✅
- `/app/frontend/src/pages/DemoAdvogadoPage.jsx` ✅

**Rotas adicionadas em App.js:**
```javascript
/demo/empresa, /demo/contabilidade, /demo/representante,
/demo/colaborador, /demo/ouvidoria, /demo/advogado
```

**Testes:** 100% aprovados (10/10 features verificadas)

---

### ✅ PÁGINAS LEGAIS IMPLEMENTADAS - 12/02/2026
**Novas páginas no footer conforme documentos fornecidos pelo cliente:**

| Página | Rota | Status |
|--------|------|--------|
| Política de Privacidade | `/politica-privacidade` | ✅ Completa |
| Termos de Uso | `/termos-uso` | ✅ Completa |
| Conformidade LGPD | `/conformidade-lgpd` | ✅ Completa |

**Arquivos criados/modificados:**
- `/app/frontend/src/pages/PoliticaPrivacidadePage.jsx` - Conteúdo completo
- `/app/frontend/src/pages/TermosUsoPage.jsx` - Conteúdo completo
- `/app/frontend/src/pages/ConformidadeLGPDPage.jsx` - Conteúdo completo com badges
- `/app/frontend/src/App.js` - Rotas adicionadas
- `/app/frontend/src/components/PublicFooter.jsx` - Links já existentes

**Funcionalidades:**
- Design consistente com o resto do site
- Header com botão "Voltar ao início"
- Ícones temáticos por seção (Lock, Shield, Users, etc.)
- Badges de compliance na página LGPD
- Links funcionais no footer da aplicação
- Data de última atualização: 07/02/2026

### ✅ TRIAL 15 DIAS E CALCULADORA DE PREÇOS - 13/02/2026
**Novas regras de preço e período de teste implementadas:**

**Modelo de Precificação:**
| Item | Valor |
|------|-------|
| Por funcionário | R$ 29,90/mês |
| Mínimo | 20 funcionários |
| Mensalidade mínima | R$ 598,00/mês |
| Taxa de Ativação | R$ 297,00 (após 15 dias) |

**Limites do Piloto (15 dias):**
- 20 funcionários
- 1 campanha
- 1 reavaliação
- 1 pulso

**Contrato atualizado:**
- Cláusula 2ª: Taxa de ativação R$ 297,00 após 15 dias de teste
- Cláusula 3ª: Vigência de 12 meses após pagamento da ativação
- Cláusula 6ª: Não pagamento = bloqueio + contrato sem validade

**Arquivos modificados:**
- `/app/frontend/src/pages/RegistrarEmpresaSelfService.js` - Calculadora e contrato
- `/app/frontend/src/components/TrialBanner.jsx` - Banner atualizado para 15 dias

---

### ✅ PÁGINA DE CREDENCIAIS COM MODAL DE DEMONSTRAÇÃO - 13/02/2026
**Banner fixo "Conheça o Sistema" e modal lateral implementados:**

**Funcionalidades:**
- Banner vertical fixo no canto esquerdo da tela (laranja/âmbar)
- Modal deslizante com scroll contendo todas as credenciais
- Admin Geral REMOVIDO do modal (conforme solicitado)
- Portal do Colaborador ADICIONADO com credenciais

**Credenciais no modal:**
1. Empresa: empresa@teste.com / teste123
2. Parceiro (Contabilidade): contabilidade@teste.com / teste123
3. Representante: representante@teste.com / teste123
4. Ouvidoria: ouvidoria@teste.com / teste123
5. Portal do Colaborador: joao.teste.portal@teste.com / senha123
6. Advogado: advogado@teste.com / teste123

**Limites demonstração:** 20 funcionários, 3 campanhas

**Arquivo modificado:**
- `/app/frontend/src/pages/CredenciaisTestePage.jsx` - Reescrito com modal

---
### ✅ MÓDULO DE TREINAMENTO DE GESTORES - 12/02/2026
**Sistema completo de treinamento com 8 vídeos do YouTube e certificado digital**

**Funcionalidades implementadas:**
- 8 vídeos de treinamento configurados (YouTube não listados)
- Painel de gestão no Dashboard do RH
- Atribuição de treinamento para colaboradores
- Notificação automática no Portal do Colaborador
- Emissão de certificado digital com código de validação
- Botão "Concluir" (vermelho) → "Certificado Emitido" (verde)

**Vídeos do Curso "Acompanhamento de Riscos Psicossociais":**
1. Integração de novos colaboradores
2. Preparação para Emergências
3. Como monitorar indicadores de saúde
4. Prevenção de doenças ocupacionais
5. Gestão de Conflitos
6. Como criar campanhas internas
7. Como engajar os funcionários
8. Como implementar ações de saúde mental

**Endpoints criados:**
- `GET /api/treinamentos/gestores/videos` - Lista os 8 vídeos
- `GET /api/treinamentos/gestores/empresa/{id}` - Lista treinamentos
- `POST /api/treinamentos/gestores` - Criar treinamento
- `PUT /api/treinamentos/gestores/{id}/concluir` - Concluir e emitir certificado
- `GET /api/treinamentos/gestores/{id}/certificado` - Obter certificado (PÚBLICO)
- `GET /api/treinamentos/gestores/colaborador/{id}/certificados` - Certificados do colaborador

**Página de Certificado Digital:**
- Acesso público via URL: `/certificado/{treinamento_id}`
- Design elegante e profissional
- Botões: Compartilhar, Imprimir
- Código de validação único
- Pronto para impressão (CSS @media print)

**Arquivos criados/modificados:**
- `/app/backend/routes/treinamentos.py` - Endpoints do módulo
- `/app/frontend/src/pages/TreinamentoGestoresPage.jsx` - Página de gestão RH
- `/app/frontend/src/pages/CertificadoTreinamentoPage.jsx` - Página do certificado
- `/app/frontend/src/pages/PortalColaboradorHomePage.jsx` - Seção "Meus Certificados"
- `/app/frontend/src/pages/DashboardEmpresa.js` - Link no menu lateral
- `/app/frontend/src/App.js` - Rotas adicionadas

---
### ✅ CONSOLIDAÇÃO DE ENDPOINTS LEGADOS - 12/02/2026
**6 endpoints legados removidos do server.py (já existiam nos routers modulares):**

| Endpoint | Router de Destino | Status |
|----------|-------------------|--------|
| `/api/config/domain-info` | `routes/email_tokens.py` | ✅ Removido |
| `/api/subscriptions` POST | `routes/billing.py` | ✅ Removido |
| `/api/subscriptions/empresa/{id}` GET | `routes/billing.py` | ✅ Removido |
| `/api/payments/empresa/{id}` GET | `routes/billing.py` | ✅ Removido |
| `/api/payments/{id}/mark-paid` PUT | `routes/billing.py` | ✅ Removido |
| `/api/health` GET | `routes/admin.py` | ✅ Removido |

**Resultado:**
- **server.py**: Reduzido de **2.437 linhas para 2.306 linhas** (-131 linhas, ~5%)
- **Endpoints restantes no server.py**: Apenas 1 (`/health` na raiz para Kubernetes)
- **Funções auxiliares mantidas**: `calculate_next_due_date`, `create_billing_event`, `generate_commissions_for_payment` (usadas internamente)

**Arquitetura Final:**
- `server.py`: Core de configuração, auth, schedulers e 1 endpoint de health
- `routes/`: **57 arquivos modulares** com todos os endpoints da API
- `models/`: **14 arquivos** com modelos Pydantic centralizados

---

### ✅ BANNER DE COOKIES LGPD - 12/02/2026
**Componente de consentimento de cookies em conformidade com a LGPD:**

**Arquivo:** `/app/frontend/src/components/CookieBanner.jsx`

**Funcionalidades:**
- Aparece apenas na primeira visita (localStorage)
- Animação suave de entrada (slide-up)
- Links para Política de Privacidade e Conformidade LGPD
- Botões "Recusar" e "Aceitar" com visual diferenciado
- Badge "Em conformidade com a LGPD (Lei nº 13.709/2018)"
- Salva preferência do usuário com timestamp
- Design responsivo (mobile e desktop)
- z-index alto para sempre aparecer acima de outros elementos

**Comportamento:**
- Delay de 1s antes de aparecer (evita flash)
- Ao aceitar/recusar, armazena em `nr1social_cookie_consent`
- Não aparece novamente após escolha do usuário

---

### 🎉🎉🎉 REFATORAÇÃO COMPLETA! server.py < 2.5K LINHAS! 🎉🎉🎉

**Progresso da sessão 11/02:**
- **Início (fork)**: 9.903 linhas
- **Final**: **2.437 linhas** 
- **Total removido**: **~7.466 linhas** (75% do código!)
- **Classes migradas**: 43 → 0 (todas movidas para models/)
- **Endpoints restantes**: apenas 6 (health, config, subscriptions legado)
- **Backups limpos**: ✅
- **Documentação criada**: ARCHITECTURE.md

**Routers criados/migrados nesta sessão:**
1. `evidencias_rh.py` - ~2.900 linhas (Políticas, Atas, Eventos, Telepsicologia, Dossiês)
2. `demo_mode.py` - ~695 linhas (Demo Mode, Seed, Guiado)
3. `v2_features.py` - ~2.582 linhas (Risk Dashboard, Training, AI, Notifications, Auto-actions)
4. `cadastro_publico.py` - ~229 linhas (Cadastro público, origem-info, contact)
5. `rh_features.py` - ~168 linhas (Bank Data, Family Requests)
6. `tenant_rbac.py` - ~364 linhas (atualizado com endpoints RBAC)

**Limpeza de código:**
- Funções helpers duplicadas removidas e centralizadas em `shared/helpers.py`
- `hash_password`, `verify_password`, `generate_temp_password` agora importados
- `calcular_classificacao`, `gerar_plano_acao` agora importados

**Consolidação de diretórios:**
- Diretório `routers/` ELIMINADO (migrado para `routes/`)
- 6 arquivos migrados: `action_plans`, `billing_subscription`, `diagnostico`, `leadmagnet`, `questionnaire`, `training`
- 5 arquivos legacy removidos: `auth`, `checkout`, `commissions`, `dashboard`, `public`
- Backup mantido em `routers_old_backup/`

**Models centralizados:**
- **14 arquivos de models** criados em `/app/backend/models/`
- auth.py, entities.py, training.py, contracts.py, billing.py, commissions.py, crm.py, registration.py, assessment.py, misc.py
- **43 classes migradas** do server.py para models/
- **0 classes** restantes no server.py

**Progresso total desde início da refatoração:**
- **Início original**: ~11.937 linhas
- **Final**: **2.437 linhas**
- **Redução total**: **~80% do código** migrado para módulos!

**Arquitetura atual:**
- server.py: 2.947 linhas (core config, auth, schedulers, 6 endpoints essenciais)
- routes/: **57 arquivos modulares** (consolidado!)
- models/: **14 arquivos** (NEW - preparado para migração futura de classes)
- shared/: helpers centralizados
- routers/: **REMOVIDO** ✅

**Próxima otimização disponível:**
- Centralizar 43 classes do server.py para models/ (~800-1000 linhas adicionais)
- Arquivos já criados: auth.py, entities.py, training.py, contracts.py, billing.py, commissions.py, crm.py, registration.py, assessment.py, misc.py

**Endpoints testados e funcionando:**
- ✅ `/api/health`
- ✅ `/api/rbac/permissions` e `/api/rbac/roles`
- ✅ `/api/tenant/users`
- ✅ `/api/v2/notifications/*`
- ✅ `/api/policies/list` (evidências)
- ✅ `/api/demo/check-demo/*`
- ✅ `/api/public/lgpd-checklist-pdf`
- ✅ `/api/origem-info` (cadastro público)
- ✅ `/api/users/bank-data`
- ✅ `/api/rh/family-requests`
- ✅ `/api/billing/packages` (migrado de routers/)
- ✅ `/api/billing/subscription` (migrado de routers/)
- ✅ `/api/diagnostico/questions` (migrado de routers/)
- ✅ Dashboard Empresa funcionando

### Status da Sessão Anterior (10/02):

**Progresso da sessão:
- **Início**: 11.937 linhas / 179 endpoints
- **Final**: **9.902 linhas / ~135 endpoints**
- **Total removido**: **~2.035 linhas / 44 endpoints** (17% do código!)

**14 Novos routers criados e ativados:**
1. `billing_v2.py` - Subscriptions, payments, billing events
2. `commissions_v2.py` - Comissões de representantes e contabilidades
3. `dashboards.py` - Dashboards Admin, Representante e Contabilidade
4. `entidades.py` - CRUD de Representantes, Contabilidades, Empresas, Avaliações
5. `library.py` - Action Library + Evidence Library
6. `coupons.py` - Cupons de desconto
7. `carteira.py` - Carteira de clientes
8. `automation.py` - Automação de follow-up
9. `telemedicina.py` - Gerenciamento de telemedicina
10. `planner.py` - Download do Planner NR-1
11. `payouts.py` - Saques e pagamentos
12. `tenant_rbac.py` - Gerenciamento de usuários do tenant
13. `colaborador_portal.py` - Portal do colaborador
14. `addendums_public.py` - Termos e assinaturas públicas

**Código legado removido do server.py:**
- Billing (check-status, overdue, events): ~95 linhas
- Commission Rules e Commissions: ~57 linhas
- Commission Panels (representante, contabilidade): ~217 linhas
- Simuladores e Config: ~75 linhas
- Dashboards e Métricas: ~280 linhas
- Entidades CRUD: ~100 linhas
- Payouts, Colaborador, Addendums: ~437 linhas
- Automation, Telemedicina, Planner: ~400 linhas
- Library, Coupons, Carteira: ~374 linhas

**Rotas testadas e funcionando:**
- `/api/dashboard/admin` ✅ (total_empresas=33)
- `/api/billing/overdue` ✅
- `/api/commissions/rules` ✅ (2 rules)
- `/api/empresas` ✅
- `/api/coupons` ✅
- `/api/automation/status` ✅

**Status do Sistema:**
- Login: ✅ Funcionando
- Dashboard Admin: ✅ Funcionando
- API Health: ✅ 200 OK
- Frontend: ✅ Operacional

### ✅ SISTEMA DE CONTROLE DE CAPACIDADE - 10/02/2026
**Funcionalidade para limitar usuários simultâneos em questionários NR-1**

**Backend - Rate Limiting Router (`/app/backend/routes/rate_limiting.py`):**
- `/api/capacity/check` - Verifica disponibilidade (público)
- `/api/capacity/request-access` - Solicita acesso para questionário (público)
- `/api/capacity/release/{session_id}` - Libera sessão após conclusão (público)
- `/api/capacity/heartbeat/{session_id}` - Mantém sessão ativa (público)
- `/api/capacity/config` - Configurações de capacidade (admin)
- `/api/capacity/stats` - Estatísticas de uso (admin)
- `/api/maintenance/status` - Status do modo de manutenção (público)
- `/api/maintenance/toggle` - Ativa/desativa manutenção (admin)

**Configurações (baseado em 4 CPUs, 15GB RAM, 79GB disco):**
- **Máximo**: 50 usuários simultâneos (margem de segurança)
- **Timeout**: 30 minutos por sessão
- **Espera**: 30 minutos quando lotado

**Frontend:**
- **Página admin**: `/admin/capacidade` - Gerenciamento de capacidade e manutenção
- **Página manutenção**: `/manutencao` - Tela exibida durante manutenção
- **Componente**: `CapacityCheck.jsx` - Verificação antes do questionário
- **Integração**: `ResponderCampanha.js` - Verificação automática + UI de espera

**Fluxo do Colaborador:**
1. Acessa link do questionário
2. Sistema verifica capacidade disponível
3. Se disponível → Registra sessão → Mostra questionário
4. Se lotado → Mostra contador de 30 min → Atualiza automaticamente
5. Ao concluir → Libera sessão automaticamente

### ✅ MODO DE MANUTENÇÃO - 10/02/2026 (NOVO)
- Toggle para bloquear novos acessos durante deploys
- Mensagem customizável para usuários
- Não afeta sessões em andamento
- Link no menu admin: "Capacidade" (cor laranja)

### ✅ REFATORAÇÃO MODULAR CONCLUÍDA - 10/02/2026
**31 routers modulares em `/app/backend/routes/`**

**Status Final:**
- **server.py**: ~11.933 linhas (reduzido de ~16.724 - **~4.791 linhas removidas!**)
- **Endpoints no server.py**: 83 (de 197 originais)
- **Routers ativos**: 28

| Router | Status | Funcionalidades |
|--------|--------|-----------------|
| `auth.py` | ✅ | Autenticação completa |
| `denuncias.py` | ✅ | Denúncias/Ouvidoria |
| `leads.py` | ✅ | Leads |
| `notifications.py` | ✅ | Notificações |
| `email.py` | ✅ | Emails |
| `aceite_tokens.py` | ✅ | Aceites/Convites |
| `avaliacoes_nr1.py` | ✅ | Avaliações NR-1 |
| `self_registration.py` | ✅ | Auto-cadastro |
| `asaas.py` | ✅ | Integração Asaas |
| `admin_expanded.py` | ✅ | Admin expandido |
| `crm.py` | ✅ | CRM completo |
| `reports.py` | ✅ | Relatórios |
| `treinamentos.py` | ✅ | Treinamentos |
| (+ 15 outros routers ativos) | ✅ | Diversos módulos |

**Código duplicado removido nesta sessão:**
- AUTH: ~892 linhas
- LEADS: ~188 linhas
- EMAIL/ACEITE: ~356 linhas
- NOTIFICATIONS: ~78 linhas
- COMPLAINTS/OUVIDORIA: ~457 linhas
- AVALIACOES-NR1: ~277+128 linhas
- SELF-REGISTRATION: ~344 linhas
- ASAAS: ~325 linhas
- CRM: ~635 linhas
- TREINAMENTOS: ~331 linhas
- REPORTS: ~278 linhas
- ADMIN EXPANDED: ~345+157 linhas

**Endpoints testados e funcionando:**
- `/api/reports/dashboard` - 33 empresas
- `/api/admin/health` - Sistema healthy
- `/api/crm/stats` - Pipeline CRM operacional
- `/api/financeiro/stats/empresa/{id}` - Estatísticas financeiras
- `/api/treinamentos/stats/{id}` - Progresso de treinamentos
- `/api/nr1-structure/company/{id}` - Estrutura organizacional
- `/api/portal-colaborador/pendentes/{id}` - Colaboradores pendentes
- `/api/ownership/stats` - Estatísticas de ownership
- `/api/ownership/expiring-soon` - Leads expirando
- `/api/ownership/check/{type}/{id}` - Verificar ownership
- `/api/capacity/check` - **NOVO** - Verificar capacidade
- `/api/capacity/stats` - **NOVO** - Estatísticas de uso
- `/api/maintenance/status` - **NOVO** - Status manutenção

### ✅ PÁGINA DE CREDENCIAIS DE TESTE - 10/02/2026
- **Nova página**: `/credenciais-teste` (protegida por senha: `nr1social2024`)
- **Funcionalidades**:
  - Tela de bloqueio com senha
  - Credenciais organizadas por perfil (Empresa, Super Admin, Representante, Contabilidade, Ouvidoria, Advogado)
  - Botões para copiar email/senha
  - Toggle para mostrar/ocultar senhas
  - Lista de funcionalidades por perfil
  - Seção especial para Portal do Colaborador
- **Link no footer**: "🔐 Área de Teste" na seção Parceiros
- **Arquivo**: `/app/frontend/src/pages/CredenciaisTestePage.jsx`

### ✅ BADGE DE APROVAÇÕES PENDENTES - 10/02/2026
- Badge vermelho no menu lateral do dashboard da empresa
- Mostra quantidade de colaboradores/familiares aguardando aprovação
- Atualiza automaticamente ao carregar o dashboard
- **Arquivo modificado**: `/app/frontend/src/pages/DashboardEmpresa.js`

### ✅ ÁREA DE APROVAÇÕES DO RH - 10/02/2026
- **Nova página**: `/dashboard/empresa/aprovacoes-portal`
- **Funcionalidades**:
  - Listagem de colaboradores pendentes de aprovação
  - Listagem de familiares pendentes (telemedicina)
  - Aprovar/Rejeitar com um clique
  - Modal de confirmação para rejeição
  - Busca por nome, email ou CPF
  - Estatísticas em tempo real
  - Vinculação automática do empresa_id ao aprovar
- **Backend**: Endpoint `/api/portal-colaborador/pendentes/{empresa_id}` atualizado para buscar pendentes sem empresa_id
- **Frontend**: 
  - `/app/frontend/src/pages/EmpresaAprovacoesPortal.jsx`
  - Link no menu lateral do DashboardEmpresa

### ✅ CORREÇÃO - PÁGINA AÇÕES AUTOMÁTICAS - 10/02/2026
- **Bug corrigido**: "Objects are not valid as a React child" 
- **Causa**: Backend retornava `trigger` como objeto `{type, condition}` mas frontend esperava string
- **Solução**: Adicionada lógica para tratar ambos os formatos e formatação legível das condições
- **Arquivo**: `/app/frontend/src/pages/AcoesAutomaticasPage.jsx`

### ✅ PORTAL DO COLABORADOR - 10/02/2026
- **Novas páginas**: `/portal-colaborador` (login/cadastro), `/portal-colaborador/home` (dashboard interno)
- **Funcionalidades**:
  - Login/Cadastro de colaboradores separado do sistema principal
  - Fluxo de aprovação pelo RH (pendente → aprovado)
  - Dashboard interno com boas-vindas personalizadas
  - Visualização de campanhas NR-1 ativas
  - Cadastro de familiares para telemedicina (desconto em folha)
  - Canal de denúncias (anônimas ou identificadas)
  - Notificações de aprovação e status
  - Galeria de fotos da empresa
  - Contato do RH
- **Backend**: `/app/backend/routes/portal_colaborador.py` (rotas async com motor/MongoDB)
- **Frontend**: 
  - `/app/frontend/src/pages/PortalColaboradorLoginPage.jsx`
  - `/app/frontend/src/pages/PortalColaboradorHomePage.jsx`
- **Collections MongoDB**: `portal_colaboradores`, `portal_familiares`, `portal_notificacoes`
- **Testes**: 17/17 backend + 15/15 frontend (100% sucesso)

### ✅ BOTÃO WHATSAPP AJUSTADO - 10/02/2026
- Posição alterada de `bottom-32` para `bottom-6` (mais perto do ícone Emergent)
- Componente: `/app/frontend/src/components/WhatsAppButton.jsx`

### ✅ DASHBOARD EM TEMPO REAL - 09/02/2026
- **Nova página**: `/dashboard/empresa/tempo-real`
- **Funcionalidades**:
  - Cards de métricas: Score de Risco, Colaboradores, Setores, Alertas
  - Gráfico de Evolução do Risco por Nível (área empilhada)
  - Gráfico de Distribuição Atual (rosca/donut)
  - Gráfico de Risco por Setor (barras horizontais com cores)
  - Gráfico de Participação em Campanhas (barras)
  - Gráfico de Evolução do Score Geral (linha)
  - Alertas Recentes com indicadores visuais
  - Atualização automática (polling 30s) com botão Ao Vivo
  - Filtro de período (7, 30, 90 dias)
- **Arquivos**: `/app/frontend/src/pages/DashboardTempoRealPage.jsx`
- **Menu**: Adicionado no sidebar "Dashboard Tempo Real"

### Verificação de Relatórios (P1) - 09/02/2026
- Todos os endpoints de estatísticas validados e funcionando
- Campanhas NR1, histórico, reuniões, bibliotecas testados com sucesso

### Sessões Anteriores
- **Branding atualizado**: Todas as referências alteradas para "NR-1 SOCIAL"
- Implementados **35+ endpoints V2** para backend completo
- **Assistente IA de Compliance** integrado com GPT-5.2 (Emergent LLM Key)
- **Sistema de Notificações** com polling automático e alertas SLA
- **Ações Automáticas** com execução baseada em triggers
- Todos os endpoints testados e funcionando (100% success)
- Frontend atualizado com NotificationBell no dashboard

---

## ✅ BACKEND V2 ENDPOINTS IMPLEMENTADOS - 08/02/2026

### Endpoints API V2 Completos (prefixo `/api/v2`)

#### Checklists
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/v2/checklists/templates` | GET | Lista 4 templates (Indústria, Call Center, Hospital, Escritório) |
| `/api/v2/checklists/{tenant_id}` | GET | Lista checklists da empresa |
| `/api/v2/checklists` | POST | Cria checklist a partir de template |
| `/api/v2/checklists/detail/{id}` | GET | Detalhes de um checklist |
| `/api/v2/checklists/{id}/item/{item_id}` | PUT | Atualiza item do checklist |

#### Risk Dashboard & Filtros
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/v2/risk/sectors/{tenant_id}` | GET | Dashboard de risco por setor com tendências |
| `/api/v2/risk/sector/{sector_id}/history` | GET | Histórico mensal do setor |
| `/api/v2/reports/comparative/{campaign_id}` | GET | Relatório comparativo |
| `/api/v2/reports/filters/{tenant_id}` | GET | Filtros disponíveis |

#### Comunicações
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/v2/communications/{tenant_id}` | GET | Log de comunicações |
| `/api/v2/communications/send` | POST | Enviar comunicação |
| `/api/v2/communications/{id}/confirmations` | GET | Confirmações de leitura |

#### SLA Denúncias
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/v2/complaints/sla-report/{tenant_id}` | GET | Relatório de compliance SLA |
| `/api/v2/complaints/{id}/timeline` | GET | Timeline completa da denúncia |

#### Centro de Evidências (NOVO)
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/v2/evidence/dossier/{campaign_id}` | GET | Dossiê completo da campanha |
| `/api/v2/evidence/dossiers/{tenant_id}` | GET | Lista todos os dossiês |

#### Trilha de Treinamentos (NOVO)
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/v2/training/modules` | GET | Lista 3 módulos de treinamento |
| `/api/v2/training/modules/{id}` | GET | Detalhe com vídeos e quiz |
| `/api/v2/training/progress/{tenant_id}` | GET | Progresso do usuário |
| `/api/v2/training/progress/video` | POST | Marca vídeo como assistido |
| `/api/v2/training/progress/quiz` | POST | Submete quiz e gera certificado |
| `/api/v2/training/certificates/{tenant_id}` | GET | Lista certificados |

#### Ações Automáticas (NOVO)
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/v2/auto-actions/rules/{tenant_id}` | GET | Lista regras (2 padrão) |
| `/api/v2/auto-actions/rules` | POST | Cria nova regra |
| `/api/v2/auto-actions/rules/{id}` | PUT | Atualiza regra |
| `/api/v2/auto-actions/rules/{id}` | DELETE | Remove regra |
| `/api/v2/auto-actions/log/{tenant_id}` | GET | Log de execuções |

### Arquivo Backend
- `/app/backend/server.py` - Router V2 (~linha 16930 até final)

---

## ✅ ASSISTENTE IA DE COMPLIANCE (V2 #8) - 08/02/2026

### Funcionalidade Implementada
- **Chat com IA**: Assistente conversacional para dúvidas NR-1
- **Geração de Comunicados**: Convites, comunicados, atas, alertas
- **Análise de Dados**: Interpretação automática de métricas
- **Sugestões Automáticas**: Ações recomendadas baseadas em dados

### Endpoints
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/v2/ai/chat` | POST | Chat com assistente de compliance |
| `/api/v2/ai/generate-communication` | POST | Gera comunicados corporativos |
| `/api/v2/ai/analyze-data` | POST | Analisa dados de risco |
| `/api/v2/ai/suggestions/{tenant_id}` | GET | Sugestões automáticas |
| `/api/v2/ai/chat-history/{tenant_id}` | GET | Histórico de conversas |

### Integração
- **Modelo**: GPT-5.2 (OpenAI via Emergent LLM Key)
- **Biblioteca**: emergentintegrations
- **Chave**: EMERGENT_LLM_KEY no .env

### Restrições da IA
- ⚠️ NÃO fornece diagnósticos médicos
- ⚠️ NÃO cria receitas ou prescrições
- ⚠️ NÃO sugere tratamentos médicos específicos
- ✅ Foca em ações organizacionais e preventivas

### Arquivos
- `/app/frontend/src/pages/AssistenteCompliancePage.jsx`
- `/app/backend/server.py` (seção AI COMPLIANCE ASSISTANT)

---

## ✅ LIVRO DE ATAS DIGITAL (V2 #7) - 06/02/2026

### Funcionalidade Implementada
- **Registro Oficial**: Livro digital de atas com numeração sequencial
- **Rota**: `/dashboard/empresa/livro-atas`

### Componentes
- **Resumo**: Total de atas, assinadas, pendentes, rascunhos
- **Filtros**: Busca, ano, tipo, status
- **Registro Cronológico**: Lista numerada (2026/001, 2026/002, etc.)
- **Tipos de Ata**: Reunião CIPA, Treinamento, Plano de Ação, Avaliação
- **Status**: Rascunho, Pendente Assinatura, Assinada
- **Modal de Detalhes**: Participantes, pauta, deliberações, anexos, assinaturas
- **Exportação**: Imprimir livro completo em PDF

### Arquivos Criados
- `/app/frontend/src/pages/LivroAtasDigitalPage.jsx`

---

## ✅ FILTROS AVANÇADOS (V2 #6) - 06/02/2026

### Funcionalidade Implementada
- **Análise Comparativa**: Filtragem e ranking por turno, unidade, cargo e setor
- **Rota**: `/dashboard/empresa/filtros-avancados`

### Componentes
- **Filtros Múltiplos**: Dropdown para turno, unidade, cargo e setor
- **Cards de Resumo**: Total colaboradores, score médio, distribuição de risco
- **Tabs de Visualização**: Por Turno, Por Unidade, Por Cargo, Por Setor
- **Ranking Ordenável**: Lista ordenada por score (crescente/decrescente)
- **Indicadores Visuais**:
  - Medalha para 1º lugar
  - Barra lateral verde (abaixo da média) / vermelha (acima da média)
  - Badge de tendência (melhoria ↓ / piora ↑)

### Arquivos Criados
- `/app/frontend/src/pages/FiltrosAvancadosPage.jsx`

---

## ✅ CHECKLISTS POR TIPO DE EMPRESA (V2 #5) - 06/02/2026

### Funcionalidade Implementada
- **Templates de Checklist**: Modelos pré-configurados por setor de atividade
- **Rota**: `/dashboard/empresa/checklists`

### Templates Disponíveis
- **Indústria** (10 itens): Carga de trabalho, ambiente físico, relacionamento
- **Comércio** (8 itens): Atendimento ao cliente, jornada, reconhecimento
- **Saúde** (8 itens): Carga emocional, demanda, segurança
- **Tecnologia** (8 itens): Carga mental, trabalho remoto, desenvolvimento
- **Geral** (9 itens): Organização, relações, condições

### Funcionalidades
- Selecionar template por setor
- Criar checklist a partir do template
- Marcar itens como concluídos (obrigatórios destacados)
- Barra de progresso por categoria
- Salvar checklist em andamento
- Ver histórico de checklists criados

### Arquivos Criados
- `/app/frontend/src/pages/ChecklistsEmpresaPage.jsx`

---

## ✅ AÇÕES AUTOMÁTICAS ALTO RISCO (V2 #4) - 06/02/2026

### Funcionalidade Implementada
- **Automação de Respostas**: Sistema de regras automáticas para riscos psicossociais
- **Rota**: `/dashboard/empresa/acoes-automaticas`

### Componentes
- **Dashboard de Regras**: Lista com toggle de ativação, edição e exclusão
- **Tipos de Gatilho**:
  - Score individual alto risco
  - Score médio do setor alto risco
  - Fator de risco específico detectado
  - Baixa participação em avaliação
  - Tendência de piora
- **Ações Automáticas**:
  - Notificar RH/Gestor por email
  - Criar tarefa de acompanhamento
  - Agendar reavaliação
  - Sugerir intervenção
  - Criar item no plano de ação
- **Histórico**: Log de todas as ações executadas

### Arquivos Criados
- `/app/frontend/src/pages/AcoesAutomaticasPage.jsx`

---

## ✅ PAINEL DE RISCO POR SETOR (V2 #3) - 06/02/2026

### Funcionalidade Implementada
- **Dashboard de Monitoramento**: Visão em tempo real da saúde organizacional por setor
- **Rota**: `/dashboard/empresa/painel-risco`

### Componentes
- **Resumo Geral**: Total de setores, quantidade por nível de risco (Alto/Moderado/Baixo), colaboradores em alto risco
- **Filtros**: Período (30/60/90 dias), Nível de Risco, Ordenação
- **Cards por Setor**:
  - Nome e quantidade de colaboradores
  - Score de Risco (0-100) com barra de progresso colorida
  - Tendência (melhoria ↓ ou piora ↑)
  - Principais fatores de risco identificados
  - Data da última avaliação
  - Quantidade de colaboradores em alto risco
- **Legenda Visual**: Cores e indicadores de tendência

### Arquivos Criados
- `/app/frontend/src/pages/PainelRiscoSetorPage.jsx`

---

## ✅ TRILHA DE TREINAMENTOS (V2) - 06/02/2026

### Funcionalidade Implementada
- **Trilha de Capacitação NR-1**: Sistema completo com 5 módulos de treinamento
- **Rota**: `/dashboard/empresa/trilha-treinamentos`

### Componentes
- **Progresso Geral**: Barra de progresso com total de módulos concluídos
- **Módulos Sequenciais**: Precisa completar um para desbloquear o próximo
- **Vídeos por Módulo**: Lista de vídeos com duração e status de conclusão
- **Quiz por Módulo**: Avaliação com nota mínima de 70%
- **Certificados**: Gerados automaticamente ao concluir cada módulo

### Endpoints Backend
- `GET /api/training/modules` - Listar módulos
- `GET /api/training/progress/{tenant_id}` - Progresso do usuário
- `GET /api/training/certificates/{tenant_id}` - Certificados
- `POST /api/training/progress/video` - Marcar vídeo como assistido
- `POST /api/training/progress/quiz` - Submeter quiz

### Arquivos Criados
- `/app/frontend/src/pages/TrilhaTreinamentosPage.jsx`

---

## ✅ CENTRO DE EVIDÊNCIAS (V2) - 06/02/2026

### Funcionalidade Implementada
- **Dossiê por Campanha**: Visão centralizada de todos os artefatos relacionados a uma campanha NR-1
- **Rota**: `/dashboard/empresa/evidencias/:campaignId`
- **Acesso**: Botão "Dossiê" na lista de campanhas

### Componentes
- **Métricas**: Convidados, Respostas, Adesão, Score Médio
- **Distribuição de Risco**: Barras de progresso por nível (Baixo, Moderado, Alto)
- **Tabs**:
  - Visão Geral - Resumo da campanha
  - Disparo - Detalhes do envio
  - Relatórios - Documentos gerados
  - Plano de Ação - Ações vinculadas
  - Timeline - Histórico de eventos

### Arquivos Criados
- `/app/frontend/src/pages/CentroEvidenciasPage.jsx`
- `/app/frontend/src/components/ErrorBoundary.jsx` (proteção contra telas em branco)

---

## ✅ MÓDULO ATAS & TREINAMENTOS - 06/02/2026

### Funcionalidades Implementadas
1. **Lista de Presença com QR Code**
   - Endpoint: `GET /api/evidencias/atas/{ata_id}/qrcode` - Gera QR Code
   - Página pública: `/checkin/{ataId}` - Formulário de check-in
   - Endpoint público: `GET /api/evidencias/atas/{ata_id}/public-info` - Info da ata (sem auth)
   - Endpoint público: `POST /api/evidencias/atas/{ata_id}/checkin` - Registro de presença

2. **Importação de Participantes**
   - Endpoint: `POST /api/evidencias/atas/{ata_id}/import-participants` - Importa lista
   - Frontend: Modal com seleção de colaboradores cadastrados

3. **Dossiê de Conformidade**
   - Endpoint: `GET /api/evidencias/dossie/{tenant_id}` - PDF completo
   - Inclui: atas, treinamentos, participantes, assinaturas digitais

### Arquivos Criados/Modificados
- `/app/frontend/src/pages/EmpresaAtasReuniao.jsx` - Página principal de atas
- `/app/frontend/src/pages/CheckinPage.jsx` - Página pública de check-in
- `/app/frontend/src/App.js` - Adicionada rota `/checkin/:ataId`
- `/app/backend/server.py` - Endpoints de atas, qrcode, checkin, dossie

---

## ✅ MUDANÇA DE BRANDING - 06/02/2026

### Alteração de Domínio e Nome Comercial
- **De**: CONTABILIDADE NR-1 / contabilidadenr1.com.br / nr1.com.br
- **Para**: **NR-1 SOCIAL** / **nr.social.br**

### Arquivos Atualizados
- **30 arquivos frontend** (.js, .jsx) - Headers, footers, textos legais, emails
- **6 arquivos backend** (.py) - Templates de email, PDFs, configurações

### Locais Afetados
- Headers dos dashboards internos
- Rodapés de copyright
- Emails transacionais e templates
- Documentos PDF gerados
- Código PIX
- Textos legais (LGPD, contratos)
- Emails de suporte (agora: suporte@nr.social.br, lgpd@nr.social.br)

### Marca Principal Mantida
- **Dr. Line** continua como marca principal do produto
- **NR-1 SOCIAL** é a marca comercial/corporativa

---

## Modelo de Negócio - ATUALIZADO 01/02/2026
- **Preço único**: R$ 29,90 por colaborador/mês
- **Mínimo mensal**: R$ 149,50 (até 5 colaboradores)
- **Fórmula**: `valor_mensal = max(149.50, colaboradores × 29.90)`
- **Inclui**: Telemedicina 24/7 + Conformidade NR-1 (riscos psicossociais)
- **Familiares**: +R$ 29,90/mês por pessoa (opcional)

## Site Público B2B - REFORMULADO 01/02/2026

### Menu Principal
- `/empresas` - Home B2B (antes era `/`)
- `/telemedicina` - Telemedicina Empresarial 24/7
- `/nr1` - Conformidade NR-1
- `/trilha-evidencias` - Trilha de Evidências
- `/privacidade-lgpd` - Privacidade & LGPD
- `/periodicidade` - Periodicidade e Ciclos
- `/precos` - Preços fixos (simuladores removidos 02/02/2026)
- `/so-nr1` - Quero Apenas NR-1 (formulário)
- `/demo` - Demonstração com 2 cenários
- `/registrar` - Cadastro Self-Service (novo fluxo 02/02/2026)

---

## ✅ CORREÇÕES SESSÃO 02/02/2026

### 1. Simuladores de Preço REMOVIDOS
- Removidos de `/precos`, `/empresas`, `/registrar` conforme solicitação do usuário
- Preço fixo R$ 29,90/colaborador exibido estaticamente
- Botão "Simular Preço" substituído por "Cadastrar Empresa" e "Falar com Especialista"

### 2. Fluxo de Auto-Cadastro Completo
- Página `/registrar` com 3 etapas funcionando end-to-end:
  - **Etapa 1**: Dados da empresa (CNPJ, razão social, responsável, senha)
  - **Etapa 2**: Contrato digital com aceite
  - **Etapa 3**: Confirmação com instruções de pagamento
- Endpoint `/api/self-registration/create-with-contract` funcional
- Usuário e tenant criados imediatamente com `is_trial=true`
- Trial de 7 dias em modo read-only

### 3. Correção de Redirecionamento de Login
- Usuários com role "rh" agora podem acessar `/dashboard/empresa`
- PrivateRoute corrigido para aceitar roles "empresa" e "rh"
- Timeout de redirect reduzido de 500ms para 100ms

### 4. Dashboard Empresa em Modo Trial
- Banner de trial exibido: "Período de Teste - X dias restantes"
- Indicador "Modo de Visualização" na sidebar
- Elementos interativos desabilitados durante trial

### 5. Validação de Senha
- Regra: 1 maiúscula + 1 minúscula + 4 números
- Mensagem de erro clara quando inválida
- Função `validatePassword()` implementada no frontend

### Páginas de Parceiros (apenas no footer)
- `/para-contabilidades` - Programa para Contabilidades
- `/seja-representante` - Representantes Comerciais

### Página /demo
- Tela inicial de escolha com 2 botões:
  - "Microempresa (até 10)" - resultados agregados, sem recorte por setor
  - "PME (50+)" - heatmap por setor, plano de ação segmentado
- Card explicando "Demonstração ilustrativa" e k-anonimato
- Seção de Telemedicina Empresarial integrada
- Mini-FAQ

---

## ✅ CORREÇÕES DE PADRONIZAÇÃO (01/02/2026)

### 1. Página de Login Redesenhada
- Agora tem abas laterais: Painel Empresa, Painel Contabilidade, Painel Representante, Painel Dr. Line
- Cada aba mostra descrição do tipo de acesso
- Layout dark theme consistente com navbar e footer padronizados
- Botão "Solicitar acesso" em vez de "Registrar empresa"

### 2. Footer Atualizado
O PublicFooter agora inclui 5 seções:
- **Para Empresas**: Visão Geral, Telemedicina 24/7, Conformidade NR-1, Trilha de Evidências, Preços, Demonstração
- **Recursos**: Privacidade & LGPD, Periodicidade & Ciclos, Quero Apenas NR-1, Falar com Especialista, Diagnóstico Rápido, Planner NR-1
- **Documentos**: Checklist LGPD & Segurança, Metodologia de Avaliação, Tipos de Evidências, Exemplo de Relatório PGR, Texto da Lei NR-1
- **Parceiros**: Programa para Contabilidades, Representantes Comerciais, Portal do Parceiro

### 3. Links /checkout Removidos
- Todos os links para `/checkout` foram substituídos por `/quero-contato`
- Botões alterados de "Criar Conta" para "Solicitar Acesso"
- Rota `/checkout` ainda existe mas não é exposta no menu (acesso direto apenas)

### 4. Páginas Padronizadas com PublicNavbar + PublicFooter
- `/lgpd-seguranca` 
- `/metodologia`
- `/evidencias`
- `/relatorio-exemplo-pgr`

### 5. Textos "CONTABILIDADE OFICIAL" Corrigidos
- Substituído por "Dr. Line" em todas as páginas

### 6. FAQ da Página /empresas
- Removida primeira pergunta conforme solicitado

---

## ✅ FASE 1 - CORREÇÕES UI/UX (02/02/2026)

### 1. Scroll para o Topo
- ScrollToTop component já existente no App.js funcionando
- Todas as páginas abrem no topo

### 2. Botões Removidos da Página /demo
- Removidos "Sou Empresa" e "Sou Contabilidade" do final do demo
- Substituídos por "Criar Conta Grátis" + "Ver Preços" / "Falar com Especialista"

### 3. Padronização Header/Footer Adicional
- `/app/frontend/src/pages/DemoPage.js` - Usa PublicNavbar/PublicFooter
- `/app/frontend/src/pages/QueroContatoPage.js` - Usa PublicNavbar/PublicFooter  
- `/app/frontend/src/pages/DiagnosticoRapidoPage.js` - Usa PublicNavbar/PublicFooter
- `/app/frontend/src/pages/PlannerNR1Page.js` - Usa PublicNavbar/PublicFooter

### 4. Sistema "Esqueci Minha Senha" (NOVO)
- Nova página `/esqueci-senha` com fluxo seguro
- **Etapa 1**: Digita email
- **Etapa 2**: Mostra últimos 2 dígitos do celular, pede os 4 últimos
- **Etapa 3**: Código SMS de 4 dígitos em 4 caixas
- **Etapa 4**: Confirmação de email enviado

**Endpoints criados:**
- `POST /api/auth/forgot-password/init`
- `POST /api/auth/forgot-password/verify-phone`
- `POST /api/auth/forgot-password/verify-code`
- `POST /api/auth/forgot-password/resend-code`
- `POST /api/auth/forgot-password/resend-email`

**Arquivos criados:**
- `/app/frontend/src/pages/ForgotPassword.js`

**Nota**: SMS está mockado (print no console). Integração com Twilio pendente.

### 5. Link "Esqueci minha senha" no Login
- Adicionado abaixo do campo de senha na página de login

---

## ✅ FASE 3 - CADASTRO SELF-SERVICE (02/02/2026) - IMPLEMENTADO

### Fluxo Completo Implementado:

**1. Página de Cadastro Self-Service (`/registrar`)**
- Formulário em 3 etapas com validação
- Etapa 1: Dados da empresa (CNPJ com validação automática via ReceitaWS)
- Etapa 2: Plano e número de colaboradores (mínimo 5)
- Etapa 3: Pagamento setup R$ 499,00

**2. Cálculo de Preços**
- R$ 29,90 por colaborador/mês
- Mínimo 5 colaboradores
- Setup + Treinamento: R$ 499,00 (pagamento único)

**3. Integração Asaas**
- Criação automática de cliente
- Geração de cobrança com PIX e Boleto
- Prazo de 7 dias para pagamento

**4. Fluxo Pós-Pagamento**
- Admin confirma pagamento manualmente
- Sistema cria tenant e usuário RH
- Prazo 15 dias para cadastrar colaboradores
- Contato de treinamento em 5 dias úteis

**5. Finalização de Colaboradores**
- Botão "Finalizar Cadastros" na página de colaboradores
- Gera arquivo TXT com dados para Dr. Line
- Notificação automática para admin
- Mensagem: "10 dias úteis para liberação do acesso médico"

**6. Ativação e Cobrança**
- Admin ativa tenant após liberação médica
- Primeira cobrança 30 dias após ativação

**Endpoints criados:**
- `POST /api/self-registration/create` - Criar registro self-service
- `GET /api/self-registration/{id}/status` - Status do registro
- `GET /api/admin/self-registrations` - Listar registros (Admin)
- `POST /api/admin/self-registrations/{id}/confirm-payment` - Confirmar pagamento
- `POST /api/admin/self-registrations/{id}/block` - Bloquear
- `POST /api/admin/self-registrations/{id}/cancel` - Cancelar
- `GET /api/admin/notifications` - Notificações admin
- `POST /api/empresa/finalize-employees` - Finalizar cadastro colaboradores
- `GET /api/admin/employee-exports` - Listar arquivos TXT
- `GET /api/admin/employee-exports/{id}/download` - Download TXT
- `POST /api/admin/tenants/{id}/activate` - Ativar empresa

**Arquivos criados:**
- `/app/frontend/src/pages/RegistrarEmpresaSelfService.js`

**Arquivos modificados:**
- `/app/frontend/src/components/PublicNavbar.jsx` - Botão "Criar Conta"
- `/app/frontend/src/pages/Login.js` - Link "Criar conta agora"
- `/app/frontend/src/pages/ColaboradoresPage.jsx` - Botão "Finalizar Cadastros" + modal + mensagem sobre dados
- `/app/backend/server.py` - Novos endpoints e módulo self-registration

---

## ✅ DASHBOARD ADMIN SELF-SERVICE (02/02/2026) - IMPLEMENTADO

### Página `/admin/self-registrations`
- **Stats Cards**: Total, Aguardando Pagamento, Aguardando Ativação, Ativos
- **3 Tabs**: Cadastros, Notificações, Arquivos TXT
- **Funcionalidades**:
  - Listar todos os cadastros self-service
  - Filtrar por status
  - Buscar por razão social, CNPJ ou email
  - Ver detalhes completos (modal)
  - **Ações**: Confirmar Pagamento, Bloquear, Cancelar, Ativar
  - Visualizar notificações e marcar como lidas
  - Download de arquivos TXT de colaboradores

**Arquivos criados:**
- `/app/frontend/src/pages/AdminSelfRegistrations.jsx`

**Arquivos modificados:**
- `/app/frontend/src/App.js` - Nova rota
- `/app/frontend/src/pages/DashboardAdmin.js` - Link no sidebar

---

## ✅ WEBHOOK ASAAS + JOB SCHEDULER (02/02/2026) - IMPLEMENTADO

### Webhook Asaas Atualizado
- Processa pagamentos de self-registration automaticamente
- Cria tenant e usuário ao confirmar pagamento
- Gera notificação para admin

### Job Scheduler
- `self_registration_payment_checker()` - Roda a cada hora
- **Após 3 dias sem pagamento**: Bloqueia o cadastro
- **Após 7 dias sem pagamento**: Cancela o cadastro
- Verifica prazos de cadastro de colaboradores (15 dias)
- Gera notificações automáticas

**Logs de startup confirmam:**
```
[Scheduler] Self-registration payment checker started (runs every hour)
```

---

## ✅ PORTAL DO COLABORADOR (02/02/2026) - IMPLEMENTADO

### Página `/portal-colaborador`
- Visualizar familiares no plano
- Solicitar inclusão de novos familiares
- Cancelar solicitações pendentes
- Resumo de desconto em folha (R$ 29,90/familiar)

### Endpoints Backend:
- `GET /api/colaborador/me` - Perfil do colaborador
- `GET /api/colaborador/family-members` - Familiares ativos
- `GET /api/colaborador/family-requests` - Solicitações pendentes
- `POST /api/colaborador/family-request` - Nova solicitação
- `DELETE /api/colaborador/family-request/{id}` - Cancelar
- `GET /api/rh/family-requests` - Listar para RH
- `POST /api/rh/family-requests/{id}/approve` - Aprovar
- `POST /api/rh/family-requests/{id}/reject` - Rejeitar

**Arquivos criados:**
- `/app/frontend/src/pages/PortalColaborador.jsx`

---

## ✅ CENTRAL DE AJUDA (02/02/2026) - IMPLEMENTADO

### Página `/ajuda`
- Hero com busca
- Quick links: Demonstração, Metodologia, LGPD, Suporte
- 6 categorias expandíveis com 24 artigos
- FAQ com 6 perguntas frequentes
- CTA para contato

**Arquivos criados:**
- `/app/frontend/src/pages/CentralAjuda.jsx`

**Modificados:**
- `/app/frontend/src/components/PublicFooter.jsx` - Link adicionado

---

## 🔜 PRÓXIMAS TAREFAS (PENDENTES)

### Fase 2 - Sistema de Senha Segura
- [ ] Integrar Twilio para envio de SMS real (requer credenciais)
- [ ] Criar página de reset de senha com validação
- [ ] Requisitos de senha: 1 maiúscula + 1 minúscula + 4 números

### Email Automático
- [ ] Integrar SendGrid para envio de emails
- [ ] Template de email com credenciais após pagamento
- [ ] Email de lembrete de prazo de colaboradores

### Melhorias Futuras
- [ ] Problema de telas em branco (produção)
- [ ] Conteúdo real nos artigos da Central de Ajuda
- [ ] Vídeos tutoriais

---
- `/app/frontend/src/components/PublicNavbar.jsx`
- `/app/frontend/src/components/PublicFooter.jsx`
- `/app/frontend/src/pages/Login.js` - Completamente redesenhado
- `/app/frontend/src/pages/EmpresasPageB2B.jsx` - FAQ e links
- `/app/frontend/src/pages/LGPDSegurancaPage.js` - +Navbar/Footer
- `/app/frontend/src/pages/MetodologiaPage.js` - +Navbar/Footer
- `/app/frontend/src/pages/EvidenciasPage.js` - +Navbar/Footer
- `/app/frontend/src/pages/RelatorioExemploPGRPage.js` - +Navbar/Footer
- Várias outras páginas com links /checkout atualizados

---

## Multi-Tenant + RBAC + Auditoria (Implementado 01/02/2026)

### Modelo Multi-Tenant
- Cada empresa (tenant) enxerga somente seus dados
- Tabelas principais contêm `tenant_id`
- Isolamento de dados no backend garantido por filtros

### Perfis RBAC Implementados
| Perfil | Acesso |
|--------|--------|
| `super_admin` | Toda a plataforma |
| `company_admin` | Tudo da empresa + cobrança + integrações |
| `rh_admin` | Campanhas, relatórios, planos, evidências, colaboradores |
| `manager` | Apenas setor(es) atribuídos + ações atribuídas |
| `auditor_readonly` | Ver tudo, sem editar |

### Permissões Granulares
- manage_company, manage_billing, manage_integrations
- manage_users, view_users
- create/edit/view/delete_campaign
- view_results, view_results_all, view_results_assigned
- export_reports
- create/edit/view_action_plan, complete_action
- create/view/delete_evidence
- manage/import/export/view_employees
- manage/view_structure
- view_audit_log

### Trilha de Auditoria (AuditLog)
Registra automaticamente:
- Criação/edição/exclusão de campanhas
- Ações e evidências
- Exportações (relatórios, dossiês, colaboradores)
- Importações (colaboradores)
- Mudanças de usuários e planos
- Estrutura organizacional

### Arquivos Criados
- `/app/backend/rbac_module.py` - Módulo RBAC completo
- `/app/frontend/src/pages/UserManagementPage.jsx` - Gerenciamento de usuários
- `/app/frontend/src/pages/AuditLogsPage.jsx` - Trilha de auditoria

### Endpoints de API
- `GET /api/rbac/permissions` - Permissões do usuário atual
- `GET /api/rbac/roles` - Lista de perfis disponíveis
- `GET /api/tenant/users` - Listar usuários do tenant
- `POST /api/tenant/users` - Criar usuário
- `PUT /api/tenant/users/{id}` - Atualizar usuário
- `DELETE /api/tenant/users/{id}` - Remover usuário (soft delete)
- `GET /api/tenant/audit-logs` - Listar logs de auditoria

---

## [LEGADO] Modelo Anterior de Planos (referência)
| Plano | Colaboradores | Preço |
|-------|---------------|-------|
| Start | Até 30 | R$ 199/mês |
| Pro | 31 a 150 | R$ 399/mês |
| Premium | 151 a 500 | R$ 799/mês |
| Enterprise | 500+ | Sob consulta |

## Programa de Parceiros (Contabilidades)
- Sem mensalidade
- 30% de comissão recorrente por empresa ativa indicada
- Dashboard para acompanhar carteira e comissões
- Saque mensal das comissões

## Fluxo de Indicação e Rastreio

### URL Única de Cadastro
- **Rota**: `/empresa/cadastro`
- **Parâmetros**: `?rep_id=XXX&cont_id=YYY`

### Regras de Rastreio
1. Se vier `rep_id` + `cont_id`: salva ambos
2. Se vier apenas `rep_id`: salva rep, cont vazio
3. Se vier apenas `cont_id`: salva cont, herda rep_id da contabilidade se existir
4. Se não vier nenhum: cadastro sem origem

### Exemplo de Links
```
/empresa/cadastro?cont_id=abc123
/empresa/cadastro?rep_id=xyz789&cont_id=abc123
```

### Visualização no Sistema
- Página de detalhes da empresa mostra badges de origem
- Badge verde: Contabilidade indicadora
- Badge azul: Representante vinculado

## Usuários
- **Admin Master**: Gerencia toda a plataforma, relatórios agregados, configurações do sistema
- **Representante**: Prospecta e gerencia contabilidades parceiras (10% comissão)
- **Contabilidade**: Indica empresas clientes e acompanha carteira (30% comissão)
- **Empresa**: Cliente final que paga e usa a plataforma

## ETAPAS Implementadas

### ✅ ETAPA 1: MVP Inicial
- Site público (Home, Planos, Parceiros, Contato)
- Sistema de cadastro rastreável via parâmetros URL (?rep=ID, ?cont=ID)
- Três perfis de usuário com dashboards respectivos
- Autenticação JWT

### ✅ ETAPA 2: Módulo NR-1 Psicossocial
- Questionário de 15 perguntas
- Pontuação automática de risco (Baixo, Médio, Alto)
- Plano de ação automático baseado no nível de risco
- Geração de relatório PDF padronizado
- Histórico de avaliações por empresa

### ✅ ETAPA 3: Módulo Financeiro
- Controle de status de assinatura (Ativa, Em Atraso, Bloqueada)
- Regras automáticas de bloqueio baseadas em datas de pagamento
- Registro manual de pagamentos
- Dashboard de inadimplência para Admin

### ✅ ETAPA 4: Módulo de Comissões
- Cálculo de comissões baseado em pagamentos confirmados
- Regras configuráveis para representantes (10%) e contabilidades (15%)
- Ledger de comissões (CommissionLedger)
- Sistema de solicitação manual de resgate (PayoutRequest)

### ✅ ETAPA 5: Relatórios Master
- Dashboard Admin com relatórios agregados
- Performance por estado
- Rankings mensais de fechamento
- Alertas de performance para representantes/contabilidades sub-performando
- Exportação CSV básica

### ✅ ETAPA 6: Privacidade e Modo Kiosk
- Links públicos baseados em token para avaliações anônimas
- QR Codes para aplicação em computadores compartilhados
- Modo "Kiosk" sem necessidade de login
- Garantia de anonimato dos colaboradores

### ✅ ETAPA 7: Integração Asaas (CONCLUÍDA em 27/01/2026)
- Página de configurações financeiras (/configuracoes)
- Endpoints para salvar/remover configuração do Asaas
- Geração de cobranças PIX/Boleto via API Asaas
- Webhook para confirmação automática de pagamentos
- Fallback para modo manual quando Asaas não configurado
- QR Code PIX e link de boleto na página financeira

### ✅ ETAPA 8: Módulo Treinamentos NR-1 (CONCLUÍDA em 27/01/2026)
- Página de treinamentos para empresas (`/empresa/:id/treinamentos`)
- Controle de acesso baseado no status da assinatura
- 2 trilhas: Gestores e Colaboradores (até 12 vídeos cada)
- Player embed para YouTube/Vimeo
- Marcação manual de "concluído" por usuário
- Painel admin para CRUD de treinamentos (`/admin/treinamentos`)
- Estatísticas de progresso por empresa

### ✅ ETAPA 9: Sistema de Cobrança e Bloqueio (CONCLUÍDA em 27/01/2026)
- Dashboard dedicado para empresas (`/dashboard/empresa`)
- Status de assinatura: ATIVA / INADIMPLENTE / BLOQUEADA
- Alerta visual de bloqueio com botão "Pagar Agora"
- Bloqueio de acesso a módulos (NR-1, Treinamentos) quando bloqueada
- Módulo Financeiro sempre acessível para pagamento
- Modal de pagamento com PIX (QR Code) e Boleto
- Integração preparada para Asaas (estrutura pronta)

### ✅ ETAPA 10: Painéis de Comissões para Parceiros (CONCLUÍDA em 27/01/2026)
- **Dashboard Representante** (`/dashboard/representante`)
  - Cards: Saldo disponível, Comissão do mês, Empresas ativas, Total recebido
  - Tabela de empresas vinculadas com status (Ativa/Inadimplente/Bloqueada)
  - Histórico de comissões por competência (6 meses)
  - Lista de solicitações de resgate
  - Modal para cadastro de dados bancários
  - Modal para solicitar resgate com validação de saldo e termos
- **Dashboard Contabilidade** (`/dashboard/contabilidade`)
  - Todos os recursos do Dashboard Representante
  - Link de indicação único com botão "Copiar Link"
  - Funcionalidade para cadastrar empresas manualmente
  - Informação sobre comissões: NR-1 (30%) e Telemedicina (10%/vida)

### ✅ ETAPA 11: Landing Page "Contabilidade Estratégica" (CONCLUÍDA em 27/01/2026)
- **Nova página dedicada** (`/parceiros/contabilidade`)
  - Copy completa focada em posicionamento consultivo
  - Hero com H1 "Contabilidade estratégica entrega solução — não só alerta"
  - Seção de dores do cliente (3 problemas comuns)
  - Seção de solução com 3 cards (Evidências, Treinamentos, Rotina)
  - Seção "O que está incluso" com checklist
  - Timeline "Como funciona para a contabilidade"
  - Seção "Para quem é ideal"
  - Formulário de cadastro para Kit do Parceiro
- **Página de agradecimento** (`/parceiros/contabilidade/obrigado`)
- **API de leads** (`/api/leads/contabilidade-parceira`)
  - Cadastro de leads com nome, CNPJ, cidade, responsável, email, WhatsApp
  - Listagem de leads para admin
  - Marcação de kit enviado

### ✅ ETAPA 12: Site Público Profissional (CONCLUÍDA em 27/01/2026)
- **Nova Home** (`/`) - Landing page premium com:
  - Hero com H1 "NR-1 Psicossocial com evidência e plano de ação pronto"
  - 3 CTAs: Ver Demo, Sou Contabilidade, Sou Empresa
  - Seção "O que muda na prática"
  - 6 cards de funcionalidades
  - Screenshots/mockups das telas do sistema
  - "Como Funciona" em 4 passos
  - Footer completo
- **Página Empresas** (`/empresas`) - Para RH/DP:
  - Hero focado em empresas
  - Mockup do dashboard da empresa
  - Cards de benefícios
  - CTA para Demo
  - Formulário de cadastro de interesse
- **Demo Interativa** (`/demo`) - Front-only (sem banco):
  - 15 perguntas do questionário NR-1
  - Classificação automática (Baixo/Médio/Alto)
  - Plano de ação pronto por nível
  - Preview de PDF simulado
  - CTAs finais para conversão
- **Contabilidade Estratégica** (`/contabilidade-estrategica`):
  - Copy consultiva (sem menção a comissão)
  - Formulário para Kit do Parceiro
  - Fluxo simples em 4 passos
- **Menu unificado**: Home | Contabilidade Estratégica | Empresas | Demo | Acesso

### ✅ ETAPA 13: Módulo NR-1 com Segmentação e Relatórios Agregados (CONCLUÍDA em 27/01/2026)
- **Estrutura da Empresa** (`/empresa/configuracoes`):
  - Cadastro de Setores/Departamentos (obrigatório)
  - Cadastro de Turnos (obrigatório)
  - Cadastro de Cargos macro (opcional)
  - Cadastro de Unidades/Filiais (opcional)
- **Gerenciamento de Campanhas** (`/empresa/nr1/campanhas`):
  - Criar rodadas/campanhas de avaliação
  - Status: Rascunho / Aberta / Encerrada
  - Links para coleta: Kiosk e Links por Grupo
- **Modo Kiosk** (`/nr1/kiosk/:companyId/:campaignId`):
  - Seleção de Setor + Turno (obrigatório)
  - Seleção de Cargo + Unidade (opcional)
  - 15 perguntas com escala 0-4
  - Nenhum dado pessoal coletado
  - Botão "Próximo Colaborador" para uso em totem
- **Links Pré-fixados** (`/nr1/survey/:companyId/:campaignId?departmentId=X&shiftId=Y`):
  - Links com setor/turno já definidos
  - Para distribuição por grupo
- **Relatório Agregado** (`/empresa/nr1/resultados/:campaignId`):
  - Resultado geral da empresa
  - Distribuição % (Baixo/Médio/Alto)
  - Ranking por Setor + Turno (mais crítico primeiro)
  - **Regra de Privacidade**: Mínimo 5 respostas por grupo
  - Plano de ação automático por nível de risco
  - Botão Gerar PDF
- **Planos de Ação Automáticos**:
  - Risco BAIXO: 5 ações de manutenção
  - Risco MÉDIO: 7 ações de intervenção
  - Risco ALTO: 9 ações urgentes
  - Cada ação com: responsável, prazo, evidência sugerida

### ✅ TAREFA 0: Demo Completa Navegável (CONCLUÍDA em 27/01/2026)
- **Demo em 6 passos** (`/demo`) com menu lateral:
  1. Visão Geral - O que é a plataforma
  2. Como o RH Aplica - WhatsApp, QR Code, Link pré-segmentado
  3. Tempo Real - Taxa de respostas com alertas
  4. Dashboard de Riscos - Por setor e cargo com ranking
  5. Evidências e Trilha - Histórico completo para auditoria
  6. Relatório PDF - Preview e download de exemplo
- **Dados fictícios** convincentes: campanha Jan/2025, 3 setores, 3 cargos
- **PDF de exemplo** baixável via endpoint `/api/demo/pdf-exemplo`
- **Página 404** profissional com links úteis
- **CTAs** para conversão em todas as etapas

### ✅ TAREFA 1: Domínio Próprio + Email Transacional (CONCLUÍDA em 27/01/2026)
- **Variáveis de Ambiente** para domínio e SMTP:
  - `APP_URL` - URL do domínio próprio
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
  - `EMAIL_FROM_NAME`, `EMAIL_FROM_ADDRESS`, `SUPPORT_EMAIL`
- **Módulo de Email** (`/app/backend/email_module.py`):
  - 6 templates HTML + texto plain:
    - A) Confirmação de lead empresa
    - B) Aceite LGPD (com token de 7 dias)
    - C) Contrato contabilidade parceira (token único)
    - D) Contrato representante (token único)
    - E) Convite empresa-RH (senha temporária)
    - F) Follow-up automático (CRM)
  - Logs de emails enviados (`EmailLog`)
  - Logs de aceites com IP e User-Agent (`acceptance_logs`)
- **Segurança de Tokens**:
  - Expiração em 7 dias
  - Uso único por token
  - Log de IP + data + user-agent
- **Página de Aceite** (`/aceite/:type/:token`):
  - Validação visual do token
  - Estados: válido, expirado, já usado, inválido
  - Confirmação com registro de prova
- **Painel Admin de Emails** (`/admin/emails`):
  - Tab Configuração: status SMTP, variáveis necessárias, templates disponíveis
  - Tab Domínio: URL atual, instruções DNS, registro CNAME
  - Tab Logs de Email: histórico de envios com status
  - Tab Logs de Aceite: registros de aceites com IP/user-agent

### ✅ TAREFA 2: Site Público Completo (CONCLUÍDA em 27/01/2026)
- **Rotas Públicas Implementadas**:
  - `/` - Home com headline "NR-1 Psicossocial 2026", 4 cards e CTAs
  - `/telemedicina` - Benefícios para empresas, CTA para contato
  - `/nr1-psicossocial` - Processo em 5 etapas, como aplicamos
  - `/planos` - Tabela regressiva por faixa (1-50 até 1000+)
  - `/quero-contato` - Formulário completo com LGPD
  - `/seja-representante` - Programa de representantes com formulário
  - `/para-contabilidades` - Programa de parceiros com Kit
  - `/404` - Página de erro com links úteis
- **Formulários Funcionando**:
  - Lead Empresa: cria lead + envia confirmação + token LGPD
  - Lead Representante: cria lead pendente + envia contrato
  - Lead Contabilidade: cria lead pendente + envia Kit Parceiro
- **CTAs Conectados**:
  - "Ver Planos" → /planos
  - "Falar com Especialista" → /quero-contato
  - "Sou Contabilidade" → /para-contabilidades
  - "Sou Representante" → /seja-representante
  - "Ver Demo" → /demo

### ✅ TAREFA 3: Login + Roles + Painéis Completos (CONCLUÍDA em 27/01/2026)
- **Links de Indicação Únicos** (URLs limpas para parceiros):
  - `/c/{refCode}` - Link para contabilidades parceiras
  - `/r/{refCode}` - Link para representantes
  - Redireciona para `/empresa/cadastro` com parâmetros de rastreio
  - Badge "Link rastreado detectado" no formulário de cadastro
- **Dashboard Contabilidade** (`/dashboard/contabilidade`):
  - 4 Cards de resumo: Disponível para Resgate, Comissão do Mês, Empresas Ativas, Total Recebido
  - Link de indicação único com botão "Copiar Link"
  - Botão "Nova Empresa" para cadastro manual
  - **Simulador de Ganhos** (modal): projeção NR-1 + Telemedicina
  - Informações sobre comissões: 30% NR-1, 10% Telemedicina/vida
  - Tabs: Empresas Indicadas, Histórico de Comissões, Meus Resgates
  - **🔔 Notificações em tempo real** (polling 30s)
- **Dashboard Representante** (`/dashboard/representante`):
  - 4 Cards de resumo: Disponível para Resgate, Comissão do Mês, Empresas Ativas, Total Recebido
  - Link de indicação único com botão "Copiar Link"
  - **Simulador de Ganhos** (modal): projeção por nº de contabilidades
  - Informações sobre comissões: 10% NR-1, 5% Telemedicina/vida
  - Tabs: Empresas Vinculadas, Histórico de Comissões, Meus Resgates
  - **🔔 Notificações em tempo real** (polling 30s)
- **Backend - Resolução de RefCodes**:
  - `/api/origem-info` resolve `cont_ref` e `rep_ref` para IDs e nomes reais
  - Suporta fallback por prefixo de ID quando `ref_code` não existe
  - Endpoints de comissões retornam `indicator_link` e `ref_code`
- **Sistema de Notificações**:
  - Notificação automática para contabilidade quando empresa se cadastra pelo link
  - Notificação automática para representante quando empresa entra na rede
  - Endpoints: `/api/notifications`, `/api/notifications/unread-count`, `/api/notifications/{id}/read`
  - Componente `NotificationBell` com dropdown e badge de contagem
- **Carteira de Clientes (CRM)**:
  - `/api/carteira/contabilidade` - Lista empresas vinculadas com status e estatísticas
  - `/api/carteira/representante` - Lista contabilidades e empresas da rede
- **Dashboard Admin com Métricas Avançadas**:
  - Visão geral: Representantes, Contabilidades, Empresas, Receita do Mês
  - Status por cores: Ativas (verde), Pendentes (azul), Inadimplentes (amarelo), Bloqueadas (vermelho)
  - Gráfico de barras: Cadastros de empresas nos últimos 15 dias + variação %
  - Notificações enviadas por tipo
  - Leads capturados por categoria (Empresas, Contabilidades, Representantes)
  - **Ranking de Representantes**: Nome, email, contabilidades, empresas na rede, receita estimada
  - **Ranking de Contabilidades**: Nome, cidade/UF, empresas, receita estimada
  - Últimos eventos do sistema com timestamps
- **Componentes Novos**:
  - `RefRedirect.js` - Redireciona URLs de parceiros
  - `NotificationBell.js` - Sino de notificações com dropdown
  - `DashboardAdmin.js` - Reescrito com métricas avançadas
  - `CRMPage.js` - CRM completo com pipeline, tasks e follow-up
  - `AceiteLGPDPage.js` - Página de consentimento LGPD
  - Atualização do `CadastroEmpresa.js` - Suporte a parâmetros de rastreio

### ✅ TAREFA 4: CRM + ACEITE + FOLLOW-UP (CONCLUÍDA em 27/01/2026)
- **Pipeline Kanban**: 7 estágios (Novo, Qualificado, Reunião, Proposta, Negociação, Ganho, Perdido)
- **Gestão de Leads**: Lista com filtros, busca, mudança de estágio
- **Sistema de Tasks**:
  - Criação manual de tarefas com prioridade e tipo
  - Task automática "Primeiro Contato" ao aceitar LGPD
  - Visualização por seção (Atrasadas, Hoje, Próximas, Concluídas)
- **Follow-up Automático**:
  - Envio de email de follow-up (SIMULADO - aguarda SMTP)
  - Agendamento automático de task de retorno
  - Histórico de emails no detalhe do lead
- **Aceite LGPD via Token**:
  - Validação de token (`/api/acceptance/validate/{type}/{token}`)
  - Página de consentimento (`/aceite/lgpd/{token}`)
  - Lead marcado como CONSENTIDO e avança para "Qualificado"
  - Task criada automaticamente para Admin
  - Notificação enviada para Admin
- **Endpoints CRM**:
  - `/api/crm/stages` - Lista estágios
  - `/api/crm/pipeline` - Leads agrupados por estágio (Kanban)
  - `/api/crm/leads` - Lista/filtra leads
  - `/api/crm/leads/{type}/{id}` - Detalhes do lead
  - `/api/crm/tasks` - CRUD de tarefas
  - `/api/crm/follow-up` - Envio de follow-up
  - `/api/crm/accept-lgpd/{token}` - Processa aceite LGPD
  - `/api/crm/stats` - Estatísticas do CRM

### ✅ Automação de Follow-up Sequencial (CONCLUÍDA em 27/01/2026)
- **Fluxo Automático**:
  - Dia 0: Lead cadastrado
  - Dia 3: Email de follow-up automático (engajamento)
  - Dia 7: Email com cupom de **15% OFF** + código único + validade 5 dias
- **Sistema de Cupons**:
  - Geração automática de código único (ex: `NR1GB1556`)
  - Validação de cupom (`/api/coupons/validate`)
  - Marcação de uso (`/api/coupons/{code}/use`)
  - Listagem de cupons (ativos/usados/expirados)
- **Página de Automação** (`/automation`):
  - Fluxo visual sequencial
  - Cards de status (pendentes 3/7 dias, cupons ativos/usados)
  - Botão "Executar Agora" para processar leads pendentes
  - Histórico de última execução
  - Tabela de cupons gerados
- **Endpoints**:
  - `/api/automation/run-followups` - Executa automação
  - `/api/automation/status` - Status da automação
  - `/api/coupons` - Lista cupons
  - `/api/coupons/validate` - Valida cupom
  - `/api/coupons/{code}/use` - Marca cupom como usado

### ✅ TAREFA 5: Sistema de Ownership + 30 Dias + Comissões (CONCLUÍDA em 27/01/2026)
- **Regra de Ownership de 30 Dias**:
  - Janela de 30 dias inicia quando lead aceita consentimento LGPD
  - Após 30 dias sem conversão, ownership expira (lead pode ser "tomado" por outro parceiro)
  - Lead convertido em cliente pagante = ownership permanente
- **Campos de Ownership**:
  - `rep_owner_id` - Representante dono do lead
  - `accounting_owner_id` - Contabilidade dona do lead
  - `ownership_expires_at` - Data de expiração (30 dias após LGPD)
  - `ownership_status` - Status: pending | active | expired | converted
- **Bloqueios de Visualização**:
  - Parceiros só veem leads onde são owners
  - Leads expirados ficam visíveis (somente leitura) para parceiros
  - Admin vê tudo
- **Lógica de Comissões**:
  - Comissão só é gerada se ownership estiver ativo (active ou converted)
  - Primeiro pagamento converte lead para "converted" (ownership permanente)
  - Se ownership expirou antes do pagamento, não gera comissão
- **Reatribuição de Ownership** (Admin):
  - Admin pode reatribuir ownership de leads não convertidos
  - Não pode reatribuir leads que já são clientes pagantes
  - Log de auditoria com motivo da reatribuição
- **Página de Gestão** (`/admin/ownership`):
  - 5 Cards: Pendentes, Ativos, Expirados, Convertidos, Expirando em 7 dias
  - Tab "Expirando em Breve": leads com ownership expirando (filtro 3/7/14/30 dias)
  - Tab "Log de Auditoria": histórico de reatribuições com motivo
  - Tab "Estatísticas Detalhadas": breakdown por tipo de entidade
  - Modal de reatribuição com seleção de novo owner e motivo obrigatório
- **Endpoints Ownership**:
  - `GET /api/ownership/stats` - Estatísticas de ownership
  - `GET /api/ownership/expiring-soon?days=7` - Leads expirando
  - `POST /api/ownership/expire-check` - Executar verificação de expiração
  - `POST /api/ownership/reassign/{entity_type}/{entity_id}` - Reatribuir ownership
  - `GET /api/ownership/audit-logs` - Logs de auditoria
  - `GET /api/ownership/check/{entity_type}/{entity_id}` - Verificar status
  - `POST /api/ownership/convert-to-customer/{entity_type}/{entity_id}` - Converter para cliente
- **Dashboards de Parceiros Atualizados**:
  - Nova coluna "Ownership" nas tabelas de empresas
  - Badge colorido: Pendente (cinza), Ativo + dias (verde/laranja), Expirado (vermelho), Convertido (azul)
  - Estatísticas de ownership nos stats do endpoint

### ✅ TAREFA 6: Kits e Contratos Digitais (CONCLUÍDA em 28/01/2026)
- **Biblioteca de Materiais (Admin)**:
  - Upload de arquivos (PDF, DOC, DOCX, XLSX, PPT, TXT, JPG, PNG)
  - Categorização: `kit_contabilidade`, `kit_representante`, `kit_empresa`, `geral`
  - CRUD completo com contagem de downloads
  - Armazenamento local em `/app/backend/uploads/materials/`
  - Página admin: `/admin/materials`
- **Kits para Parceiros**:
  - Kit Contabilidade: materiais exclusivos + link de indicação + simulador
  - Kit Representante: materiais exclusivos + link de indicação + simulador
  - Downloads bloqueados até assinar contrato
  - Componente `KitSection` reutilizável
  - Tabs "Kit do Parceiro" e "Kit do Representante" nos dashboards
- **Contratos Digitais**:
  - 3 tipos: `contrato_contabilidade`, `contrato_representante`, `contrato_empresa`
  - Textos fixos no código (HTML)
  - Página de leitura com checkboxes de aceite
  - Captura: Nome, CPF/CNPJ, Data/Hora, IP (x-forwarded-for), User-Agent
  - Registro de assinatura em `contract_signatures`
  - Após aceite: usuário passa de PENDENTE → ATIVO
  - Página admin: `/admin/contracts`
- **Fluxo de Ativação**:
  - Banner de contrato pendente no dashboard
  - Modal de assinatura abre automaticamente após 2s
  - Navegação limitada até assinar (downloads bloqueados)
  - Usuários existentes precisam assinar na próxima vez
- **Endpoints Materiais**:
  - `POST /api/materials/upload` - Upload (admin)
  - `GET /api/materials` - Lista filtrada por role
  - `GET /api/materials/admin` - Lista todos (admin)
  - `GET /api/materials/download/{id}` - Download
  - `PUT /api/materials/{id}` - Atualiza (admin)
  - `DELETE /api/materials/{id}` - Remove (admin)
- **Endpoints Kits**:
  - `GET /api/kit/contabilidade` - Kit + link + status contrato
  - `GET /api/kit/representante` - Kit + link + status contrato
  - `GET /api/kit/empresa` - Kit para empresas
- **Endpoints Contratos**:
  - `GET /api/contracts/{type}` - Texto do contrato
  - `GET /api/contracts/status/me` - Status do usuário
  - `POST /api/contracts/sign/{type}` - Assina contrato
  - `GET /api/contracts/signatures` - Lista assinaturas (admin)

## Arquitetura Técnica

### Backend
- **Framework**: FastAPI (Python)
- **Banco de Dados**: MongoDB (motor.motor_asyncio)
- **Autenticação**: JWT com bcrypt
- **PDF**: ReportLab
- **HTTP Client**: httpx (para Asaas API)

### Frontend
- **Framework**: React 18
- **Roteamento**: React Router v6
- **UI**: TailwindCSS + Shadcn/UI
- **HTTP**: Axios
- **QR Code**: qrcode.react

### Estrutura de Arquivos
```
/app/
├── backend/
│   ├── server.py          # API principal (~2100 linhas)
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── pages/         # 19 componentes de página
│   │   ├── components/ui/ # Shadcn components
│   │   └── context/       # AuthContext
│   └── package.json
├── scripts/
│   └── seed_data.py       # Dados de teste
└── memory/
    └── PRD.md             # Este arquivo
```

## Endpoints Principais

### Autenticação
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Registro
- `GET /api/auth/me` - Usuário atual

### Empresas
- `GET/POST /api/empresas` - CRUD de empresas
- `GET /api/empresas/{id}` - Detalhes da empresa

### NR-1
- `POST /api/avaliacoes-nr1/publica` - Avaliação anônima
- `POST /api/avaliacoes-nr1/gestor` - Avaliação de gestor
- `GET /api/avaliacoes-nr1/{id}/pdf` - Gerar PDF
- `POST /api/avaliacoes-nr1/kiosk/{token}` - Avaliação via Kiosk

### Financeiro
- `GET/POST /api/subscriptions` - Assinaturas
- `GET /api/payments/empresa/{id}` - Pagamentos
- `PUT /api/payments/{id}/mark-paid` - Confirmar pagamento

### Asaas
- `GET /api/asaas/config` - Status da configuração
- `POST /api/asaas/config` - Salvar configuração
- `DELETE /api/asaas/config` - Desativar
- `POST /api/asaas/generate-charge/{payment_id}` - Gerar cobrança
- `POST /api/webhooks/asaas/{token}` - Webhook

### Comissões
- `GET /api/commissions/panel/representante` - Painel completo do representante
- `GET /api/commissions/panel/contabilidade` - Painel completo da contabilidade
- `GET /api/commissions/representante/{id}` - Comissões do rep
- `GET /api/commissions/contabilidade/{id}` - Comissões da contabilidade
- `POST /api/payouts/request` - Solicitar resgate
- `GET /api/payouts/my-requests` - Minhas solicitações de resgate

### Dados Bancários
- `GET /api/users/bank-data` - Obter dados bancários
- `PUT /api/users/bank-data` - Atualizar dados bancários

## Credenciais de Teste
- **Admin**: admin@nr1.com.br / admin123
- **Representante**: rep@nr1.com.br / rep123
- **Contabilidade**: contab1@example.com / cont123

## Status Atual
- **Todas as ETAPAs (1-10) e TARFAs (0-7, 15-20) implementadas e testadas**
- **Sistema funcionando em modo manual** (sem API Key do Asaas)
- **Email MOCKED** — aguardando credenciais SendGrid para ativar TAREFA 16
- **Pronto para produção** assim que API Key Asaas e SendGrid forem configurados

---

## TAREFA 15 — KITS DE MARKETING COMPLETOS ✅ (Concluído 28/01/2026)

### O que foi implementado:
1. **PDFs de Marketing** (7 kits gerados automaticamente):
   - `kit_contabilidade_v1.pdf` - Kit Parceiro Contabilidade
   - `kit_representante_v1.pdf` - Kit Representante Comercial
   - `kit_empresa_v1.pdf` - Kit NR-1 para Empresas
   - `kit_telemedicina_contabilidade_v1.pdf`
   - `kit_telemedicina_representante_v1.pdf`
   - `kit_telemedicina_empresa_v1.pdf`

2. **Páginas dedicadas de Kits** (3 novas rotas):
   - `/kits/contabilidade` - PDFs, Scripts WhatsApp, Templates Email, Roteiro Ligação, Redes Sociais
   - `/kits/representante` - PDFs, Abordagem Contabilidades, Abordagem Empresas, Estratégia 80/20, Simulador
   - `/kits/empresa` - PDFs, Comunicação Interna, Gestão, Plano de Ação

3. **Textos prontos para copiar** (botão "Copiar" em cada):
   - Scripts WhatsApp (curto, médio, indicação)
   - Templates de Email
   - Roteiros de Ligação com objeções
   - Posts para LinkedIn
   - Checklist de prospecção 7 dias
   - Simulador de ganhos

4. **Integração com Dashboards**:
   - Botão "Ver Biblioteca" na tab Kit do Parceiro
   - Links diretos para download de PDFs

---

## TAREFA 16 — AUTOMAÇÃO DE ENVIO DE KITS ✅ (Concluído 28/01/2026)

### O que foi implementado:
1. **Envio automático de email de boas-vindas** ao registrar novo usuário
2. **Template de email personalizado** por role (contabilidade, representante, empresa)
3. **Links diretos** para dashboard e kit no email
4. **Log de emails** salvo no MongoDB

### Status: **MOCKED** (simulado)
- Sistema está preparado para SendGrid
- Atualmente registra no log: "Email não enviado (SMTP não configurado)"
- Para ativar: configurar variáveis SMTP no `.env`:
  ```
  SMTP_HOST=smtp.sendgrid.net
  SMTP_PORT=587
  SMTP_USER=apikey
  SMTP_PASS=SG.xxxxx
  EMAIL_FROM_ADDRESS=contato@seudominio.com
  ```

---

## TAREFA 19 — ADITIVO DIGITAL DE COMISSÕES ✅ (Concluído 28/01/2026)

### O que foi implementado:
1. **Sistema de aditivos versionados**:
   - Modelo `CommissionAddendum` com versão, conteúdo HTML/texto, regras de comissão
   - Modelo `AddendumSignature` para registrar assinaturas com IP, user-agent, data
   - Status: draft → active → superseded

2. **Endpoints de API**:
   - `GET /api/addendums/pending` — Lista aditivos pendentes de assinatura
   - `GET /api/addendums/{id}` — Detalhes do aditivo
   - `POST /api/addendums/{id}/sign` — Assinar aditivo
   - `GET /api/addendums/signatures/me` — Minhas assinaturas
   - `POST /api/admin/addendums` — Criar aditivo (admin)
   - `POST /api/admin/addendums/{id}/publish` — Publicar aditivo (admin)
   - `POST /api/admin/addendums/seed-default` — Criar aditivo v1.0 padrão

3. **Frontend**:
   - Banner amarelo de alerta quando há aditivos pendentes
   - Modal com conteúdo scrollável e resumo das comissões
   - Formulário de assinatura (nome, CPF/CNPJ, checkbox de aceite)
   - Toast de confirmação após assinatura
   - Banner desaparece automaticamente após assinar

4. **Aditivo v1.0 padrão criado** com regras:
   - Contabilidade: 30% NR-1 | 5% Telemedicina
   - Representante: 10% NR-1 | 2% Telemedicina
   - Condições de pagamento e regras especiais

---

## TAREFA 20 — ADITIVO DIGITAL POLÍTICA DE USO DE MARCA ✅ (Concluído 28/01/2026)

### O que foi implementado:
1. **Novo tipo de aditivo**: `brand_policy` (Política de Uso de Marca e Materiais)

2. **Conteúdo do aditivo inclui**:
   - Regras sobre propriedade da marca
   - Uso permitido (materiais oficiais, menção à parceria, scripts)
   - Uso proibido (modificar logo, criar materiais sem aprovação, sublicenciar)
   - Comunicação e abordagem (apresentar-se como parceiro, LGPD)
   - Redes sociais (hashtags oficiais, não simular canais oficiais)
   - Violações e penalidades (advertência, suspensão, rescisão)

3. **Frontend atualizado**:
   - Resumo da Política em card roxo
   - Lista de "Permitido" (verde) e "Proibido" (vermelho)
   - Mesmo fluxo de assinatura do aditivo de comissões

4. **Endpoint admin**:
   - `POST /api/admin/addendums/seed-brand-policy` — Criar aditivo de política de marca

---

## TAREFA 7 — FLUXO DE CAMPANHA COMPLETO (RH) ✅ (Concluído 28/01/2026)

### O que foi implementado:
Sistema completo end-to-end para usuários RH gerenciarem campanhas de pesquisa NR-1 psicossocial.

1. **Gerenciamento de Campanhas** (`/empresa/nr1/campanhas`):
   - Lista de campanhas com status (Rascunho, Aberta, Encerrada)
   - Criação de nova campanha (nome, descrição, datas início/fim)
   - Controle de status: Abrir, Pausar, Encerrar
   - Token público único de 8 caracteres para cada campanha
   - Mensagem WhatsApp auto-gerada com link

2. **Distribuição** (Modal de Links):
   - Link público geral da campanha (`/responder/{token}`)
   - QR Code dinâmico para impressão
   - Mensagem WhatsApp pronta para copiar
   - Modo Kiosk para totens/tablets

3. **Página Pública de Pesquisa** (`/responder/{token}`):
   - Acesso 100% anônimo (sem login)
   - Seleção de setor, turno E CARGO obrigatórios (3 dimensões)
   - 15 perguntas com escala de 5 pontos
   - Progresso visual (pergunta X de 15)
   - Submissão com cálculo automático de risco

4. **Estatísticas em Tempo Real** (API):
   - Total de respostas vs total de colaboradores
   - Taxa de participação (completion_percent) por setor/turno/cargo
   - Distribuição de risco (baixo, médio, alto)
   - Estatísticas por departamento, turno E cargo
   - Atualização em tempo real

5. **Página de Resultados** (`/empresa/nr1/resultados/{id}`):
   - Risco geral com percentual
   - Gráfico de distribuição de riscos
   - Ranking por grupo (setor + turno + cargo)
   - Plano de ação automático por nível
   - Geração de relatório PDF

6. **Histórico de Evidências**:
   - PDFs salvos automaticamente com data
   - Endpoint `/api/nr1/company/{id}/evidencias` lista todos os relatórios

7. **Bug corrigido**: Token não exportado no AuthContext causava erro 401 na página de campanhas.

### Ajustes P0 (28/01/2026):
- **Meta de colaboradores**: Campo `employee_count` em setores, turnos e cargos
- **Cargo obrigatório**: 3ª dimensão na pesquisa (Setor + Turno + Cargo)
- **Taxa de participação**: Dashboard mostra "X de Y responderam (Z%)"
- **Edição de items**: Endpoints PUT para atualizar nome e quantidade

### Endpoints de API:
- `GET /api/nr1/company/{id}/campaigns` — Lista campanhas
- `POST /api/nr1/company/{id}/campaigns` — Cria campanha
- `PUT /api/nr1/campaigns/{id}/status` — Atualiza status
- `GET /api/nr1/survey/{token}` — Dados da pesquisa pública
- `POST /api/nr1/survey/{token}/submit` — Submete respostas
- `GET /api/nr1/campaigns/{id}/realtime` — Estatísticas em tempo real (com metas)
- `GET /api/nr1/campaigns/{id}/report/pdf` — Relatório PDF
- `PUT /api/nr1/company/{id}/departments/{id}` — Atualiza setor
- `PUT /api/nr1/company/{id}/shifts/{id}` — Atualiza turno
- `PUT /api/nr1/company/{id}/roles/{id}` — Atualiza cargo
- `GET /api/nr1/company/{id}/evidencias` — Lista evidências/PDFs

### Testes realizados:
- 24/24 testes backend passaram (fluxo principal)
- 18/18 testes backend passaram (ajustes P0)
- Todos os fluxos frontend funcionando
- Arquivos de testes: 
  - `/app/backend/tests/test_tarefa7_campaign_flow.py`
  - `/app/backend/tests/test_tarefa7_adjustments.py`

---

## TAREFA 8 — CONTRATAÇÃO IMEDIATA + TREINAMENTO ✅ (Concluído 28/01/2026)

### O que foi implementado:
Sistema de contratação self-service que permite empresas começarem a usar a plataforma imediatamente.

1. **Página de Checkout** (`/checkout`):
   - Formulário com dados da empresa (nome, CNPJ, cidade, estado)
   - Seletor de número de colaboradores
   - Cálculo automático do plano e preço (faixa regressiva)
   - Resumo do plano com recursos inclusos
   - Botão "Contratar Agora" (MVP sem gateway)
   - Tela de sucesso com credenciais de acesso

2. **Sistema de Planos Regressivos**:
   | Plano | Colaboradores | Preço/Colab | Mínimo |
   |-------|---------------|-------------|--------|
   | Starter | 1-50 | R$ 4,90 | R$ 149 |
   | Professional | 51-100 | R$ 3,90 | R$ 199 |
   | Business | 101-300 | R$ 2,90 | R$ 349 |
   | Enterprise | 301-1000 | R$ 1,90 | R$ 599 |
   | Corporate | 1000+ | Sob consulta | - |

3. **Fluxo de Contratação**:
   - Cria empresa com status ATIVA
   - Cria usuário RH com senha temporária
   - Cria assinatura/subscription ativa
   - Envia email de boas-vindas com credenciais (MOCKED)
   - Rastreia origem (cont_id, rep_id) para comissões

4. **Página de Treinamento Onboarding** (`/treinamento-inicio`):
   - 3 vídeos embed (YouTube placeholder):
     1. Como cadastrar setores, cargos e colaboradores
     2. Como criar campanha e distribuir via WhatsApp/QR
     3. Como ler o dashboard e gerar PDF
   - Barra de progresso
   - Progresso salvo em localStorage
   - CTA para acessar plataforma após conclusão

### Endpoints de API:
- `GET /api/checkout/planos` — Lista todos os planos
- `POST /api/checkout/calcular?num_colaboradores=X` — Calcula preço
- `POST /api/checkout/contratar` — Processa contratação
- `GET /api/treinamento/onboarding` — Lista vídeos de treinamento

### Testes realizados:
- 27/27 testes backend passaram
- Todos os fluxos frontend verificados
- Arquivo de testes: `/app/backend/tests/test_tarefa8_checkout.py`

### Observações:
- **MVP sem gateway de pagamento** — Contratação cria subscription mas pagamento é faturado posteriormente
- **Vídeos são placeholder** — Substituir URLs do YouTube por vídeos reais de treinamento
- **Email MOCKED** — Aguardando configuração SendGrid

---

## TAREFA 9 — SIMULADORES DE GANHOS E COMISSIONAMENTO ✅ (Concluído 28/01/2026)

### O que foi implementado:
Simuladores e ledgers de comissões para parceiros (contabilidades e representantes).

1. **Simulador de Ganhos** (Componente reutilizável):
   - Sliders para: Nº de empresas, Colaboradores médio, Preço/colaborador
   - Slider para % de comissão (padrão: 30% contab, 20% rep)
   - Toggle "Incluir Níveis 2 e 3" para indicações indiretas
   - 3 cenários calculados automaticamente:
     - Conservador (70%)
     - Realista (100%)
     - Agressivo (150%)
   - Valores mensais e anuais por cenário
   - Auto-atualização com debounce de 300ms

2. **Ledger de Comissões** (Componente reutilizável):
   - 4 cards de resumo:
     - 💰 Previsto mensal (empresas ativas × comissão)
     - ✅ Aprovado (comissões confirmadas)
     - 💵 Pago total (comissões já sacadas)
     - 🏦 Disponível para saque
   - Tabela de histórico recente
   - Lista de saques recentes
   - Botão "Solicitar Saque" integrado

3. **Dashboards Atualizados**:
   - `/dashboard/contabilidade` — Novas abas: Simulador, Comissões
   - `/dashboard/representante` — Novas abas: Simulador, Comissões

### Configuração de Comissões:
| Tipo | Nível 1 (Direto) | Nível 2 | Nível 3 |
|------|------------------|---------|---------|
| Contabilidade | 30% | 5% | 2% |
| Representante | 20% | 5% | 2% |

### Endpoints de API:
- `GET /api/comissoes/config` — Retorna configuração de comissões
- `POST /api/comissoes/simular` — Calcula cenários de ganho
- `GET /api/comissoes/meu-ledger` — Retorna ledger do usuário logado
- `GET /api/comissoes/detalhamento/{mes}` — Detalhamento por mês

### Testes realizados:
- 22/22 testes backend passaram
- Todos os fluxos frontend verificados
- Arquivo de testes: `/app/backend/tests/test_tarefa9_simulador_ledger.py`

---

## Próximos Passos (Sugestões)
- ~~**P1**: Botão "Copiar meu link de indicação" nos dashboards de parceiros~~ ✅ IMPLEMENTADO
- ~~**P1**: Kits de Marketing completos com PDFs e textos~~ ✅ TAREFA 15 IMPLEMENTADA
- ~~**P1**: Automação de envio de kits por email~~ ✅ TAREFA 16 IMPLEMENTADA (MOCKED)
- ~~**P2**: TAREFA 19 — Aditivo Digital de Comissões~~ ✅ IMPLEMENTADO
- ~~**P2**: TAREFA 20 — Aditivo Digital Política de Uso de Marca~~ ✅ IMPLEMENTADO
- ~~**P0**: TAREFA 8 — Contratação Imediata + Treinamento~~ ✅ IMPLEMENTADO
- ~~**P1**: TAREFA 9 — Simuladores de Ganhos e Comissionamento~~ ✅ IMPLEMENTADO
- ~~**P1**: TAREFA 10 — Página LGPD & Segurança + Checklist PDF~~ ✅ IMPLEMENTADO
- ~~**P1**: TAREFA 11 — Páginas Metodologia, Evidências + Relatório Exemplo PGR~~ ✅ IMPLEMENTADO
- **P1**: Certificado automático de conclusão de treinamento (PDF)
- **P1**: Gravar vídeos reais de treinamento e substituir placeholders
- **P2**: Integrar gateway de pagamento (Asaas, Stripe)
- **P2**: Lembretes automáticos (email/SMS) para pagamentos pendentes
- **P3**: Dashboard mobile-responsive

---

## TAREFA 10 — LGPD & SEGURANÇA ✅ (Concluído 28/01/2026)

### O que foi implementado:
Página pública `/lgpd-seguranca` com checklist de conformidade LGPD e PDF para download.

**Conteúdo da página:**
1. **Bases LGPD e Finalidade** — Dados coletados, finalidade, retenção (24 meses), direitos do titular
2. **Segurança Técnica** — Controle de acesso, logs de auditoria, tokens, backup, criptografia, senhas
3. **Governança e Operação** — Matriz de acesso por perfil (Empresa-RH, Contabilidade, Representante, Admin)
4. **Procedimento de Incidentes** — Canal de contato, prazo de análise (72h), registro documentado
5. **CTA** — Botões "Ver Demo", "Falar com Especialista", "Baixar Checklist LGPD (PDF)"

### Endpoint:
- `GET /api/public/lgpd-checklist-pdf` — Gera PDF do checklist LGPD (público, sem autenticação)

---

## TAREFA 11 — EVIDÊNCIAS & METODOLOGIA ✅ (Concluído 28/01/2026)

### O que foi implementado:
3 páginas públicas explicando a metodologia e rastreabilidade do sistema.

**Página `/metodologia`:**
1. O que Avaliamos (fatores de risco psicossocial)
2. Como Coletamos (QR Code, WhatsApp, segmentação)
3. Como Consolidamos (por setor, cargo, turno, unidade)
4. Matriz de Risco (Baixo/Médio/Alto com scores)
5. Plano de Ação (recomendações por nível de risco)
6. Evidência para NR-1/PGR (documentação auditável)

**Página `/evidencias`:**
- Logs de Campanha (ciclo de vida completo)
- Versões de Relatório (histórico com hash)
- Aceites e Auditoria (trilha completa)
- Pacote de Evidências (export para PGR)
- Exemplo de trilha de auditoria visual

**Página `/relatorio-exemplo-pgr`:**
- Preview de relatório com dados fictícios
- Empresa Exemplo LTDA, CNPJ 00.000.000/0001-00
- Participação: 150 elegíveis, 127 respostas (84,7%)
- Resultado geral: Risco MÉDIO (58/100)
- Resultado por setor: Administrativo (Baixo), Operacional (Alto), Comercial (Médio)
- Plano de ação sugerido por setor
- Evidências geradas com hash de integridade
- Botão "Baixar Relatório Exemplo (PDF)"

### Endpoints:
- `GET /api/public/relatorio-exemplo-pdf` — Gera PDF do relatório exemplo (público)

### Testes:
- 13/13 testes backend passaram
- Todos os fluxos frontend verificados
- Arquivo: `/app/backend/tests/test_tarefa10_11_public_pages.py`

---

## REFATORAÇÃO DO BACKEND ✅ (Iniciada 28/01/2026)

### Objetivo:
Dividir o monolítico `server.py` (9151 linhas) em módulos separados para melhor manutenibilidade e escalabilidade.

### Estrutura Criada:

```
/app/backend/
├── config.py              # Database, JWT settings
├── dependencies.py        # Auth helpers (get_current_user, hash_password, etc.)
├── models/
│   ├── __init__.py        # Exports all models
│   ├── user.py            # User, UserRegister, UserLogin, TokenResponse
│   ├── empresa.py         # Empresa, Contabilidade, Representante, Avaliacao
│   ├── billing.py         # Subscription, Payment, Commission models
│   ├── crm.py             # CRM lead and task models
│   └── misc.py            # Treinamento, Material, Contract, Notification
├── routers/
│   ├── auth.py            # /auth/* (register, login, me)
│   ├── checkout.py        # /checkout/* (planos, calcular, contratar)
│   ├── commissions.py     # /comissoes/* (config, simular, meu-ledger)
│   ├── dashboard.py       # /dashboard/* (admin, representante, contabilidade)
│   └── public.py          # /public/*, /treinamento/* (PDFs públicos)
└── services/
    ├── __init__.py
    └── notifications.py   # Notification helpers
```

### Código Modular Criado: 1519 linhas
- **Routers**: 969 linhas (5 routers)
- **Models**: 511 linhas (5 arquivos)
- **Services**: 39 linhas

### Routers Prontos para Integração:
| Router | Linhas | Endpoints |
|--------|--------|-----------|
| auth.py | 60 | /auth/register, /auth/login, /auth/me |
| checkout.py | 301 | /checkout/planos, /checkout/calcular, /checkout/contratar |
| public.py | 271 | /public/lgpd-checklist-pdf, /public/relatorio-exemplo-pdf |
| commissions.py | 238 | /comissoes/config, /comissoes/simular, /comissoes/meu-ledger |
| dashboard.py | 99 | /dashboard/admin, /dashboard/representante, /dashboard/contabilidade |

### Próximos Routers a Criar:
- **P1**: NR1 (campanhas, surveys, reports, kiosk)
- **P1**: Admin (metrics, stats avançados)
- **P2**: CRM (leads, tasks, pipeline)
- **P2**: Billing (subscriptions, payments)
- **P2**: Leads, Treinamentos, Materials
- **P3**: Contracts, Ownership, Reports, Asaas, Notifications

### Documentação:
- `/app/backend/routers/README.md` — Guia completo de integração

---

## ✅ TAREFA 12 & 13 — Lead Magnet "Planner NR-1" + Sequência de E-mails (CONCLUÍDO 28/01/2026)

### TAREFA 12: Landing Page e Captura de Leads

**Rota**: `/planner-nr1`

**Componentes implementados:**
- Landing page pública com design dark theme (teal/slate)
- Headline: "Planner de Adequação à NR-1 Psicossocial (2026)"
- 3 benefícios visuais (Cronograma, Checklists, Modelo de Plano de Ação)
- Formulário de captura completo:
  - Nome, Email, WhatsApp (obrigatórios)
  - Perfil: Empresa/Contabilidade/Representante/Outro
  - Empresa, Cidade, UF (opcionais)
  - Checkbox LGPD obrigatório
- Seção FAQ com 4 perguntas frequentes
- Footer com links para LGPD, Metodologia, Contato

**PDF do Planner (6 páginas):**
1. Capa com branding
2. Cronograma até maio/2026 (tabela)
3. Diagnóstico e Preparação (checklists)
4. Aplicação da Campanha (métodos de coleta)
5. Dashboard e Plano de Ação (modelo)
6. Evidências para Auditoria (lista)

**Endpoints criados:**
- `POST /api/leads/planner` — Cria lead no CRM
- `GET /api/public/planner-pdf` — Download do PDF (público)
- `GET /api/leads/planner/list` — Lista leads (admin)

### TAREFA 13: Sequência de E-mails Automática

**Sequência de 5 emails:**
- Email 0 (imediato): "Aqui está seu Planner NR-1 2026"
- Email 1 (+1 dia): "Como aplicar em 7 dias (WhatsApp/QR)"
- Email 2 (+3 dias): "Como fica o Relatório PGR e evidências"
- Email 3 (+5 dias): "LGPD & segurança: o que sua empresa precisa garantir"
- Email 4 (+7 dias): "Convite: diagnóstico rápido com especialista (15 min)"

**Automatização:**
- Scheduler rodando a cada hora (background task)
- Sequência criada automaticamente quando LGPD é aceito
- Cancelamento automático se lead virar "reuniao_marcada" ou "cliente"
- Tabela `email_sequences` com campos: lead_id, step, subject, scheduled_at, sent_at, status

**Endpoints de automação:**
- `GET /api/automation/email-sequences` — Lista sequences (com stats)
- `POST /api/automation/process-email-sequences` — Processa pendentes
- `POST /api/automation/cancel-sequence/{lead_id}` — Cancela para um lead

**Arquivos criados:**
- `/app/backend/routers/leadmagnet.py` — Router completo (~550 linhas)
- `/app/frontend/src/pages/PlannerNR1Page.js` — Landing page (~430 linhas)

**Status do Email:** MOCKED (aguardando SendGrid)


---

## ✅ CANAL DE DENÚNCIAS (WHISTLEBLOWER CHANNEL) - IMPLEMENTADO 03/02/2026

### O que foi implementado:
Sistema completo de Canal de Denúncias para conformidade com NR-1 e boas práticas de governança corporativa.

### Funcionalidades:

**1. Página Pública do Canal (`/canal-denuncias/{tenant_id}`)**
- Landing page com nome da empresa
- Opção de denúncia anônima ou identificada
- Link para acompanhamento de denúncia existente
- Avisos de confidencialidade e LGPD

**2. Formulário de Denúncia**
- Tipo: Anônimo ou Identificado
- Categorias: Assédio moral, Assédio sexual, Discriminação, Conflito grave, Conduta antiética, Segurança/ameaças, Outros
- Campos: Setor, Descrição (min 50 chars), Data do incidente, Urgência, Partes envolvidas (opcional)
- Para identificado: Nome, Email, Telefone, Preferência de contato
- Declaração obrigatória de veracidade
- Geração de protocolo (DL-YYYY-NNNNNN) e senha de 10 caracteres

**3. Página de Acompanhamento (`/canal-denuncias/{tenant_id}/acompanhar`)**
- Consulta por protocolo + senha
- Exibe status atual: Recebida, Em análise, Em apuração, Concluída, Arquivada
- Timeline de mensagens entre denunciante e ouvidoria
- Formulário para envio de complementos/informações adicionais

**4. Dashboard da Ouvidoria (`/dashboard/ouvidoria`)**
- Cards de estatísticas: Total, Recebidas, Em análise, Em apuração, Concluídas
- Filtros por status, urgência e busca por texto
- Lista de denúncias com indicador de complementos não lidos
- Painel de detalhes com informações completas
- Atualização de status com dropdown
- Envio de respostas ao denunciante
- Opção de nota interna (não visível ao denunciante)
- Histórico completo de interações

**5. Segurança e Privacidade**
- Criptografia opcional de dados sensíveis (COMPLAINT_ENCRYPTION_KEY no .env)
- Rate limiting: 3 denúncias por sessão/hora
- Logs de auditoria para cada ação da ouvidoria
- Senha de acompanhamento gerada aleatoriamente

### Endpoints de API:

**Públicos (sem autenticação):**
- `GET /api/complaints/tenant-info/{tenant_id}` - Info da empresa para o formulário
- `POST /api/complaints/create?tenant_id=X` - Criar denúncia
- `POST /api/complaints/track?protocol=X&password=Y` - Consultar status
- `POST /api/complaints/supplement?protocol=X&password=Y` - Enviar complemento

**Ouvidoria (autenticados, role=ouvidoria):**
- `GET /api/ouvidoria/stats` - Estatísticas do tenant
- `GET /api/ouvidoria/complaints` - Listar denúncias (com filtros)
- `GET /api/ouvidoria/complaints/{id}` - Detalhes da denúncia
- `PUT /api/ouvidoria/complaints/{id}/status` - Atualizar status
- `POST /api/ouvidoria/complaints/{id}/message` - Enviar mensagem/resposta

### Arquivos Criados:
- `/app/backend/complaints_module.py` - Módulo com models, enums e funções utilitárias
- `/app/frontend/src/pages/CanalDenunciasPage.jsx` - Página pública completa
- `/app/frontend/src/pages/DashboardOuvidoria.jsx` - Dashboard do ouvidor

### Arquivos Modificados:
- `/app/backend/server.py` - Endpoints de complaints (import do módulo + rotas)
- `/app/frontend/src/App.js` - Rotas do canal e dashboard
- `/app/frontend/src/pages/Login.js` - Tab de Painel Ouvidoria

### Credenciais de Teste:
- **Ouvidoria**: ouvidoria@drline.com.br / ouvidoria123
- **Tenant de teste**: 3430687c-748a-42cc-8d5e-20c5876e5bbc

### Testes Realizados:
- 19/19 testes backend passaram
- Todos os fluxos frontend verificados via screenshots e Playwright
- Arquivo de teste: `/app/backend/tests/test_complaints_module.py`
- Relatório: `/app/test_reports/iteration_17.json`

### Observações:
- Criptografia desabilitada em desenvolvimento (sem COMPLAINT_ENCRYPTION_KEY)
- Para habilitar criptografia em produção, definir `COMPLAINT_ENCRYPTION_KEY` no .env com chave de 32 bytes
- Notificações por email para ouvidoria ainda não implementadas (futuro)


- Emails são logados no console e banco de dados
- Não são enviados realmente até configurar SMTP

**Testado:** ✅ 100% (17/17 testes passaram)

---

## ✅ TAREFA 14 — Mini "Diagnóstico Rápido" NR-1 (CONCLUÍDO 28/01/2026)

### Rota: `/diagnostico-rapido`

### Funcionalidades:
- **10 perguntas objetivas** com 4 opções cada (0-3 pontos)
- **Categorias avaliadas:**
  - Política Interna
  - Evidências Documentadas
  - Canal de Acolhimento
  - Treinamento de Líderes
  - Acompanhamento/Monitoramento
  - Histórico de Ações
  - PGR Atualizado
  - Comunicação Interna
  - Segmentação de Riscos
  - Planejamento NR-1


---

## ✅ MÓDULO EVIDÊNCIAS RH / DILIGÊNCIA NR-1 - P0 IMPLEMENTADO (03/02/2026)

### O que foi implementado:
Sistema completo de Evidências RH para facilitar a rotina de RH/gestores com registros auditáveis.

### 1. Políticas & Comunicados com Aceite
- **Rota:** `/dashboard/empresa/politicas`
- **Funcionalidades:**
  - Criar políticas/comunicados/procedimentos/regulamentos
  - Publicar com geração automática de aceites para colaboradores
  - Relatório de aceites (quem aceitou, quem está pendente)
  - Arquivar políticas
  - Filtros por status e tipo
- **Endpoints:**
  - `POST /api/policies/create`
  - `GET /api/policies/list`
  - `POST /api/policies/{id}/publish`
  - `POST /api/policies/{id}/archive`
  - `GET /api/policies/{id}/ack-report`

### 2. Checklists do Plano de Ação
- **Rota:** `/dashboard/empresa/plano-acao`
- **Funcionalidades:**
  - Criar ações com título, descrição, prioridade, categoria, prazo
  - Atualizar status: Pendente → Em Andamento → Concluída
  - Exigir evidência para conclusão
  - Estatísticas por status, prioridade, categoria
  - Filtros e busca
- **Endpoints:**
  - `POST /api/action-items/create`
  - `GET /api/action-items/list`
  - `PUT /api/action-items/{id}/status`
  - `POST /api/action-items/{id}/evidence`
  - `GET /api/action-items/stats`

### 3. Eventos + Presença Digital (QR/Kiosk/Portal)
- **Rota:** `/dashboard/empresa/eventos`
- **Funcionalidades:**
  - Criar eventos: Treinamento, Workshop, SIPAT, DDS, Reunião, Palestra
  - Gerar QR Code com public_id para check-in
  - Check-in via Portal (email/nome) ou Kiosk (CPF)
  - Lista de presenças com exportação CSV
  - Anexar ata obrigatória para encerrar
- **Endpoints:**
  - `POST /api/events/create`
  - `GET /api/events/list`
  - `GET /api/events/public/{public_id}/info`
  - `POST /api/events/checkin`
  - `POST /api/events/kiosk-checkin`
  - `GET /api/events/{id}/attendance-export`

### 4. Alertas de Pendências
- **Rota:** `/dashboard/empresa/alertas`
- **Funcionalidades:**
  - Tipos de alerta: Ação Atrasada, Política sem Aceite, Evento sem Presença, Evento sem Ata
  - Verificação manual ou automática
  - Resolver/marcar como lido
  - Filtros por tipo e status
- **Endpoints:**
  - `GET /api/alerts/list`
  - `POST /api/alerts/rules/create`
  - `POST /api/alerts/run`
  - `PUT /api/alerts/{id}/resolve`

### Arquivos Criados:
- `/app/backend/evidencias_rh_module.py` - Módulo com models e enums
- `/app/frontend/src/pages/EmpresaPoliticas.jsx`
- `/app/frontend/src/pages/EmpresaPlanoAcao.jsx`
- `/app/frontend/src/pages/EmpresaEventos.jsx`
- `/app/frontend/src/pages/EmpresaAlertas.jsx`
- `/app/frontend/src/pages/DashboardColaborador.jsx` (scaffolding)

### Arquivos Modificados:
- `/app/backend/server.py` - Endpoints de Evidências RH (linhas 12830-14020)
- `/app/frontend/src/App.js` - Rotas das novas páginas
- `/app/frontend/src/pages/DashboardEmpresa.js` - Menu "Evidências RH" no sidebar

### Testes Realizados:
- 28/28 testes backend passaram
- Todas as 4 páginas frontend verificadas via Playwright
- Relatório: `/app/test_reports/iteration_18.json`

### Bugs Corrigidos Durante Teste:
1. **Datetime comparison** - Corrigido comparação de datas com/sem timezone
2. **Route ordering** - Movido /action-items/stats antes de /action-items/{id}



### Sistema de Pontuação (Semáforo):
| Cor | Score | Percentual | Título |
|-----|-------|------------|--------|
| 🟢 Verde | 21-30 | ≥70% | "Sua empresa está bem encaminhada!" |
| 🟡 Amarelo | 12-20 | 40-69% | "Sua empresa precisa de atenção" |
| 🔴 Vermelho | 0-11 | <40% | "Atenção: risco significativo de não conformidade" |

### Resultado inclui:
- Score total (ex: 20/30)
- Percentual (ex: 67%)
- Cor do semáforo
- Breakdown por categoria com barras de progresso
- 5 recomendações personalizadas
- CTA: "Quero orientação do especialista" → /quero-contato

### Integração CRM:
- Lead tipo: `LEAD_DIAGNOSTICO`
- Armazena: score, cor, respostas completas
- Também salvo em `leads_empresa` para CRM unificado

### Email (MOCKED):
- Se email fornecido, envia resultado por email
- Template com resultado + CTA reunião

### Arquivos:
- `/app/backend/routers/diagnostico.py` — Router (~300 linhas)
- `/app/frontend/src/pages/DiagnosticoRapidoPage.js` — Página (~500 linhas)

### Testado: ✅ 100% (19/19 testes passaram)

---

## ✅ AJUSTE GLOBAL — PADRONIZAÇÃO DE COMISSÕES (CONCLUÍDO 28/01/2026)

### REGRAS OFICIAIS PADRONIZADAS:

| Tipo | Comissão | Descrição |
|------|----------|-----------|
| **Contabilidade** | 20% | Comissão recorrente mensal sobre empresas ativas |
| **Representante** | 20% | Comissão recorrente mensal sobre empresas ativas |
| **Bônus Representante** | R$ 400 | Pago 1x na 1ª ativação da 1ª empresa de cada contabilidade |

### Arquivos Atualizados:

**Backend:**
- `/app/backend/server.py` - COMMISSION_CONFIG, generate_commissions_for_payment()
- `/app/backend/routers/commissions.py` - COMMISSION_CONFIG
- `/app/backend/models/empresa.py` - commission_rate = 0.20
- `/app/backend/models/billing.py` - CommissionRule, bonus_primeira_ativacao

**Frontend - Páginas Públicas:**
- `LandingPage.js` - 30% → 20%
- `Parceiros.js` - 30% → 20%
- `SejaRepresentantePage.js` - 10% → 20% + bônus R$400
- `ParaContabilidadesPage.js` - Mantém 20% NR-1 + 10% Telemedicina

**Frontend - Dashboards:**
- `DashboardContabilidade.js` - 30% → 20%
- `DashboardRepresentante.js` - 10% → 20% + info bônus R$400
- `SimuladorGanhos.js` - Reescrito com novas regras

**Frontend - Kits:**
- `KitsContabilidadePage.js` - 30% → 20%
- `KitsRepresentantePage.js` - 10%/30% → 20%

### Lógica de Bônus de Primeira Ativação:

1. Quando empresa é ativada (1º pagamento)
2. Verifica se contabilidade tem representante vinculado
3. Verifica se flag `first_activation_bonus_paid` está False
4. Cria lançamento R$ 400 no commission_ledger
5. Marca `first_activation_bonus_paid = True` na contabilidade
6. Registra evento no billing_events

### Verificação:
```bash
curl /api/comissoes/config
# Retorna: contabilidade 20%, representante 20%, bonus 400
```

---

## ✅ PÁGINA /QUERO-CONTATO MELHORADA (CONCLUÍDO 28/01/2026)

### Rota: `/quero-contato`

### O que foi implementado:

1. **Landing page de contato** com formulário completo:
   - Nome, Email, WhatsApp (obrigatórios)
   - Empresa, Colaboradores, UF, Cidade (opcionais)
   - Principal interesse (dropdown com 7 opções)
   - Melhor horário para contato
   - Mensagem livre

2. **Design consistente** com as outras landing pages:
   - Theme dark (slate/teal)
   - Header com navegação
   - Seção de benefícios (Reunião 15min, Análise gratuita, Sem compromisso)
   - Trust badges (100% Gratuito, 15 minutos, Sem compromisso)
   - "O que vamos conversar" em bullet points
   - Footer com links úteis

3. **Captura de UTM params**:
   - utm_source, utm_campaign, utm_content
   - Rastreamento de origem (planner, diagnóstico, etc.)

4. **Tela de sucesso** após envio:
   - Confirmação visual com check verde
   - Mensagem de prazo (24h úteis)
   - CTAs para Planner e Diagnóstico
   - Link para página inicial

5. **Correções técnicas**:
   - Removido conflito de rotas duplicadas no App.js
   - Modelo EmpresaLead atualizado com novos campos
   - `melhor_horario`, `utm_source`, `utm_campaign`, `utm_content`
   - `empresa` agora é opcional

### Endpoints utilizados:
- `POST /api/leads/empresa` — Cria lead no CRM

### Testado: ✅ 
- Lead salvo no banco com todos os campos
- UTM params rastreados corretamente

---

## ✅ LANDING PAGE SESI/FIEP ESTÁTICA (CONCLUÍDO 28/01/2026)

### Arquivo: `/app/frontend/public/landing-sesi-fiep.html`

### O que foi implementado:

1. **Página HTML estática completamente isolada** da aplicação React
   - Não contém links para a plataforma principal
   - Não contém preços ou tabelas de planos
   - Não contém formulários de contato ou demonstração
   - Não contém comissões ou informações de parceria

2. **Conteúdo informativo mantido**:
   - Hero com título "Portal NR-1 SESI/FIEP"
   - Seção "O Problema" - explicação da NR-1
   - Seção "A Solução" - features do portal
   - Seção "Como Funciona" - 4 etapas
   - Seção "Treinamentos NR-1" - 24 vídeos
   - Seção "Telemedicina" - benefício opcional
   - Seção "Modelo por Cidade" - SESI + Gestor Jovem + Contabilidades
   - Seção "Lei NR-1" - resumo da legislação
   - Footer com informações básicas

3. **Elementos removidos para isolamento**:
   - Botões "Ver Demonstração" e "Falar com Especialista" no Hero
   - Seção de Planos com tabela de preços
   - Formulário de contato para demonstração
   - Botão "Quero incluir Telemedicina"
   - Links de navegação para a plataforma

### Acesso:
- URL: `/landing-sesi-fiep.html` (servido como arquivo estático)

### Testado: ✅ 
- Página carrega corretamente
- Todos os elementos interativos removidos
- Nenhum link para a plataforma principal

---

## 🎯 BACKLOG DE IDEIAS FUTURAS

### 💡 IDEIA: Avatar AI Explicativo nas Páginas (Guardado 28/01/2026)

**Conceito:**
Avatar humano em vídeo (AI) que "caminha" pela barra inferior da página explicando o conteúdo, sempre com CTA para assinar.

**Especificações:**
- **Tipo**: Vídeos com avatares AI (2 pessoas alternando: 1 moça + 2 rapazes)
- **Voz**: ElevenLabs (português brasileiro)
- **Comportamento**: Avatar anda na barra de baixo, comenta elementos da página
- **CTA**: Sempre presente com botão "Assinar Agora"
- **Páginas**: Principais (Home, Landing SESI/FIEP, Planos, Demo, etc.)

**Interface sugerida:**
- Barra fixa no rodapé (z-index alto)
- Vídeo do avatar no canto esquerdo
- Balão de fala com texto ao lado
- Botão CTA destacado
- Controles: pausar, fechar, próximo
- Avatar "anda" da esquerda → direita parando em pontos-chave

**Integrações necessárias:**
- Plataforma de Avatar AI (usuário já tem acesso)
- ElevenLabs para vozes
- Player de vídeo customizado no frontend

**Próximos passos quando for implementar:**
1. Usuário cria vídeos dos avatares na plataforma dele
2. Usuário escreve scripts para cada página
3. Gerar áudios no ElevenLabs
4. Sincronizar vídeo + áudio
5. Implementar player/interface no React
6. Configurar sequência de falas por página

**Status:** 📋 GUARDADO - Aguardando scripts e vídeos do usuário

---

### 💡 IDEIAS VENDÁVEIS E ÚTEIS (Brainstorm 28/01/2026)

**Para explorar em sessão futura - ideias de monetização e valor agregado:**

#### 🏢 Para Empresas (upsell):
1. **Certificado Digital NR-1** - Selo "Empresa Conforme" para site/LinkedIn
2. **Benchmark Setorial** - "Sua empresa vs média do setor" (dados agregados anônimos)
3. **Alerta Preventivo** - Notificação quando risco sobe antes de virar problema
4. **Integração RH** - Conectar com Gupy, Kenoby, sistemas de folha
5. **App Mobile** - Colaborador responde pelo app (push notification)

#### 💼 Para Contabilidades (ferramentas):
1. **White Label** - Plataforma com marca da contabilidade
2. **Relatório Consolidado** - Visão de todos os clientes num dashboard
3. **Proposta Automática** - Gerar PDF de proposta comercial personalizada
4. **Calculadora de Multas** - "Quanto sua empresa pode pagar de multa se não se adequar"

#### 🚀 Novos Produtos:
1. **NR-1 Express** - Versão simplificada para MEI/microempresa (preço baixo, volume alto)
2. **Consultoria AI** - Chatbot que responde dúvidas sobre NR-1
3. **Curso Certificador** - Formar "Especialistas NR-1" (contabilidades/RH)
4. **Marketplace de SST** - Conectar empresas com consultores de segurança do trabalho

#### 📊 Dados como Produto:
1. **Relatório de Mercado** - Vender insights agregados para sindicatos/associações
2. **API para Seguradoras** - Score de risco psicossocial para precificação

#### 🎯 Growth Hacks:
1. **Diagnóstico Gratuito Viral** - Teste rápido compartilhável no LinkedIn
2. **Ranking Público** - "Melhores empresas para trabalhar (saúde mental)"
3. **Parceria com Advogados Trabalhistas** - Indicação mútua

**Status:** 📋 GUARDADO - Explorar em sessão dedicada de brainstorm

---

### 💡 IDEIA: Blog com Avatares + Linha do Tempo (Guardado 28/01/2026)

**Conceito:**
Seção de conteúdo/blog no rodapé com avatares AI apresentando temas sobre problemas e soluções das empresas relacionados à NR-1.

**Especificações:**

1. **Avatares por Página:**
   - Cada página tem um avatar diferente (~30 minutos de conteúdo)
   - Avatar A na página 1 → Avatar B na página 2 → Avatar C na página 3
   - "Passagem de bastão" entre avatares na transição

2. **Linha do Tempo Visual:**
   - Barra de progresso mostrando a jornada do cliente
   - Avatar acompanha o usuário pela timeline
   - Indicadores visuais de onde o cliente está

3. **Conteúdo dos Avatares:**
   - Falar sobre **PROBLEMAS** das empresas (dores, riscos, multas)
   - Apresentar **SOLUÇÕES** (como a plataforma resolve)
   - Formato: mini-vídeos educativos estilo "podcast visual"

4. **Compartilhamento LinkedIn:**
   - Botão para compartilhar o conteúdo/arquivo
   - Preview otimizado para LinkedIn
   - Avatares aparecem juntos na thumbnail

5. **Temas sugeridos para os vídeos:**
   - "O que acontece se você ignorar a NR-1?"
   - "Como o RH pode aplicar a pesquisa em 5 minutos"
   - "Caso real: empresa multada por não ter evidências"
   - "3 erros que o RH comete na gestão de riscos"
   - "Como gerar relatório PDF em 1 clique"

**Interface sugerida:**
```
┌─────────────────────────────────────────────────────┐
│  📺 [VÍDEO AVATAR]  │  Título do Tema              │
│                     │  "O problema das multas NR-1" │
│   👩‍💼 Avatar Ana    │                              │
│                     │  [▶ Assistir] [🔗 LinkedIn]  │
├─────────────────────────────────────────────────────┤
│  ○───────●───────○───────○  Linha do Tempo         │
│  Intro   Problema  Solução  CTA                    │
└─────────────────────────────────────────────────────┘
```

**Status:** 📋 GUARDADO - Aguardando criação dos vídeos e roteiros

---


## ✅ LINKS RBAC NO SIDEBAR (CONCLUÍDO 01/02/2026)

### O que foi implementado:
Adicionados links de navegação para as páginas de RBAC no menu lateral do Dashboard da Empresa.

**Alterações no `/app/frontend/src/pages/DashboardEmpresa.js`:**
1. **Novos imports**: `Users`, `ClipboardList` do lucide-react
2. **Nova seção "Administração"** no sidebar com:
   - Link "Gestão de Usuários" (`/empresa/usuarios`) - ícone Users
   - Link "Logs de Auditoria" (`/empresa/auditoria`) - ícone ClipboardList
3. **Bloqueio condicional**: Links ficam inacessíveis quando empresa está bloqueada

**Test IDs adicionados:**
- `data-testid="sidebar-user-management"`
- `data-testid="sidebar-audit-logs"`

### Rotas existentes utilizadas:
- `/empresa/usuarios` → `UserManagementPage.jsx`
- `/empresa/auditoria` → `AuditLogsPage.jsx`

### Testado: ✅
- Links aparecem corretamente no sidebar
- Navegação funciona após login
- Páginas carregam com conteúdo correto

---

## ✅ MULTI-TENANT ISOLATION (CONCLUÍDO 01/02/2026)

### O que foi implementado:
Sistema de isolamento de dados por empresa (tenant) para garantir que cada empresa só veja seus próprios dados.

**Arquivos modificados:**

1. **`/app/backend/rbac_module.py`** - Novos helpers:
   - `TenantContext`: Classe para gerenciar contexto de tenant
   - `get_tenant_context()`: Cria contexto a partir do usuário
   - `validate_company_access()`: Valida acesso a uma empresa
   - `log_audit_action()`: Helper para registrar ações no audit log

2. **`/app/backend/server.py`** - Nova função + endpoints atualizados:
   - `require_company_access()`: Valida acesso e retorna TenantContext ou 403
   - 20+ endpoints atualizados com validação de tenant

**Endpoints com validação Multi-Tenant:**
- `GET /nr1/company/{company_id}/structure` - Estrutura da empresa
- `POST/PUT/DELETE /nr1/company/{company_id}/departments` - Setores
- `POST/PUT/DELETE /nr1/company/{company_id}/shifts` - Turnos
- `POST/PUT/DELETE /nr1/company/{company_id}/roles` - Cargos
- `POST/DELETE /nr1/company/{company_id}/units` - Unidades
- `GET/POST /nr1/company/{company_id}/campaigns` - Campanhas
- `PUT /nr1/campaigns/{campaign_id}/status` - Status da campanha
- `GET /nr1/campaigns/{campaign_id}` - Detalhes da campanha
- `GET /nr1/campaigns/{campaign_id}/realtime` - Estatísticas em tempo real
- `GET /nr1/campaigns/{campaign_id}/report/pdf` - Relatório PDF
- `GET /nr1/company/{company_id}/evidencias` - Evidências
- `GET /nr1/company/{company_id}/evidencias/{id}/download` - Download de evidências
- `GET /treinamentos/empresa/{empresa_id}/access` - Acesso a treinamentos
- `POST /treinamentos/progress` - Progresso de treinamento
- `GET /treinamentos/progress/{empresa_id}` - Buscar progresso
- `GET /treinamentos/stats/{empresa_id}` - Estatísticas de treinamentos

**Regras de acesso:**
| Role | Acesso |
|------|--------|
| `admin` | Todas as empresas |
| `empresa` | Apenas sua própria empresa (`empresa_id`) |
| `rh_admin`, `company_admin`, `manager`, `auditor_readonly` | Apenas sua empresa |
| `contabilidade`, `representante` | Não têm acesso direto (usam outros endpoints) |

**Audit Logging adicionado em:**
- Criação de campanhas (`CAMPAIGN_CREATED`)
- Alteração de status de campanhas (`CAMPAIGN_STARTED`, `CAMPAIGN_CLOSED`, `CAMPAIGN_UPDATED`)

### Testado: ✅
- Usuário empresa consegue acessar própria empresa
- Usuário empresa recebe HTTP 403 ao tentar acessar outra empresa
- Mensagem de erro em português: "Acesso negado: você não tem permissão para acessar dados desta empresa"

---

## ✅ MÓDULOS IMPLEMENTADOS (01/02/2026)

### 1. Biblioteca de Perguntas + Versionamento
**Arquivo**: `/app/backend/questionnaire_module.py`
**Router**: `/app/backend/routers/questionnaire.py`

**Funcionalidades:**
- 20 perguntas padrão NR-1 com pesos e categorias
- 15 categorias/dimensões (demanda, controle, apoio social, assédio, etc.)
- Questionários customizáveis por tenant
- Clonagem de questionário padrão
- Versionamento imutável para campanhas
- Hash de integridade por versão

**Endpoints:**
- `GET /api/questionnaires/` - Listar questionários
- `GET /api/questionnaires/system/default` - Questionário padrão NR-1
- `POST /api/questionnaires/clone/{id}` - Clonar questionário
- `POST /api/questionnaires/` - Criar custom
- `PUT /api/questionnaires/{id}` - Editar (cria nova versão)
- `POST /api/questionnaires/{id}/publish` - Publicar
- `POST /api/questionnaires/{id}/questions` - Adicionar pergunta
- `GET /api/questionnaires/meta/categories` - Listar categorias

### 2. Plano de Ação + Workflow + Evidências
**Arquivo**: `/app/backend/action_plan_module.py`
**Router**: `/app/backend/routers/action_plans.py`

**Funcionalidades:**
- Status workflow: planned → in_progress → completed → verified
- 5 níveis de prioridade (low, medium, high, critical)
- 8 tipos de ação (treinamento, processo, comunicação, etc.)
- Geração automática de ações por nível de risco
- Upload de evidências (documento, imagem, link, checklist)
- Assinatura digital com hash de integridade
- Notas/diário de bordo por ação
- Resumo do plano de ação por campanha

**Endpoints:**
- `GET /api/action-plans/campaigns/{id}/actions` - Listar ações
- `POST /api/action-plans/campaigns/{id}/actions` - Criar ação
- `POST /api/action-plans/campaigns/{id}/generate-defaults` - Gerar ações automáticas
- `PUT /api/action-plans/actions/{id}` - Editar ação
- `PUT /api/action-plans/actions/{id}/status` - Mudar status
- `POST /api/action-plans/actions/{id}/complete` - Concluir com assinatura
- `POST /api/action-plans/actions/{id}/evidences` - Adicionar evidência
- `POST /api/action-plans/actions/{id}/notes` - Adicionar nota
- `GET /api/action-plans/campaigns/{id}/summary` - Resumo do plano



## 📋 PRÓXIMAS TAREFAS PENDENTES

### P1 - Alta Prioridade:
1. ~~**Completar isolamento Multi-Tenant**: Adicionar filtro `tenant_id` em todas as queries do banco~~ ✅ IMPLEMENTADO
2. ~~**Implementar AuditLog funcional**: Registrar ações em todas as operações críticas~~ ✅ BÁSICO IMPLEMENTADO
3. ~~**Estrutura Organizacional + Regra Microempresa**: Módulo de estrutura com k-anonimato~~ ✅ IMPLEMENTADO
4. ~~**Biblioteca de Perguntas + Versionamento**: Questionários customizáveis~~ ✅ IMPLEMENTADO (01/02/2026)
5. ~~**Plano de Ação + Workflow + Evidências**: Status, evidências, assinatura digital~~ ✅ IMPLEMENTADO (01/02/2026)
6. **Refatorar `server.py`**: Migrar rotas restantes para módulos em `/routers`

### P2 - Média Prioridade:
1. **Sistema de Filas**: Implementar limitação de usuários simultâneos (resolver tela branca)
2. **Redesenhar PDFs dos Kits**: Arte profissional (aguardando assets)
3. **Ativar SendGrid**: Configurar envio real de emails (aguardando credenciais)
4. **Módulo de Cobrança**: Planos, franquias, excedentes, faturas
5. **Treinamentos Completo**: Lista presença, certificados, relatório consolidado

### P3 - Backlog:
- Avatares AI para navegação
- Blog com timeline
- Ideias vendáveis documentadas (16 ideias)
- Certificado automático de treinamento
- Gráfico histórico de comissões

---

## ✅ ESTRUTURA ORGANIZACIONAL + K-ANONIMATO (CONCLUÍDO 01/02/2026)

### O que foi implementado:

**1. Modelos de dados (nr1_module.py):**
- `Team`: Modelo para equipes (opcional)
- `CompanyPrivacySettings`: Configurações de privacidade por empresa
- `PrivacySettingsUpdate`: Schema para atualização
- `CSVImportResult`: Resultado de importação

**2. Endpoints novos (server.py):**
- `GET /nr1/company/{id}/teams` - Listar equipes
- `POST /nr1/company/{id}/teams` - Criar equipe
- `PUT /nr1/company/{id}/teams/{team_id}` - Atualizar equipe
- `DELETE /nr1/company/{id}/teams/{team_id}` - Remover equipe
- `GET /nr1/company/{id}/privacy-settings` - Obter config de privacidade
- `PUT /nr1/company/{id}/privacy-settings` - Atualizar config de privacidade
- `POST /nr1/company/{id}/import/departments` - Importar setores via CSV
- `POST /nr1/company/{id}/import/shifts` - Importar turnos via CSV
- `POST /nr1/company/{id}/import/roles` - Importar cargos via CSV
- `GET /nr1/company/{id}/import/template` - Baixar template CSV

**3. Regras de k-anonimato:**
- `N_MIN` configurável por empresa (padrão: 5)
- Relatórios por setor/turno/cargo só exibidos se respostas >= N_MIN
- Se < N_MIN: exibe apenas contagem e mensagem de privacidade
- Modo microempresa: se total colaboradores <= threshold, sugere modo agregado

**4. Modo Microempresa:**
- Threshold configurável (padrão: 10 colaboradores)
- Toggle para ativar modo "Somente Agregado"
- Quando ativo, oculta detalhamento por setor/turno/cargo

**5. Frontend (EmpresaConfiguracoes.js):**
- Nova aba "Privacidade" com:
  - Campo N_MIN
  - Switch Modo Microempresa
  - Campo Threshold Microempresa
  - Status atual (total colaboradores, classificação)
- Botão "Importar CSV" em cada lista (Setores, Turnos, Cargos)
- Modal de importação com:
  - Instruções do formato
  - Download de template
  - Upload de arquivo

**6. Endpoint realtime atualizado:**
- Usa `privacy_settings.n_min` da empresa
- Aplica modo microempresa quando ativo
- Retorna `privacy_message` quando há restrições
- Oculta `avg_score` e `risk_distribution` quando < N_MIN

### Testado: ✅
- API de privacy-settings funcionando
- Template CSV baixando corretamente
- Interface de Privacidade renderizando
- Validação multi-tenant nos novos endpoints

---


## ✅ FASE 1 - DEMO CONTEXTUAL + TELEMEDICINA + COLABORADORES (01/02/2026)

### 1. Demo Contextual
**Alterações nas páginas B2B:**
- `/nr1` → link para `/demo?focus=nr1`
- `/trilha-evidencias` → link para `/demo?focus=evidencias`
- `/privacidade-lgpd` → link para `/demo?focus=privacidade`
- `/periodicidade` → link para `/demo?focus=ciclos`

**DemoPage atualizado:**
- Lê querystring `focus` usando `useSearchParams`
- Mostra banner contextual com:
  - Título e subtítulo do modo
  - Banner colorido com foco específico
  - Card "O que observar aqui" com 3 bullets
- Pula automaticamente para o step apropriado
- 4 configurações de modo: `nr1`, `evidencias`, `privacidade`, `ciclos`

### 2. Página /telemedicina Reescrita
**Completamente refeita sem NR-1:**
- Hero: "Dr. Line Telemedicina Empresarial 24/7"
- Seção 1: 8 benefícios para o colaborador (24/7, clínico/pediatria, vídeo, receita digital, etc.)
- Seção 2: Timeline "Como funciona na prática" (6 passos)
- Seção 3: Para o RH (cadastro, envio, relatórios)
- Seção 4: Familiares por R$ 29,90/mês
- Seção 5: CTAs finais
- FAQ rápido

### 3. Módulo Colaboradores (Telemedicina)
**Backend (server.py):**
- 15+ novos endpoints:
  - `GET/POST /empresa/{id}/colaboradores` - CRUD
  - `PUT/DELETE /empresa/{id}/colaboradores/{id}`
  - `POST /empresa/{id}/colaboradores/import` - Importação CSV
  - `GET /empresa/{id}/colaboradores/template` - Download template
  - `POST /empresa/{id}/colaboradores/{id}/enviar-telemedicina` - Envio individual
  - `POST /empresa/{id}/colaboradores/enviar-lote` - Envio em lote
  - `GET /empresa/{id}/colaboradores/stats` - Estatísticas
  - Endpoints de familiares (criar, aprovar, reprovar, export)

**Modelo Colaborador:**
```
- id, company_id
- nome_completo, cpf, telefone, cidade, cep, endereco, email, sexo
- telemedicina_status: nao_enviado | pendente | enviado | ativo | erro
- telemedicina_enviado_em, telemedicina_ativado_em
```

**Frontend (ColaboradoresPage.jsx):**
- Cards de estatísticas (Total, Não Enviados, Enviados, Ativos, Erros)
- Tabela com busca e filtro por status
- Seleção múltipla para envio em lote
- Modal de adicionar colaborador (todos os campos)
- Modal de editar
- Modal de importação CSV com template
- Botões de ação: Enviar, Editar, Excluir

**Integração no Dashboard:**
- Link "Colaboradores" no sidebar com ícone de coração rosa
- Seção "Telemedicina" no menu lateral

### Testado: ✅
- Demo contextual funcionando com banners
- Página /telemedicina renderizando corretamente
- Página de Colaboradores carregando sem erros
- Link no sidebar funcionando

### MOCKADO:
- Envio para telemedicina (não há API real integrada)
- Email ao colaborador (apenas registrado no banco)

---

## ✅ FASE 2 - PDF AJUSTES + SEÇÃO "VEJA O PAINEL" (01/02/2026)

### 1. PDF NR-1 - Cabeçalho Detalhado
**Já implementado anteriormente. Testado e verificado:**
- ✅ ID do Relatório (RPT-2026-XXXXXXXX)
- ✅ Hash de Integridade (12 caracteres)
- ✅ Competência (mês/ano da campanha)
- ✅ Data/Hora de Geração (UTC)
- ✅ Versão do Questionário (v1.0)
- ✅ Nota de privacidade (k-anonimato)
- ✅ Footer com ID e Hash em todas as páginas

### 2. PDF LGPD Reformatado
**Completamente reescrito para melhor legibilidade:**
- Formato A4 com margens adequadas
- Cabeçalho com metadados (ID, Hash, Data, Versão)
- 6 seções com headers coloridos:
  1. Dados Coletados e Finalidade
  2. Segurança Técnica e Controles
  3. Governança e Matriz de Acesso (tabela)
  4. K-Anonimato e Privacidade
  5. Procedimento de Incidentes
  6. Geração de Evidências
- Tabela de Matriz de Acesso por perfil
- Footer com ID/Hash e branding Dr. Line
- Nota final sobre conformidade LGPD

**Endpoint:** `GET /api/public/lgpd-checklist-pdf`

### 3. Seção "Veja o painel por dentro"
**Novo componente reutilizável criado:**
- Arquivo: `/app/frontend/src/components/VejaPainelSection.jsx`
- Carousel de screenshots com navegação
- Placeholders para imagens (a serem adicionadas depois)
- Títulos e descrições por slide
- Suporte a cores de tema (blue, teal, purple, amber)
- CTA configurável

**Páginas atualizadas (4 páginas B2B):**

| Página | Cor | Screenshots |
|--------|-----|-------------|
| `/nr1` | Azul | Dashboard de Campanhas, Ranking de Riscos, Plano de Ação |
| `/trilha-evidencias` | Teal | Linha do Tempo, Dossiê PDF, Logs de Auditoria |
| `/privacidade-lgpd` | Roxo | Config N Mínimo, Resultados Agregados, Modo Microempresa |
| `/periodicidade` | Âmbar | Histórico de Campanhas, Comparativo, Próximas Reavaliações |

**Nota:** As imagens são placeholders. Screenshots reais do painel podem ser adicionados posteriormente passando `screenshots` prop com URLs das imagens.

### SVG Screenshots Criados (01/02/2026)
Foram criados 6 SVGs ilustrativos mostrando as funcionalidades do painel:

| Arquivo | Descrição |
|---------|-----------|
| `dashboard-campanhas.svg` | Lista de campanhas com status e respostas |
| `dashboard-resultados.svg` | Score geral, distribuição de risco, ranking por setor |
| `dashboard-privacidade.svg` | Configurações N_MIN e modo microempresa |
| `dashboard-evidencias.svg` | Timeline de ações com datas e responsáveis |
| `dashboard-ciclos.svg` | Histórico Baseline → Pulso → Pós-Ação com evolução |
| `dashboard-plano-acao.svg` | Ações com responsáveis, prazos e status |

**Localização:** `/app/frontend/public/screenshots/`

### Arquivos Modificados:
- `/app/backend/server.py` - PDF LGPD reformatado
- `/app/frontend/src/components/VejaPainelSection.jsx` - Novo componente
- `/app/frontend/src/pages/NR1PaginaB2B.jsx` - +VejaPainelSection
- `/app/frontend/src/pages/TrilhaEvidenciasPage.jsx` - +VejaPainelSection
- `/app/frontend/src/pages/PrivacidadeLGPDPageB2B.jsx` - +VejaPainelSection
- `/app/frontend/src/pages/PeriodicidadePage.jsx` - +VejaPainelSection

### Testado: ✅
- PDF LGPD gera corretamente com novo formato
- Todas as 4 páginas B2B renderizam a seção
- Carousel funciona com navegação
- data-testid="veja-painel-section" presente

---

## ✅ MÓDULO 2: SETOR ALTO RISCO → TELEPSICOLOGIA (2026-01-29)

### Descrição
Protocolo simplificado onde o RH identifica setores com alto risco psicossocial (baseado em campanhas NR-1 fechadas) e gerencia um fluxo de acompanhamento preventivo através de convocações para consultas de telepsicologia.

### Backend APIs Implementadas
- `GET /api/nr1/high-risk-sectors` - Lista setores com alto risco
- `GET /api/company/telepsico-config` - Configuração de telepsicologia
- `PUT /api/company/telepsico-config` - Atualizar configuração
- `POST /api/nr1/preventive-plan/create` - Criar plano preventivo
- `GET /api/nr1/preventive-plan/{id}` - Detalhes do plano
- `GET /api/nr1/preventive-plan/{id}/colaboradores` - Colaboradores do setor
- `POST /api/nr1/preventive-plan/{id}/invite` - Enviar convocações
- `POST /api/nr1/preventive-plan/{id}/checklist/complete` - Completar checklist
- `PUT /api/nr1/convocation/{id}` - Atualizar convocação
- `POST /api/nr1/convocation/{id}/complete` - Marcar como realizada
- `GET /api/telepsico/my-appointments` - Consultas do colaborador

### Frontend Pages
- `EmpresaSetoresRisco.jsx` - Lista setores de alto risco
- `EmpresaPlanoPreventivo.jsx` - Gestão do plano preventivo
- `DashboardColaborador.jsx` - Portal do colaborador

### Fluxo de Status das Convocações
```
pending → sent → wants_scheduling → scheduled → completed
                ↘ declined
```

### Testes: ✅
- Backend: 18/18 testes passaram
- Frontend: 100% funcional
- Relatório: `/app/test_reports/iteration_19.json`

### MOCKADO
- SMS/Email notifications não são enviados (Twilio/SendGrid mockados)

---

## ✅ TUTORIAIS E CONTAS DE TESTE (2026-02-04) - IMPLEMENTADO

### Sistema de Tutoriais
Implementado sistema de tutoriais em todos os 6 dashboards principais da plataforma.

**Componente Tutorial** (`/app/frontend/src/components/Tutorial.jsx`):
- Modal com slides navegáveis (Anterior/Próximo/Concluir)
- Botão play/pause para auto-avançar
- Indicadores de progresso por passos
- Conteúdo específico para cada tipo de dashboard
- Tips e highlights para cada passo

**Dashboards com Tutorial**:
| Dashboard | Tipo | Passos | data-testid |
|-----------|------|--------|-------------|
| Empresa (RH) | empresa | 8 passos | tutorial-btn-empresa |
| Ouvidoria | ouvidoria | 4 passos | tutorial-btn-ouvidoria |
| Admin | admin | 5 passos | tutorial-btn-admin |
| Contabilidade | contabilidade | 6 passos | tutorial-btn-contabilidade |
| Representante | representante | 5 passos | tutorial-btn-representante |
| Colaborador | colaborador | 3 passos | tutorial-btn-colaborador |

### Contas de Teste
Sistema de contas de teste com acesso completo (sem restrições de trial).

**Endpoint**: `POST /api/auth/create-test-accounts`
- Cria contas para todas as roles
- Contas têm `is_trial: false` e `is_test_account: true`
- Senha padrão: `teste123`

**Credenciais de Teste**:
| Painel | Email | Senha | Role |
|--------|-------|-------|------|
| Admin | admin@teste.com | teste123 | admin |
| RH/Empresa | empresa@teste.com | teste123 | empresa |
| Contabilidade | contabilidade@teste.com | teste123 | contabilidade |
| Representante | representante@teste.com | teste123 | representante |
| Ouvidoria | ouvidoria@teste.com | teste123 | ouvidoria |
| Colaborador | colaborador@teste.com | teste123 | colaborador |
| **Demo Guiada** | rh@testeguiado.demo | demo123 | empresa |

**Página de Credenciais** (`/test-credentials`):
- Acesso via botão "🔑 Login Teste" no footer
- Protegida por senha: `Morilio2025`
- Auto-cria contas de teste ao carregar
- Cards com credenciais e funcionalidades
- Botões de copiar email/senha
- Tabela de referência rápida

### Arquivos Modificados
- `/app/frontend/src/components/Tutorial.jsx` (NOVO)
- `/app/frontend/src/pages/TestCredentialsPage.jsx` (ATUALIZADO)
- `/app/frontend/src/pages/DashboardEmpresa.js` (TutorialButton)
- `/app/frontend/src/pages/DashboardOuvidoria.jsx` (TutorialButton)
- `/app/frontend/src/pages/DashboardAdmin.js` (TutorialButton)
- `/app/frontend/src/pages/DashboardContabilidade.js` (TutorialButton)
- `/app/frontend/src/pages/DashboardRepresentante.js` (TutorialButton)
- `/app/frontend/src/pages/DashboardColaborador.jsx` (TutorialButton)
- `/app/backend/server.py` (endpoint create-test-accounts)
- `/app/frontend/src/pages/Login.js` (colaborador redirect fix)

### Testes
- Backend: 12/12 testes passaram
- Frontend: 100% funcional (todos os 6 tutoriais testados)
- Relatório: `/app/test_reports/iteration_20.json`

---

## STATUS ATUAL DA PLATAFORMA (2026-02-04)

### ✅ Completo e Testado
1. Site B2B público (todas as páginas)
2. Canal de Denúncias (Ouvidoria)
3. Módulo 1 P0 - Evidências RH (Políticas, Plano de Ação, Eventos, Alertas)
4. Módulo 2 - Setor Alto Risco → Telepsicologia
5. Relatório Mensal de Telepsicologia
6. **Tutoriais nos Dashboards (NOVO)**
7. **Contas de Teste com Acesso Completo (NOVO)**
8. Modo Demo Guiada (Fases 1-2)

### 🔴 Issue Crítica Pendente
- **Telas em branco intermitentes** - Não investigada nesta sessão

### 📋 Próximas Tarefas (P1)
- Completar Modo Demo Guiada (Denúncia Guiada, reavaliação/pulsos)
- Evidências RH P1 (Atas, Treinamentos)
- Integrar chaves reais (Twilio, SendGrid, Asaas) quando fornecidas
- Validação de senha com regras de complexidade

### 📋 Tarefas Futuras (P2/P3)
- Evidências RH P2 (Assinatura externa, Dossiê de Diligência)
- Refatorar server.py (15k+ linhas)
- Expandir Portal do Colaborador

### Arquivos de Referência
- **CHANGELOG.md** - Histórico de implementações
- **ROADMAP.md** - Tarefas futuras priorizadas
- **ROTEIRO_DEMO_DENUNCIA.md** - Roteiro de demonstração do Canal de Denúncias

### Credenciais de Teste
- **Acesso via footer**: Botão "🔑 Login Teste" → Senha: `Morilio2025`
- Admin: admin@teste.com / teste123
- RH: empresa@teste.com / teste123
- Contabilidade: contabilidade@teste.com / teste123
- Representante: representante@teste.com / teste123
- Ouvidoria: ouvidoria@teste.com / teste123
- Colaborador: colaborador@teste.com / teste123
- **Demo Guiada**: rh@testeguiado.demo / demo123

---

## ✅ HISTÓRICO DE CAMPANHAS E PULSOS (2026-02-04) - IMPLEMENTADO

### Funcionalidade
Sistema completo para visualizar evolução histórica das campanhas NR-1 e criar campanhas de pulso (acompanhamento rápido).

### Backend - Novos Endpoints
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/nr1/company/{id}/campaigns/history` | GET | Histórico com tendências |
| `/api/nr1/company/{id}/campaigns/pulse` | POST | Criar campanha de pulso |
| `/api/nr1/campaigns/{id}/compare/{baseline_id}` | GET | Comparar duas campanhas |
| `/api/nr1/pulse/questions` | GET | Perguntas do pulso (5 questões) |
| `/api/demo/seed-historical-campaigns/{id}` | POST | Gerar dados históricos demo |

### Perguntas de Pulso (5 questões - 2 minutos)
1. Como você avalia seu nível de estresse no trabalho atualmente?
2. Você está conseguindo equilibrar trabalho e vida pessoal?
3. Como está o relacionamento com sua equipe e liderança?
4. Você sente que as melhorias prometidas estão sendo implementadas?
5. De modo geral, como você avalia seu bem-estar no trabalho?

### Frontend - Página Histórico
**URL**: `/dashboard/empresa/historico-campanhas`

**Recursos**:
- Card "Tendência Geral" com variação de score e alto risco
- Lista de campanhas encerradas com badges (Baseline/Pulso)
- Distribuição de risco por campanha (Baixo/Médio/Alto)
- Seleção de campanhas para comparação lado-a-lado
- Botão "Criar Campanha de Pulso"
- Indicadores visuais de melhoria/piora

### Tipos de Campanha
| Tipo | Descrição | Perguntas | Tempo |
|------|-----------|-----------|-------|
| Baseline | Diagnóstico inicial completo | 15 | 5-10 min |
| Pulse | Acompanhamento rápido | 5 | 2 min |
| Post-Action | Reavaliação pós-intervenção | 15 | 5-10 min |

### Arquivos Criados/Modificados
- `/app/frontend/src/pages/EmpresaHistoricoCampanhas.jsx` (NOVO)
- `/app/backend/nr1_module.py` (NR1_PULSE_QUESTIONS, campaign_type)
- `/app/backend/server.py` (endpoints de histórico, pulso, comparação)
- `/app/frontend/src/App.js` (rota /dashboard/empresa/historico-campanhas)
- `/app/frontend/src/pages/DashboardEmpresa.js` (link sidebar "Histórico & Pulsos")

### Dados Demo Disponíveis
Endpoint `POST /api/demo/seed-historical-campaigns/{company_id}` cria:
- 3 campanhas históricas (1 baseline + 2 pulsos)
- ~125 respostas distribuídas
- Evolução positiva simulada (melhoria de ~12% no score)

---

## ✅ DEMO CANAL DE DENÚNCIAS (2026-02-04) - IMPLEMENTADO

### Funcionalidade
Ambiente sandbox para demonstração do módulo de Canal de Denúncias (Ouvidoria), permitindo:
1. Criar denúncias demo (anônimas ou identificadas)
2. Visualizar denúncias no painel da Ouvidoria
3. Tratar denúncias como ouvidor (mudar status, responder, etc.)

### Página Demo `/demo/denuncia`
- **4 cenários prontos** com dados pré-preenchidos:
  - Assédio Moral (Anônima, Alta)
  - Discriminação (Identificada, Média)
  - Fraude/Conduta Antiética (Anônima, Alta)
  - Segurança/Ameaças (Identificada, Alta)
- **Criar do zero**: Denúncia Anônima ou Identificada em branco
- **Sucesso**: Mostra protocolo + senha de acompanhamento
- **Navegação direta** para painel da Ouvidoria

### Backend API
- **Endpoint**: `POST /api/demo/complaints/create`
- **Validações**:
  - Descrição mínima: 50 caracteres
  - Nome/Email obrigatórios para identificadas
- **Marcação**: `is_demo: true` e `tenant_id: 'test-tenant-plataforma'`

### Integração com Ouvidoria
- Denúncias demo aparecem no painel de `ouvidoria@teste.com`
- Funcionalidades completas:
  - Visualizar detalhes
  - Alterar status (Recebida → Em Análise → Em Apuração → Concluída)
  - Enviar mensagens ao denunciante
  - Adicionar notas internas
  - Log de auditoria

### Arquivos Criados/Modificados
- `/app/frontend/src/pages/DemoDenunciaPage.jsx` (NOVO)
- `/app/backend/server.py` (endpoint demo/complaints/create)
- `/app/frontend/src/App.js` (rota /demo/denuncia)
- `/app/frontend/src/pages/DashboardEmpresa.js` (link sidebar para demo)

### Testes
- Backend: 17/17 testes passaram
- Frontend: 12/12 features verificadas
- Relatório: `/app/test_reports/iteration_21.json`

---

## STATUS ATUALIZADO DA PLATAFORMA (2026-02-04)

### ✅ Completo e Testado
1. Site B2B público (todas as páginas)
2. Canal de Denúncias (Ouvidoria)
3. Módulo 1 P0 - Evidências RH (Políticas, Plano de Ação, Eventos, Alertas)
4. Módulo 2 - Setor Alto Risco → Telepsicologia
5. Relatório Mensal de Telepsicologia
6. Tutoriais nos Dashboards
7. Contas de Teste com Acesso Completo
8. Modo Demo Guiada - Campanhas NR-1
9. Demo Canal de Denúncias
10. **Histórico de Campanhas & Pulsos (NOVO)**
11. **Atas e Treinamentos com Assinatura Digital (NOVO)**

### 🔴 Issue Crítica Pendente
- **Telas em branco intermitentes** - Não investigada

### 📋 Próximas Tarefas (P1)
- Integrar chaves reais (Twilio, SendGrid, Asaas)
- Lista de presença digital com QR Code
- Importação de participantes para atas

### MOCKED
- SMS (Twilio) e Email (SendGrid) continuam mockados

---

## ✅ ATAS E TREINAMENTOS COM ASSINATURA DIGITAL (2026-02-04) - IMPLEMENTADO

### Funcionalidade
Sistema completo para gerenciar atas de reuniões, treinamentos, SIPAT, DDS, comitês e auditorias com assinatura digital para compliance.

### Página `/dashboard/empresa/atas`
**Recursos:**
- Cards de estatísticas: Total, Assinadas, Aguardando, Rascunhos
- Filtros por tipo: Reunião, Treinamento, SIPAT, DDS, Comitê SST, Auditoria
- Campo de busca
- Modal de criação completo com campos:
  - Tipo de ata
  - Título, Data, Horário, Local, Duração
  - Objetivos, Pautas Discutidas, Decisões
- Assinatura digital com hash SHA-256
- Download de PDF com assinatura

### Backend - Endpoints
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/evidencias/atas/{tenant_id}` | GET | Listar atas |
| `/api/evidencias/atas` | POST | Criar ata |
| `/api/evidencias/atas/{id}` | PUT | Atualizar ata |
| `/api/evidencias/atas/{id}/finalize` | POST | Finalizar para assinatura |
| `/api/evidencias/atas/{id}/sign` | POST | Assinar digitalmente |
| `/api/evidencias/atas/{id}/pdf` | GET | Gerar PDF |

### Fluxo de Status
```
draft → pending_signature → signed
```

### Assinatura Digital
- Hash SHA-256 com: `ata_id|signed_by|signed_by_id|timestamp`
- Registro automático em collection `evidencias`
- PDF gerado com bloco de assinatura contendo hash

### Arquivos Criados/Modificados
- `/app/frontend/src/pages/EmpresaAtasReuniao.jsx` (NOVO)
- `/app/backend/server.py` (endpoints evidencias/atas)
- `/app/frontend/src/App.js` (rota /dashboard/empresa/atas)
- `/app/frontend/src/pages/DashboardEmpresa.js` (link sidebar)


---

## ✅ MÓDULO DE GESTÃO DE FUNCIONÁRIOS (COM/SEM TELEMEDICINA) - 08/02/2026

### Funcionalidade Implementada
- **Cadastro de Funcionários**: Suporte para funcionários com e sem telemedicina
- **Toggle Com/Sem Telemedicina**: Formulário dinâmico que mostra/oculta campos baseado na seleção
- **Exportação CSV**: Gera arquivo CSV apenas com funcionários COM telemedicina para plataforma médica
- **Importação em Lote**: Upload de CSV com coluna `com_telemedicina` (sim/nao)
- **Campos Organizacionais**: Setor e Turno para todos os funcionários

### Campos do Modelo Colaborador
| Campo | Obrigatório | Telemedicina | Descrição |
|-------|-------------|--------------|-----------|
| nome_completo | ✅ Sempre | - | Nome completo do funcionário |
| cpf | ✅ Sempre | - | CPF (único por empresa) |
| setor | Opcional | - | Setor/Departamento |
| turno | Opcional | - | Turno de trabalho |
| com_telemedicina | ✅ Sempre | - | Flag (true/false) |
| telefone | ✅ Se com_telemedicina | Com | Telefone celular |
| email | ✅ Se com_telemedicina | Com | E-mail para login |
| cidade | ✅ Se com_telemedicina | Com | Cidade |
| cep | ✅ Se com_telemedicina | Com | CEP |
| sexo | ✅ Se com_telemedicina | Com | M ou F |
| endereco | Opcional | Com | Endereço completo |

### Endpoints
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/empresa/{id}/colaboradores` | GET | Lista funcionários |
| `/api/empresa/{id}/colaboradores` | POST | Criar funcionário |
| `/api/empresa/{id}/colaboradores/{id}` | PUT | Atualizar funcionário |
| `/api/empresa/{id}/colaboradores/{id}` | DELETE | Remover (soft delete) |
| `/api/empresa/{id}/colaboradores/stats` | GET | Estatísticas (total, com/sem telemedicina) |
| `/api/empresa/{id}/colaboradores/template` | GET | Baixar template CSV |
| `/api/empresa/{id}/colaboradores/import` | POST | Importar CSV |
| `/api/empresa/{id}/colaboradores/export-telemedicina` | GET | Exportar CSV (apenas com telemedicina) |

### Frontend
- **Página**: `/empresa/colaboradores`
- **Stats Cards**: Total, Com Telemedicina, Sem Telemedicina, Não Enviados, Enviados, Ativos, Erros
- **Filtros**: Busca, Tipo (Com/Sem Telemedicina), Status
- **Toggle**: Switch que altera dinamicamente os campos do formulário
- **Botão Exportar**: Aparece quando há funcionários com telemedicina

### Arquivos Modificados
- `/app/backend/nr1_module.py` - Modelo Colaborador atualizado
- `/app/backend/server.py` - Endpoints de CRUD e exportação
- `/app/frontend/src/pages/ColaboradoresPage.jsx` - UI completa

---

## ✅ LANDING PAGE ATUALIZADA - 08/02/2026

### Alterações
- **Hero Section**: Removido destaque de preço "R$ 29,90"
- **CTA Final**: Texto alterado de "Comece agora com R$ 29,90 por colaborador" para "Pronto para começar?"
- **FAQ**: Removida pergunta sobre valor mínimo de R$ 149,50

### Arquivos Modificados
- `/app/frontend/src/pages/EmpresasPageB2B.jsx`

---

## 🔜 PRÓXIMAS TAREFAS (PENDENTES)

### (P1) Finalize Role-Based Access Control (RBAC)
- [ ] Restringir login por painel (Empresa, Parceiro, Representante, Ouvidoria)
- [ ] Admin da empresa pode criar usuários `admin`, `rh`, `ouvidoria`
- [ ] Dashboards separados por papel
- [ ] Dashboard NR-1 SOCIAL super-admin

### (P2) Refatorar Backend Monolith
- [ ] Dividir `server.py` (>19.000 linhas) em routers modulares
- [ ] Separar: auth.py, employees.py, campaigns.py, v2_features.py

### (P2) Sistema de Senha Segura
- [ ] Integrar Twilio para envio de SMS real
- [ ] Criar página de reset de senha com validação


---

## ✅ RBAC (CONTROLE DE ACESSO POR PAPEL) - 08/02/2026

### Funcionalidade Implementada
- **Validação de Painel no Login**: Backend valida se usuário pode acessar o painel selecionado
- **Gestão de Usuários da Empresa**: Admin pode criar usuários com roles: admin_empresa, rh, ouvidoria
- **Campo allowed_panel**: Cada usuário tem um painel permitido (empresa, parceiro, representante, ouvidoria, admin)
- **Redefinição de Senha**: Admin pode resetar senha e recebe senha temporária

### Endpoints de Gestão de Usuários
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/empresa/{id}/users` | GET | Lista usuários da empresa |
| `/api/empresa/{id}/users` | POST | Cria novo usuário (rh, ouvidoria, admin_empresa) |
| `/api/empresa/{id}/users/{id}` | PUT | Atualiza usuário |
| `/api/empresa/{id}/users/{id}` | DELETE | Remove usuário (soft delete) |
| `/api/empresa/{id}/users/{id}/reset-password` | POST | Reseta senha (retorna temporária) |

### Mapeamento Role → Panel
| Role | Painel Permitido | Acesso |
|------|------------------|--------|
| empresa, rh, admin_empresa | empresa | Dashboard Empresa |
| contabilidade, parceiro | parceiro | Dashboard Contabilidade |
| representante | representante | Dashboard Representante |
| ouvidoria | ouvidoria | Dashboard Ouvidoria |
| admin, superadmin | admin | Dashboard Admin (NR-1 SOCIAL) |

### Validação no Login
- Backend valida `allowed_panel` do usuário contra o painel selecionado
- Se não houver `allowed_panel`, valida pela `role` do usuário
- Retorna erro 403 com mensagem indicando o painel correto

### Frontend
- **Página**: `/empresa/usuarios`
- **Componente**: `GerenciarUsuariosPage.jsx`
- **Stats Cards**: Total, Administradores, RH, Ouvidoria
- **Modal de Criação**: Nome, Email, Senha, Telefone, Função (dropdown)
- **Modal de Reset**: Exibe senha temporária gerada

### Arquivos Modificados
- `/app/backend/server.py` - Endpoints de login e gestão de usuários
- `/app/frontend/src/pages/Login.js` - Envio de panel no login
- `/app/frontend/src/context/AuthContext.js` - Função login com panel
- `/app/frontend/src/pages/GerenciarUsuariosPage.jsx` - Nova página

### Credenciais de Teste
- **empresa@teste.com / teste123** - Admin Empresa (Painel Empresa)
- **ouvidoria@empresa-teste.com / ouv123456** - Ouvidoria (Painel Ouvidoria)
- **admin@teste.com / teste123** - Admin Plataforma (Painel NR-1 SOCIAL)


---

## ✅ FASE 1 - SEGURANÇA COMPLETA - 08/02/2026

### 1. Recuperação de Senha Segura (4 Etapas)

**Fluxo Completo:**
1. **Step 1 - Email**: Usuário digita email cadastrado
   - Se email não existe: erro "Email não encontrado"
   - Se telefone não cadastrado: erro "Celular não cadastrado"
   
2. **Step 2 - Verificação de Telefone**: 
   - Sistema mostra hint (últimos 2 dígitos do telefone)
   - Usuário digita os 4 últimos dígitos
   - Se incorreto: erro "Número de telefone incorreto"
   
3. **Step 3 - Código SMS (MOCKADO)**:
   - Sistema envia código de 4 dígitos por SMS
   - Código aparece em `/var/log/supervisor/backend.out.log` com `[MOCK SMS]`
   - Expira em 10 minutos
   - Máximo 5 tentativas
   
4. **Step 4 - Email Enviado**:
   - Após validar SMS, sistema envia link por email
   - Link aparece em logs com `[MOCK EMAIL]`
   - Expira em 1 hora

**Requisitos de Senha:**
- Mínimo 6 caracteres
- 1 letra maiúscula (A-Z)
- 1 letra minúscula (a-z)
- 1 número (0-9)

### 2. Sistema de Convites por Email

**Funcionalidade:**
- Admin envia convite com nome, email, função
- Usuário recebe link (mockado - aparece em logs)
- Usuário cria própria senha de forma segura
- Auto-login após criação da conta

**Endpoints:**
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/empresa/{id}/users/invite` | POST | Enviar convite |
| `/api/auth/invite/{token}` | GET | Detalhes do convite |
| `/api/auth/accept-invite` | POST | Aceitar e criar conta |

### 3. Páginas Frontend

- `/redefinir-senha` - Fluxo de 4 etapas
- `/aceitar-convite?token=XXX` - Aceitar convite

### Arquivos Modificados
- `/app/backend/server.py` - Endpoints de segurança
- `/app/frontend/src/pages/RedefinirSenhaPage.jsx` - Reescrita completa
- `/app/frontend/src/pages/AceitarConvitePage.jsx` - Nova página
- `/app/frontend/src/pages/GerenciarUsuariosPage.jsx` - Botão de convite

### MOCKED (Para produção integrar):
- ⚠️ **SMS**: Twilio ou similar
- ⚠️ **Email**: SendGrid ou similar



---

## ✅ FASE 2 - APRIMORAMENTOS DE GESTÃO DE COLABORADORES - 08/02/2026

### Funcionalidades Implementadas

#### 1. Dropdown de Setor Pré-Populado (~30 opções)
**Setores Padrão:**
- Administrativo, Almoxarifado, Atendimento ao Cliente, Comercial
- Compras, Contabilidade, Controladoria, Diretoria, Engenharia
- Expedição, Facilities, Financeiro, Fiscal, Garantia da Qualidade
- Gestão de Pessoas (RH), Jurídico, Logística, Manutenção, Marketing
- Operacional, PCP (Planejamento), Pesquisa e Desenvolvimento, Produção
- Projetos, Qualidade, Recebimento, Segurança do Trabalho, Suprimentos
- TI (Tecnologia), Vendas

**Botão (+):** Abre modal "Novo Setor" para adicionar setores customizados

#### 2. Dropdown de Turno
**Turnos Padrão:**
- Comercial (08:00-18:00)
- Manhã (06:00-14:00)
- Tarde (14:00-22:00)
- Noite (22:00-06:00)
- Administrativo (08:00-12:00 / 13:30-18:00)

**Botão (+):** Abre modal "Novo Turno" para adicionar turnos customizados

#### 3. Campos de Horário de Trabalho
- **Entrada**: Input de horário (time picker)
- **Saída**: Input de horário (time picker)
- **Intervalo**: Input de texto (ex: "12:00-13:30")

#### 4. Modal "Sobre Telemedicina"
**Conteúdo:**
- Alert: Telemedicina 24/7 - consultas por vídeo chamada sem agendamento
- **Como funciona?** (4 passos):
  1. Cadastro - dados para receita médica
  2. Ativação - email com usuário/senha
  3. Consulta - clicar em "Plantão"
  4. Receita Digital - QR Code para farmácia
- **Especialidades Disponíveis:**
  - Clínico Geral 24h
  - Pediatra 24h
  - Psicólogo (agendamento)
- **Medicamentos:** Prescrição geral, antibióticos, controlados
- **Alert de Dados:** Explicação sobre uso dos dados para receitas

#### 5. Link Portal do Colaborador
- Alert informativo com link `/portal-colaborador`
- Exibido na página de colaboradores

### Endpoints API

| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/nr1/company/{id}/sectors-list` | GET | Lista setores da empresa |
| `/api/nr1/company/{id}/shifts-list` | GET | Lista turnos da empresa |
| `/api/nr1/company/{id}/departments` | POST | Cria novo setor |
| `/api/nr1/company/{id}/shifts` | POST | Cria novo turno |
| `/api/nr1/company/{id}/init-defaults` | POST | Inicializa setores/turnos padrão |

### Arquivos Modificados
- `/app/frontend/src/pages/ColaboradoresPage.jsx` - Reescrita completa com todas as funcionalidades
- `/app/backend/server.py` - APIs de sectors-list, shifts-list, init-defaults

### Status de Testes
- ✅ Backend: 10/10 testes passaram
- ✅ Frontend: Todos os testes de UI passaram
- ✅ 31 setores disponíveis no dropdown
- ✅ 8 turnos disponíveis no dropdown

---

## 🔜 PRÓXIMAS TAREFAS (P0/P1)

### P0 - Módulo de Plano de Ação
- Criar página para gerenciar lista de "ações" pré-definidas
- Incluir explicações detalhadas para cada ação
- Permitir adicionar novas ações customizadas

### P1 - Módulo de Evidências
- Similar ao módulo de ações
- Base de conhecimento de "evidências" para compliance
- Explicações e exemplos para cada tipo de evidência

### P2 - Verificação de Relatórios
- Testar relatórios por setor
- Validar estatísticas de participação
- Verificar geração de dossiê
- Testar assinaturas digitais

---

## 🗂️ BACKLOG

### Portal do Colaborador
- Página única para colaboradores
- Informações sobre telemedicina
- Canal de denúncias
- Possível suporte a subdomínios (company.nr1.social.br)

### Página de Credenciais de Teste
- Página protegida por senha no rodapé
- Lista todas as credenciais de teste

### Refatoração server.py
- Arquivo atualmente com ~3000+ linhas
- Dividir em routers modulares:
  - auth.py
  - employees.py
  - rbac.py
  - nr1_module.py
  - etc.

---

## ✅ ONBOARDING WIZARD - 08/02/2026

### Funcionalidade Implementada
Sistema de onboarding guiado para novos usuários empresa, orientando o RH pelas etapas de configuração inicial.

### Componentes

#### Card de Onboarding no Dashboard
- **Título**: "Configure sua Empresa"
- **Descrição**: "Complete o setup inicial em poucos passos"
- **Botão**: "Iniciar Setup"
- **Visibilidade**: Oculto após completar o onboarding (persistido no localStorage)

#### Wizard com 6 Passos
1. **Welcome**: Boas-vindas com preview dos 4 passos
2. **Setores**: Configurar setores da empresa (mínimo 5)
3. **Turnos**: Configurar turnos de trabalho (mínimo 3)
4. **Colaboradores**: Cadastrar colaboradores (mínimo 5)
5. **Telemedicina**: Ativar telemedicina para colaboradores
6. **Complete**: Confirmação de conclusão

### Funcionalidades
- **Progresso Geral**: Barra mostrando % de conclusão
- **Progresso por Etapa**: Cada passo mostra progresso individual
- **Auto-avanço**: Wizard abre automaticamente no primeiro passo incompleto
- **Navegação**: Voltar/Próximo + dots clicáveis
- **Persistência**: Conclusão salva no localStorage
- **Dicas**: Informações úteis em cada etapa

### Arquivos Criados/Modificados
- `/app/frontend/src/components/OnboardingWizard.jsx` - Novo componente
- `/app/frontend/src/pages/DashboardEmpresa.js` - Integração do wizard

### Status de Testes
- ✅ Frontend: 13/13 testes passaram
- ✅ Todas as funcionalidades validadas pelo testing agent

---

## ✅ MÓDULO BIBLIOTECA DE AÇÕES - 09/02/2026

### Funcionalidade Implementada
Base de conhecimento de ações pré-definidas para cada nível de risco psicossocial, com suporte a ações customizadas da empresa.

### Componentes

#### Página Biblioteca de Ações (`/dashboard/empresa/biblioteca-acoes`)
- **Header**: Título "Biblioteca de Ações" + botão "Nova Ação"
- **Alert**: Explicação da funcionalidade (Base de Conhecimento)
- **Cards de Estatísticas**: Total de Ações, Risco Baixo, Médio, Alto
- **Filtros**: Campo de busca + Dropdown por nível de risco
- **Tabs**: "Ações do Sistema" | "Ações da Empresa"

#### Ações do Sistema (Read-only)
Organizadas por nível de risco com cards coloridos:
- **Risco Baixo (verde)**: 5 ações preventivas
- **Risco Médio (amarelo)**: 7 ações de intervenção
- **Risco Alto (vermelho)**: 9 ações urgentes

Cada ação mostra: título, responsável, prazo, botão copiar

#### Ações Customizadas (CRUD completo)
Campos do formulário:
- Título da Ação (obrigatório)
- Descrição
- Nível de Risco (dropdown)
- Categoria (Organizacional, Comunicação, Treinamento, etc.)
- Responsável (obrigatório)
- Prazo (obrigatório)
- Evidências Recomendadas
- Dicas de Implementação

#### Modal de Detalhes
- Badge de nível de risco
- Responsável e Prazo
- Evidências Recomendadas
- Dicas de Implementação
- Botões: Copiar, Fechar

### Endpoints API

| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/nr1/action-plans` | GET | Lista ações do sistema por risco |
| `/api/action-library/custom` | GET | Lista ações customizadas da empresa |
| `/api/action-library/custom` | POST | Cria nova ação customizada |
| `/api/action-library/custom/{id}` | PUT | Atualiza ação customizada |
| `/api/action-library/custom/{id}` | DELETE | Remove ação (soft delete) |

### Arquivos Criados/Modificados
- `/app/frontend/src/pages/BibliotecaAcoesPage.jsx` - Nova página
- `/app/backend/server.py` - Novos endpoints CRUD
- `/app/frontend/src/App.js` - Nova rota
- `/app/frontend/src/pages/DashboardEmpresa.js` - Link no sidebar

### Status de Testes
- ✅ Backend: 17/17 testes passaram
- ✅ Frontend: 16/16 testes passaram
- ✅ CRUD completo validado
- ✅ Filtros e busca funcionando

---

## ✅ MÓDULO DE REUNIÕES + ATAS DIGITAIS + ASSINATURA + PULSO - 09/02/2026

### Visão Geral
Módulo completo para gerenciamento de reuniões de compliance NR-1, com atas digitais pré-preenchidas, assinatura digital com audit trail, e campanhas de pulso automáticas.

### Arquitetura Modular (Backend)
```
/app/backend/
├── models/
│   └── meeting_models.py     # Modelos Pydantic
├── routes/
│   ├── meetings.py           # CRUD de reuniões
│   ├── minutes.py            # Atas digitais
│   ├── signatures.py         # Assinaturas digitais
│   └── pulse.py              # Campanhas de pulso + regras
```

### Tipos de Reunião (Enum)
| Tipo | Label | Cor | Descrição |
|------|-------|-----|-----------|
| `action_plan` | Plano de Ação | Vermelho | Obrigatória quando risco alto |
| `kpi_review` | Revisão de Indicadores | Azul | Recorrente (mensal/trimestral) |
| `incident_alert` | Incidente/Alerta | Laranja | Extraordinária |

### Workflow de Reunião
```
DRAFT → (Enviar Convites) → SCHEDULED → (Iniciar) → IN_PROGRESS → (Finalizar) → COMPLETED → (Gerar Ata) → ATA_DRAFT → (Editar) → READY_FOR_SIGNATURE → (Assinar) → ARCHIVED
```

### Funcionalidades Implementadas

#### 1. Reuniões
- CRUD completo (criar, listar, editar, cancelar)
- Filtros por tipo, status, setor, data
- Convocação manual (RH/Gestor)
- Convocação automática (regras de risco) - estrutura pronta
- Snapshot de risco do setor
- Gerenciamento de participantes
- Envio de convites (email mockado)

#### 2. Atas Digitais
- Geração automática a partir da reunião
- Pré-preenchimento: data, setor, participantes, pauta, indicadores de risco
- Campos editáveis: decisões, riscos priorizados, próximos passos, observações
- Vinculação com plano de ação
- Status: DRAFT → READY_FOR_SIGNATURE → IN_SIGNATURE → ARCHIVED

#### 3. Assinatura Digital
- Tokens únicos por participante
- Validação por email (link mockado)
- Audit trail: IP, data/hora, email, user-agent
- Status: PENDING → SIGNED / DECLINED
- Bloqueio de arquivamento sem assinaturas obrigatórias
- Reenvio de solicitação

#### 4. Campanhas de Pulso
- Criação manual e automática
- Agendamento automático após reunião ACTION_PLAN (+15 dias)
- Resultado de risco gera nova reunião se HIGH
- Status: SCHEDULED → SENT → COMPLETED

#### 5. Regras Automáticas (Engine)
- Risco HIGH → Criar reunião ACTION_PLAN em 7 dias
- Reunião ACTION_PLAN concluída → Agendar Pulso +15 dias
- Pulso HIGH → Criar reunião INCIDENT_ALERT
- Configurações por empresa

### Endpoints API

| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/meetings/types` | GET | Lista tipos de reunião |
| `/api/meetings/company/{id}` | GET | Lista reuniões |
| `/api/meetings/company/{id}/stats` | GET | Estatísticas |
| `/api/meetings/company/{id}` | POST | Cria reunião |
| `/api/meetings/company/{id}/{mid}` | GET/PUT/DELETE | CRUD reunião |
| `/api/meetings/.../participants` | POST/DELETE | Participantes |
| `/api/meetings/.../send-invites` | POST | Envia convites |
| `/api/meetings/.../start` | POST | Inicia reunião |
| `/api/meetings/.../complete` | POST | Finaliza reunião |
| `/api/minutes/meeting/{id}/generate` | POST | Gera ata |
| `/api/minutes/company/{id}/{mid}` | GET/PUT | CRUD ata |
| `/api/minutes/.../send-for-signature` | POST | Envia para assinatura |
| `/api/signatures/token/{token}` | GET | Info do token |
| `/api/signatures/token/{token}/sign` | POST | Assina ata |
| `/api/pulse/company/{id}/settings` | GET/PUT | Configurações |
| `/api/pulse/company/{id}/campaigns` | GET/POST | Campanhas de pulso |

### Páginas Frontend
- `/empresa/reunioes` - Lista de reuniões com filtros
- `/empresa/reunioes/{id}` - Detalhes da reunião (3 tabs: Detalhes, Participantes, Ata)

### Status de Testes
- ✅ Backend: 24/24 testes passaram
- ✅ Frontend: 20/20 testes passaram
- ✅ Workflow completo validado
- ✅ Assinaturas com audit trail funcionando

### Mocked (Para Produção)
- ⚠️ **Email**: Notificações printam no log do backend
- ⚠️ **SMS**: Validação de assinatura mockada

---

### ✅ BUG FIX: LOGIN ADMIN - 14/02/2026
**Corrigido bug que fazia a aba mudar ao fazer login como admin**

**Problema:**
- Ao fazer login pela aba "NR-1 SOCIAL" (admin), a UI piscava e mudava para "Painel Empresa"
- O usuário era redirecionado de volta para `/login` em vez de ir para `/dashboard/admin`

**Causa Raiz:**
- O componente `PrivateRoute` em `App.js` não reconhecia a role `super_admin` como válida para acessar rotas admin
- Isso causava redirecionamento para `/login`, resetando o estado `activeTab` para o valor padrão `'empresa'`
- O uso de `setTimeout` com `window.location.href` também contribuía para comportamentos inesperados

**Correções Aplicadas:**
1. **Login.js**: Substituído `setTimeout` + `window.location.href` por `navigate()` direto
2. **Login.js**: Adicionado `disabled={loading}` nos botões das tabs para evitar cliques durante o carregamento
3. **App.js**: `PrivateRoute` agora aceita `admin`, `superadmin` e `super_admin` para rotas admin
4. **App.js**: `PrivateRoute` agora aceita `parceiro` e `contabilidade` para rotas de contabilidade

**Arquivos Modificados:**
- `/app/frontend/src/pages/Login.js`
- `/app/frontend/src/App.js`

**Status:** ✅ TESTADO E FUNCIONANDO - Login admin redireciona corretamente para `/dashboard/admin`

---

## Credenciais de Teste (Demo Real)

| Perfil | Email | Senha | Painel de Login |
|---|---|---|---|
| **Admin** | `admin@nr1.social.br` | `Morilio2025` | **NR-1 SOCIAL** |
| **Empresa** | `empresa@nr1.social.br` | `Morilio2025` | Painel Empresa |
| **Parceiro** | `parceiro@nr1.social.br` | `Morilio2025` | Painel Parceiro |
| **Representante** | `representante@nr1.social.br` | `Morilio2025` | Painel Representante |
| **Ouvidoria** | `ouvidoria@nr1.social.br` | `Morilio2025` | Painel Ouvidoria |
| **Advogado** | `advogado@nr1.social.br` | `Morilio2025` | Painel Advogado |
| **Portal** | `portal@nr1.social.br` | `Morilio2025` | Portal do Colaborador |
| **Empresa Teste** | `admin@clubedelivery.com.br` | `teste123` | Painel Empresa |

---

## Backlog Pendente

### P1 - Próximas Tarefas
- **Integração Asaas**: Aguardando chave de API do usuário para implementar pagamentos

### P2 - Tarefas Futuras
- **Sincronização Zenvia v2**: Automatizar registro de contatos (bloqueado até upgrade do plano Zenvia)
- **Dashboard Advogado Backend Real**: Substituir dados mock por lógica de banco de dados
- **Limpeza server.py**: Remover endpoints de teste temporários
- **Investigar Telas em Branco**: Bug intermitente de baixa prioridade

---

### ✅ FEATURE: BADGES DE NOTIFICAÇÃO NO SIDEBAR ADMIN - 14/02/2026
**Implementados indicadores visuais (badges) no menu lateral do admin**

**Funcionalidades:**
- Badges coloridos no sidebar do Dashboard Admin mostrando contadores pendentes
- Atualização automática a cada 30 segundos
- Animação pulse nos badges mais importantes (Self-Service e CRM)

**Badges Implementados:**
| Menu | Cor | Tipo de Notificação |
|------|-----|---------------------|
| CRM / Pipeline | Azul | Leads novos (últimas 24h) |
| Inadimplência | Vermelho | Empresas inadimplentes |
| Resgates | Âmbar | Resgates pendentes |
| Emails | Roxo | Notificações não lidas |
| Self-Service | Teal | Cadastros pendentes |

**Backend:**
- Novo endpoint: `GET /api/admin/sidebar-badges`
- Arquivo: `/app/backend/routes/admin.py`
- Retorna contadores de todas as notificações pendentes

**Frontend:**
- Arquivo: `/app/frontend/src/pages/DashboardAdmin.js`
- Estado `badges` com atualização periódica via `setInterval`
- Componentes Badge inline com cores temáticas

**Status:** ✅ TESTADO E FUNCIONANDO

---

### ✅ FEATURE: PAINEL DE NOTIFICAÇÕES EXPANDÍVEL - 14/02/2026
**Implementado dropdown de notificações no header do Dashboard Admin**

**Funcionalidades:**
- Botão de sino com badge contador no canto superior direito do header
- Badge vermelho com animação pulse mostrando total de notificações (máx "9+")
- Dropdown com lista detalhada de notificações por categoria
- Clique em cada notificação navega diretamente para a página correspondente
- Fecha automaticamente ao clicar fora
- Estado vazio com mensagem "Tudo em dia!"

**Categorias de Notificações no Dropdown:**
| Categoria | Cor do Ícone | Link de Destino |
|-----------|--------------|-----------------|
| Cadastros Pendentes | Teal | /admin/self-registrations |
| Novos Leads | Azul | /crm |
| Inadimplência | Vermelho | /inadimplencia |
| Resgates Pendentes | Âmbar | /resgates |
| Notificações | Roxo | /admin/emails |

**Componentes:**
- Ref para detectar cliques fora do dropdown
- Estado `showNotifications` para controlar visibilidade
- Ícones ChevronRight para indicar navegação

**Arquivo Modificado:**
- `/app/frontend/src/pages/DashboardAdmin.js`

**Status:** ✅ TESTADO E FUNCIONANDO

---

## ✅ FEATURE: CENTRO DE RESULTADOS E ARQUIVAMENTO NR-1 - 14/02/2026
**Implementação completa do sistema de resultados, assinaturas e arquivamento de campanhas**

### Módulos Implementados:

#### 1. Página de Resultados da Campanha (`/dashboard/empresa/campanhas/:id/resultados`)
- Estatísticas da campanha (respostas, níveis de risco)
- 6 tipos de documentos com status em tempo real:
  - Relatório de Risco Psicossocial
  - Dossiê de Evidências
  - Relatório de Plano de Ação
  - Ata de Reunião
  - Trilha de Evidências
  - Relatório de Recomendações (com telemedicina)
- Botões: Download, Assinar, Enviar para Responsável
- Seção de arquivamento com envio para advogado
- Campo de envio por email para fiscalização
- Card de recomendação de Telemedicina 24h

#### 2. Sistema de Assinatura Digital Simples
- Modal de assinatura com nome, cargo e CPF (opcional)
- Checkbox de declaração de concordância
- Geração de hash de assinatura (SIG-XXXXXXXX-TIMESTAMP)
- Registro na Trilha de Evidências

#### 3. Fluxo de Envio para Responsáveis
- RH cadastra responsáveis pela assinatura
- Envio de documento para responsável específico
- Status de acompanhamento (Pendente/Aguardando/Assinado)
- Botão de cobrança/notificação

#### 4. Página de Acompanhamento de Assinaturas (`/dashboard/empresa/assinaturas`)
- Lista de todas as solicitações de assinatura
- Filtros: Todas, Pendentes, Assinadas
- Busca por responsável ou documento
- Botão de envio de lembrete

#### 5. Página de Armazenamento (`/dashboard/empresa/armazenamento`)
- Organização por ano/mês
- Busca por nome de campanha
- Expansão de arquivos para ver documentos
- Status de completude
- Botões: Baixar Tudo, Enviar

### Backend (API):

**Novo arquivo:** `/app/backend/routes/campaign_results.py`

**Endpoints criados:**
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/campaign-results/{campaign_id}` | Resultados da campanha |
| POST | `/api/campaign-results/{campaign_id}/generate/{doc_type}` | Gerar documento |
| POST | `/api/campaign-results/{campaign_id}/generate-all` | Gerar todos |
| POST | `/api/campaign-results/{campaign_id}/sign/{doc_type}` | Assinar documento |
| POST | `/api/campaign-results/{campaign_id}/send-for-signature` | Enviar para responsável |
| POST | `/api/campaign-results/signature-request/{id}/return` | Devolver assinado |
| GET | `/api/campaign-results/{tenant_id}/signers` | Listar responsáveis |
| POST | `/api/campaign-results/{tenant_id}/signers` | Cadastrar responsável |
| POST | `/api/campaign-results/{campaign_id}/archive` | Arquivar campanha |
| POST | `/api/campaign-results/{campaign_id}/send-email` | Enviar por email |
| GET | `/api/campaign-results/{tenant_id}/signatures/tracking` | Acompanhamento |
| POST | `/api/campaign-results/signatures/{id}/notify` | Enviar lembrete |
| GET | `/api/campaign-results/{tenant_id}/storage` | Página de armazenamento |
| GET | `/api/campaign-results/{tenant_id}/telemedicine-benefits` | Custo-benefício telemedicina |

### Frontend (Páginas):

**Novos arquivos:**
- `/app/frontend/src/pages/CampaignResultsPage.jsx`
- `/app/frontend/src/pages/StoragePage.jsx`
- `/app/frontend/src/pages/SignaturesTrackingPage.jsx`

### Collections MongoDB criadas:
- `campaign_documents` - Documentos gerados
- `campaign_signatures` - Solicitações de assinatura
- `campaign_archives` - Arquivos de campanhas
- `responsible_signers` - Responsáveis cadastrados
- `lawyer_inbox` - Documentos enviados ao advogado
- `campaign_email_sends` - Registro de envios por email

### Status: ✅ IMPLEMENTADO E TESTADO
