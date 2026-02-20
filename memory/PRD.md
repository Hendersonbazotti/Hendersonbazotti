# NR-1 SOCIAL - Product Requirements Document

## Visão Geral
Plataforma completa de gestão de conformidade NR-1 e telemedicina para empresas, parceiros e colaboradores.

## Status do Projeto: Em Desenvolvimento

---

## Arquitetura Técnica

### Stack
- **Frontend**: React 18 + Vite + TailwindCSS + Shadcn/UI
- **Backend**: FastAPI (Python) + MongoDB
- **Autenticação**: JWT com múltiplos papéis (admin, empresa, parceiro, representante, etc.)

### Estrutura de Pastas
```
/app/
├── backend/
│   ├── routes/          # Endpoints da API
│   ├── models/          # Modelos de dados
│   └── server.py        # Servidor principal
├── frontend/
│   ├── src/
│   │   ├── components/  # Componentes reutilizáveis
│   │   │   └── AdminSidebar.jsx  # Sidebar compartilhado
│   │   ├── pages/       # Páginas da aplicação
│   │   └── context/     # Contextos React
│   └── .env
└── memory/
    └── PRD.md
```

---

## Funcionalidades Implementadas

### ✅ Sistema de Autenticação
- Login multi-painel (Admin, Empresa, Parceiro, Representante, etc.)
- JWT com refresh token
- Validação de unicidade (Email, CNPJ, CPF)

### ✅ Painel Administrativo (Admin)
- Dashboard com métricas
- Gestão de Empresas Clientes
- CRM / Pipeline de Vendas
- Gestão de Parceiros e Representantes
- Controle de Inadimplência
- Sistema de Notificações
- Configurações do Sistema

### ✅ Sidebar Admin Unificado (CORRIGIDO - 20/02/2026)
- **Problema**: Sidebar estava colapsando/desaparecendo em várias páginas
- **Solução**: Aplicado componente `AdminSidebar.jsx` compartilhado em TODAS as páginas admin
- **Páginas corrigidas**:
  - AdminSelfRegistrations.jsx
  - AdminNotificacoesPage.jsx
  - AdminTreinamentos.js
  - AdminEmails.js
  - DashboardInadimplencia.js
  - DashboardResgates.js
  - CRMPage.js
  - OwnershipAdmin.js
  - MaterialsAdmin.js
  - AutomationPage.js
  - DashboardConfiguracoes.js
  - LawyerApprovalPage.jsx

### ✅ Painel Empresa Parceira
- Dashboard com métricas
- Gestão de Indicações
- Modais com tema escuro corrigido

### ✅ Cadastro Self-Service
- Registro de empresas direto pelo site
- Validação de dados únicos
- Checkbox de termos corrigido

---

## Tarefas Pendentes

### 🔴 P1 - Alta Prioridade
1. **Verificar navegação "Empresas Clientes"**
   - Testar todos os links do sidebar do dashboard empresa
   - Corrigir rotas incorretas

2. **Portal do Colaborador**
   - Investigar modal que "não acontece nada" ao finalizar cadastro

### 🟠 P2 - Média Prioridade
1. **Assinatura Digital para Reuniões e Atas**
   - Propor solução técnica
   - Avaliar bibliotecas de terceiros

2. **Políticas e Comunicados**
   - Criar conteúdo que aparece no portal do colaborador
   - Gerar link compartilhável

### ⚪ P3 - Backlog
1. **Módulo de Documentos + Assinatura Eletrônica** (adiado pelo usuário)
2. **Integração Asaas** (aguardando credenciais)
3. **Popular Biblioteca de Ações** (aguardando conteúdo)
4. **EPIC D - Telemedicina Admin UI** (bloqueado)

---

## Credenciais de Teste

| Perfil | Email | Senha | Painel |
|--------|-------|-------|--------|
| Admin | admin@nr1.social.br | Morilio2025 | NR-1 SOCIAL |
| Parceiro | parceiro@nr1.social.br | Morilio2025 | Empresas Parceiras |

---

## Integrações

- **Google Workspace (SMTP)**: ✅ Operacional
- **Zenvia (SMS)**: ⏳ Planejado
- **Asaas (Pagamentos)**: ⏳ Aguardando credenciais
- **ReportLab**: ✅ PDF generation
- **Lucide-React**: ✅ Ícones

---

## Changelog Recente

### 20/02/2026
- ✅ Corrigido sidebar admin - aplicado componente compartilhado em 12 páginas
- ✅ Sidebar agora é consistente e fixo em todas as páginas administrativas

### Sessão Anterior
- ✅ Corrigido login de parceiros aprovados
- ✅ Corrigido UI dark mode nos modais do parceiro
- ✅ Implementada validação de unicidade (Email/CNPJ/CPF)
- ✅ Corrigido cadastro self-service (checkbox e erro JS)
- ✅ Iniciada reorganização do dashboard "Empresas Clientes"
