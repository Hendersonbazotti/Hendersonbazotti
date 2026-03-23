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
- [x] Dashboard Empresa funcionando (bug "Carregando..." corrigido)
- [x] Portal do Colaborador personalizado com marca LAR (cores, logo)

### Credenciais
- **Admin LAR**: admin@lar.ind.br / Lar@2026
- **Admin Geral**: admin@nr1.social / Admin@2026
- **Colaborador Portal LAR**: rodrigo.silva0@lar.ind.br / LAR@2026

## Backlog

### P0 - Crítico
- [x] ~~Tela branca "Carregando" no login da cooperativa~~ (CORRIGIDO - 2026-03-23)
- [x] ~~Personalizar Portal do Colaborador com visual LAR~~ (IMPLEMENTADO - 2026-03-23)
- [ ] **Gerar e arquivar documentos da campanha LAR na Central de Evidências** (PENDENTE)
- [ ] **Criar treinamento de gestores atribuído a colaboradores da LAR** (PENDENTE)

### P1 - Alta Prioridade
- [ ] Migrar emails para SendGrid (atual Resend apenas loga)
- [ ] Validação de complexidade de senha no registro

### P2 - Média Prioridade
- [ ] Exportação PDF dos documentos
- [ ] Dashboard executivo com gráficos em tempo real
- [ ] Refatoração do server.py (muito grande, +14k linhas)
- [ ] **Painel Admin RH - 3 NÍVEIS de conteúdo:**
  - **GERAL (toda empresa)** - RH gerencia, todos colaboradores veem:
    - Galeria de fotos
    - Notícias/Comunicados gerais
    - Banners
    - Políticas da empresa
  - **POR SETOR** - RH gerencia, só colaboradores do setor veem:
    - Comunicados específicos do setor
    - Treinamentos obrigatórios do setor
    - Documentos/Planos de ação do setor
    - Metas e indicadores do setor
  - **POR COLABORADOR** - Individual (já existe):
    - Documentos para assinar
    - Avaliações pendentes
    - Certificados conquistados
    - Histórico pessoal

### P3 - Backlog
- [ ] Refatoração de componentes frontend
- [ ] Integrar plano inteligente real com biblioteca de ações

## Technical Notes
- Plano de ação inteligente: /app/backend/routes/plano_acao_inteligente.py
- Biblioteca de ações: /app/backend/routes/biblioteca_acoes.py
- Seeds LAR: seed_demo_lar.py, seed_documentos_lar.py
- Portal personalizado: /app/frontend/src/components/portal/LogoEmpresa.jsx
- Endpoint empresa info: GET /api/portal-colaborador/empresa-info/{empresa_id}

## Recent Changes (2026-03-23)
1. **Bug Fix**: Dashboard empresa estava preso em "Carregando..." - tokens de auth adicionados nas chamadas axios
2. **Feature**: Portal do Colaborador agora exibe logo e cores personalizadas da empresa
   - Novo componente: LogoEmpresa.jsx
   - Novo endpoint: /api/portal-colaborador/empresa-info/{empresa_id}
   - PortalHeader.jsx modificado para usar cores dinâmicas
3. **Feature**: Melhorias no Portal do Colaborador (solicitadas pelo usuário):
   - Removido "Espaço Social" (interação entre colaboradores não é o foco)
   - Caixa de Sugestões agora envia resposta automática personalizada
   - Nova Galeria em Mosaico com hover que mostra local, data e evento
   - Banner de Páscoa da LAR adicionado
   - Cores do "Meus Históricos" melhoradas (amarelo e teal para destaque)
   - Área de Documentos Pendentes sempre visível (mesmo quando vazia)
4. **Bug Fix (2026-03-23)**: Fotos da galeria com cabeças cortadas - adicionado `crop=faces` nas URLs do Unsplash para enquadrar rostos corretamente
5. **Feature (2026-03-23)**: Geração e arquivamento de documentos da campanha LAR na Central de Evidências
   - 27 documentos criados e arquivados
   - 10 Planos de Ação (um por setor)
   - 10 Relatórios de Resultados (um por setor)
   - 4 Atas de Reunião (Abertura, Apresentação, Alinhamento, Kick-off)
   - 1 Dossiê Completo
   - 1 Relatório Final Consolidado
   - 1 Plano de Periodicidade
   - Trilha NR-1 completa com logs de atividade detalhados (28 eventos)
   - Status: CONCLUÍDA
6. **Feature (2026-03-23)**: Botão de Visualização na Central de Evidências
   - Botão direto de olho (👁️) em cada linha da tabela para acesso rápido
   - Modal de visualização com: título, tipo, tags, status, conteúdo e assinaturas
   - Opção no dropdown menu também disponível
7. **Feature (2026-03-23)**: Botão "Baixar Dossiê Completo" na Jornada NR-1
   - Botão destacado com gradiente teal-verde
   - Redireciona para Arquivo de Campanhas para download
8. **Fix (2026-03-23)**: Página de Configurações da Empresa
   - Criados 10 setores, 10 cargos e 3 turnos nas collections nr1_departments, nr1_roles, nr1_shifts
   - Vinculados 210 colaboradores aos setores com contagens corretas
   - Setores: Administrativo (25), Atendimento (30), Comercial (22), etc.
9. **Fix (2026-03-23)**: Removida "Biblioteca de Evidências" do menu lateral
   - Item não estava em uso e causava confusão com Central de Evidências
10. **Feature (2026-03-23)**: Treinamento de Gestores LAR Completo
    - 61 gestores cadastrados para treinamento
    - Página com informações: Local (Auditório LAR), Data (28/03/2026), Horário (08:00-12:20), Carga horária (4h)
    - 8 vídeos de 30 minutos cada (4 horas total)
    - Pausa de 20 minutos após 2 horas (10:00-10:20)
    - Quiz com 20 questões de múltipla escolha
    - Regras: cada questão vale 0,5 pontos, mínimo 14 acertos (7 pontos) para aprovação
    - Reprovados fazem reciclagem, aprovados recebem certificado no Portal do Colaborador
11. **Feature (2026-03-23)**: Painel Admin RH com 3 Níveis
    - **Nível GERAL**: Dashboard consolidado com KPIs da empresa (210 colaboradores, 61 gestores, 10 setores, campanhas NR-1, treinamentos, documentos, saúde)
    - **Nível Por SETOR**: Visão detalhada dos 10 setores com indicadores de risco (4 alto, 3 médio, 3 baixo), participação, treinamentos, absenteísmo, rotatividade
    - **Nível Por COLABORADOR**: Tabela filtrada de colaboradores individuais com status de campanha, treinamento, portal e ações. Filtros por nome, setor e cargo. Modal de detalhes

## New Components Added (2026-03-23)
- `/app/frontend/src/components/portal/PortalGaleriaMosaico.jsx` - Galeria de fotos em mosaico
- `/app/frontend/src/components/portal/PortalNoticiaPascoa.jsx` - Banner festivo de Páscoa

## Repository
- GitHub: https://github.com/Hendersonbazotti/Hendersonbazotti
