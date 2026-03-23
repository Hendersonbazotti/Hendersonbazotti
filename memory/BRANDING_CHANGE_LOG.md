# 🔄 REGISTRO DE MUDANÇA DE MARCA - NR-1 SOCIAL

**Data da alteração**: 06/02/2026
**Alteração**: CONTABILIDADE NR-1 → NR-1 SOCIAL
**Domínio**: nr1.com.br → nr.social.br

---

## 📋 COMANDOS EXECUTADOS

Para refazer esta alteração, execute os seguintes comandos na ordem:

```bash
# 1. Substituir "CONTABILIDADE NR-1" por "NR-1 SOCIAL" em todos os arquivos frontend
find /app/frontend/src -type f \( -name "*.js" -o -name "*.jsx" \) -exec sed -i 's/CONTABILIDADE NR-1/NR-1 SOCIAL/g' {} \;

# 2. Substituir domínios de email
find /app/frontend/src /app/backend -type f \( -name "*.js" -o -name "*.jsx" -o -name "*.py" \) -exec sed -i 's/contabilidadenr1\.com\.br/nr.social.br/g' {} \;

# 3. Substituir domínio principal
find /app/frontend/src /app/backend -type f \( -name "*.js" -o -name "*.jsx" -o -name "*.py" \) -exec sed -i 's/nr1\.com\.br/nr.social.br/g' {} \;

# 4. Substituir variação com C maiúsculo
find /app/frontend/src -type f \( -name "*.js" -o -name "*.jsx" \) -exec sed -i 's/Contabilidade NR-1/NR-1 Social/g' {} \;

# 5. Atualizar server.py
sed -i 's/CONTABILIDADE NR-1/NR-1 SOCIAL/g' /app/backend/server.py
sed -i 's/ContabilidadeNR1/NR1Social/g' /app/backend/server.py

# 6. Atualizar email_module.py
sed -i 's/CONTABILIDADE NR-1/NR-1 SOCIAL/g' /app/backend/email_module.py

# 7. Atualizar routers do backend
sed -i 's/contabilidadenr1\.com\.br/nr.social.br/g' /app/backend/routers/*.py
sed -i 's/nr1\.com\.br/nr.social.br/g' /app/backend/routers/*.py
sed -i 's/CONTABILIDADE NR-1/NR-1 SOCIAL/g' /app/backend/routers/*.py

# 8. Reiniciar backend
sudo supervisorctl restart backend
```

---

## 📁 ARQUIVOS AFETADOS

### Frontend (32 arquivos):
| Arquivo | Alteração |
|---------|-----------|
| EmpresasPage.js | Header, Footer |
| AceiteLGPDPage.js | Textos legais LGPD, email lgpd@nr.social.br |
| AceitePage.js | Texto de consentimento |
| AdminEmails.js | Sidebar, EMAIL_FROM_NAME |
| AdminTreinamentos.js | Sidebar |
| AutomationPage.js | Sidebar |
| CRMPage.js | Email template, assinatura |
| Comissoes.js | Sidebar |
| ContabilidadeEstrategica.js | Header, Footer |
| ContabilidadeObrigado.js | Logo text |
| ContractsAdmin.js | Sidebar |
| DashboardAdmin.js | Header |
| DashboardConfiguracoes.js | Sidebar |
| DashboardContabilidade.js | Sidebar |
| DashboardEmpresa.js | Código PIX |
| DashboardInadimplencia.js | Sidebar |
| DashboardRelatorios.js | Sidebar |
| DashboardRepresentante.js | Sidebar |
| DashboardResgates.js | Sidebar |
| EmpresaAplicacoes.js | Sidebar |
| EmpresaDetalhes.js | Sidebar |
| EmpresaFinanceiro.js | Sidebar |
| EmpresaNR1.js | Sidebar |
| EmpresaTreinamentos.js | Sidebar |
| LGPDSegurancaPage.js | Email suporte@nr.social.br |
| MaterialsAdmin.js | Sidebar |
| NR1PsicossocialPage.js | Header, Footer |
| OwnershipAdmin.js | Sidebar |
| ParaContabilidadesPage.js | Header, Footer |
| Planos.js | Header, Footer |
| SejaRepresentantePage.js | Header, Footer |
| TelemedicinePage.js | Header, Footer |
| TreinamentoOnboardingPage.js | Email suporte@nr.social.br |

### Backend (6 arquivos):
| Arquivo | Alteração |
|---------|-----------|
| server.py | Templates de email, assinaturas |
| email_module.py | Templates HTML de email |
| routers/checkout.py | PDFs gerados |
| routers/diagnostico.py | Relatórios |
| routers/leadmagnet.py | Emails de lead magnet |
| routers/public.py | Páginas públicas |

---

## 📧 EMAILS ALTERADOS

| Email Antigo | Email Novo |
|--------------|------------|
| suporte@contabilidadenr1.com.br | suporte@nr.social.br |
| lgpd@nr1.com.br | lgpd@nr.social.br |
| contato@nr1.com.br | contato@nr.social.br |

---

## ✅ VERIFICAÇÃO PÓS-ALTERAÇÃO

Para verificar se a alteração foi bem-sucedida:

```bash
# Verificar se ainda existe alguma referência antiga
grep -r -i "contabilidade nr-1\|contabilidadenr1\|nr1\.com\.br" /app/frontend/src /app/backend --include="*.js" --include="*.jsx" --include="*.py" 2>/dev/null | grep -v "node_modules\|__pycache__"

# Deve retornar vazio se tudo foi alterado corretamente
```

---

## 🔙 ROLLBACK (se necessário)

Para reverter para a marca antiga:

```bash
# Reverter NR-1 SOCIAL para CONTABILIDADE NR-1
find /app/frontend/src -type f \( -name "*.js" -o -name "*.jsx" \) -exec sed -i 's/NR-1 SOCIAL/CONTABILIDADE NR-1/g' {} \;

# Reverter domínio
find /app/frontend/src /app/backend -type f \( -name "*.js" -o -name "*.jsx" -o -name "*.py" \) -exec sed -i 's/nr\.social\.br/nr1.com.br/g' {} \;
```

---

**Documento criado em**: 06/02/2026
**Responsável**: Agente E1
