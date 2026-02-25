# NR-1 SOCIAL - PRD Atualizado (25/02/2026)

## Status do Hardening Release

### P0 - Bugs Críticos Corrigidos ✅

| Issue | Descrição | Solução | Status |
|-------|-----------|---------|--------|
| Inconsistência de Stats | Cards em /empresa/colaboradores mostravam dados diferentes da tabela | Stats calculados localmente via `calculateStatsFromColaboradores()` | ✅ VERIFIED |
| Contadores Divergentes | Contagens por setor/turno/cargo em /empresa/configuracoes eram estáticas | Contagens dinâmicas via `getDynamicCount()` usando lista de colaboradores | ✅ VERIFIED |
| Links 404 em Avaliação NR-1 | Botões "Plano de Ação" e "Histórico" geravam 404 | Rotas existem e funcionam | ✅ VERIFIED |
| Página de Reuniões | Possível erro ao carregar | Endpoint funciona, página OK | ✅ VERIFIED |
| Privacy Settings API | Endpoint retornava 404 | Implementado `GET/PUT /api/nr1/company/{id}/privacy-settings` | ✅ IMPLEMENTED |

### P1 - Tarefas em Progresso

| Issue | Descrição | Solução | Status |
|-------|-----------|---------|--------|
| Layout Dashboard Principal | Verificar desalinhamento | Dashboard verificado, layout OK | ✅ OK |
| Textos Explicativos | Adicionar em páginas confusas | Páginas já têm descrições claras | ✅ OK |

### Arquivos Modificados nesta Sessão

| Arquivo | Alteração |
|---------|-----------|
| `/app/frontend/src/pages/ColaboradoresPage.jsx` | `calculateStatsFromColaboradores()` para calcular stats localmente |
| `/app/frontend/src/pages/EmpresaConfiguracoes.js` | `getDynamicCount()` + `fetchColaboradores()` para contagens dinâmicas |
| `/app/backend/routes/nr1_structure.py` | Endpoint `/company/{id}/privacy-settings` GET/PUT |

---

## Funcionalidades Verificadas OK

### ETAPA 1 - Configurações e Colaboradores ✅
- Endpoint setores corrigido (`/nr1`)
- Rota `/company/{id}/structure` adicionada
- Cadastro de colaborador com mapeamento correto de campos
- Dropdown de cargo no formulário

### ETAPA 2 - Convite, Senha e CSV ✅
- Gerar convite: `POST /empresa/{id}/colaboradores/{id}/gerar-convite`
- Senha provisória com hash bcrypt
- Flag `must_change_password` para troca obrigatória
- Copiar convite e Exportar CSV funcionando

### Segurança ✅
- JWT secret rotacionado
- CORS restrito
- Rate limiting implementado
- Script de seeding idempotente

### Páginas do Painel Empresa ✅
- `/empresa/colaboradores` - Funcionando com stats consistentes
- `/empresa/configuracoes` - Funcionando com contadores dinâmicos
- `/empresa/nr1/avaliacao` - Funcionando
- `/dashboard/empresa/plano-acao` - Funcionando
- `/dashboard/empresa/historico-campanhas` - Funcionando
- `/empresa/reunioes` - Funcionando
- `/dashboard/empresa` - Layout OK

---

## Credenciais de Teste

| Perfil | Email | Painel |
|--------|-------|--------|
| Admin | hendersonbazotti@gmail.com | NR-1 SOCIAL |
| Empresa | hendersonbazotti+nr1@gmail.com | Painel Empresa |

Senhas em `/app/backend/.env`

---

## P1 - Tarefas Pendentes

| Tarefa | Descrição | Prioridade |
|--------|-----------|------------|
| WhatsApp/Email Activation | Corrigir lógica dos botões de ativação | P1 |
| Fluxo "Gerar Avaliação" | Unificar e corrigir seleção de setores | P1 |
| Páginas Pós-Campanha | Construir fluxo de Riscos, Relatórios, Assinaturas | P1 |

---

## Backlog Futuro

- Módulo de Gestão de Documentos & Assinatura Eletrônica
- EPIC D - UI Admin Telemedicina
- Integração Asaas (aguardando credenciais)
- Popular "Biblioteca de Ações"

---

## Testes Realizados

- **iteration_50.json**: 100% de sucesso nos testes frontend
- Screenshots verificados: Dashboard, Colaboradores, Configurações, Avaliação NR-1, Plano de Ação, Histórico, Reuniões

---

## Última Atualização

**Data:** 25/02/2026
**Agente:** E1 - Emergent Labs
