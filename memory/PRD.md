# NR-1 SOCIAL - PRD Atualizado (27/02/2026)

## ✅ FASE 1, 2 e 3 COMPLETAS

### Sistema de Trilhas de Evidências NR-1

| Funcionalidade | Status | Testado |
|----------------|--------|---------|
| **FASE 1 - Backend** | ✅ | iteration_56 |
| API de Templates de Trilha | ✅ | ✅ |
| Trilha NR-1 Padrão (8 etapas) | ✅ | ✅ |
| Trilha NR-1 Pulso (3 etapas) | ✅ | ✅ |
| Criação de trilha vinculada à campanha | ✅ | ✅ |
| Geração automática de documentos HTML | ✅ | ✅ |
| Bloqueio de avanço sem assinatura | ✅ | ✅ |
| Timeline/Auditoria da trilha | ✅ | ✅ |
| Frontend: Página de Gestão | ✅ | ✅ |
| **FASE 2 - Integração Assinaturas** | ✅ | iteration_57 |
| Botão "Enviar para Assinatura" | ✅ | ✅ |
| Modal de seleção de signatários | ✅ | ✅ |
| Simulador de Celular com canvas | ✅ | ✅ |
| Simulador de Email | ✅ | ✅ |
| Checkbox LGPD obrigatório | ✅ | ✅ |
| API de assinatura com hash | ✅ | ✅ |
| **FASE 3 - Geração de PDF** | ✅ | iteration_58 |
| GET /documento/{id}/pdf - PDF individual | ✅ | ✅ |
| GET /dossie/pdf - Dossiê completo | ✅ | ✅ |
| WeasyPrint integrado | ✅ | ✅ |
| CSS profissional para PDF | ✅ | ✅ |
| Assinaturas embutidas no PDF | ✅ | ✅ |
| Botão download no hover | ✅ | ✅ |
| Botão "Baixar Dossiê Completo" | ✅ | ✅ |

---

## Fluxo Completo

```
1. Acessar Trilhas de Evidências
2. Criar nova trilha para campanha existente
3. Sistema gera Ata de Abertura automaticamente
4. Enviar para assinatura (selecionar colaboradores)
5. Usar Simulador de Celular/Email para testar
6. Desenhar assinatura + aceitar LGPD
7. Avançar etapa após assinatura
8. Repetir para todas as 8 etapas
9. Baixar documentos individuais ou dossiê completo em PDF
```

---

## Estrutura de PDFs

### PDF Individual
- Tamanho: ~15KB
- Formato: PDF-1.7
- Conteúdo: Documento formatado + assinaturas (opcional)

### Dossiê Completo
- Tamanho: ~16KB+ (cresce com mais documentos)
- Formato: PDF-1.7
- Conteúdo:
  - Capa com nome da empresa e trilha
  - Sumário com lista de documentos
  - Todos os documentos com assinaturas
  - Quebra de página entre documentos

---

## Backlog

### P0 - FASE 4 (Próximo)
- [ ] Timeline visual de progresso da trilha
- [ ] Auto-avanço quando assinaturas completas

### P1 - Próximo
- [ ] Integração real SMS Zenvia
- [ ] Integração real SMTP Email
- [ ] Seleção de funcionários por Setor

### P2 - Futuro
- [ ] Dashboard de assinaturas pendentes
- [ ] Exportação de relatórios
- [ ] UI Admin Telemedicina
- [ ] Integração Asaas (pagamentos)

---

## Testes Executados

| Iteração | Status | Escopo | Testes |
|----------|--------|--------|--------|
| iteration_56.json | ✅ | FASE 1 | 11/11 backend |
| iteration_57.json | ✅ | FASE 2 | 14/14 backend + 100% frontend |
| iteration_58.json | ✅ | FASE 3 | 20/20 backend |

---

## Arquivos Principais

| Arquivo | Função |
|---------|--------|
| `backend/routes/trilhas_evidencias.py` | API trilhas + PDF |
| `frontend/src/pages/TrilhasGerenciamentoPage.jsx` | UI completa |

---

## Credenciais de Teste

| Role | Email | Panel |
|------|-------|-------|
| Admin | hendersonbazotti@gmail.com | NR-1 SOCIAL |
| Empresa | hendersonbazotti+nr1@gmail.com | Painel Empresa |

---

**Última Atualização:** 27/02/2026
**Status:** FASE 1, 2 e 3 COMPLETAS
**Total Testes:** 45/45 PASSED
