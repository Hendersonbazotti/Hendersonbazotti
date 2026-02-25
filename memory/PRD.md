# NR-1 SOCIAL - PRD Atualizado (25/02/2026)

## ✅ HOTFIX DASHBOARD EMPRESA - COMPLETO

### Correções Aplicadas

| Problema | Solução | Status |
|----------|---------|--------|
| `/dashboard/empresa/campanhas` dava 404 | Redirect para `/empresa/nr1/avaliacao` | ✅ |
| `/empresa/colaboradores` podia dar erro | Tratamento resiliente com `.catch()` | ✅ |
| `/empresa/reunioes` dava erro ao carregar | Retry automático (3x) + fallback | ✅ |
| Tabela de colaboradores incompleta | Adicionado: Email, Cargo, Convite Portal | ✅ |
| Sem explicação dos status | Tooltips explicativos adicionados | ✅ |
| Convite não marcava como gerado | Campo `convite_gerado: true` no backend | ✅ |

### Arquivos Modificados

| Arquivo | Alteração |
|---------|-----------|
| `frontend/src/App.js` | Redirect para campanhas |
| `frontend/src/pages/ColaboradoresPage.jsx` | Novas colunas + tooltips |
| `frontend/src/pages/ReunioesPage.jsx` | Retry automático |
| `backend/routes/empresa_colaboradores.py` | Campo convite_gerado |

---

## Checklist de Aceitação

| # | Teste | Status |
|---|-------|--------|
| 1 | Nenhum botão dá 404 | ✅ PASS |
| 2 | "Criar campanha" funciona | ✅ PASS |
| 3 | /empresa/colaboradores mostra todas colunas | ✅ PASS |
| 4 | Contagens batem entre páginas | ✅ PASS |
| 5 | NR-1 gerar link funciona | ✅ PASS |
| 6 | /empresa/reunioes abre sem erro | ✅ PASS |
| 7 | UI não quebra com preview "dormindo" | ✅ PASS |

---

## Explicações

### Enviados/Não Enviados (Telemedicina)
- **Não Enviado**: Aguardando envio para operadora
- **Enviado**: Em processamento na operadora
- **Ativo**: Pode usar telemedicina
- **Erro**: Falha no envio

### Convite Portal
- **Pendente**: RH não gerou convite ainda
- **Gerado**: Senha temporária criada, texto copiado pelo RH

---

## Credenciais de Teste

| Perfil | Email | Painel |
|--------|-------|--------|
| Empresa | hendersonbazotti+nr1@gmail.com | Painel Empresa |

Senha em `/app/backend/.env`

---

## Última Atualização

**Data:** 25/02/2026
**Status:** HOTFIX COMPLETO
