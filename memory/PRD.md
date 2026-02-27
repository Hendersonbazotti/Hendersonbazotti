# NR-1 SOCIAL - PRD Atualizado (27/02/2026)

## ✅ TRILHAS DE EVIDÊNCIAS AUTOMATIZADAS (FASE 1 - Backend Completo)

### Feature: Sistema de Trilhas de Evidências NR-1

Uma trilha é uma sequência automatizada de documentos gerados ao longo do ciclo de uma campanha NR-1.

| Funcionalidade | Status |
|----------------|--------|
| API de Templates de Trilha | ✅ |
| Trilha NR-1 Padrão (8 etapas) | ✅ |
| Trilha NR-1 Pulso (3 etapas) | ✅ |
| Criação de trilha vinculada à campanha | ✅ |
| Geração automática de documentos HTML | ✅ |
| Bloqueio de avanço sem assinatura | ✅ |
| Timeline/Auditoria da trilha | ✅ |
| Frontend: Página de Gestão | ✅ |
| Frontend: Modal de Nova Trilha | ✅ |
| Frontend: Modal de Detalhes | ✅ |
| Frontend: Visualização de Etapas | ✅ |

### Etapas da Trilha NR-1 Padrão

| # | Etapa | Documento | Assinaturas |
|---|-------|-----------|-------------|
| 1 | Abertura da Campanha | Ata de Abertura | RH |
| 2 | Configuração | Config. da Campanha | - |
| 3 | Resultados | Relatório de Resultados | RH, Gestor |
| 4 | Análise de Riscos | Análise de Riscos | RH |
| 5 | Plano de Ação | Plano de Ação | RH, Gestor |
| 6 | Acompanhamento | Ata de Acompanhamento | RH (mensal) |
| 7 | Encerramento | Ata de Encerramento | RH, Gestor |
| 8 | Dossiê Final | Dossiê de Evidências | RH, Gestor, Diretoria |

---

## ✅ CENTRAL DE EVIDÊNCIAS NR-1 + SIMULADOR DE ASSINATURA

### Colaboradores de Teste Cadastrados

| Nome | Telefone | Email | Setor |
|------|----------|-------|-------|
| Colaborador Empresa Teste 01 | 11999990001 | colab01.teste@empresa.com | Administrativo |
| Colaborador Empresa Teste 02 | 11999990002 | colab02.teste@empresa.com | Almoxarifado |
| Colaborador Empresa Teste 03 | 11999990003 | colab03.teste@empresa.com | Atendimento ao Cliente |
| Colaborador Empresa Teste 04 | 11999990004 | colab04.teste@empresa.com | Comercial |
| Colaborador Empresa Teste 05 | 11999990005 | colab05.teste@empresa.com | Compras |
| Colaborador Empresa Teste 06 | 11999990006 | colab06.teste@empresa.com | Contabilidade |
| Colaborador Empresa Teste 07 | 11999990007 | colab07.teste@empresa.com | Controle de Qualidade |
| Colaborador Empresa Teste 08 | 11999990008 | colab08.teste@empresa.com | Controladoria |
| Colaborador Empresa Teste 09 | 11999990009 | colab09.teste@empresa.com | Engenharia |
| Colaborador Empresa Teste 10 | 11999990010 | colab10.teste@empresa.com | Expedição |

### Feature: Simulador de Assinatura (IMPLEMENTADO)

| Funcionalidade | Status |
|----------------|--------|
| Modal Simulador de Celular | ✅ |
| Modal Simulador de Email | ✅ |
| Canvas de desenho de assinatura | ✅ |
| Aceite LGPD obrigatório | ✅ |
| Fila de assinaturas (1/2, 2/2...) | ✅ |
| Botão "Assinar e Próximo" | ✅ |
| Barra de progresso | ✅ |
| Assinatura real via API | ✅ |
| Toast de confirmação | ✅ |

---

## Fluxo Completo de Trilhas de Evidências

```
1. Acessar Trilhas de Evidências (/dashboard/empresa/trilhas-evidencias)
2. Clicar "Nova Trilha"
3. Selecionar uma campanha existente
4. Escolher template (NR-1 Padrão ou NR-1 Pulso)
5. Clicar "Iniciar Trilha"
   → Sistema gera automaticamente o 1º documento
6. Clicar na trilha para ver detalhes
7. Assinar documento atual (via Central de Evidências)
8. Clicar "Avançar Etapa"
   → Sistema gera próximo documento
9. Repetir até conclusão
```

---

## Backlog

### P0 - Em Andamento (FASE 2-5)
- [ ] Integrar assinatura da trilha com Central de Evidências
- [ ] Gerar PDF dos documentos HTML
- [ ] Teste E2E de campanha completa
- [ ] UI de visualização de timeline

### P1 - Próximo
- [ ] Seleção por Setor (filtrar funcionários)
- [ ] Amostragem de 10% automática
- [ ] Integração real SMS Zenvia
- [ ] Integração real SMTP Email

### P2 - Futuro
- [ ] Dashboard de assinaturas pendentes
- [ ] Exportação de relatório de assinaturas
- [ ] UI Admin Telemedicina
- [ ] Integração Asaas (pagamentos)

---

## Arquivos Criados/Modificados

| Arquivo | Alteração |
|---------|-----------|
| `backend/routes/trilhas_evidencias.py` | ✅ NOVO - API completa de trilhas |
| `frontend/src/pages/TrilhasGerenciamentoPage.jsx` | ✅ NOVO - UI de gestão de trilhas |
| `frontend/src/components/EmpresaSidebar.jsx` | ✅ MOD - Link para trilhas |
| `frontend/src/App.js` | ✅ MOD - Rota /trilhas-evidencias |
| `backend/server.py` | ✅ MOD - Router de trilhas registrado |

---

## Credenciais de Teste

| Role | Email | Panel |
|------|-------|-------|
| Admin | hendersonbazotti@gmail.com | NR-1 SOCIAL |
| Empresa | hendersonbazotti+nr1@gmail.com | Painel Empresa |

---

## Última Atualização

**Data:** 27/02/2026
**Status:** FASE 1 TRILHAS DE EVIDÊNCIAS COMPLETA (Backend + Frontend)
**Testado:** 11 testes backend + todos UI passaram
