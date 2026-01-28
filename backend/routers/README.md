# Backend Routers - Refactoring Plan

## Current Structure

The `server.py` file contains 9151 lines and needs to be refactored into modular routers.

## Created Routers (Ready for Integration)

| Router | File | Lines | Endpoints | Status |
|--------|------|-------|-----------|--------|
| Auth | `auth.py` | ~60 | `/auth/register`, `/auth/login`, `/auth/me` | ✅ Ready |
| Checkout | `checkout.py` | ~250 | `/checkout/planos`, `/checkout/calcular`, `/checkout/contratar` | ✅ Ready |
| Public | `public.py` | ~300 | `/public/lgpd-checklist-pdf`, `/public/relatorio-exemplo-pdf`, `/treinamento/onboarding` | ✅ Ready |
| Commissions | `commissions.py` | ~200 | `/comissoes/config`, `/comissoes/simular`, `/comissoes/meu-ledger`, `/comissoes/detalhamento/{mes}` | ✅ Ready |

## Routers to Create

| Router | Priority | Estimated Lines | Endpoints |
|--------|----------|-----------------|-----------|
| Dashboard | P1 | ~300 | `/dashboard/admin`, `/dashboard/representante`, `/dashboard/contabilidade` |
| NR1 | P1 | ~1500 | `/nr1/*` (campaigns, surveys, reports, kiosk) |
| CRM | P2 | ~800 | `/crm/*` (leads, tasks, pipeline, follow-ups) |
| Billing | P2 | ~600 | `/subscriptions/*`, `/payments/*`, `/billing/*` |
| Leads | P2 | ~400 | `/leads/*` (empresa, contabilidade, representante) |
| Treinamentos | P2 | ~300 | `/treinamentos/*` |
| Materials | P2 | ~400 | `/materials/*`, `/kits/*` |
| Contracts | P3 | ~600 | `/contracts/*`, `/addendums/*` |
| Ownership | P3 | ~500 | `/ownership/*` |
| Reports | P3 | ~400 | `/reports/*` |
| Asaas | P3 | ~300 | `/asaas/*` |
| Notifications | P3 | ~200 | `/notifications/*` |
| Misc | P3 | ~300 | `/contact`, `/coupons/*`, etc. |

## Integration Steps

1. Import router in `server.py`:
   ```python
   from routers.auth import router as auth_router
   ```

2. Include router:
   ```python
   app.include_router(auth_router, prefix="/api")
   ```

3. Remove duplicate code from `server.py`

4. Test all endpoints

## Shared Dependencies

- `config.py`: Database connection, JWT settings
- `dependencies.py`: `get_current_user`, `hash_password`, `verify_password`, `create_access_token`
- `models/`: Pydantic models for all entities

## Models Created

- `models/user.py`: User, UserRegister, UserLogin, TokenResponse
- `models/empresa.py`: Empresa, Contabilidade, Representante, Avaliacao
- `models/billing.py`: Subscription, Payment, Commission models
- `models/crm.py`: CRM lead and task models
- `models/misc.py`: Treinamento, Material, Contract, Notification models
