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
- [x] Exportar Relatório Executivo em PDF
- [x] **Financeiro da Empresa** - Assinatura Professional R$367,50/mês, 7 faturas pagas, KPIs
- [x] **Admin NR-1 - Valor Mensalidade** - LAR com 210 funcs × R$39,70 = R$8.337,00

## Billing Data (LAR Cooperativa)
- Plano: Professional - NR-1 + Treinamentos
- Valor Mensal: R$367,50 (210 colabs × R$1,75)
- Faturas: 7 pagas (Set/2025 a Mar/2026)
- Admin Valor: R$8.337,00 (210 × R$39,70)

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
- `/app/frontend/src/pages/EmpresaFinanceiroPage.jsx` - Financeiro da empresa
- `/app/frontend/src/pages/DashboardExecutivoPage.jsx` - Dashboard Executivo
- `/app/frontend/src/pages/TendenciasPage.jsx` - Tendências com alertas
- `/app/frontend/src/pages/EmpresaConfiguracoes.js` - Configurações + chefe de departamento
- `/app/frontend/src/pages/admin/AdminSugestoesPage.jsx` - Painel admin sugestões
- `/app/frontend/src/pages/admin/AdminEmpresasClientes.jsx` - Admin empresas
- `/app/backend/routes/dashboard_executivo.py` - Dashboard Executivo API
- `/app/backend/routes/tendencias.py` - Tendências, alertas e sugestões
- `/app/backend/routes/billing.py` - Billing/subscriptions/payments
- `/app/backend/routes/admin_empresas.py` - Admin empresas
