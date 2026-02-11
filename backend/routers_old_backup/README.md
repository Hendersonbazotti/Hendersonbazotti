# Backend Routers - Refactoring Plan

## Current Status

**Original `server.py`**: 9151 lines (monolithic)
**Modular code created**: 1519 lines

## Created Structure

```
/app/backend/
├── config.py              # Database, JWT settings (22 lines)
├── dependencies.py        # Auth helpers (46 lines)
├── server.py              # Original (9151 lines - to be refactored)
├── models/
│   ├── __init__.py        # Exports all models
│   ├── user.py            # User, UserRegister, UserLogin, TokenResponse
│   ├── empresa.py         # Empresa, Contabilidade, Representante, Avaliacao
│   ├── billing.py         # Subscription, Payment, Commission models
│   ├── crm.py             # CRM lead and task models
│   └── misc.py            # Treinamento, Material, Contract, Notification
├── routers/
│   ├── __init__.py
│   ├── auth.py            # ✅ /auth/* (60 lines)
│   ├── checkout.py        # ✅ /checkout/* (301 lines)
│   ├── commissions.py     # ✅ /comissoes/* (238 lines)
│   ├── dashboard.py       # ✅ /dashboard/* (99 lines)
│   └── public.py          # ✅ /public/*, /treinamento/* (271 lines)
└── services/
    ├── __init__.py
    └── notifications.py   # Notification helpers (32 lines)
```

## Routers Ready for Integration

| Router | File | Lines | Endpoints | Status |
|--------|------|-------|-----------|--------|
| Auth | `auth.py` | 60 | `/auth/register`, `/auth/login`, `/auth/me` | ✅ Ready |
| Checkout | `checkout.py` | 301 | `/checkout/planos`, `/checkout/calcular`, `/checkout/contratar` | ✅ Ready |
| Public | `public.py` | 271 | `/public/lgpd-checklist-pdf`, `/public/relatorio-exemplo-pdf`, `/treinamento/onboarding` | ✅ Ready |
| Commissions | `commissions.py` | 238 | `/comissoes/config`, `/comissoes/simular`, `/comissoes/meu-ledger` | ✅ Ready |
| Dashboard | `dashboard.py` | 99 | `/dashboard/admin`, `/dashboard/representante`, `/dashboard/contabilidade` | ✅ Ready |

## Remaining Routers to Create

| Router | Priority | Endpoints |
|--------|----------|-----------|
| NR1 | P1 | `/nr1/*` (campaigns, surveys, reports, kiosk) |
| Admin | P1 | `/admin/*` (metrics, stats) |
| CRM | P2 | `/crm/*` (leads, tasks, pipeline, follow-ups) |
| Billing | P2 | `/subscriptions/*`, `/payments/*`, `/billing/*` |
| Leads | P2 | `/leads/*` (empresa, contabilidade, representante) |
| Treinamentos | P2 | `/treinamentos/*` |
| Materials | P2 | `/materials/*`, `/kits/*` |
| Contracts | P3 | `/contracts/*`, `/addendums/*` |
| Ownership | P3 | `/ownership/*` |
| Reports | P3 | `/reports/*` |
| Asaas | P3 | `/asaas/*` |
| Notifications | P3 | `/notifications/*` |

## Integration Steps

To integrate a router into `server.py`:

1. **Import the router**:
   ```python
   from routers.auth import router as auth_router
   ```

2. **Include the router** (before `app.include_router(api_router)`):
   ```python
   api_router.include_router(auth_router)
   ```

3. **Remove duplicate code** from `server.py`

4. **Test all endpoints** using curl or testing agent

## Benefits Achieved

- **Separation of Concerns**: Each domain in its own file
- **Reusable Models**: Pydantic models shared across routers
- **Testability**: Each router can be tested independently
- **Maintainability**: Easier to find and modify code
- **Scalability**: Easy to add new features

## Next Steps

1. Continue creating remaining routers (NR1, CRM, Billing)
2. Integrate routers into server.py one by one
3. Remove duplicate code after successful integration
4. Run full regression tests
