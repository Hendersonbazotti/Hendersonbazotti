# NR-1 SOCIAL - Product Requirements Document

## Visão Geral
Sistema de gestão de saúde mental e segurança no trabalho baseado na NR-1.

## Stack Tecnológica
- **Frontend**: React 18 + TailwindCSS + Shadcn/UI
- **Backend**: FastAPI (Python 3.11)
- **Database**: MongoDB
- **Auth**: JWT com rate limiting

---

## CHANGELOG - Hardening Release (24/02/2026)

### P0 - Correções Críticas Implementadas

#### 1. ✅ Endpoint de Setores Corrigido
- **Problema**: `/api/nr1/company/{id}/departments` retornava 404
- **Causa**: Prefixo do router era `/nr1-structure` mas frontend chamava `/nr1`
- **Arquivo**: `/app/backend/routes/nr1_structure.py` (linha 12)
- **Correção**: Alterado prefixo para `/nr1`

#### 2. ✅ Botão "Ativar Assinatura" no Financeiro
- **Problema**: Botão não fazia nada e texto era confuso
- **Correção**: Substituído por "Falar com Especialista (WhatsApp)" e "Solicitar Ativação por Email"
- **Arquivo**: `/app/frontend/src/pages/EmpresaFinanceiro.js` (linhas 240-270)

#### 3. ✅ Guia Rápido de Configuração
- **Adicionado**: Card com checklist de 6 passos no Dashboard Empresa
  1. Configurar empresa
  2. Criar setores
  3. Cadastrar colaboradores
  4. Iniciar campanha NR-1
  5. Ver resultados por setor
  6. Gerar plano de ação
- **Arquivo**: `/app/frontend/src/pages/DashboardEmpresa.js` (linhas 412-500)

#### 4. ✅ Validação Email/CNPJ Duplicados
- **Status**: Já existia no backend (`/app/backend/routes/auth.py`)
- **Mensagens**: "Email já cadastrado", "CNPJ já cadastrado"

### P1 - Melhorias de Clareza

#### 5. ✅ Título da Página Treinamento Gestores
- **Adicionado**: Subtítulo explicativo
- **Arquivo**: `/app/frontend/src/pages/TreinamentoGestoresPage.jsx`

### Validações de Segurança Anteriores (Mantidas)

| Item | Status |
|------|--------|
| JWT_SECRET rotacionado (86 chars) | ✅ |
| CORS restritivo | ✅ |
| Rate Limiting no Login (5/min IP, 10/10min email) | ✅ |
| Contas antigas desativadas | ✅ |
| .gitignore protege .env | ✅ |
| Healthcheck `/api/health` | ✅ |

---

## Credenciais de Teste

| Perfil | Email | Painel |
|--------|-------|--------|
| Admin | hendersonbazotti@gmail.com | NR-1 SOCIAL |
| Empresa | hendersonbazotti+nr1@gmail.com | Painel Empresa |
| Parceiro | parceiro@nr1.social.br | Painel Empresa Parceira |

---

## Itens Pendentes (Backlog)

### P1 - Importante
- [ ] Modal cadastro colaborador - verificar wizard de passos (não encontrado bug específico)
- [ ] Tooltips explicativos em páginas principais
- [ ] Clarificar "link por setor" em campanhas (necessita definição do produto)

### P2 - Melhorias
- [ ] Backup automático MongoDB
- [ ] Logs estruturados (JSON)
- [ ] Compressão de respostas (gzip)
- [ ] Refresh token

### P3 - Integrações Bloqueadas
- [ ] Asaas (aguardando credenciais)
- [ ] Zenvia SMS (aguardando configuração)

---

## Arquitetura de Arquivos Alterados

```
/app/backend/
├── routes/
│   ├── nr1_structure.py     # Prefixo corrigido /nr1
│   └── empresas_parceiras.py # OK
├── utils/
│   └── rate_limiter.py      # Rate limiting in-memory

/app/frontend/src/
├── pages/
│   ├── DashboardEmpresa.js       # Guia Rápido adicionado
│   ├── EmpresaFinanceiro.js      # Botão assinatura corrigido
│   └── TreinamentoGestoresPage.jsx # Título melhorado
└── context/
    └── AuthContext.js            # Sessão estável (anterior)
```

---

## Próximos Passos Recomendados

1. **Usuário**: Testar fluxo completo de cadastro de empresa + setores + colaboradores
2. **Usuário**: Validar se "link por setor" é necessário ou pode ser removido
3. **Dev**: Implementar tooltips nas páginas principais
4. **Dev**: Adicionar backup automático do MongoDB
