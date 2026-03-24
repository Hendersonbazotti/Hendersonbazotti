# PRD - NR-1 SOCIAL Platform

## Original Problem Statement
Sistema de conformidade NR-1 Psicossocial com Telemedicina 24/7 para a Cooperativa LAR

## Architecture
- **Backend**: FastAPI (Python) - /app/backend/
- **Frontend**: React.js (recharts, jspdf, html2canvas) - /app/frontend/
- **Database**: MongoDB

## Portal do Colaborador - Dados Demo (24/03/2026)
- Publicação: "Semana do Cooperado - Julho 2026"
- Enquete: 3 perguntas Sim/Não sobre horário de verão (12 respostas anônimas)
- Sugestões: Daniel Oliveira (Produção), Paulo Gabriel (Comercial), Maria Eunice (Recepção)
- Solicitação: Claudio Duarte (Almoxarifado) - acesso ao portal
- Ouvidoria: Acesso restrito ao auditor (ouvidoria@nr1.social / Piloto@2026), 3 denúncias com campo de ação

## Treinamento de Gestores (Redesenhado 24/03/2026)
- Agenda completa: Manhã 9h-12h (4 vídeos), Almoço 12h-14h, Tarde 14h-16h (4 vídeos), Pausa 16h-17h, Prova 17h-18h
- Botões Start/Pause/Finish por vídeo com tracking em tempo real
- Prova de 1 hora com timer, 20 questões (mix múltipla escolha + V/F)
- Correção automática: nota >= 7 → certificado no portal; nota < 7 → reciclagem
- Painel de evolução em tempo real para o admin
- Vídeos serão hospedados na plataforma (upload)

## Credenciais Piloto (Atualizado 24/03/2026)
- **Empresa LAR**: admin@lar.ind.br / Lar@2026
- **Admin NR-1 Social**: admin@nr1.social / Admin@2026
- **Advogado**: advogado@nr1.social / Piloto@2026
- **Empresa Parceira**: parceira@nr1.social / Piloto@2026
- **Ouvidoria**: ouvidoria@nr1.social / Piloto@2026
- **Representante**: representante@nr1.social / Piloto@2026
- **Contabilidade**: contabilidade@nr1.social / Piloto@2026
- **Portal Colaborador**: colaborador@lar.ind.br / Piloto@2026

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
- [x] Financeiro da Empresa (R$8.337,00/mês, 7 faturas)
- [x] **Processo Telemedicina** - Página passo a passo com 8 etapas, regras de consulta
- [x] **Cadastros Telemedicina RH** - Dashboard com 210 total, 160 cadastrados, 50 pendentes, por setor
- [x] **Backend Telemedicina** - APIs status, cadastros, envio NR-1, prazo, ativação
- [x] **Botão ColaboradoresPage** - Corrigido de "Enviar Ativação Telemedicina" para "Enviar Convite Portal"

## Telemedicina Demo Data (LAR)
- 160 de 210 colaboradores com cadastro completo
- Prazo: 30/04/2026
- 160 enviados ao NR-1, 0 ativados ainda
- Regras: Clínico geral ilimitado 24/7, Psicólogo 2/mês agendado

## Atualizações Recentes (24/03/2026)
- [x] Imagens de telemedicina substituídas por fotos reais de stock (Pexels)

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
- `/app/backend/routes/telemedicina_fluxo.py` - Telemedicina APIs
- `/app/frontend/src/pages/ProcessoTelemedicinaPage.jsx` - Guia passo a passo
- `/app/frontend/src/pages/TelemedicinaCadastrosPage.jsx` - Dashboard RH cadastros
- `/app/frontend/src/pages/DashboardExecutivoPage.jsx` - Dashboard Executivo
- `/app/frontend/src/pages/TendenciasPage.jsx` - Tendências com alertas
- `/app/frontend/src/pages/EmpresaFinanceiroPage.jsx` - Financeiro
- `/app/frontend/src/pages/EmpresaConfiguracoes.js` - Configurações + chefe de departamento
- `/app/frontend/src/pages/ColaboradoresPage.jsx` - Gestão de colaboradores
- `/app/frontend/src/components/EmpresaSidebar.jsx` - Sidebar empresa
