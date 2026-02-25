# NR-1 SOCIAL - PRD Atualizado (25/02/2026)

## Status do Hardening Release

### P0 - Bugs Críticos Corrigidos ✅

| Issue | Descrição | Solução | Status |
|-------|-----------|---------|--------|
| Inconsistência de Stats | Cards em /empresa/colaboradores mostravam dados diferentes da tabela | Stats calculados localmente via `calculateStatsFromColaboradores()` | ✅ VERIFIED |
| Contadores Divergentes | Contagens por setor/turno/cargo em /empresa/configuracoes eram estáticas | Contagens dinâmicas via `getDynamicCount()` usando lista de colaboradores | ✅ VERIFIED |
| Links 404 em Avaliação NR-1 | Botões "Plano de Ação" e "Histórico" geravam 404 | Rotas `/dashboard/empresa/plano-acao` e `/dashboard/empresa/historico-campanhas` existem e funcionam | ✅ VERIFIED |
| Página de Reuniões | Possível erro ao carregar | Endpoint `/api/meetings/types` funciona, página carrega sem erros | ✅ VERIFIED |

### Arquivos Modificados

| Arquivo | Alteração |
|---------|-----------|
| `/app/frontend/src/pages/ColaboradoresPage.jsx` | Implementado `calculateStatsFromColaboradores()` para calcular stats localmente |
| `/app/frontend/src/pages/EmpresaConfiguracoes.js` | Implementado `getDynamicCount()` para contagens dinâmicas por setor/turno/cargo |

---

## Funcionalidades Anteriores (OK)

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
| Textos Explicativos | Adicionar em páginas confusas (Políticas, Plano de Ação, Biblioteca) | P1 |
| Layout Dashboard | Corrigir alinhamento do dashboard principal | P1 |
| Privacy Settings API | Implementar `GET/PUT /api/nr1/company/{id}/privacy-settings` | P2 (Opcional) |

---

## Backlog Futuro

- Módulo de Gestão de Documentos & Assinatura Eletrônica
- EPIC D - UI Admin Telemedicina
- Integração Asaas (aguardando credenciais)
- Popular "Biblioteca de Ações"

---

## Última Atualização

**Data:** 25/02/2026
**Agente:** E1 - Emergent Labs
**Resultado dos Testes:** 100% dos testes frontend passaram (iteration_50.json)
