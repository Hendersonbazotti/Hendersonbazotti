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
│   │   ├── components/
│   │   │   ├── AdminSidebar.jsx    # Sidebar compartilhado ADMIN
│   │   │   └── EmpresaSidebar.jsx  # Sidebar compartilhado EMPRESA
│   │   └── pages/
└── memory/
    └── PRD.md
```

---

## Funcionalidades Implementadas

### ✅ Sistema de Autenticação
- Login multi-painel (Admin, Empresa, Parceiro, Representante, etc.)
- JWT com refresh token
- Validação de unicidade (Email, CNPJ, CPF)

### ✅ Sidebar Admin Unificado (CORRIGIDO - 20/02/2026)
- Aplicado componente `AdminSidebar.jsx` compartilhado em TODAS as 12 páginas admin
- Sidebar fixo e consistente em toda navegação

### ✅ Sidebar Empresa Criado (20/02/2026)
- Novo componente `EmpresaSidebar.jsx` com mesmo estilo visual do admin
- Ícones na cor teal-400 (verde água)
- Separadores de categoria com texto teal-400
- Estrutura organizada:
  - Principal: Dashboard
  - Configurações: Configurar Empresa, Gestão de Funcionários
  - Treinamentos: Gestores, Colaboradores, Ver Planos
  - Avaliação NR-1: Módulo NR-1, Biblioteca de Ações
  - Telemedicina: Colaboradores, Aprovações Portal
  - Evidências RH: Políticas, Plano de Ação, Reuniões, Biblioteca
  - Financeiro

### ✅ Correção de Cálculos (20/02/2026)
- Corrigido exibição de "Leads por Segmento" para mostrar também os Arquivados
- Agora: 7 Aprovados + 2 Pendentes + 1 Arquivados = 10 Total (matemática correta)

### ✅ Remoção de Páginas (20/02/2026)
- Removida rota `/empresa/nr1/campanhas`
- Links atualizados para apontar para `/empresa/nr1/avaliacao`

---

## Credenciais de Teste

| Perfil | Email | Senha | Painel |
|--------|-------|-------|--------|
| Admin | admin@nr1.social.br | Morilio2025 | NR-1 SOCIAL |
| Parceiro | parceiro@nr1.social.br | Morilio2025 | Empresas Parceiras |

---

## Tarefas Pendentes

### 🔴 P0 - Crítico
1. **Testar dashboard empresa** - Criar/usar credenciais de empresa para validar novo sidebar
2. **Modal Portal do Colaborador** - Não acontece nada ao clicar no final do cadastro

### 🟠 P1 - Alta Prioridade
1. **Verificar todas as navegações** - Testar cada link do sidebar empresa
2. **Corrigir fluxo de configuração** - Configurar Empresa → Setup → Setores/Turnos/Cargos

### ⚪ P2 - Backlog
- Assinatura digital para Reuniões e Atas
- Políticas e Comunicados com link compartilhável
- Módulo de Documentos (adiado)
- Integração Asaas (aguardando credenciais)
- Popular Biblioteca de Ações

---

## Changelog

### 20/02/2026 - Sessão 2
- ✅ Criado componente `EmpresaSidebar.jsx` no estilo do admin
- ✅ Integrado EmpresaSidebar no DashboardEmpresa.js
- ✅ Corrigido cálculo de Leads por Segmento (adicionado Arquivados)
- ✅ Removida rota `/empresa/nr1/campanhas`
- ✅ Atualizados links de campanhas → avaliacao

### 20/02/2026 - Sessão 1
- ✅ Corrigido sidebar admin em 12 páginas
- ✅ Corrigido login de parceiros aprovados
- ✅ Implementada validação de unicidade
