# NR-1 SOCIAL - PRD Atualizado (25/02/2026)

## ✅ CENTRAL DE EVIDÊNCIAS NR-1 - IMPLEMENTADO

### Módulo Completo de Gestão de Evidências

| Funcionalidade | Endpoint/Arquivo | Status |
|----------------|------------------|--------|
| Central de Evidências (página) | `/dashboard/empresa/evidencias` | ✅ |
| CRUD de documentos | `/api/evidencias-nr1/documentos/*` | ✅ |
| 10 tipos de documento | ata, plano_acao, relatorio, dossie, etc. | ✅ |
| Fluxo de assinatura via link | `/api/evidencias-nr1/assinaturas/*` | ✅ |
| Página pública de assinatura | `/assinar-evidencia/{token}` | ✅ |
| Hash SHA-256 por documento | Integridade garantida | ✅ |
| Trilha de auditoria | audit_logs_evidencias | ✅ |
| Versionamento de documentos | evidencias_versoes | ✅ |
| Estatísticas em tempo real | por status, tipo, período | ✅ |
| Exportação ZIP | `/api/evidencias-nr1/exportar/{company_id}` | ✅ |
| Integração WhatsApp | Link direto com mensagem | ✅ |
| **SMS via Zenvia** | **MOCKED** - logs apenas | ⏳ |

---

## Checklist de Testes

| # | Teste | Status |
|---|-------|--------|
| 1 | Backend: 14/14 testes passaram | ✅ PASS |
| 2 | Frontend: Todos os fluxos testados | ✅ PASS |
| 3 | Criar documento → Hash gerado | ✅ PASS |
| 4 | Enviar para assinatura → Links gerados | ✅ PASS |
| 5 | Assinar documento → Status atualiza | ✅ PASS |
| 6 | Link usado → Retorna "já assinado" | ✅ PASS |
| 7 | Validação LGPD obrigatória | ✅ PASS |
| 8 | Sidebar atualizado | ✅ PASS |

---

## Arquitetura da Central de Evidências

```
COLLECTIONS MONGODB:
├── evidencias_documentos    # Documentos (atas, planos, políticas)
├── evidencias_assinaturas   # Registro de assinaturas
├── evidencias_versoes       # Histórico de versões
├── evidencias_signature_links # Tokens de assinatura
└── audit_logs_evidencias    # Trilha de auditoria

STORAGE (DISCO):
/app/backend/storage/companies/{company_id}/evidencias/{YYYY}/{MM}/
├── documentos/   # PDFs gerados
├── assinaturas/  # Imagens de assinatura
└── exports/      # ZIPs exportados
```

---

## Fluxo de Assinatura

```
1. RH cria documento na Central
2. Clica "Enviar para Assinatura"
3. Seleciona funcionários da lista
4. Sistema gera links únicos com token
5. RH envia links via WhatsApp (manual) ou SMS (Zenvia - mock)
6. Funcionário abre link no celular
7. Visualiza documento + desenha assinatura
8. Aceita termos LGPD + confirma
9. Assinatura salva com: base64, IP, user-agent, hash
10. Status do documento atualiza automaticamente
```

---

## Backlog

### P0 - Pronto para Produção
- [x] Central de Evidências funcionando
- [x] Assinatura via link WhatsApp
- [x] Trilha de auditoria
- [x] Exportação ZIP

### P1 - Próximas Tarefas
- [ ] Integração real com Zenvia SMS (aguardando credenciais)
- [ ] Geração automática de PDF com certificado de assinatura
- [ ] Dashboard de assinaturas pendentes (notificações)

### P2 - Futuro
- [ ] UI Admin Telemedicina (EPIC D)
- [ ] Integração Asaas (aguardando credenciais)

---

## Credenciais de Teste

| Perfil | Email | Painel |
|--------|-------|--------|
| Empresa | hendersonbazotti+nr1@gmail.com | Painel Empresa |
| Admin | hendersonbazotti@gmail.com | NR-1 SOCIAL |

Senha em `/app/backend/.env`

---

## Arquivos Criados/Modificados

| Arquivo | Alteração |
|---------|-----------|
| `backend/routes/central_evidencias.py` | **CRIADO** - Endpoints completos |
| `frontend/src/pages/CentralEvidenciasPage.jsx` | **CRIADO** - Página principal |
| `frontend/src/pages/AssinaturaEvidenciaPage.jsx` | **CRIADO** - Assinatura pública |
| `frontend/src/components/EmpresaSidebar.jsx` | Adicionado menu "Central de Evidências" |
| `frontend/src/App.js` | Adicionadas rotas |
| `backend/server.py` | Registrado router |

---

## Última Atualização

**Data:** 25/02/2026
**Status:** CENTRAL DE EVIDÊNCIAS NR-1 COMPLETA
**Testes:** 100% passando (Backend + Frontend)
**SMS Zenvia:** MOCKED (aguardando credenciais para integração real)
