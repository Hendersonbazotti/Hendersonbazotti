# NR-1 SOCIAL - PRD Atualizado (26/02/2026)

## ✅ CENTRAL DE EVIDÊNCIAS NR-1 + SIMULADOR DE ASSINATURA

### Colaboradores de Teste Cadastrados

| Nome | Telefone | Email | Setor |
|------|----------|-------|-------|
| Colaborador Empresa Teste 01 | 11999990001 | colab01.teste@empresa.com | Administrativo |
| Colaborador Empresa Teste 02 | 11999990002 | colab02.teste@empresa.com | Almoxarifado |
| Colaborador Empresa Teste 03 | 11999990003 | colab03.teste@empresa.com | Atendimento ao Cliente |
| Colaborador Empresa Teste 04 | 11999990004 | colab04.teste@empresa.com | Comercial |
| Colaborador Empresa Teste 05 | 11999990005 | colab05.teste@empresa.com | Compras |
| Colaborador Empresa Teste 06 | 11999990006 | colab06.teste@empresa.com | Contabilidade |
| Colaborador Empresa Teste 07 | 11999990007 | colab07.teste@empresa.com | Controle de Qualidade |
| Colaborador Empresa Teste 08 | 11999990008 | colab08.teste@empresa.com | Controladoria |
| Colaborador Empresa Teste 09 | 11999990009 | colab09.teste@empresa.com | Engenharia |
| Colaborador Empresa Teste 10 | 11999990010 | colab10.teste@empresa.com | Expedição |

---

### Feature: Simulador de Assinatura (IMPLEMENTADO)

| Funcionalidade | Status |
|----------------|--------|
| Modal Simulador de Celular | ✅ |
| Modal Simulador de Email | ✅ |
| Canvas de desenho de assinatura | ✅ |
| Aceite LGPD obrigatório | ✅ |
| Fila de assinaturas (1/2, 2/2...) | ✅ |
| Botão "Assinar e Próximo" | ✅ |
| Barra de progresso | ✅ |
| Assinatura real via API | ✅ |
| Toast de confirmação | ✅ |

### Feature: Painel de Acompanhamento de Assinaturas

| Funcionalidade | Status |
|----------------|--------|
| Menu "Ver Assinaturas" nos documentos | ✅ |
| Estatísticas: Assinados / Pendentes / % | ✅ |
| Tabela detalhada por signatário | ✅ |
| Botão "Reenviar" para pendentes | ✅ |
| Ver imagem da assinatura | ✅ |

---

## Fluxo Completo de Teste

```
1. Acessar Central de Evidências (/dashboard/empresa/evidencias)
2. Clicar no menu (⋮) de um documento
3. Selecionar "Enviar para Assinatura"
4. Adicionar signatários da lista (clique para adicionar)
5. Clicar "Gerar Links de Assinatura"
6. Escolher: "Simular Celular" ou "Simular Email"
7. No simulador:
   - Ver nome e telefone do funcionário
   - Desenhar assinatura no canvas
   - Marcar aceite LGPD
   - Clicar "Assinar e Próximo"
   - Repetir para cada funcionário da fila
8. Ao finalizar: documento mostra "2/2" assinaturas
9. Clicar "Ver Assinaturas" para detalhamento
```

---

## Backlog

### P1 - Implementar
- [ ] Seleção por Setor (filtrar funcionários)
- [ ] Amostragem de 10% automática
- [ ] Botão "Selecionar Aleatório" (priorizar com telefone)
- [ ] Separar: Colaboradores vs Gestores
- [ ] Integração real SMS Zenvia

### P2 - Futuro
- [ ] Dashboard de assinaturas pendentes (notificações)
- [ ] Exportação de relatório de assinaturas
- [ ] UI Admin Telemedicina

---

## Arquivos Modificados

| Arquivo | Alteração |
|---------|-----------|
| `frontend/src/pages/CentralEvidenciasPage.jsx` | Adicionado Simulador de Celular/Email + Acompanhamento |

---

## Última Atualização

**Data:** 26/02/2026
**Status:** SIMULADOR DE ASSINATURA COMPLETO
**Colaboradores:** 10 cadastrados para teste
