# PRD - NR-1 SOCIAL Platform

## Original Problem Statement
Sistema de conformidade NR-1 Psicossocial com Telemedicina 24/7 para a Cooperativa LAR

## Architecture
- **Backend**: FastAPI (Python) - /app/backend/
- **Frontend**: React.js - /app/frontend/
- **Database**: MongoDB
- **Módulos**: NR-1, Telemedicina, CRM, Billing, Evidências, LGPD, Treinamentos

## Demonstração Cooperativa LAR

### Dados Criados
- **Empresa**: LAR Cooperativa Agroindustrial (Medianeira/PR)
- **10 Setores**: TI, Atendimento, Logística, Comercial, Administrativo, RH, Produção, Financeiro, Qualidade, Marketing
- **210 Colaboradores**: Nomes brasileiros realistas
- **Chefes de Departamento**: Todos os 10 setores com responsável atribuído
- **Campanha**: "Avaliação Psicossocial NR-1 - Março 2026" (200 respostas, 95.2% participação)
- **Resultados**: 4 alto, 3 médio, 3 baixo risco
- **Documentos**: 26 documentos de compliance na Central de Evidências

### Credenciais
- **Admin LAR**: admin@lar.ind.br / Lar@2026
- **Admin NR-1 Social**: admin@nr1.social / Admin@2026
- **Colaborador Portal LAR**: rodrigo.silva0@lar.ind.br / LAR@2026

## Funcionalidades Implementadas
- [x] Jornada NR-1 Completa com 8 seções detalhadas
- [x] Dashboard Empresa funcionando
- [x] Portal do Colaborador personalizado com marca LAR
- [x] Galeria de fotos com enquadramento correto (crop=faces)
- [x] Botão de visualização de documentos na Central de Evidências
- [x] Botão "Baixar Dossiê Completo" na Jornada NR-1
- [x] Configurações da Empresa com setores/cargos/turnos
- [x] Sidebar limpo (sem Biblioteca de Evidências)
- [x] Treinamento de Gestores LAR Completo (61 gestores, quiz, certificado)
- [x] Painel Admin RH com 3 Níveis (Geral, Por Setor, Por Colaborador)
- [x] Gráficos de Tendência - 3 abas com dados automáticos + comentários analíticos
- [x] Sistema de Sugestões RH → NR-1 Social
- [x] Painel Admin Sugestões
- [x] Usuário Admin NR-1 Social criado
- [x] Chefe de Departamento - Dropdown de seleção de colaboradores
- [x] Alertas Automáticos (Early Warning) - Alertas por severidade
- [x] **Dashboard Executivo** - Visão consolidada com KPIs, gráficos de evolução, mapa de risco, progresso de planos, ranking, dimensões críticas, atividades recentes

## Backlog

### P1 - Alta Prioridade
- [ ] Implementar geração real de PDF para documentos de compliance
- [ ] Migrar emails para SendGrid (atual apenas loga)

### P2 - Média Prioridade
- [ ] Automatizar notificações de treinamento (email/alerta ao concluir)
- [ ] Refatoração do server.py (muito grande, +2.600 linhas)

### P3 - Backlog
- [ ] Refatoração de componentes frontend
- [ ] Integrar plano inteligente real com biblioteca de ações

## Key Files
- `/app/backend/routes/dashboard_executivo.py` - Dashboard Executivo API
- `/app/backend/routes/tendencias.py` - Tendências, alertas e sugestões
- `/app/backend/routes/nr1_structure.py` - Estrutura organizacional
- `/app/backend/routes/painel_rh.py` - Painel Admin RH
- `/app/backend/routes/treinamento_gestores.py` - Treinamento de gestores
- `/app/frontend/src/pages/DashboardExecutivoPage.jsx` - Dashboard Executivo
- `/app/frontend/src/pages/TendenciasPage.jsx` - Tendências com alertas
- `/app/frontend/src/pages/EmpresaConfiguracoes.js` - Configurações + chefe de departamento
- `/app/frontend/src/pages/admin/AdminSugestoesPage.jsx` - Painel admin sugestões
- `/app/frontend/src/pages/PainelRHPage.jsx` - Painel Admin RH
- `/app/frontend/src/components/EmpresaSidebar.jsx` - Sidebar empresa
- `/app/frontend/src/components/AdminSidebar.jsx` - Sidebar admin

## Repository
- GitHub: https://github.com/Hendersonbazotti/Hendersonbazotti
