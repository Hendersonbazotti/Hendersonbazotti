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

### Feature: Persistência de Planos de Ação no MongoDB (25/02/2026)

| Funcionalidade | Arquivo | Status |
|----------------|---------|--------|
| Salvar planos gerados automaticamente | `backend/routes/biblioteca_acoes.py` | ✅ |
| Carregar planos existentes do banco | `frontend/src/pages/EmpresaPlanoAcao.jsx` | ✅ |
| CRUD completo de planos de ação | `backend/routes/biblioteca_acoes.py` | ✅ |
| Estatísticas por plano | `backend/routes/biblioteca_acoes.py` | ✅ |

### Feature: Assinatura Digital via Link WhatsApp (25/02/2026)

| Funcionalidade | Arquivo | Status |
|----------------|---------|--------|
| Criar solicitação de assinatura | `POST /api/assinaturas/solicitar` | ✅ |
| Página pública de assinatura mobile | `/assinar/{token}` | ✅ |
| Canvas de desenho de assinatura | `AssinaturaPublicaPage.jsx` | ✅ |
| Submeter assinatura com base64 | `POST /api/assinaturas/assinar/{token}` | ✅ |
| Botão "Coletar Assinaturas via WhatsApp" | `EmpresaPlanoAcao.jsx` | ✅ |
| Integração com WhatsApp (link direto) | `EmpresaPlanoAcao.jsx` | ✅ |

---

## Checklist de Aceitação

| # | Teste | Status |
|---|-------|--------|
| 1 | Backend: 17/17 testes passaram | ✅ PASS |
| 2 | Frontend: Todos os fluxos testados | ✅ PASS |
| 3 | Página pública de assinatura funciona em mobile | ✅ PASS |
| 4 | Canvas de desenho e limpar funcionam | ✅ PASS |
| 5 | Validação de aceite dos termos | ✅ PASS |
| 6 | Planos são salvos no MongoDB | ✅ PASS |

---

## Backlog

### P1 - Próximas Tarefas
- [ ] Envio automático de SMS/WhatsApp (requer integração Zenvia/Twilio)
- [ ] Dashboard de acompanhamento de assinaturas pendentes

### P2 - Futuro
- [ ] UI Admin Telemedicina (EPIC D)
- [ ] Integração Asaas (aguardando credenciais)
- [ ] Onboarding Portal do Funcionário (troca de senha obrigatória)

---

## Arquitetura de Assinatura Digital

```
1. RH acessa Plano de Ação
2. Clica em "Coletar Assinaturas via WhatsApp"
3. Sistema gera links únicos para cada funcionário
4. RH envia links via WhatsApp (manual ou automático)
5. Funcionário abre link no celular
6. Funcionário desenha assinatura no canvas
7. Confirma nome e aceita termos
8. Assinatura é salva como imagem + metadados (IP, data, user-agent)
```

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
**Status:** HARDENING RELEASE + ASSINATURA DIGITAL COMPLETA
**Testes:** 100% passando (Backend + Frontend)
