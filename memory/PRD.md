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

### Credenciais
- **Admin LAR**: admin@lar.ind.br / Lar@2026
- **Admin Geral**: admin@nr1.social / Admin@2026 (não existe no DB atual)
- **Colaborador Portal LAR**: rodrigo.silva0@lar.ind.br / LAR@2026

## Funcionalidades Implementadas
- [x] Página "Jornada NR-1 Completa" com 8 seções detalhadas
- [x] Timeline visual do processo
- [x] Resultados por setor com dimensões críticas
- [x] Planos de ação com ações da biblioteca
- [x] Fluxo de assinaturas explicado
- [x] Central de evidências listada
- [x] Explicação de anonimato
- [x] Cronograma de reavaliações
- [x] Relatório final consolidado
- [x] Dashboard Empresa funcionando
- [x] Portal do Colaborador personalizado com marca LAR
- [x] Galeria de fotos com enquadramento correto (crop=faces)
- [x] Botão de visualização de documentos na Central de Evidências
- [x] Botão "Baixar Dossiê Completo" na Jornada NR-1
- [x] Configurações da Empresa com setores/cargos/turnos
- [x] Sidebar limpo (sem Biblioteca de Evidências)
- [x] Treinamento de Gestores LAR Completo (61 gestores, quiz, certificado)
- [x] Painel Admin RH com 3 Níveis (Geral, Por Setor, Por Colaborador)
- [x] **Gráficos de Tendência** - 3 abas com dados automáticos (Campanhas NR-1, Portal Colaborador, Planos de Ação) + comentários analíticos
- [x] **Sistema de Sugestões RH → NR-1 Social** - Formulário, lista, agradecimento automático
- [x] **Painel Admin Sugestões** - Página admin para ver/filtrar/responder sugestões de empresas

## Backlog

### P0 - Crítico
- [x] ~~Tela branca "Carregando" no login da cooperativa~~ (CORRIGIDO)
- [x] ~~Personalizar Portal do Colaborador com visual LAR~~ (IMPLEMENTADO)
- [x] ~~Gerar e arquivar documentos da campanha LAR~~ (IMPLEMENTADO)
- [x] ~~Criar treinamento de gestores~~ (IMPLEMENTADO)
- [x] ~~Gráficos de tendência e sugestões~~ (IMPLEMENTADO - 2026-03-23)

### P1 - Alta Prioridade
- [ ] Implementar geração real de PDF para documentos de compliance
- [ ] Atribuir "Chefe de Departamento" responsável por setor
- [ ] Migrar emails para SendGrid (atual apenas loga)

### P2 - Média Prioridade
- [ ] Automatizar notificações de treinamento (email/alerta ao concluir)
- [ ] Exportação PDF dos documentos
- [ ] Dashboard executivo com gráficos em tempo real
- [ ] Refatoração do server.py (muito grande, +2.600 linhas)

### P3 - Backlog
- [ ] Refatoração de componentes frontend
- [ ] Criar usuário admin NR-1 Social no banco
- [ ] Integrar plano inteligente real com biblioteca de ações

## Technical Notes
- Plano de ação inteligente: /app/backend/routes/plano_acao_inteligente.py
- Biblioteca de ações: /app/backend/routes/biblioteca_acoes.py
- Seeds LAR: seed_demo_lar.py, seed_documentos_lar.py
- Portal personalizado: /app/frontend/src/components/portal/LogoEmpresa.jsx
- Endpoint empresa info: GET /api/portal-colaborador/empresa-info/{empresa_id}
- Tendências: /app/backend/routes/tendencias.py
- Tendências Frontend: /app/frontend/src/pages/TendenciasPage.jsx
- Admin Sugestões: /app/frontend/src/pages/admin/AdminSugestoesPage.jsx

## Recent Changes (2026-03-23)
12. **Feature**: Gráficos de Tendência e Análises
    - Nova aba "Tendências e Análises" no sidebar da empresa
    - 4 abas: Campanhas NR-1, Portal Colaborador, Planos de Ação, Sugestões ao NR-1
    - Gráficos com recharts: LineChart, BarChart, métricas, comentários analíticos
    - Dados coletados automaticamente pela plataforma (sem entrada manual do RH)
13. **Feature**: Sistema de Sugestões RH → NR-1 Social
    - Formulário com título, descrição, categoria, prioridade
    - Agradecimento automático ao enviar
    - Lista de sugestões enviadas com status
14. **Feature**: Painel Admin Sugestões
    - Página /admin/sugestoes-empresas para admin NR-1
    - Cards de status (recebida, em análise, implementada, recusada)
    - Filtro por título/empresa
    - Modal para responder/atualizar status

## Repository
- GitHub: https://github.com/Hendersonbazotti/Hendersonbazotti
