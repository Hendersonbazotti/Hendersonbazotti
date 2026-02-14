# PRD - NR-1 SOCIAL - Plataforma de Conformidade NR-1 Psicossocial

## Visão Geral
Plataforma SaaS de **Conformidade NR-1 Psicossocial** para empresas de todos os portes. Marca: **NR-1 SOCIAL**.

## Última Atualização: 14/02/2026

---

## ✅ FUNCIONALIDADES IMPLEMENTADAS E TESTADAS (Sessão 14/02/2026)

### ✅ GERENCIAMENTO DE SUB-USUÁRIOS HR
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

**Testado:** ✅ Backend 100% + Frontend verificado

---

### ✅ APROVAÇÃO ADMIN CONEXÃO ADVOGADO-EMPRESA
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

**Testado:** ✅ Backend 100%

---

### ✅ LINK DE INDICAÇÃO DO ADVOGADO
**Sistema de indicação para notificar admin via CRM**

**Funcionalidades:**
- Advogado tem link de indicação único (ex: /indicacao/ADA525156867)
- Quando empresa cadastra via link, admin recebe notificação
- Contador de empresas indicadas atualizado automaticamente
- Tab "Indicação" no dashboard do advogado

**Backend:**
- `GET /api/advogado/link-indicacao` - Retorna código e URL
- `GET /api/origem-info?advogado_ref={codigo}` - Valida código
- `POST /api/empresas/cadastro-publico` - Aceita advogado_ref

**Testado:** ✅ Backend verificado

---

## 🔴 BLOQUEADO - Aguardando Ação do Usuário

### Integração Asaas (P1)
- Status: BLOQUEADO
- Motivo: Aguardando chave de API Partner do usuário
- Próximo passo: Usuário fornecer credenciais Asaas

### Seção "Jurisprudência" (P2) - BLOQUEADO ATÉ SEGUNDA ORDEM
- Anexar documentos jurídicos aos casos no Painel do Advogado
- Status: Aguardando liberação do usuário

### Botão "Enviar ao Fiscal" (P2) - BLOQUEADO ATÉ SEGUNDA ORDEM
- Email do pacote de documentos para autoridade fiscal
- Status: Aguardando liberação do usuário

### Sincronização Zenvia (P3)
- Status: BLOQUEADO
- Motivo: Aguardando upgrade do plano Zenvia pelo usuário

---

## ⚠️ PROBLEMAS CONHECIDOS

### Telas em Branco Intermitentes
- Prioridade: P2
- Status: Não iniciado
- Descrição: Partes da aplicação às vezes renderizam tela em branco
- Checklist de debug:
  1. Investigar ciclo de vida dos componentes React
  2. Verificar race conditions no fetch de dados
  3. Analisar logs do console para erros não tratados

---

## 📋 ARQUITETURA ATUAL

```
/app/
├── backend/
│   ├── modules/
│   │   └── email_templates.py
│   ├── routes/
│   │   ├── admin.py (aprovações advogado)
│   │   ├── auth.py (login sub-usuários)
│   │   ├── campaign_results.py (CRUD sub-usuários)
│   │   └── advogado.py (link indicação)
│   └── server.py
├── frontend/
│   └── src/
│       ├── App.js
│       ├── pages/
│       │   ├── ViewerUsersPage.jsx (sub-usuários)
│       │   ├── LawyerApprovalPage.jsx (aprovações admin)
│       │   └── DashboardAdvogado.jsx (link indicação)
│       └── services/
│           └── api.js
└── memory/
    └── PRD.md
```

---

## 🔐 CREDENCIAIS DE TESTE

| Perfil | Email | Senha | Painel |
|--------|-------|-------|--------|
| **Admin** | admin@nr1.social.br | Morilio2025 | NR-1 SOCIAL |
| **Empresa** | empresa@nr1.social.br | Morilio2025 | Painel Empresa |
| **Advogado** | advogado@nr1.social.br | Morilio2025 | Painel Advogado |
| **Sub-usuário** | (criado dinamicamente) | (senha temporária) | Painel Empresa |

---

## 📊 COLLECTIONS MONGODB

- **viewer_users**: Sub-usuários de visualização
- **viewer_users_auth**: Credenciais dos sub-usuários
- **lawyer_company_links**: Conexões advogado-empresa (status: pending/approved/denied)
- **notifications**: Notificações do sistema (inclui indicações)
- **advogados**: Dados dos advogados com código de indicação

---

## ✅ HISTÓRICO DE SESSÕES

### Sessão 14/02/2026 (Atual)
- Verificação das 3 funcionalidades implementadas
- Testes de backend: 100% passando
- Testes de frontend: Páginas verificadas e funcionando
- Status: COMPLETO

### Sessões Anteriores
- Ver histórico completo no arquivo original
