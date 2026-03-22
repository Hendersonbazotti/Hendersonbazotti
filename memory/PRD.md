# PRD - NR-1 SOCIAL Platform

## Original Problem Statement
Sistema de conformidade NR-1 Psicossocial com Telemedicina 24/7

## Architecture
- **Backend**: FastAPI (Python) - /app/backend/
- **Frontend**: React.js - /app/frontend/
- **Database**: MongoDB
- **Módulos principais**: NR-1, Telemedicina, CRM, Billing, Evidências, LGPD, Treinamentos

## What's Been Implemented

### Sessão 2026-03-22
**Tarefa P1: Atas de Reunião com Assinaturas Digitais**
- [x] Endpoint GET /api/minutes/public/verify/{token}
- [x] Endpoint POST /api/minutes/public/sign/{token}
- [x] Página AssinaturaAtaPage.jsx com canvas de assinatura
- [x] Registro de auditoria (IP, timestamp, hash)

**Tarefa P1: Portal Colaborador - Históricos**
- [x] Componente PortalHistoricos.jsx
- [x] Endpoint GET /api/portal/colaborador/{id}/historicos
- [x] Integração na página do portal

**Tarefa P1: Dossiê de Diligência Consolidado**
- [x] Página DossieDiligenciaPage.jsx
- [x] Rota /dashboard/empresa/dossie/:campanhaId
- [x] Cards de estatísticas e listagem por tipo
- [x] Função de impressão

**Já Existia:**
- Treinamentos com Quiz e Certificado (TrilhaTreinamentosPage.jsx)
- Central de Evidências (CentralEvidenciasPage.jsx)
- Biblioteca de Evidências com geração de dossiê

## User Personas
- Empresas (clientes)
- Colaboradores (funcionários das empresas)
- Representantes/Parceiros
- Contabilidades
- Administradores do sistema

## Backlog / Next Tasks

### P0 - Crítico
- [ ] Configurar emails transacionais (Resend já está integrado)

### P1 - Alta Prioridade
- [ ] Testar fluxo completo de assinatura de ata
- [ ] Validar exportação PDF do dossiê
- [ ] Melhorar assinatura digital com OTP por SMS

### P2 - Média Prioridade
- [ ] Refatoração do server.py (14k+ linhas)
- [ ] Auditoria de isolamento multi-tenant
- [ ] Exportação PDF completa de evidências

### P3 - Futuro
- [ ] Relatórios gerenciais consolidados
- [ ] Dashboard executivo
- [ ] Caching Redis, CDN, Database indexing

## Technical Notes
- Sistema usa Resend para emails (não SendGrid)
- Hot reload habilitado para dev
- MongoDB com isolamento por tenant_id
- Assinaturas digitais com hash SHA-256

## Repository
- GitHub: https://github.com/Hendersonbazotti/Hendersonbazotti
