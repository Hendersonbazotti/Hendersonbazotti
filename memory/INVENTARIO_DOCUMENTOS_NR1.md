# INVENTÁRIO DE DOCUMENTOS E EVIDÊNCIAS - NR-1 SOCIAL
## Documento de Padronização v1.0 - 05/Março/2026

---

## 1. MAPA DE PÁGINAS QUE GERAM DOCUMENTOS

### Dashboard Empresa - Páginas com Geração de Documentos

| # | Página | Rota | Documentos Gerados | É Evidência? | Exige Assinatura? | Destino Final | Nome Padrão do Arquivo | Observação |
|---|--------|------|-------------------|--------------|-------------------|---------------|------------------------|------------|
| 1 | **Campanha Avaliação de Risco** | `/empresa/nr1/avaliacao` | Relatório de Risco NR-1 | **SIM** | **SIM** (RH + Gestor + SESMT) | Documentos em Trânsito → Evidências | `AAAA-MM-DD__RELATORIO-NR1__CAMPANHA-{id}__EMPRESA-{nome}` | Relatório oficial da avaliação psicossocial |
| 2 | **Documentos em Trânsito** | `/dashboard/empresa/documentos-transito` | Ata de Abertura, Relatório de Risco, Plano de Ação | **SIM** | **SIM** | Própria página → Evidências | `AAAA-MM-DD__ATA-ABERTURA__CAMPANHA-{id}__EMPRESA-{nome}` | Hub de documentos aguardando assinatura |
| 3 | **Reuniões e Atas** | `/empresa/reunioes` | Atas de Reunião (Plano de Ação, Revisão KPI, Incidente) | **SIM** | **SIM** (Participantes) | Documentos em Trânsito → Evidências | `AAAA-MM-DD__ATA-{tipo}__SETOR-{nome}__EMPRESA-{nome}` | Atas de reuniões formais |
| 4 | **Plano de Ação** | (sub-página de reuniões) | Plano de Ação com evidências | **SIM** | **SIM** (Colaboradores do setor) | Documentos em Trânsito → Evidências | `AAAA-MM-DD__PLANO-ACAO__SETOR-{nome}__CAMPANHA-{id}` | Planos de ação por setor de risco |
| 5 | **Central de Evidências** | `/dashboard/empresa/evidencias` | Documentos manuais criados pelo RH | **SIM** | **DEPENDE** (configurável) | Própria página (é o destino final) | `AAAA-MM-DD__{tipo}__SETOR-{nome}__EMPRESA-{nome}` | Dossiê auditável |
| 6 | **Campanhas/Evidências/Trilhas (Arquivo)** | `/dashboard/empresa/arquivo-campanhas` | PDFs de documentos arquivados, Dossiê completo | **SIM** (já arquivado) | **JÁ ASSINADO** | Própria página (consulta) | N/A (já nomeado) | Consulta de campanhas encerradas |
| 7 | **Biblioteca de Evidências** | `/dashboard/empresa/biblioteca-evidencias` | Templates de evidências (modelos) | **NÃO** | **NÃO** | Só página (referência) | N/A | Templates para orientar coleta |
| 8 | **Políticas e Comunicados** | `/dashboard/empresa/politicas` | Políticas corporativas | **SIM** | **SIM** (ciência dos colaboradores) | Própria página → Evidências | `AAAA-MM-DD__POLITICA-{nome}__EMPRESA-{nome}` | Políticas de conformidade |
| 9 | **Treinamento de Gestores** | `/dashboard/empresa/treinamento-gestores` | Certificados de conclusão | **SIM** | **NÃO** | Evidências (automático) | `AAAA-MM-DD__CERTIFICADO-TREINAMENTO__GESTOR-{nome}` | Comprovantes de capacitação |
| 10 | **Gestão de Colaboradores** | `/dashboard/empresa/colaboradores` | Lista de colaboradores (CSV/Excel) | **NÃO** | **NÃO** | Download direto | `colaboradores_EMPRESA_AAAA-MM-DD.csv` | Exportação administrativa |

---

## 2. CLASSIFICAÇÃO DE DOCUMENTOS

### Legenda de Status:
- 🟢 **Implementado corretamente**
- 🟡 **Implementado parcialmente** (precisa ajustes)
- 🔴 **Não implementado** (precisa criar)

### Documentos do Sistema:

| Documento | Tipo | Evidência? | Assinatura? | Status Atual | Ação Necessária |
|-----------|------|------------|-------------|--------------|-----------------|
| Relatório de Risco NR-1 | RELATÓRIO | SIM | SIM | 🟢 | Funcional - tem botão "Enviar para Assinatura" e "Arquivar" |
| Ata de Abertura de Campanha | ATA | SIM | SIM | 🟡 | Gera em Documentos em Trânsito, mas não tem fluxo completo de assinatura |
| Plano de Ação por Setor | PLANO | SIM | SIM | 🟡 | Gera links de assinatura mas não integra com Documentos em Trânsito |
| Ata de Reunião | ATA | SIM | SIM | 🟡 | Tem geração PDF e assinatura, mas não vai para Documentos em Trânsito |
| Política Corporativa | POLITICA | SIM | SIM (ciência) | 🟡 | Existe mas não tem fluxo de assinatura padronizado |
| Certificado de Treinamento | CERTIFICADO | SIM | NÃO | 🟡 | Gera certificado mas não arquiva automaticamente em Evidências |
| Documento Manual (RH) | OUTRO | SIM | CONFIGURÁVEL | 🟢 | Central de Evidências permite criar e assinar |
| Template de Evidência | TEMPLATE | NÃO | NÃO | 🟢 | Apenas modelo de referência |
| Dossiê de Campanha | DOSSIE | SIM | JÁ ASSINADO | 🟢 | Consolidação de documentos já arquivados |

---

## 3. FLUXO OFICIAL EM 10 PASSOS

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    FLUXO OFICIAL DE DOCUMENTOS NR-1 SOCIAL                   │
└─────────────────────────────────────────────────────────────────────────────┘

PASSO 1: GERAÇÃO DO DOCUMENTO
├── Origem: Página específica (Avaliação NR-1, Reuniões, Plano de Ação, etc.)
├── Ação: Usuário clica em "Gerar Documento" ou "Gerar Relatório"
└── Resultado: Documento criado na collection `evidencias_documentos` com status="rascunho"

PASSO 2: CLASSIFICAÇÃO AUTOMÁTICA
├── Sistema verifica se documento EXIGE ASSINATURA
│   ├── SIM → Mostra botão "Enviar para Assinatura"
│   └── NÃO → Mostra botão "Arquivar em Evidências"
└── Status do documento: "pendente"

PASSO 3: ENVIO PARA ASSINATURA (se aplicável)
├── Usuário clica em "Enviar para Assinatura"
├── Modal abre para selecionar signatários (nome, email, WhatsApp)
├── Documento entra AUTOMATICAMENTE em "Documentos em Trânsito"
└── Status: "enviado"

PASSO 4: REGISTRO DO ENVIO
├── Cria registro em `solicitacoes_assinatura` com:
│   ├── documento_id
│   ├── signatario (nome, email, telefone)
│   ├── canal (email/whatsapp/sms)
│   ├── enviado_em (timestamp)
│   ├── token (único para assinatura)
│   └── tentativas: 1
└── Log gravado em `audit_logs_evidencias`

PASSO 5: NOTIFICAÇÃO AO SIGNATÁRIO
├── Sistema envia notificação pelo canal escolhido
├── Link único com token de assinatura
└── Status da solicitação: "aguardando_assinatura"

PASSO 6: ASSINATURA DIGITAL
├── Signatário acessa link e assina
├── Sistema grava IP, user-agent, timestamp
├── Atualiza `solicitacoes_assinatura` com status="assinado"
└── Se TODOS signatários assinaram → documento status="assinado"

PASSO 7: DOCUMENTO EM TRÂNSITO - MONITORAMENTO
├── Página "Documentos em Trânsito" mostra:
│   ├── Documentos com status: enviado, aguardando, assinado, recusado, expirado
│   ├── Botão "Reenviar" (se expirado)
│   ├── Botão "Visualizar" (conferência)
│   └── Botão "Arquivar em Evidências" (quando assinado)
└── Não gera documentos novos - apenas monitora

PASSO 8: ARQUIVAMENTO EM EVIDÊNCIAS
├── Usuário clica "Arquivar em Evidências"
├── Sistema:
│   ├── Atualiza documento com status="arquivado", imutavel=true
│   ├── Grava archived_at (timestamp)
│   ├── Grava origem (página que gerou)
│   ├── Grava observação obrigatória
│   └── Documento sai da fila ativa de "Documentos em Trânsito"
└── Documento agora está na "Central de Evidências"

PASSO 9: EVIDÊNCIA AUDITÁVEL
├── Documento na Central de Evidências tem:
│   ├── ID único e imutável
│   ├── Data/hora de chegada
│   ├── Origem (página que gerou)
│   ├── Tipo (RELATÓRIO/ATA/PLANO/CERTIFICADO/POLITICA/OUTRO)
│   ├── Campanha/Ciclo vinculado
│   ├── Setor/Departamento
│   ├── Status: Assinado / Não exige assinatura
│   ├── Observação obrigatória
│   └── Todas as assinaturas coletadas
└── Documento NÃO pode ser editado ou excluído

PASSO 10: CONSULTA E EXPORTAÇÃO
├── Página "Arquivo de Campanhas" permite:
│   ├── Visualizar histórico de campanhas encerradas
│   ├── Download de documentos individuais (PDF)
│   └── Download de Dossiê completo (ZIP/PDF consolidado)
└── Todas as ações são logadas para auditoria
```

---

## 4. COLLECTIONS DO BANCO DE DADOS

| Collection | Função | Campos Principais |
|------------|--------|-------------------|
| `evidencias_documentos` | Armazena todos os documentos | id, company_id, tipo, titulo, conteudo, status, origem, campanha_id, setor_id, created_at, updated_at, archived_at, imutavel |
| `solicitacoes_assinatura` | Controla envios para assinatura | id, documento_id, signatario, canal, token, status, enviado_em, assinado_em, tentativas, ip, user_agent |
| `evidencias_assinaturas` | Armazena assinaturas coletadas | id, documento_id, signatario_nome, signatario_email, assinado_em, ip, hash_assinatura |
| `trilhas_evidencias` | Agrupa evidências por campanha | id, company_id, campanha_id, nome, documentos[], status, created_at |
| `audit_logs_evidencias` | Log de todas as ações | id, action, documento_id, user_id, timestamp, details |

---

## 5. ALTERAÇÕES NECESSÁRIAS

### 5.1 PÁGINAS A MODIFICAR

| Página | Arquivo | Alteração Necessária | Prioridade |
|--------|---------|---------------------|------------|
| Reuniões e Atas | `EmpresaAtasReuniao.jsx` | Integrar com "Documentos em Trânsito" após geração de PDF | 🔴 ALTA |
| Plano de Ação | `EmpresaPlanoAcao.jsx` | Enviar para "Documentos em Trânsito" após gerar links | 🔴 ALTA |
| Documentos em Trânsito | `DocumentosTransitoPage.jsx` | Remover botão "Gerar Documento" - deve ser apenas hub de acompanhamento | 🟡 MÉDIA |
| Central de Evidências | `CentralEvidenciasPage.jsx` | Adicionar campos obrigatórios no arquivamento | 🟡 MÉDIA |
| Treinamento de Gestores | `TreinamentoGestoresPage.jsx` | Auto-arquivar certificados em Evidências | 🟡 MÉDIA |
| Políticas | `EmpresaPoliticas.jsx` | Padronizar fluxo de assinatura (ciência) | 🟡 MÉDIA |

### 5.2 BACKEND - ROTAS A MODIFICAR

| Rota | Arquivo | Alteração |
|------|---------|-----------|
| `POST /api/meetings/{id}/ata/gerar` | `meetings.py` | Criar documento em `evidencias_documentos` e enviar para Documentos em Trânsito |
| `POST /api/plano-acao/{setor}/gerar-links` | `plano_acao.py` ou `meetings.py` | Criar solicitação em `solicitacoes_assinatura` |
| `POST /api/documentos-transito/gerar/*` | `documentos_transito.py` | REMOVER ou transformar em endpoint de consulta apenas |
| `POST /api/evidencias/arquivar` | `central_evidencias.py` | Adicionar validação de campos obrigatórios |

### 5.3 CAMPOS A ADICIONAR

```javascript
// evidencias_documentos - campos obrigatórios
{
  id: "uuid",
  company_id: "string",
  tipo: "RELATÓRIO|ATA|PLANO|CERTIFICADO|POLITICA|OUTRO",
  titulo: "string",
  conteudo: {}, // JSON com dados do documento
  status: "rascunho|pendente|enviado|aguardando|assinado|arquivado|recusado|expirado",
  origem: "avaliacao-nr1|reunioes|plano-acao|treinamento|politicas|manual",
  campanha_id: "string|null",
  setor_id: "string|null",
  setor_nome: "string|null",
  observacao: "string", // OBRIGATÓRIO ao arquivar
  exige_assinatura: true|false,
  signatarios_esperados: 3,
  signatarios_assinados: 0,
  created_at: "ISO timestamp",
  updated_at: "ISO timestamp",
  archived_at: "ISO timestamp|null",
  imutavel: true|false,
  arquivo_nome: "AAAA-MM-DD__TIPO__CAMPANHA__SETOR__EMPRESA.pdf"
}

// solicitacoes_assinatura - campos
{
  id: "uuid",
  documento_id: "string",
  signatario: {
    nome: "string",
    email: "string",
    telefone: "string",
    cargo: "string"
  },
  canal: "email|whatsapp|sms",
  token: "uuid único",
  status: "pendente|enviado|aguardando|assinado|recusado|expirado",
  enviado_em: "ISO timestamp",
  assinado_em: "ISO timestamp|null",
  tentativas: 1,
  ultimo_envio: "ISO timestamp",
  ip_assinatura: "string|null",
  user_agent: "string|null"
}
```

---

## 6. VALIDAÇÕES DE DUPLICIDADE

### 6.1 Colaboradores (OBRIGATÓRIO)

```python
# Validação ao cadastrar colaborador
async def validar_colaborador_unico(db, empresa_id: str, cpf: str, email: str, telefone: str):
    # CPF único na empresa
    if await db.colaboradores.find_one({"empresa_id": empresa_id, "cpf": cpf}):
        raise HTTPException(400, "CPF já cadastrado nesta empresa")
    
    # Email único na empresa
    if await db.colaboradores.find_one({"empresa_id": empresa_id, "email": email.lower()}):
        raise HTTPException(400, "E-mail já utilizado nesta empresa")
    
    # WhatsApp único na empresa
    telefone_limpo = re.sub(r'\D', '', telefone)
    if await db.colaboradores.find_one({"empresa_id": empresa_id, "telefone": {"$regex": telefone_limpo}}):
        raise HTTPException(400, "WhatsApp já utilizado nesta empresa")
```

### 6.2 Empresas (OBRIGATÓRIO)

```python
# Validação ao cadastrar empresa
async def validar_empresa_unica(db, cnpj: str, email: str, whatsapp: str):
    cnpj_limpo = re.sub(r'\D', '', cnpj)
    
    # CNPJ único global
    if await db.empresas.find_one({"cnpj": cnpj_limpo}):
        raise HTTPException(400, "CNPJ já cadastrado no sistema")
    
    # Email principal único
    if await db.empresas.find_one({"email": email.lower()}):
        raise HTTPException(400, "E-mail já utilizado por outra empresa")
    
    # WhatsApp principal único
    whatsapp_limpo = re.sub(r'\D', '', whatsapp)
    if await db.empresas.find_one({"whatsapp": {"$regex": whatsapp_limpo}}):
        raise HTTPException(400, "WhatsApp já utilizado por outra empresa")
```

---

## 7. PADRÃO DE NOMENCLATURA DE ARQUIVOS

### Formato:
```
AAAA-MM-DD__TIPO__IDENTIFICADOR__SETOR__EMPRESA__ID.pdf
```

### Exemplos:
```
2026-03-05__RELATORIO-NR1__CAMPANHA-e46170ae__GERAL__EMPRESA-TESTE__doc-abc123.pdf
2026-03-05__ATA-ABERTURA__CAMPANHA-e46170ae__GERAL__EMPRESA-TESTE__doc-def456.pdf
2026-03-05__PLANO-ACAO__CAMPANHA-e46170ae__TI__EMPRESA-TESTE__doc-ghi789.pdf
2026-03-05__ATA-REVISAO-KPI__REUNIAO-123__FINANCEIRO__EMPRESA-TESTE__doc-jkl012.pdf
2026-03-05__CERTIFICADO__TREINAMENTO-NR1__JOAO-SILVA__EMPRESA-TESTE__cert-mno345.pdf
2026-03-05__POLITICA__ASSEDIO-MORAL__GERAL__EMPRESA-TESTE__pol-pqr678.pdf
```

---

## 8. RESUMO EXECUTIVO

### O que funciona hoje:
- ✅ Geração de Relatório NR-1 com assinatura e arquivamento
- ✅ Central de Evidências como dossiê auditável
- ✅ Documentos em Trânsito como hub de acompanhamento

### O que precisa ser ajustado (PRIORIDADE ALTA):
1. 🔴 **Atas de Reunião** → Integrar com Documentos em Trânsito
2. 🔴 **Plano de Ação** → Integrar com Documentos em Trânsito
3. 🔴 **Documentos em Trânsito** → Remover geração de documentos (apenas hub)
4. 🔴 **Validação de duplicidade** → Implementar em colaboradores e empresas

### O que precisa ser ajustado (PRIORIDADE MÉDIA):
5. 🟡 **Certificados de Treinamento** → Auto-arquivar em Evidências
6. 🟡 **Políticas** → Padronizar fluxo de assinatura
7. 🟡 **Campos obrigatórios** → Observação ao arquivar

---

**Documento preparado por:** Agente E1
**Data:** 05/03/2026
**Status:** AGUARDANDO APROVAÇÃO PARA IMPLEMENTAÇÃO
