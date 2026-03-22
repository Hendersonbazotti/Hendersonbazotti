# 🏗️ PLANO DE MELHORIAS - PLATAFORMA DR. LINE NR-1

## Visão Geral

**Objetivo**: Aumentar valor percebido, usabilidade para RH, proteção jurídica/NR-1 e capacidade de prova/auditoria.

**Regras**:
- ✅ Não quebrar fluxos existentes
- ✅ Demo/teste apenas para empresa "Teste Guiado" (`DEMO_COMPANY_ID`)
- ✅ Empresas reais: features opcionais via feature-flags

---

## 📊 ARQUITETURA GERAL

### Feature Flags (Collection: `feature_flags`)
```javascript
{
  "id": "string",
  "tenant_id": "string",
  "feature": "string", // nome da feature
  "enabled": boolean,
  "config": {}, // configurações específicas
  "created_at": datetime,
  "updated_at": datetime
}
```

### Features Disponíveis:
| Feature Flag | Descrição | Default |
|--------------|-----------|---------|
| `evidence_center` | Centro de Evidências | true |
| `training_path` | Trilha de Treinamento | true |
| `risk_dashboard` | Painel de Risco Semáforo | true |
| `auto_actions` | Ações Automáticas | true |
| `checklists` | Checklists por Tipo | true |
| `advanced_filters` | Filtros Avançados | true |
| `digital_minutes` | Livro de Atas Digital | true |
| `ai_assistant` | Assistente IA | false (opt-in) |
| `complaint_sla` | Denúncias com SLA | true |
| `comm_registry` | Registro de Comunicação | true |

---

## 1️⃣ CENTRO DE EVIDÊNCIAS (Dossiê por Campanha)

### Collection: `campaign_dossiers`
```javascript
{
  "id": "string",
  "tenant_id": "string",
  "campaign_id": "string",
  "campaign_name": "string",
  
  // Metadados da Campanha
  "dispatch_info": {
    "sent_at": datetime,
    "sent_by": "string",
    "sent_by_name": "string",
    "method": "link|qrcode|whatsapp|email",
    "target_sectors": ["string"],
    "target_roles": ["string"],
    "target_shifts": ["string"]
  },
  
  // Métricas
  "metrics": {
    "total_invited": number,
    "total_responses": number,
    "adhesion_rate": number,
    "avg_score": number,
    "risk_distribution": {
      "low": number,
      "medium": number,
      "high": number
    }
  },
  
  // Relatórios
  "reports": {
    "generated_at": datetime,
    "generated_by": "string",
    "pdf_path": "string",
    "signed": boolean,
    "signed_at": datetime,
    "signed_by": "string",
    "signature_hash": "string"
  },
  
  // Plano de Ação Vinculado
  "action_plan": {
    "id": "string",
    "total_items": number,
    "completed_items": number,
    "status": "pending|in_progress|completed"
  },
  
  // Reavaliações
  "reevaluations": [{
    "campaign_id": "string",
    "campaign_name": "string",
    "date": datetime,
    "score_change": number
  }],
  
  // Anexos
  "attachments": [{
    "id": "string",
    "name": "string",
    "type": "string",
    "url": "string",
    "uploaded_at": datetime,
    "uploaded_by": "string"
  }],
  
  "created_at": datetime,
  "updated_at": datetime
}
```

### Rotas API:
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/evidence/dossier/{campaign_id}` | Obter dossiê da campanha |
| POST | `/api/evidence/dossier/{campaign_id}/generate` | Gerar/atualizar dossiê |
| POST | `/api/evidence/dossier/{campaign_id}/sign` | Assinar dossiê |
| POST | `/api/evidence/dossier/{campaign_id}/attachment` | Adicionar anexo |
| GET | `/api/evidence/dossier/{campaign_id}/pdf` | Exportar PDF único |
| GET | `/api/evidence/dossiers/{tenant_id}` | Listar todos os dossiês |

### Telas Frontend:
- `/dashboard/empresa/evidencias` - Lista de dossiês
- `/dashboard/empresa/evidencias/:campaignId` - Detalhe do dossiê

---

## 2️⃣ TRILHA DE TREINAMENTO COM PROGRESSO

### Collection: `training_modules`
```javascript
{
  "id": "string",
  "order": number,
  "title": "string",
  "description": "string",
  "duration_minutes": number,
  "videos": [{
    "id": "string",
    "order": number,
    "title": "string",
    "description": "string",
    "duration_minutes": number,
    "video_url": "string",
    "thumbnail_url": "string"
  }],
  "quiz": {
    "questions": [{
      "id": "string",
      "question": "string",
      "options": ["string"],
      "correct_index": number
    }],
    "passing_score": number // porcentagem mínima
  },
  "is_active": boolean,
  "created_at": datetime
}
```

### Collection: `training_progress`
```javascript
{
  "id": "string",
  "tenant_id": "string",
  "user_id": "string",
  "user_name": "string",
  "module_id": "string",
  "videos_completed": ["video_id"],
  "quiz_attempts": [{
    "attempted_at": datetime,
    "score": number,
    "passed": boolean,
    "answers": {}
  }],
  "completed": boolean,
  "completed_at": datetime,
  "certificate_id": "string",
  "started_at": datetime,
  "updated_at": datetime
}
```

### Collection: `training_certificates`
```javascript
{
  "id": "string", // Formato: CERT-YYYY-XXXXX
  "tenant_id": "string",
  "user_id": "string",
  "user_name": "string",
  "module_id": "string",
  "module_title": "string",
  "quiz_score": number,
  "issued_at": datetime,
  "validation_hash": "string"
}
```

### Módulos Pré-definidos (20 vídeos):
1. **Módulo 1: Introdução à NR-1** (4 vídeos)
2. **Módulo 2: Riscos Psicossociais** (4 vídeos)
3. **Módulo 3: Gestão de Campanhas** (4 vídeos)
4. **Módulo 4: Planos de Ação** (4 vídeos)
5. **Módulo 5: Evidências e Auditoria** (4 vídeos)

### Rotas API:
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/training/modules` | Listar módulos |
| GET | `/api/training/modules/{id}` | Detalhe do módulo |
| POST | `/api/training/progress/video` | Marcar vídeo como visto |
| POST | `/api/training/progress/quiz` | Submeter quiz |
| GET | `/api/training/progress/{user_id}` | Progresso do usuário |
| GET | `/api/training/certificate/{id}` | Validar certificado |
| GET | `/api/training/certificate/{id}/pdf` | Download certificado |

### Telas Frontend:
- `/dashboard/empresa/treinamentos` - Lista de módulos
- `/dashboard/empresa/treinamentos/:moduleId` - Player + Quiz
- `/dashboard/empresa/treinamentos/certificados` - Meus certificados

---

## 3️⃣ PAINEL RISCO POR SETOR (Semáforo + Tendência)

### Collection: `sector_risk_snapshots`
```javascript
{
  "id": "string",
  "tenant_id": "string",
  "sector_id": "string",
  "sector_name": "string",
  "snapshot_date": datetime,
  "metrics": {
    "avg_score": number,
    "risk_level": "low|medium|high",
    "total_responses": number,
    "risk_distribution": {
      "low": number,
      "medium": number,
      "high": number
    }
  },
  "top_factors": [{
    "category": "string",
    "score": number,
    "label": "string"
  }],
  "created_at": datetime
}
```

### Cálculos de Tendência:
- **30 dias**: Comparação com snapshot de 30 dias atrás
- **60 dias**: Comparação com snapshot de 60 dias atrás
- **90 dias**: Comparação com snapshot de 90 dias atrás

### Rotas API:
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/risk/sectors/{tenant_id}` | Painel de risco por setor |
| GET | `/api/risk/sectors/{tenant_id}/trend` | Tendências 30/60/90 |
| GET | `/api/risk/sector/{sector_id}/history` | Histórico do setor |
| POST | `/api/risk/snapshot/generate` | Gerar snapshot (cron) |

### Telas Frontend:
- `/dashboard/empresa/risco-setores` - Painel Semáforo

---

## 4️⃣ AÇÕES AUTOMÁTICAS PARA RISCO ALTO

### Collection: `auto_action_rules`
```javascript
{
  "id": "string",
  "tenant_id": "string",
  "name": "string",
  "trigger": {
    "type": "risk_level|score_threshold|trend",
    "condition": {
      "risk_level": "high",
      "score_below": number,
      "trend_decline": number
    }
  },
  "actions": [{
    "type": "create_task|suggest_intervention|schedule_reevaluation|notify",
    "config": {
      "task_title": "string",
      "task_assignee": "string",
      "intervention_type": "string",
      "reevaluation_days": number,
      "notify_roles": ["string"]
    }
  }],
  "is_active": boolean,
  "created_at": datetime
}
```

### Collection: `auto_action_log`
```javascript
{
  "id": "string",
  "tenant_id": "string",
  "rule_id": "string",
  "rule_name": "string",
  "triggered_by": {
    "campaign_id": "string",
    "sector_id": "string",
    "risk_level": "string",
    "score": number
  },
  "actions_executed": [{
    "type": "string",
    "result": "success|failed",
    "details": {}
  }],
  "triggered_at": datetime
}
```

### Intervenções Padrão:
1. **Risco Alto - Setor**: Criar tarefa para RH avaliar
2. **Risco Alto - Individual**: Sugerir encaminhamento telepsicologia
3. **Declínio > 10%**: Agendar reavaliação em 30 dias
4. **Primeiro Alto Risco**: Notificar gestores

### Rotas API:
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/auto-actions/rules/{tenant_id}` | Listar regras |
| POST | `/api/auto-actions/rules` | Criar regra |
| PUT | `/api/auto-actions/rules/{id}` | Atualizar regra |
| DELETE | `/api/auto-actions/rules/{id}` | Excluir regra |
| GET | `/api/auto-actions/log/{tenant_id}` | Log de execuções |
| POST | `/api/auto-actions/execute` | Executar manualmente |

### Telas Frontend:
- `/dashboard/empresa/automacoes` - Gerenciar regras

---

## 5️⃣ CHECKLISTS POR TIPO DE EMPRESA

### Collection: `checklist_templates`
```javascript
{
  "id": "string",
  "name": "string",
  "description": "string",
  "company_type": "industria|call_center|prefeitura|hospital|varejo|escritorio|outros",
  "icon": "string",
  "sections": [{
    "id": "string",
    "title": "string",
    "items": [{
      "id": "string",
      "text": "string",
      "required": boolean,
      "help_text": "string"
    }]
  }],
  "is_system": boolean, // template do sistema
  "created_by": "string",
  "created_at": datetime
}
```

### Collection: `company_checklists`
```javascript
{
  "id": "string",
  "tenant_id": "string",
  "template_id": "string",
  "name": "string",
  "items": [{
    "id": "string",
    "section_id": "string",
    "text": "string",
    "completed": boolean,
    "completed_at": datetime,
    "completed_by": "string",
    "evidence_url": "string",
    "notes": "string"
  }],
  "progress": {
    "total": number,
    "completed": number,
    "percentage": number
  },
  "status": "in_progress|completed",
  "created_at": datetime,
  "updated_at": datetime
}
```

### Templates Pré-definidos:
1. **Indústria**: Foco em EPIs, turnos, ruído, calor
2. **Call Center**: Foco em metas, pausas, ergonomia
3. **Prefeitura**: Foco em atendimento público, processos
4. **Hospital**: Foco em plantões, estresse, carga emocional
5. **Varejo**: Foco em atendimento, metas, jornada
6. **Escritório**: Foco em ergonomia, carga cognitiva

### Rotas API:
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/checklists/templates` | Listar templates |
| POST | `/api/checklists/templates` | Criar template customizado |
| GET | `/api/checklists/{tenant_id}` | Checklists da empresa |
| POST | `/api/checklists` | Criar checklist |
| PUT | `/api/checklists/{id}/item/{item_id}` | Marcar item |

### Telas Frontend:
- `/dashboard/empresa/checklists` - Lista e progresso
- `/dashboard/empresa/checklists/:id` - Detalhe do checklist

---

## 6️⃣ FILTROS POR TURNO/UNIDADE/CARGO

### Endpoints Existentes Atualizados:
Adicionar query params: `?shift_id=&unit_id=&role_id=&sector_id=`

### Collection: `comparative_reports`
```javascript
{
  "id": "string",
  "tenant_id": "string",
  "campaign_id": "string",
  "type": "by_shift|by_unit|by_role|by_sector",
  "data": [{
    "group_id": "string",
    "group_name": "string",
    "avg_score": number,
    "total_responses": number,
    "risk_distribution": {},
    "rank": number
  }],
  "generated_at": datetime
}
```

### Rotas API:
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/reports/comparative/{campaign_id}` | Relatório comparativo |
| GET | `/api/reports/ranking/{campaign_id}` | Ranking por grupo |

### Telas Frontend:
- Componente de filtros reutilizável
- `/dashboard/empresa/comparativos` - Relatórios comparativos

---

## 7️⃣ LIVRO DE ATAS DIGITAL (Já parcialmente implementado)

### Collection: `atas` (Atualizar)
```javascript
{
  // ... campos existentes ...
  
  // Novos campos
  "auto_generated": boolean, // gerada automaticamente por ação
  "source_action_id": "string", // ID da ação que gerou
  "linked_campaign_id": "string",
  "linked_action_plan_id": "string",
  
  // Assinatura eletrônica aprimorada
  "signatures": [{
    "signer_id": "string",
    "signer_name": "string",
    "signer_role": "string",
    "signed_at": datetime,
    "signature_hash": "string",
    "ip_address": "string"
  }],
  "requires_signatures": ["role"], // roles que precisam assinar
  "signature_status": "pending|partial|complete"
}
```

### Geração Automática de Atas:
- Ao concluir item do plano de ação
- Ao encerrar campanha
- Ao realizar intervenção
- Ao concluir treinamento coletivo

### Rotas API Adicionais:
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/atas/auto-generate` | Gerar ata automática |
| POST | `/api/atas/{id}/request-signature` | Solicitar assinatura |
| GET | `/api/atas/livro/{tenant_id}` | Livro completo de atas |

---

## 8️⃣ ASSISTENTE IA DE COMPLIANCE

### Collection: `ai_conversations`
```javascript
{
  "id": "string",
  "tenant_id": "string",
  "user_id": "string",
  "session_id": "string",
  "messages": [{
    "role": "user|assistant|system",
    "content": "string",
    "timestamp": datetime,
    "action_type": "explain|suggest|generate|schedule"
  }],
  "context": {
    "campaign_id": "string",
    "sector_id": "string",
    "report_type": "string"
  },
  "created_at": datetime
}
```

### Capacidades Permitidas:
| Ação | Descrição | Permitido |
|------|-----------|-----------|
| Explicar relatórios | Interpretar dados e métricas | ✅ |
| Sugerir ações | Recomendar intervenções | ✅ |
| Gerar comunicados | Criar textos para colaboradores | ✅ |
| Montar ata | Estruturar ata de reunião | ✅ |
| Criar cronograma | Sugerir datas e prazos | ✅ |
| Dar diagnóstico | Afirmar condições de saúde | ❌ PROIBIDO |
| Inventar laudo | Criar documentos médicos | ❌ PROIBIDO |

### System Prompt:
```
Você é um assistente de compliance NR-1. Você ajuda profissionais de RH a:
- Entender relatórios de risco psicossocial
- Sugerir ações baseadas em evidências
- Redigir comunicados internos
- Estruturar atas de reunião
- Criar cronogramas de ação

REGRAS ABSOLUTAS:
1. NUNCA forneça diagnósticos médicos ou psicológicos
2. NUNCA crie laudos ou atestados
3. NUNCA substitua profissionais de saúde
4. Sempre recomende buscar profissionais qualificados quando necessário
5. Base suas sugestões apenas nos dados fornecidos
```

### Rotas API:
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/ai/chat` | Enviar mensagem |
| GET | `/api/ai/sessions/{user_id}` | Histórico de sessões |
| POST | `/api/ai/generate/comunicado` | Gerar comunicado |
| POST | `/api/ai/generate/ata` | Gerar rascunho de ata |
| POST | `/api/ai/generate/cronograma` | Gerar cronograma |

### Telas Frontend:
- Widget flutuante em todas as telas
- `/dashboard/empresa/assistente` - Chat completo

---

## 9️⃣ DENÚNCIA + TRATATIVA + SLA

### Collection: `complaints` (Atualizar)
```javascript
{
  // ... campos existentes ...
  
  // SLA
  "sla": {
    "first_response_hours": number, // prazo primeira resposta
    "resolution_days": number, // prazo resolução
    "first_response_at": datetime,
    "first_response_by": "string",
    "first_response_deadline": datetime,
    "resolution_deadline": datetime,
    "sla_status": "on_time|warning|breached"
  },
  
  // Responsáveis
  "assignees": [{
    "user_id": "string",
    "user_name": "string",
    "assigned_at": datetime,
    "assigned_by": "string",
    "role": "investigator|reviewer|approver"
  }],
  
  // Histórico completo
  "timeline": [{
    "id": "string",
    "type": "status_change|message|assignment|evidence|note",
    "actor_id": "string",
    "actor_name": "string",
    "details": {},
    "timestamp": datetime
  }],
  
  // Evidências
  "evidences": [{
    "id": "string",
    "type": "document|image|audio|video|testimony",
    "name": "string",
    "url": "string",
    "uploaded_by": "string",
    "uploaded_at": datetime,
    "description": "string"
  }]
}
```

### SLAs Padrão:
| Urgência | Primeira Resposta | Resolução |
|----------|-------------------|-----------|
| Alta | 4 horas | 5 dias |
| Média | 24 horas | 15 dias |
| Baixa | 48 horas | 30 dias |

### Rotas API Adicionais:
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/complaints/sla-report/{tenant_id}` | Relatório de SLA |
| POST | `/api/complaints/{id}/assign` | Atribuir responsável |
| POST | `/api/complaints/{id}/evidence` | Adicionar evidência |
| GET | `/api/complaints/{id}/timeline` | Histórico completo |

### Telas Frontend:
- Dashboard Ouvidoria atualizado com SLA
- `/dashboard/ouvidoria/sla` - Relatório de SLA

---

## 🔟 REGISTRO DE COMUNICAÇÃO

### Collection: `communication_log`
```javascript
{
  "id": "string",
  "tenant_id": "string",
  "type": "email|sms|push|portal",
  "campaign_id": "string", // se relacionado a campanha
  "policy_id": "string", // se relacionado a política
  
  "recipients": [{
    "id": "string",
    "name": "string",
    "email": "string",
    "phone": "string"
  }],
  
  "content": {
    "subject": "string",
    "body": "string",
    "template_id": "string"
  },
  
  "delivery": {
    "sent_at": datetime,
    "sent_by": "string",
    "status": "pending|sent|delivered|failed",
    "delivery_reports": [{
      "recipient_id": "string",
      "status": "sent|delivered|opened|clicked|bounced",
      "timestamp": datetime
    }]
  },
  
  "read_confirmations": [{
    "recipient_id": "string",
    "recipient_name": "string",
    "read_at": datetime,
    "ip_address": "string"
  }],
  
  "created_at": datetime
}
```

### Rotas API:
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/communications/{tenant_id}` | Log de comunicações |
| GET | `/api/communications/{id}/confirmations` | Confirmações de leitura |
| POST | `/api/communications/send` | Enviar comunicação |
| GET | `/api/communications/report/{tenant_id}` | Relatório de entregas |

### Telas Frontend:
- `/dashboard/empresa/comunicacoes` - Log de comunicações

---

## 📁 ESTRUTURA DE ARQUIVOS

### Backend (Novos arquivos):
```
/app/backend/
├── modules/
│   ├── evidence_center.py      # Centro de Evidências
│   ├── training_module.py      # Trilha de Treinamento (atualizar)
│   ├── risk_dashboard.py       # Painel de Risco
│   ├── auto_actions.py         # Ações Automáticas
│   ├── checklists.py           # Checklists
│   ├── ai_assistant.py         # Assistente IA
│   └── communication_log.py    # Registro de Comunicação
```

### Frontend (Novas páginas):
```
/app/frontend/src/pages/
├── EvidenceCenterPage.jsx
├── EvidenceDossierPage.jsx
├── TrainingPathPage.jsx
├── TrainingModulePage.jsx
├── RiskDashboardPage.jsx
├── AutoActionsPage.jsx
├── ChecklistsPage.jsx
├── ChecklistDetailPage.jsx
├── AIAssistantPage.jsx
├── CommunicationsPage.jsx
└── SLAReportPage.jsx
```

---

## 📋 CHECKLIST DE ACEITE

### Funcionalidade 1: Centro de Evidências
- [ ] Listar dossiês por campanha
- [ ] Visualizar detalhes do dossiê
- [ ] Assinar dossiê digitalmente
- [ ] Adicionar anexos
- [ ] Exportar PDF único
- [ ] Vincular reavaliações

### Funcionalidade 2: Trilha de Treinamento
- [ ] Listar módulos
- [ ] Reproduzir vídeos
- [ ] Marcar como concluído
- [ ] Realizar quiz
- [ ] Gerar certificado
- [ ] Validar certificado por ID

### Funcionalidade 3: Painel de Risco
- [ ] Visualizar semáforo por setor
- [ ] Ver tendência 30/60/90 dias
- [ ] Identificar top fatores
- [ ] Filtrar por período

### Funcionalidade 4: Ações Automáticas
- [ ] Criar regras
- [ ] Executar ações
- [ ] Visualizar log
- [ ] Editar/desativar regras

### Funcionalidade 5: Checklists
- [ ] Escolher template
- [ ] Marcar itens
- [ ] Ver progresso
- [ ] Customizar checklist

### Funcionalidade 6: Filtros Avançados
- [ ] Filtrar por turno
- [ ] Filtrar por unidade
- [ ] Filtrar por cargo
- [ ] Ver ranking

### Funcionalidade 7: Livro de Atas
- [ ] Gerar ata automática
- [ ] Múltiplas assinaturas
- [ ] Anexar evidências
- [ ] Exportar livro completo

### Funcionalidade 8: Assistente IA
- [ ] Chat funcional
- [ ] Gerar comunicado
- [ ] Gerar rascunho de ata
- [ ] Gerar cronograma
- [ ] Bloqueio de diagnósticos

### Funcionalidade 9: Denúncias com SLA
- [ ] Configurar SLAs
- [ ] Atribuir responsáveis
- [ ] Timeline completa
- [ ] Relatório de SLA
- [ ] Alertas de prazo

### Funcionalidade 10: Registro de Comunicação
- [ ] Log de envios
- [ ] Confirmação de leitura
- [ ] Relatório de entregas
- [ ] Filtros por tipo

---

## 🚀 ORDEM DE IMPLEMENTAÇÃO

| Fase | Funcionalidades | Estimativa |
|------|-----------------|------------|
| **Fase 1** | 3 (Painel Risco), 6 (Filtros) | Backend + Frontend |
| **Fase 2** | 5 (Checklists), 10 (Comunicação) | Backend + Frontend |
| **Fase 3** | 1 (Centro Evidências), 7 (Atas) | Backend + Frontend |
| **Fase 4** | 4 (Ações Automáticas), 9 (SLA) | Backend + Frontend |
| **Fase 5** | 2 (Treinamentos), 8 (IA) | Backend + Frontend |

---

## 📹 DEMONSTRAÇÃO FINAL

### Roteiro do Vídeo (5-8 minutos):
1. **Intro** (30s): Visão geral das melhorias
2. **Painel de Risco** (1 min): Semáforo e tendências
3. **Centro de Evidências** (1 min): Dossiê completo
4. **Checklists** (45s): Templates e progresso
5. **Ações Automáticas** (45s): Regras e execução
6. **Trilha de Treinamento** (1 min): Vídeos e certificado
7. **Assistente IA** (1 min): Exemplos de uso
8. **Denúncias SLA** (45s): Prazos e timeline
9. **Comunicação** (30s): Log e confirmações
10. **Fechamento** (30s): Próximos passos

---

*Documento criado em 04/02/2026 - Dr. Line Telemedicina Empresarial*
