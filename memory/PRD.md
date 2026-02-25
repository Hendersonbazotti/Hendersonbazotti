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

### Arquivos Modificados nesta Sessão

| Arquivo | Alteração |
|---------|-----------|
| `/app/frontend/src/pages/ColaboradoresPage.jsx` | `calculateStatsFromColaboradores()`, `handleEnviarWhatsApp()`, `handleEnviarEmail()` |
| `/app/frontend/src/pages/EmpresaConfiguracoes.js` | `getDynamicCount()` + `fetchColaboradores()` |
| `/app/backend/routes/nr1_structure.py` | Endpoint `/company/{id}/privacy-settings` GET/PUT |

---

## Novos Botões na Página de Colaboradores

| Botão | Cor | Função | Condição |
|-------|-----|--------|----------|
| 💬 WhatsApp | Verde | Abre api.whatsapp.com com convite | Colaborador tem telefone |
| ✉️ Email | Azul | Abre mailto: com convite | Colaborador tem email |
| 📋 Copiar | Teal | Copia texto do convite | Sempre disponível |
| ✈️ Telemedicina | Rosa | Envia ativação telemedicina | Colaborador tem telemedicina e não está ativo |
| ✏️ Editar | Cinza | Edita dados do colaborador | Sempre disponível |
| 🗑️ Remover | Vermelho | Remove colaborador | Sempre disponível |

---

## Funcionalidades Verificadas OK

### ETAPA 1 - Configurações e Colaboradores ✅
- Endpoint setores corrigido (`/nr1`)
- Rota `/company/{id}/structure` adicionada
- Cadastro de colaborador com mapeamento correto de campos

### ETAPA 2 - Convite, Senha e CSV ✅
- Gerar convite: `POST /empresa/{id}/colaboradores/{id}/gerar-convite`
- Senha provisória com hash bcrypt
- Flag `must_change_password` para troca obrigatória
- **NOVO**: Envio via WhatsApp e Email funcionando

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

- **iteration_50.json**: 100% sucesso - P0 fixes verificados
- **iteration_51.json**: 100% sucesso - Botões WhatsApp/Email verificados

---

## Última Atualização

**Data:** 25/02/2026
**Agente:** E1 - Emergent Labs
