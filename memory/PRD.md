# NR-1 SOCIAL - PRD Atualizado (27/02/2026)

## ✅ FASE 1 + FASE 2 COMPLETAS

### Feature: Sistema de Trilhas de Evidências NR-1 + Integração de Assinaturas

| Funcionalidade | Status |
|----------------|--------|
| **FASE 1 - Backend** | ✅ |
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
| **FASE 2 - Integração Assinaturas** | ✅ |
| Botão "Enviar para Assinatura" | ✅ |
| Modal de seleção de signatários | ✅ |
| API de colaboradores integrada | ✅ |
| API de criação de links de assinatura | ✅ |
| Simulador de Celular com canvas | ✅ |
| Simulador de Email | ✅ |
| Checkbox LGPD obrigatório | ✅ |
| API de assinatura com hash | ✅ |
| Fluxo E2E completo | ✅ |

---

## Fluxo Completo de Trilhas de Evidências com Assinatura

```
1. Acessar Trilhas de Evidências (/dashboard/empresa/trilhas-evidencias)
2. Clicar "Nova Trilha"
3. Selecionar uma campanha existente
4. Escolher template (NR-1 Padrão ou NR-1 Pulso)
5. Clicar "Iniciar Trilha"
   → Sistema gera automaticamente o 1º documento (Ata de Abertura)
6. Clicar na trilha para ver detalhes
7. Clicar "Enviar para Assinatura" no documento atual
8. Selecionar colaboradores/signatários da lista
9. Clicar "Gerar Links"
10. Escolher "Simular Celular" ou "Simular Email"
11. Desenhar assinatura (celular) ou confirmar (email)
12. Marcar checkbox LGPD
13. Clicar "Assinar e Finalizar"
14. Após assinatura completa, clicar "Avançar Etapa"
    → Sistema gera próximo documento automaticamente
15. Repetir até conclusão (8 etapas no padrão)
```

---

## Etapas da Trilha NR-1 Padrão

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

## Backlog

### P0 - FASE 3 (Próximo)
- [ ] Gerar PDF dos documentos HTML sob demanda
- [ ] Timeline visual de progresso da trilha
- [ ] Auto-avanço de etapa quando assinaturas completas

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
| `frontend/src/pages/TrilhasGerenciamentoPage.jsx` | ✅ NOVO/MOD - UI + integração assinaturas |
| `frontend/src/components/EmpresaSidebar.jsx` | ✅ MOD - Link para trilhas |
| `frontend/src/App.js` | ✅ MOD - Rota /trilhas-evidencias |
| `backend/server.py` | ✅ MOD - Router de trilhas registrado |
| `frontend/package.json` | ✅ MOD - react-signature-canvas adicionado |

---

## Testes Executados

| Iteração | Status | Escopo |
|----------|--------|--------|
| iteration_56.json | ✅ PASS | FASE 1 - Backend + Frontend trilhas |
| iteration_57.json | ✅ PASS | FASE 2 - Integração assinaturas (14/14 backend + 100% frontend) |

---

## Credenciais de Teste

| Role | Email | Panel |
|------|-------|-------|
| Admin | hendersonbazotti@gmail.com | NR-1 SOCIAL |
| Empresa | hendersonbazotti+nr1@gmail.com | Painel Empresa |

---

## Última Atualização

**Data:** 27/02/2026
**Status:** FASE 1 + FASE 2 COMPLETAS
**Testado:** ✅ 14/14 backend + 100% frontend (iteration_57.json)
