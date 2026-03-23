# PRD - NR-1 SOCIAL Platform

## Original Problem Statement
Sistema de conformidade NR-1 Psicossocial com Telemedicina 24/7 para a Cooperativa LAR

## Architecture
- **Backend**: FastAPI (Python) - /app/backend/
- **Frontend**: React.js (recharts, jspdf, html2canvas) - /app/frontend/
- **Database**: MongoDB

## Credenciais
- **Admin LAR**: admin@lar.ind.br / Lar@2026
- **Admin NR-1 Social**: admin@nr1.social / Admin@2026
- **Colaborador Portal LAR**: rodrigo.silva0@lar.ind.br / LAR@2026

## Funcionalidades Implementadas
- [x] Jornada NR-1 Completa com 8 seções
- [x] Dashboard Empresa + Portal do Colaborador LAR
- [x] Galeria de fotos (crop=faces)
- [x] Central de Evidências + Preview + Download Dossiê
- [x] Configurações da Empresa (setores/cargos/turnos)
- [x] Treinamento de Gestores LAR (61 gestores, quiz, certificado)
- [x] Painel Admin RH (3 Níveis: Geral, Setor, Colaborador)
- [x] Gráficos de Tendência (3 abas + comentários analíticos)
- [x] Sistema de Sugestões RH → NR-1 Social
- [x] Painel Admin Sugestões (admin@nr1.social)
- [x] Chefe de Departamento (dropdown de seleção)
- [x] Alertas Automáticos (Early Warning por severidade)
- [x] Dashboard Executivo (KPIs, gráficos, ranking, atividades)
- [x] **Exportar Relatório Executivo em PDF** (jsPDF + html2canvas, cabeçalho teal, tabelas formatadas, gráficos capturados, rodapé paginado)

## Backlog

### P1 - Alta Prioridade
- [ ] Implementar geração real de PDF para documentos de compliance
- [ ] Migrar emails para SendGrid

### P2 - Média Prioridade
- [ ] Automatizar notificações de treinamento
- [ ] Refatoração do server.py (+2.600 linhas)

### P3 - Backlog
- [ ] Refatoração de componentes frontend
- [ ] Integrar plano inteligente real com biblioteca de ações

## Key Files
- `/app/backend/routes/dashboard_executivo.py`
- `/app/backend/routes/tendencias.py`
- `/app/backend/routes/nr1_structure.py`
- `/app/backend/routes/painel_rh.py`
- `/app/backend/routes/treinamento_gestores.py`
- `/app/frontend/src/pages/DashboardExecutivoPage.jsx`
- `/app/frontend/src/pages/TendenciasPage.jsx`
- `/app/frontend/src/pages/EmpresaConfiguracoes.js`
- `/app/frontend/src/pages/admin/AdminSugestoesPage.jsx`
- `/app/frontend/src/pages/PainelRHPage.jsx`
- `/app/frontend/src/components/EmpresaSidebar.jsx`
- `/app/frontend/src/components/AdminSidebar.jsx`
