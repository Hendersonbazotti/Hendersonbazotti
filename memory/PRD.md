# NR-1 SOCIAL - PRD Atualizado (24/02/2026)

## ETAPA 1 - CONFIGURAÇÕES E COLABORADORES

### Correções Realizadas

| Item | Problema | Solução | Arquivo |
|------|----------|---------|---------|
| Endpoint setores | Prefixo errado `/nr1-structure` | Alterado para `/nr1` | `/app/backend/routes/nr1_structure.py` |
| Rota /structure | Não existia | Adicionada rota `/company/{id}/structure` | `/app/backend/routes/nr1_structure.py` |
| Cadastro colaborador | Campos errados (nome_completo vs nome) | Mapeamento correto frontend→backend | `/app/frontend/src/pages/ColaboradoresPage.jsx` |
| Resposta MongoDB | ObjectId não serializável | Removido `_id` antes de retornar | `/app/backend/routes/empresa_colaboradores.py` |
| Campo cargo | Não existia no form | Adicionado dropdown de cargo | `/app/frontend/src/pages/ColaboradoresPage.jsx` |

### Status: ✅ ETAPA 1 OK

---

## ETAPA 2 - CONVITE, SENHA E CSV

### Funcionalidades Implementadas

| Funcionalidade | Descrição | Arquivos |
|----------------|-----------|----------|
| Gerar convite | POST `/empresa/{id}/colaboradores/{id}/gerar-convite` | Backend: `empresa_colaboradores.py` |
| Senha provisória | Gerada automaticamente com hash bcrypt | Backend: `empresa_colaboradores.py` |
| must_change_password | Flag para forçar troca no primeiro login | Backend: `auth.py`, Frontend: `AuthContext.js` |
| Copiar convite | Botão na lista de colaboradores | Frontend: `ColaboradoresPage.jsx` |
| Exportar CSV | GET `/empresa/{id}/colaboradores/export-csv` | Backend: `empresa_colaboradores.py` |
| Trocar senha | POST `/auth/change-password` | Backend: `auth.py` |

### Status: ✅ ETAPA 2 OK

---

## Arquivos Alterados

### Backend
- `/app/backend/routes/nr1_structure.py` - Prefixo e rota /structure
- `/app/backend/routes/empresa_colaboradores.py` - Convite, CSV, _id fix
- `/app/backend/routes/auth.py` - Change password, must_change_password

### Frontend
- `/app/frontend/src/pages/ColaboradoresPage.jsx` - Cargo, convite, CSV
- `/app/frontend/src/context/AuthContext.js` - changePassword, mustChangePassword

---

## Checklist de Validação (12 Passos)

### Configurações (/empresa/configuracoes)
1. [ ] Login como empresa: hendersonbazotti+nr1@gmail.com
2. [ ] Ir para /empresa/configuracoes
3. [ ] Criar setor "Teste Manual" → clicar Salvar
4. [ ] Criar cargo "Teste Cargo" → clicar Salvar
5. [ ] Apertar F5 → dados devem permanecer

### Colaboradores (/empresa/colaboradores)
6. [ ] Ir para /empresa/colaboradores
7. [ ] Clicar "Adicionar Colaborador"
8. [ ] Preencher: nome, CPF válido, email, telefone, setor, turno, cargo
9. [ ] Clicar "Cadastrar" → colaborador aparece na lista
10. [ ] Clicar ícone de copiar (📋) → convite copiado com senha
11. [ ] Clicar "Exportar CSV" → arquivo baixa

### Portal do Colaborador
12. [ ] Colaborador faz login → forçado a trocar senha (se must_change_password=true)

---

## Credenciais de Teste

| Perfil | Email | Senha | Painel |
|--------|-------|-------|--------|
| Admin | hendersonbazotti@gmail.com | *** | NR-1 SOCIAL |
| Empresa | hendersonbazotti+nr1@gmail.com | *** | Painel Empresa |

---

## Status Final

| Etapa | Status |
|-------|--------|
| ETAPA 1 (Configurações) | ✅ OK |
| ETAPA 2 (Convite/CSV) | ✅ OK |

---

## Pendências Futuras

- [ ] Tela de troca de senha obrigatória no Portal do Colaborador
- [ ] Status "Completo/Pendente" visual na lista de colaboradores
- [ ] Envio automático do convite por email
