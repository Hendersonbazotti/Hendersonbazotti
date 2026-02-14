# PRD - NR-1 SOCIAL - Plataforma de Conformidade NR-1 Psicossocial

## Visão Geral
Plataforma SaaS de **Conformidade NR-1 Psicossocial** para empresas de todos os portes. Marca: **NR-1 SOCIAL**.

## Última Atualização: 14/02/2026

---

## ✅ NOVAS FUNCIONALIDADES IMPLEMENTADAS (Sessão 14/02/2026)

### ✅ EMPRESAS PARCEIRAS - MÓDULO COMPLETO
**Sistema de cadastro, aprovação e listagem de empresas parceiras**

**Funcionalidades:**
- Página pública de listagem de empresas parceiras aprovadas (`/empresas-parceiras`)
- Cadastro público de novas empresas parceiras (`/cadastro-parceiro`)
- Organização por Estado (ordem alfabética) > Cidade (ordem alfabética)
- Expansão de estado ao clicar para ver cidades e empresas
- Campo "Descrição dos Serviços" no formulário de cadastro
- Fluxo de aprovação pelo admin
- Painel admin para gerenciar aprovações (`/admin/empresas-parceiras`)
- Botão "EMPRESAS PARCEIRAS" no rodapé (estilo Emergent)
- Link no sidebar do Dashboard Empresa

**Backend:**
- `GET /api/empresas-parceiras/public/list` - Lista pública de parceiros aprovados
- `POST /api/empresas-parceiras/public/cadastro` - Cadastro público
- `GET /api/empresas-parceiras/admin/list` - Lista admin (todos os status)
- `GET /api/empresas-parceiras/admin/pendentes` - Contagem de pendentes
- `PUT /api/empresas-parceiras/admin/{id}/aprovar` - Aprovar/rejeitar
- `PUT /api/empresas-parceiras/admin/{id}/toggle-ativo` - Ativar/desativar

**Frontend:**
- Página pública: `/empresas-parceiras` 
- Cadastro: `/cadastro-parceiro` (3 etapas)
- Admin: `/admin/empresas-parceiras`
- Botão no footer (PublicFooter.jsx)
- Link no sidebar (DashboardEmpresa.js e DashboardAdmin.js)

**Arquivos criados:**
- `/app/backend/routes/empresas_parceiras.py`
- `/app/frontend/src/pages/EmpresasParceirasPage.jsx`
- `/app/frontend/src/pages/CadastroParceiroPage.jsx`
- `/app/frontend/src/pages/AdminEmpresasParceirasPage.jsx`

**Arquivos modificados:**
- `/app/frontend/src/components/PublicFooter.jsx` - Botão EMPRESAS PARCEIRAS
- `/app/frontend/src/pages/DashboardEmpresa.js` - Link no sidebar
- `/app/frontend/src/pages/DashboardAdmin.js` - Link no sidebar
- `/app/frontend/src/App.js` - Rotas adicionadas
- `/app/backend/server.py` - Router registrado

**Collection MongoDB:**
- `empresas_parceiras` - Dados dos parceiros
  - `{ id, nome_empresa, cnpj, email, telefone, site, cidade, estado, descricao_servicos, responsavel_nome, responsavel_email, responsavel_telefone, senha_hash, status, ativo, created_at, approved_at }`

**Testado:** ✅ Backend 100% + Frontend verificado

---

### ✅ FUNCIONALIDADES ANTERIORES (Sessão anterior)

#### ✅ GERENCIAMENTO DE SUB-USUÁRIOS HR
- HR admin pode criar até 4 sub-usuários com acesso de visualização
- Página: `/dashboard/empresa/sub-usuarios`

#### ✅ APROVAÇÃO ADMIN CONEXÃO ADVOGADO-EMPRESA
- Fluxo de aprovação para conexões entre advogados e empresas
- Página: `/admin/lawyer-approvals`

#### ✅ LINK DE INDICAÇÃO DO ADVOGADO
- Advogado tem link de indicação único
- Endpoint: `/api/advogado/link-indicacao`

---

## 🔴 BLOQUEADO - Aguardando Ação do Usuário

- **Integração Asaas** - Aguardando chave de API Partner
- **Seção "Jurisprudência"** - Bloqueado até segunda ordem
- **Botão "Enviar ao Fiscal"** - Bloqueado até segunda ordem
- **Sincronização Zenvia** - Aguardando upgrade do plano

---

## 📋 ARQUITETURA ATUAL

```
/app/
├── backend/
│   ├── routes/
│   │   ├── empresas_parceiras.py (NOVO)
│   │   ├── admin.py
│   │   ├── auth.py
│   │   └── campaign_results.py
│   └── server.py
├── frontend/
│   └── src/
│       ├── App.js
│       ├── components/
│       │   └── PublicFooter.jsx (MODIFICADO)
│       └── pages/
│           ├── EmpresasParceirasPage.jsx (NOVO)
│           ├── CadastroParceiroPage.jsx (NOVO)
│           ├── AdminEmpresasParceirasPage.jsx (NOVO)
│           ├── DashboardEmpresa.js (MODIFICADO)
│           └── DashboardAdmin.js (MODIFICADO)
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

---

## ✅ HISTÓRICO DE SESSÕES

### Sessão 14/02/2026 (Atual)
- Implementado módulo completo de Empresas Parceiras
- Backend: 6 endpoints funcionais
- Frontend: 3 páginas novas + modificações em 4 arquivos
- Botão no footer estilo Emergent
- Dados de teste: 2 parceiros aprovados (SP e RJ)
