# Arquitetura do Backend - NR-1 SOCIAL

## Visão Geral

O backend foi completamente refatorado de um monolito (~12.000 linhas) para uma arquitetura modular (~2.400 linhas no core).

## Estrutura de Diretórios

```
/app/backend/
├── server.py           # Core: config, auth, schedulers (~2.400 linhas)
├── routes/             # 57 routers modulares
│   ├── action_plans.py
│   ├── addendums_public.py
│   ├── admin_expanded.py
│   ├── automation.py
│   ├── billing.py
│   ├── billing_subscription.py
│   ├── cadastro_publico.py
│   ├── carteira.py
│   ├── checkout.py
│   ├── colaborador_portal.py
│   ├── commissions.py
│   ├── coupons.py
│   ├── dashboards.py
│   ├── demo_mode.py
│   ├── denuncias.py
│   ├── diagnostico.py
│   ├── entidades.py
│   ├── evidencias_rh.py       # ~2.900 linhas (maior módulo)
│   ├── leadmagnet.py
│   ├── library.py
│   ├── payouts.py
│   ├── planner.py
│   ├── public_pages.py
│   ├── questionnaire.py
│   ├── rh_features.py
│   ├── simuladores.py
│   ├── telemedicina.py
│   ├── tenant_rbac.py
│   ├── training.py
│   ├── v2_features.py         # ~2.500 linhas
│   └── ... (outros routers)
├── models/             # 14 arquivos de Pydantic Models
│   ├── auth.py         # User, UserLogin, TokenResponse
│   ├── entities.py     # Representante, Contabilidade, Empresa
│   ├── training.py     # Treinamento, Material
│   ├── contracts.py    # ContractSignature, Addendum
│   ├── billing.py      # Subscription, Payment
│   ├── commissions.py  # CommissionRule, Ledger
│   ├── crm.py          # Leads, Tasks
│   ├── registration.py # SelfRegistration
│   ├── assessment.py   # AvaliacaoNR1
│   └── misc.py         # Outros models
├── shared/             # Helpers centralizados
│   └── helpers.py      # hash_password, calcular_classificacao, etc.
└── *_module.py         # Módulos de domínio (email, rbac, etc.)
```

## Padrões de Código

### Routers
- Cada router é um arquivo separado em `/routes/`
- Prefixo definido no `APIRouter(prefix="/nome")`
- Dependências injetadas via `set_dependencies()`

```python
# Exemplo de router
router = APIRouter(prefix="/api/nome", tags=["Nome"])

class Dependencies:
    db = None
    get_current_user = None

deps = Dependencies()

def set_dependencies(database, get_user_func):
    deps.db = database
    deps.get_current_user = get_user_func

@router.get("/endpoint")
async def my_endpoint():
    return await deps.db.collection.find({})
```

### Models
- Todos os Pydantic Models em `/models/`
- Importados no server.py e routers conforme necessário

```python
from models.auth import User, UserLogin
from models.billing import CompanySubscription
```

### Helpers
- Funções utilitárias em `/shared/helpers.py`
- Importadas onde necessário

```python
from shared.helpers import hash_password, verify_password
```

## Endpoints Principais

### Autenticação
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Registro

### Avaliações NR-1
- `GET /api/diagnostico/questions` - Perguntas do diagnóstico
- `POST /api/avaliacoes/create` - Criar avaliação

### Billing
- `GET /api/billing/packages` - Pacotes disponíveis
- `POST /api/billing/subscriptions` - Criar assinatura

### RBAC
- `GET /api/rbac/permissions` - Permissões do usuário
- `GET /api/tenant/users` - Usuários do tenant

## Métricas de Refatoração

| Métrica | Antes | Depois | Melhoria |
|---------|-------|--------|----------|
| Linhas no server.py | ~12.000 | ~2.400 | 80% ↓ |
| Classes inline | 43 | 0 | 100% ↓ |
| Arquivos de router | 1 | 57 | Modular |
| Arquivos de models | 0 | 14 | Organizado |

## Tecnologias

- **Framework**: FastAPI
- **Banco de Dados**: MongoDB
- **Autenticação**: JWT
- **Validação**: Pydantic

## Credenciais de Teste

Acesse `/credenciais-teste` (senha: `nr1social2024`)
- **Empresa**: empresa@teste.com / teste123
- **Admin**: admin@teste.com / teste123
