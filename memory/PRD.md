# NR-1 SOCIAL - PRD Atualizado (25/02/2026)

## ✅ HARDENING RELEASE - CONSOLIDADO

### Correções P0 (Zero 404)

| Problema | Solução | Status |
|----------|---------|--------|
| `/dashboard/empresa/campanhas` dava 404 | Redirect para `/empresa/nr1/avaliacao` | ✅ |
| `/empresa/colaboradores` podia dar erro | Tratamento resiliente com `.catch()` | ✅ |
| `/empresa/reunioes` dava erro ao carregar | Retry automático (3x) + fallback | ✅ |
| `/dashboard/empresa/assinaturas` dava 404 | Corrigido endpoint `/api/campaign-results/tenant/{id}/signatures/tracking` | ✅ |
| Modal de onboarding persistente | Desabilitado conforme solicitação do usuário | ✅ |

### Feature: Upload de Evidências para Plano de Ação (25/02/2026)

| Funcionalidade | Arquivo | Status |
|----------------|---------|--------|
| Endpoint upload evidência com arquivo | `backend/routes/biblioteca_acoes.py` | ✅ |
| Endpoint marcar ação concluída | `backend/routes/biblioteca_acoes.py` | ✅ |
| UI para anexar PDF/imagem | `frontend/src/pages/EmpresaPlanoAcao.jsx` | ✅ |
| Visualização de arquivos anexados | `frontend/src/pages/EmpresaPlanoAcao.jsx` | ✅ |
| Botão "Marcar como Concluída" | `frontend/src/pages/EmpresaPlanoAcao.jsx` | ✅ |

### Arquivos Modificados Nesta Sessão

| Arquivo | Alteração |
|---------|-----------|
| `frontend/src/pages/SignaturesTrackingPage.jsx` | Corrigido endpoint da API |
| `frontend/src/pages/EmpresaPlanoAcao.jsx` | Upload de evidências + status |
| `frontend/src/pages/DashboardEmpresa.js` | Modal de onboarding removido |
| `backend/routes/biblioteca_acoes.py` | CRUD de planos de ação + upload |
| `backend/server.py` | Dependências do router biblioteca_acoes |

---

## Checklist de Aceitação

| # | Teste | Status |
|---|-------|--------|
| 1 | Nenhum botão dá 404 | ✅ PASS |
| 2 | Página de assinaturas carrega | ✅ PASS |
| 3 | Upload de evidência funciona | ✅ PASS |
| 4 | Modal onboarding não aparece | ✅ PASS |
| 5 | Dashboard carrega corretamente | ✅ PASS |
| 6 | Plano de ação funciona | ✅ PASS |

---

## Backlog

### P1 - Próximas Tarefas
- [ ] Módulo completo de assinatura digital
- [ ] Carregar planos de ação do banco de dados (atualmente gera localmente)

### P2 - Futuro
- [ ] UI Admin de Telemedicina (EPIC D)
- [ ] Integração Asaas (aguardando credenciais)
- [ ] Onboarding Portal do Funcionário (troca de senha obrigatória)

---

## Credenciais de Teste

| Perfil | Email | Painel |
|--------|-------|--------|
| Empresa | hendersonbazotti+nr1@gmail.com | Painel Empresa |
| Admin | hendersonbazotti@gmail.com | NR-1 SOCIAL |

Senha em `/app/backend/.env`

---

## Última Atualização

**Data:** 25/02/2026
**Status:** HARDENING RELEASE + UPLOAD EVIDÊNCIAS COMPLETO
