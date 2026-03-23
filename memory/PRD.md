# PRD - NR-1 SOCIAL Platform

## Original Problem Statement
Sistema de conformidade NR-1 Psicossocial com Telemedicina 24/7 para a Cooperativa LAR

## Architecture
- **Backend**: FastAPI (Python) - /app/backend/
- **Frontend**: React.js - /app/frontend/
- **Database**: MongoDB
- **Módulos**: NR-1, Telemedicina, CRM, Billing, Evidências, LGPD, Treinamentos

## Demonstração Cooperativa LAR

### Dados Criados (2026-03-23)
- **Empresa**: LAR Cooperativa Agroindustrial (Medianeira/PR)
- **10 Setores**: TI, Atendimento, Logística, Comercial, Administrativo, RH, Produção, Financeiro, Qualidade, Marketing
- **210 Colaboradores**: Nomes brasileiros realistas
- **Campanha**: "Avaliação Psicossocial NR-1 - Março 2026"
- **200 Respostas**: 95.2% participação
- **Resultados**: 4 alto, 3 médio, 3 baixo risco

### Documentos na Central de Evidências
- 10 Planos de Ação Inteligentes (ações da biblioteca)
- 10 Relatórios por Setor
- 3 Atas de Reunião assinadas
- 1 Dossiê Completo
- 1 Relatório Final Consolidado
- 1 Plano de Periodicidade
- **TOTAL: 26 documentos**

### Funcionalidades Implementadas
- [x] Página "Jornada NR-1 Completa" com 8 seções detalhadas
- [x] Timeline visual do processo
- [x] Resultados por setor com dimensões críticas
- [x] Planos de ação com ações da biblioteca
- [x] Fluxo de assinaturas explicado
- [x] Central de evidências listada
- [x] Explicação de anonimato
- [x] Cronograma de reavaliações
- [x] Relatório final consolidado

### Credenciais
- **Admin LAR**: admin@lar.ind.br / Lar@2026
- **Admin Geral**: admin@nr1.social / Admin@2026

## Backlog

### P0 - Crítico
- [ ] Player de vídeo com moldura (em andamento)
- [ ] Tela branca "Carregando" no login da cooperativa

### P1 - Alta Prioridade
- [ ] Personalizar Portal do Colaborador com visual LAR
- [ ] Integrar plano inteligente real com biblioteca de ações

### P2 - Média Prioridade
- [ ] Exportação PDF dos documentos
- [ ] Dashboard executivo com gráficos em tempo real

## Technical Notes
- Plano de ação inteligente: /app/backend/routes/plano_acao_inteligente.py
- Biblioteca de ações: /app/backend/routes/biblioteca_acoes.py
- Seeds LAR: seed_demo_lar.py, seed_documentos_lar.py

## Repository
- GitHub: https://github.com/Hendersonbazotti/Hendersonbazotti
