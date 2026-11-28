# AS HTTP API

The current inbound HTTP API exposes a health endpoint and generic message submission:

| Endpoint | Behavior |
|---|---|
| `GET /health` | Returns `{ "status": "ok" }`; it reports listener health, not peer or workflow readiness. |
| `POST /api/messages` | Validates and submits a generic `session` or `worker` message. Invalid bodies receive 400; accepted messages receive 202. |

When `API_KEY` is configured, `/api/*` authentication runs before route matching. Missing or incorrect keys receive 401. An authenticated request to an unknown path receives the ordinary Express 404.

The following eleven REST method/path contracts are intentionally removed with M14 Generic Session, M15 Process Usage, and M16 AA Catalog:

| Removed method | Removed path |
|---|---|
| GET | `/api/sessions` |
| POST | `/api/sessions` |
| GET | `/api/sessions/:id` |
| GET | `/api/process-usage` |
| POST | `/api/process-usage` |
| GET | `/api/aa` |
| GET | `/api/browser/all` |
| GET | `/api/browser/:id` |
| GET | `/api/extension/:id` |
| GET | `/api/extension/:id/activities` |
| GET | `/api/extension/:id/tasks` |

These are intentional breaking changes. No compatibility handlers, SQLite-disabled response contract, alias routes or migration behavior remain. When `API_KEY` is configured, missing or invalid credentials receive 401 before route matching; valid authentication reaches the ordinary unmatched-route 404. The current route/auth assertions are in `tests/http-gateway.test.ts`; accepted evidence is summarized in [SRD.4](../SRD_4_CONDITIONAL_FEATURE_ACCEPTANCE_REPORT.md).

Socket.IO namespaces `/session` and `/worker`, CDC Engine.IO path `/ws` (namespace `/`), feature-gated `/peers`, generic messaging, peer messaging, and M12/M13 task/resource-selection workflows are separate retained contracts. Retiring M14's generic session persistence did not retire the Socket.IO `/session` namespace or the CDC session protocol. See [current architecture](architecture/ARCHITECTURE.md), [module boundaries](architecture/MODULE_BOUNDARIES.md), and [SRD.2.D reconciliation](../SRD_2_D_IMPLEMENTATION_RECONCILIATION_REPORT.md).
