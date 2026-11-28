# base-aa-backend

Extendable **TypeScript + Express + Socket.IO** backend using business-boundary-first modular monolith architecture. SQLite Removal is implemented and accepted with limitations; the current AS runtime has no SQLite persistence or SQLite-dependent REST contracts. ARM-managed installation/runtime verification remains deferred, and production readiness is not established. See [current project state](docs/architecture/PROJECT_STATE.md) and [SRD.4 acceptance](SRD_4_CONDITIONAL_FEATURE_ACCEPTANCE_REPORT.md).

## Getting started

Requires Node.js 22+. The accepted feature verification baseline used Node.js `v22.23.5` and npm `10.9.9`.

```bash
npm install
cp .env.example .env  # reference only: environment variables are not auto-loaded
npm run dev
npm run build
npm test
```

For local environment configuration, export the values in `.env` using your shell or use Node's `--env-file=.env` when launching the compiled app. Default HTTP port is `3000`. Optional `HOST` accepts an IPv4 or IPv6 literal and binds the shared HTTP/Socket.IO listener to that address; unset `HOST` preserves Node's prior unspecified-host behavior. Empty, whitespace-only, non-IP, or padded values are rejected. For standalone loopback-only use, set `HOST=127.0.0.1`.

## Business boundaries

- **Messaging** (`src/modules/messaging`): `SendMessage` use case using only transport-agnostic `MessagePublisher`.
- **Infrastructure** (`src/infrastructure`): Express and Socket.IO adapters.
- **Shared contracts** (`src/shared`): message envelopes, channels, publisher/consumer interfaces, and connectable HTTP/Socket clients.

Composition root is `src/app/create-app.ts`. M12 task workflow and M13 resource selection retain their independent file-backed persistence.

## Configuration and persistence

Current AS configuration includes `PORT` (default `3000`), optional IP-literal `HOST`, optional `API_KEY`, `SOCKET_CORS_ORIGIN` (default `http://localhost:5173`), `ENABLE_TEST_PEERS` (enabled only by exact value `1`), and `SHUTDOWN_TIMEOUT_MS` (default `15000`, accepted range `1`–`120000`). When peer mode is enabled, `CDC_URL` defaults to `http://127.0.0.1:3001` and `CDC_SOCKET_PATH` to `/ws`. VM fields are `VM_UDID`, `VM_SDK`, `VM_MODEL`, `VM_ABI`, `VM_FOR_SEARCH`, and `VM_PLATFORMS`.

M12 and M13 use separate `AS_TASK_STORE_DIR` (default `./data/tasks`) and `AS_SELECTION_STORE_DIR` (default `./data/resource-selections`) directories. Their atomic JSON receipts and shared `.r7.5-outbox` behavior remain. See the [outbox operations guide](docs/operations/R7_5_RELIABILITY_OUTBOX.md) for writer ownership, recovery and retention requirements. `ENABLE_SQLITE`, `DB_PATH`, `enableSqlite`, and `dbPath` are unsupported; no compatibility alias or migration behavior exists.

## Endpoints

| Method | URL | Description |
|---|---|---|
| GET | `/health` | Liveness response `{ "status": "ok" }` |
| POST | `/api/messages` | `{ "channel": "session", "event": "updated", "payload": {} }` |

The retired session, process-usage, AA catalog, browser, and extension REST routes are not mounted. With `API_KEY` configured, missing or incorrect credentials receive 401 before route matching; an authenticated request to a retired route receives the ordinary unmatched 404.

The removed method/path contracts are listed in [HTTP API design](docs/HTTP_API_DESIGN.md). They are intentional breaking changes; no compatibility routes or SQLite-disabled response contract remain. Retiring M14 Generic Session does not remove Socket.IO `/session`.

Socket.IO namespaces are `/session` and `/worker`. Send and receive the `message` event. The inbound socket message is `{ event, payload, correlationId? }`, while the outbound event is `{ id, channel, event, payload, timestamp, correlationId? }`.

**HTTP to Socket:** POST `/api/messages` validates and publishes to a local bus, which broadcasts to all clients of the specified namespace.

**Socket to Socket:** emitting `message` on a namespace publishes to the same bus and broadcasts to all clients in that namespace, including the sender. Client receives an optional acknowledgment `{ok, data}`.

**Socket to HTTP clients:** HTTP is request/response, not a push channel. Connected HTTP clients can *send* using `HttpMessageClient`; reverse real-time delivery to an HTTP-only client requires polling, SSE or a webhook, not an ordinary pending HTTP response. Add an outbound `HttpWebhookAdapter` later if remote HTTP notifications are required.

### Connectable interface

```ts
import { HttpMessageClient, SocketMessageClient } from './src/infrastructure/integration-clients/index.js';

const http = new HttpMessageClient('http://localhost:3000');
const socket = new SocketMessageClient('http://localhost:3000');
await http.send({ channel: 'worker', event: 'started', payload: { pid: 123 } });
await socket.send({ channel: 'session', event: 'created', payload: { name: 'x' } });
await socket.close();
```

## Design and safety notes

- The envelope is created once by the bus to prevent transport-forwarding loops. Only **inbound** requests publish; Socket.IO outbound events do not automatically republish.
- Validation applies to HTTP requests and incoming socket messages. Payloads must be JSON serializable.
- Set `API_KEY` to require `x-api-key` on `/api/*` and `auth.token` on socket connections. Production needs TLS, scoped credentials/authorization and rate limiting.
- Generic message-bus delivery is in-memory and best-effort. Separately, retained M12 task workflow and M13 resource selection use independent file-backed persistence with atomic JSON records and reliable outbox behavior; AS is not stateless. Their existing formats and recovery semantics remain. See [module boundaries](docs/architecture/MODULE_BOUNDARIES.md).
- Both namespaces use the same local bus but are isolated by channel. There is no automatic message cross-routing between `session` and `worker`; that should be an explicit business use case.

## Phase 2 — Message Routing & Forwarding

The HTTP and Socket.IO ingress adapters now publish through the transport-independent `MessageRouter`. It selects outbound transports from `RouteRegistry` and keeps a single message ID across every destination.

Default routes preserve Phase 1 behavior: messages originating on `session` broadcast on `/session`, and messages originating on `worker` broadcast on `/worker`. Cross-channel forwarding and webhook delivery are **opt-in** through trusted application configuration.

Example for embedding the app with custom routing rules:

```ts
import { createApplication } from './src/app/create-app.js';
import { defaultRoutes } from './src/modules/messaging/route-registry.js';

const app = createApplication({
  corsOrigin: 'http://localhost:5173',
  webhooks: {
    collector: { url: 'http://127.0.0.1:4000/events' }
  },
  routes: [
    ...defaultRoutes(),
    {
      id: 'worker-usage-forward',
      source: 'worker',
      event: 'usage',
      destinations: [
        { transport: 'socket', channel: 'session' },
        { transport: 'http', endpointId: 'collector' }
      ]
    }
  ]
});
await app.listen(3000);
```

See [Phase 2 design and test guide](docs/PHASE_2_MESSAGE_ROUTING.md) for routing semantics, failure cases, security and limitations.

**Delivery guarantees:** best-effort only; webhook POST is not the same as delivering a reverse response to an HTTP-only browser client. There is no durable retry, no route persistence and no remote subscriber acknowledgment yet.

## Local integration playground

The playground uses AS (:3000), CDC (:3001), EServer (:3002), SPA (:3003), and Electron AA (:3004). AS connects outbound to CDC over Socket.IO Engine.IO path `/ws` in the root namespace `/`. EServer, SPA, and AA connect to AS's `/peers` namespace. AA also calls AS's HTTP health API. These are local demo endpoints, not production deployment instructions.

See [testing/README.md](testing/README.md) for prerequisites and terminals. Start AS with `ENABLE_TEST_PEERS=1 npm run dev`, then start CDC, EServer, SPA, and AA with `npm --prefix testing run cdc`, `eserver`, `spa`, and `aa`. Electron requires a graphical desktop session. Keep this playground on localhost; use API_KEY for shared environments.


## Peer message transformation (new)

The opt-in `/peers` test gateway accepts `peer:message` with `from`, `to`, `kind`, `payload.type` and `payload.data`. AS validates FROM against the authenticated connection, runs optional business transforms selected by FROM/TO/type, then forwards the transformed envelope to TO. Peer receives/logs and acknowledges. This contract is separate from the legacy Phase 2 channels. See [peer message design](docs/PEER_MESSAGE_TRANSFORMATION.md).


### End-to-end demonstration

For a concrete CDC → AS → transformed payload → AA example, run the testing environment and use `POST /demo/send-to-aa` on CDC. [Step-by-step guide](docs/DEMO_CDC_AA.md).


### CDC connection topology

AS initiates a Socket.IO client connection to `CDC_URL` (default `http://127.0.0.1:3001`) using Engine.IO path `CDC_SOCKET_PATH` (default `/ws`) and namespace `/`. CDC is a Socket.IO server and does not connect as a client to AS. Other peers use `/peers`. CDC can still send messages through AS and receive routed messages on the same AS-established socket. See [testing guide](testing/README.md).


### CDC session registration

AS follows the connection protocol from `connect-socket-example.js`: Socket.IO Engine.IO path `/ws`, namespace `/`, `automation_vm:session:connect` on connect, retained session ID on reconnect, and validation of incoming `activity:task:dispatch` by session and VM UDID. See [CDC protocol](docs/CDC_SESSION_PROTOCOL.md). The existing `peer:message` demo remains available after session registration.

The peer feature gate is enabled with `ENABLE_TEST_PEERS=1`. Current backend storage configuration includes `AS_TASK_STORE_DIR` (default `./data/tasks`) and `AS_SELECTION_STORE_DIR` (default `./data/resource-selections`); the CDC connection uses `CDC_URL` (default `http://127.0.0.1:3001`) and `CDC_SOCKET_PATH` (default `/ws`). Values in the environment override documented defaults. Automated NM.2.3 verification passed. Isolated ARM process interoperability was partially exercised in NM.3.3.B, but runtime listener safety remains unresolved: NM.3.3.V-R.2 did not start applications because a permitted network isolation boundary was unavailable. AA graphical startup and AA-dependent workflows were not run. See [Naming Migration closure](NAMING_MIGRATION_CLOSURE.md) and [PROJECT_STATE](docs/architecture/PROJECT_STATE.md); do not infer deployment or production readiness.

### ARM packages

Generate local ARM ZIP packages with `bash scripts/package-for-arm.sh`. The script runs the backend typecheck and build, then writes `as-1.0.0.zip`, `cdc-1.0.0.zip`, `eserver-1-1.0.0.zip`, `eserver-2-1.0.0.zip`, and `spa-1.0.0.zip` under `arm-packages/`. Set `VERSION` to select the package version. To keep output isolated from existing releases, set `ARM_PACKAGE_OUTPUT` to a new empty directory, for example `ARM_PACKAGE_OUTPUT=/tmp/as-arm-packages VERSION=1.0.0 bash scripts/package-for-arm.sh`.

The AS package reads `HOST`, `PORT`, `API_KEY`, `CDC_URL`, `CDC_SOCKET_PATH`, `ENABLE_TEST_PEERS`, `AS_TASK_STORE_DIR`, and `AS_SELECTION_STORE_DIR`; the two storage defaults are `./data/tasks` and `./data/resource-selections`, each with a `.r7.5-outbox` subdirectory. `ENABLE_SQLITE`, `DB_PATH`, `enableSqlite`, and `dbPath` are not supported settings. For ARM-managed AS, omit application-config `HOST`; ARM supplies trusted `HOST=127.0.0.1`. Configure `PORT=3000` for AS, `PORT=3001` for CDC, `PORT=3002` and `PORT=3012` for EServer 1/2, and `PORT=3003` for SPA. EServers preserve `PORT`-first source precedence; their ARM templates should not use redundant `ESERVER_PORT`. ARM's `process.port` is assigned metadata, not proof of a bound listener; verify actual addresses and ports from the operating system. The package script does not package AA Electron.

SQLite-removal ARM packaging passed SRD.3.D.1 (7/7): five archives passed generation and integrity/inventory checks, and ARM compatibility was assessed from source. This does not establish ARM-managed upload, install, activation or process lifecycle. Those remain DEFERRED / UNVERIFIED in the [ARM verification backlog](docs/upcomming-features/ARM_MANAGED_AS_DEPLOYMENT_VERIFICATION.md). The separate Naming Migration deployment remains partial; preserve its isolated state. Existing legacy DB/WAL/SHM files are not migrated, archived or deleted. See the [deployment runbook](docs/operations/NAMING_MIGRATION_DEPLOYMENT_RUNBOOK.md) and [project checkpoint](docs/architecture/PROJECT_STATE.md). Production readiness is NOT ESTABLISHED.
