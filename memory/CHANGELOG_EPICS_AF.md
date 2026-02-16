# CHANGELOG - Sprint de Correções EPICs A-F
## Data: 16/02/2026

---

## EPIC A — AUTENTICAÇÃO / SESSÃO ✅

### Alterações:
1. **AuthContext.js** - Já implementado anteriormente:
   - Logout completo limpa localStorage, sessionStorage e headers
   - Verificação periódica do token a cada 1 minuto
   - isTokenExpired() verifica expiração antes de qualquer request
   - Token expirado redireciona para login

### Endpoints Verificados:
- `POST /api/auth/login` - Login com panel
- `GET /api/auth/me` - Retorna usuário atual
- `POST /api/auth/logout` (client-side)

### AC-A: ✅ Após logout + reload, volta para login. Token expirado redireciona login.

---

## EPIC B — UX de ERRO ✅

### Arquivos Criados/Modificados:
1. `/app/frontend/src/components/ErrorBoundary.jsx` - **MODIFICADO**
   - Adicionado ID do erro (formato: `ERR-timestamp-random`)
   - Adicionado timestamp para auditoria
   - Botão "Tentar Novamente" (reexecuta)
   - Botão "Voltar" com navegação context-aware:
     - /admin/* → /dashboard/admin
     - /empresa/* → /dashboard/empresa
     - /parceiro/* → /dashboard/parceiro
     - default → /

2. `/app/frontend/src/utils/apiErrorHandler.js` - **CRIADO**
   - `extractErrorMessages(error)` - Extrai mensagens por tipo de erro
   - `showApiError(error, options)` - Mostra erro de forma padronizada
   - `validateCPF(cpf)` - Validação de CPF com dígitos verificadores
   - `formatCPF(cpf)` - Formatação de CPF

### Categorias de Erro:
- **(A) Validação (422)**: Lista de campos com mensagem específica
- **(B) Negócio (400/409)**: "CPF já cadastrado", etc.
- **(C) Sistema (500+)**: Tela de erro com Retry/Voltar

### AC-B: ✅ Nunca fica preso em tela de erro. Sempre existe caminho "Voltar".

---

## EPIC C — GESTÃO DE FUNCIONÁRIOS (COLABORADORES) ✅

### Arquivos Modificados:
1. `/app/frontend/src/pages/ColaboradoresPage.jsx`:
   - Importação de `validateCPF` e `showApiError`
   - Estados `formErrors` e `submitting` adicionados
   - `validateForm()` reescrita com validação campo a campo
   - `handleAdd()` com tratamento de erros padronizado
   - `resetForm()` limpa erros do formulário
   - `STATUS_CONFIG` atualizado com tooltips explicativos:
     - `nao_enviado`: Aguardando envio para telemedicina/NR-1
     - `pendente`: Em processamento/validação
     - `enviado`: Enviado com sucesso para integração externa
     - `ativo`: Cadastro completo e ativo
     - `erro_envio`: Falha no envio (colaborador permanece válido)

2. `/app/backend/routes/empresa_colaboradores.py`:
   - Validação de CPF no endpoint `POST /empresa/{id}/colaboradores`:
     - Verifica formato (11 dígitos)
     - Valida dígitos verificadores
     - Verifica duplicidade na empresa
   - Retorna 400 com mensagem específica em caso de erro

### Endpoints:
- `POST /api/empresa/{id}/colaboradores` - Criar colaborador com validação de CPF
- `GET /api/empresa/{id}/colaboradores` - Listar colaboradores
- `GET /api/empresa/{id}/colaboradores/stats` - Estatísticas

### AC-C: ✅ Cadastro funciona. Erro de campo mostra mensagem no formulário.

---

## EPIC D — TELEMEDICINA ✅

### Arquivos Modificados:
1. `/app/backend/routes/empresa_colaboradores.py` - Adicionados endpoints:
   - `GET /empresa/{id}/telemedicina/config` - Config da empresa
   - `GET /empresa/{id}/telemedicina/csv` - Gera CSV para telemedicina
   - `POST /empresa/{id}/telemedicina/marcar-enviados` - Marca como enviados
   - `GET /empresa/{id}/telemedicina/logs` - Logs de telemedicina

2. `/app/backend/routes/admin.py` - Adicionados endpoints:
   - `GET /admin/telemedicina/config` - Config global
   - `PUT /admin/telemedicina/config` - Atualiza config (upload_url)
   - `GET /admin/telemedicina/empresas` - Lista empresas com telemedicina
   - `GET /admin/telemedicina/csv/{empresa_id}` - Download CSV
   - `POST /admin/telemedicina/enviar/{empresa_id}` - Enviar para URL
   - `GET /admin/telemedicina/logs` - Logs de envio

### Regras Implementadas:
- `Company.has_telemedicina = false` → Botão desabilitado
- `Company.has_telemedicina = true` → Gera CSV com colaboradores elegíveis
- `TelemedicineUploadURL` configurável via Admin

### Collections Criadas:
- `telemedicina_logs` - Logs de geração/envio de CSV

### AC-D: ✅ Empresa sem telemedicina → travado. Com telemedicina → gera CSV.

---

## EPIC E — ADMIN DADOS REAIS ✅

### Já implementado anteriormente (EPICs 0-17). Verificações adicionais:
- Todas verificações de role agora aceitam `super_admin`:
  - `/app/backend/routes/admin.py` - `check_admin()` atualizado
  - `/app/backend/routes/reports.py` - `check_admin()` atualizado
  - `/app/backend/routes/ownership.py` - Verificações atualizadas
  - `/app/backend/routes/rate_limiting.py` - Verificações atualizadas

### AC-E: ✅ Tudo real, sem mock/ilustrativo.

---

## EPIC F — NAVEGAÇÃO ✅

### Arquivos Modificados:
1. `/app/frontend/src/pages/AdminEmails.js`:
   - Verificação de role atualizada para aceitar `super_admin`

### Verificações:
- `/admin/emails` acessível com role `admin` ou `super_admin`
- Nenhum "Spinning up Servers" encontrado no código

### AC-F: ✅ Sem loop infinito e sem travar.

---

## RESUMO DE MIGRAÇÕES/TABELAS/COLUNAS

### Collections MongoDB Criadas:
- `telemedicina_logs` - Logs de envio para telemedicina
- `system_config` - Configurações do sistema (TelemedicineUploadURL)

### Campos Adicionados:
- `colaboradores.telemedicina_enviado` (boolean)
- `colaboradores.telemedicina_enviado_em` (datetime)
- `empresas.has_telemedicina` (boolean)

---

## CHECKLIST DE TESTES EXECUTADOS

### Backend (26/26 testes passaram):
- [x] Login admin/empresa com credenciais corretas
- [x] Login com credenciais inválidas rejeitado
- [x] /auth/me retorna usuário válido
- [x] Validação de CPF - formato 11 dígitos
- [x] Validação de CPF - dígitos verificadores
- [x] Validação de CPF - dígitos iguais rejeitados
- [x] CPF duplicado retorna erro 400
- [x] /api/empresa/{id}/colaboradores - listar
- [x] /api/empresa/{id}/colaboradores/stats
- [x] /api/admin/telemedicina/config
- [x] /api/admin/telemedicina/empresas
- [x] /api/admin/telemedicina/logs
- [x] /api/admin/metrics (super_admin)
- [x] /api/admin/sidebar-badges (super_admin)
- [x] /api/admin/health (super_admin)
- [x] /api/admin/self-registrations (super_admin)

### Frontend:
- [x] Login/Logout funcional
- [x] Página de Colaboradores carrega
- [x] Admin Dashboard acessível para super_admin
- [x] ErrorBoundary exibe ID e timestamp
- [x] Botão "Voltar" navega corretamente

---

## ITENS QUE DEPENDEM DO CLIENTE

1. **TelemedicineUploadURL** - Link fixo para envio do CSV de telemedicina
   - Como configurar: Admin > Telemedicina > Configurações > Upload URL
   - Enquanto não configurado, botão "Enviar para Telemedicina" fica desabilitado

2. **Links de conteúdo externo** (YouTube, etc.)
   - Se necessário, fornecer links reais para substituir placeholders

---

## CREDENCIAIS DE TESTE

| Perfil | Email | Senha | Painel |
|--------|-------|-------|--------|
| Admin | admin@nr1.social.br | Morilio2025 | NR-1 SOCIAL |
| Empresa | empresa@nr1.social.br | Morilio2025 | Painel Empresa |
| Advogado | advogado@nr1.social.br | Morilio2025 | Painel Advogado |
| Parceiro | parceiro@nr2.social.br | Morilio2025 | Painel Empresa Parceira |
| Representante | representante@test.com | 123456 | Painel Representante |
