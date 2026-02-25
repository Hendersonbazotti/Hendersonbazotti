# NR-1 SOCIAL - PRD Atualizado (25/02/2026)

## Status do Hardening Release

### P0 - Bugs Críticos Corrigidos ✅

| Issue | Descrição | Status |
|-------|-----------|--------|
| Inconsistência de Stats | Cards em /empresa/colaboradores mostravam dados diferentes da tabela | ✅ VERIFIED |
| Contadores Divergentes | Contagens por setor/turno/cargo em /empresa/configuracoes eram estáticas | ✅ VERIFIED |
| Links 404 em Avaliação NR-1 | Botões "Plano de Ação" e "Histórico" geravam 404 | ✅ VERIFIED |
| Página de Reuniões | Possível erro ao carregar | ✅ VERIFIED |
| Privacy Settings API | Endpoint retornava 404 | ✅ IMPLEMENTED |

### P1 - Tarefas Concluídas ✅

| Issue | Descrição | Status |
|-------|-----------|--------|
| Layout Dashboard Principal | Verificar desalinhamento | ✅ OK |
| Textos Explicativos | Adicionar em páginas confusas | ✅ OK |
| **Botões WhatsApp/Email** | Corrigir lógica dos botões de ativação | ✅ VERIFIED (iteration_51.json) |
| **Fluxo "Gerar Avaliação"** | Unificar e corrigir seleção de setores | ✅ VERIFIED (iteration_52.json) |

---

## Fluxo "Gerar Avaliação" - Nova Implementação

### Funcionalidades Implementadas

1. **Página Unificada** (`/empresa/nr1/avaliacao`)
   - Cards de estatísticas: Total de Respostas, Campanhas Ativas, Campanhas Encerradas
   - Lista de campanhas existentes com status e ações
   - Links rápidos para Plano de Ação e Histórico de Campanhas

2. **Modal "Nova Campanha"**
   - Nome da Campanha (obrigatório)
   - Data Início e Data Fim
   - **Seleção de Setores** com checkboxes
   - **Seleção de Turnos** com checkboxes
   - Botões "Selecionar Todos" para setores e turnos
   - Opção "Avaliação Anônima" (marcada por padrão)

3. **Gerenciamento de Campanhas**
   - Botão "Ativar" para campanhas em rascunho
   - Botão "Links" para campanhas ativas (gera link de coleta)
   - Botão "Encerrar" para finalizar campanhas
   - Botão "Resultados" para visualizar dados

---

## Arquivos Modificados nesta Sessão

| Arquivo | Alteração |
|---------|-----------|
| `/app/frontend/src/pages/ColaboradoresPage.jsx` | `calculateStatsFromColaboradores()`, `handleEnviarWhatsApp()`, `handleEnviarEmail()` |
| `/app/frontend/src/pages/EmpresaConfiguracoes.js` | `getDynamicCount()` + `fetchColaboradores()` |
| `/app/frontend/src/pages/EmpresaAvaliacaoNR1.jsx` | **Reescrita completa** - modal com seleção de setores/turnos |
| `/app/backend/routes/nr1_structure.py` | Endpoint `/company/{id}/privacy-settings` GET/PUT |
| `/app/backend/routes/nr1_campaigns.py` | Fix: `campaign.pop('_id', None)` para evitar erro de serialização |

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
| Páginas Pós-Campanha | Construir fluxo de Riscos, Relatórios, Assinaturas | P1 |

---

## Backlog Futuro

- Módulo de Gestão de Documentos & Assinatura Eletrônica
- EPIC D - UI Admin Telemedicina
- Integração Asaas (aguardando credenciais)
- Popular "Biblioteca de Ações"

---

## Testes Realizados

- **iteration_50.json**: 100% sucesso - P0 fixes verificados
- **iteration_51.json**: 100% sucesso - Botões WhatsApp/Email verificados
- **iteration_52.json**: 100% sucesso - Fluxo "Gerar Avaliação" verificado (+ bug fix MongoDB)

---

## Última Atualização

**Data:** 25/02/2026
**Agente:** E1 - Emergent Labs
