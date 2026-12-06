# Environment Variables

This file documents the most common environment variables for homechronicle. The maintained reference is [guide/environment-variables.md](guide/environment-variables.md).

Use `.env.example` for a minimal setup, then add only what you need from this reference.

## Compose/Deployment

| Variable | Default | Used by | Description |
|---|---|---|---|
| `TZ` | `UTC` | postgres, listener, web | Container timezone. |
| `POSTGRES_IMAGE` | `postgres:16-alpine` | compose | Override Postgres image tag. |
| `LISTENER_IMAGE` | `havuq/homechronicle-listener:latest` | compose | Override listener image tag. |
| `WEB_IMAGE` | `havuq/homechronicle-web:latest` | compose | Override web image tag. |
| `WEB_PORT` | `3000` | compose | Host port mapped to web container port 80. |
| `POSTGRES_PORT` | `5432` | compose | Host port mapped to Postgres port 5432. |
| `POSTGRES_DATA_SOURCE` | `postgres-data` | compose postgres volume | Source for `/var/lib/postgresql/data` mount. Can be a named volume or absolute host path. |
| `LISTENER_DATA_SOURCE` | `./listener/data` (compose) / `listener-data` (Portainer compose) | compose listener volume | Source for listener `/app/data` mount. Can be a named volume or absolute host path. |
| `LISTENER_NETWORK_MODE` | `host` | compose | Listener network mode (`host` recommended for mDNS/HomeKit). |
| `HOST_DBUS_SOCKET` | `/run/dbus/system_bus_socket` | compose listener volume | Host D-Bus socket mounted into listener so libdns_sd can use host `avahi-daemon`. |
| `LISTENER_HOST` | `host.docker.internal` | web proxy | Host/IP web uses to proxy `/api` to listener. |
| `LISTENER_PORT` | `API_PORT` (fallback `3001`) | web proxy | Listener API port used by web proxy. If unset, compose reuses `API_PORT`. |
| `DATABASE_URL` | auto-built from PG vars | listener | Explicit PostgreSQL connection string. |

### Web/listener routing presets

- Host-network listener (default):
  - `LISTENER_NETWORK_MODE=host`
  - `LISTENER_HOST=host.docker.internal` (or your Docker host LAN IP if needed)
- Bridge-network listener:
  - `LISTENER_NETWORK_MODE=bridge`
  - `LISTENER_HOST=listener`
- Keep `API_PORT` and web `LISTENER_PORT` aligned (default `3001`) or `/api` requests can fail with `502`.

## PostgreSQL

| Variable | Default | Used by | Description |
|---|---|---|---|
| `POSTGRES_USER` | `homekit` | postgres, listener URL interpolation | Database user. |
| `POSTGRES_PASSWORD` | none | postgres, listener URL interpolation | Database password (set this). |
| `POSTGRES_DB` | `homekit_events` | postgres, listener URL interpolation | Database name. |

## Listener Core/API

| Variable | Default | Used by | Description |
|---|---|---|---|
| `API_PORT` | `3001` | listener, web proxy | Listener API listen port. |
| `API_BIND_ADDRESS` | `0.0.0.0` | listener | Bind address for the listener API. Set to `127.0.0.1` to restrict access to localhost. |
| `NODE_ENV` | `production` | listener | Runtime mode. |
| `API_TOKEN` | empty | listener + web proxy | Service token for scripts. Required only when `NODE_ENV=production` and `AUTH_ENABLED=false` (listener exits if empty). |
| `API_TOKEN_READS_ENABLED` | `false` | listener | When `AUTH_ENABLED=false`, `GET`/`HEAD` API routes also require `API_TOKEN`. No effect with login on. |
| `API_JSON_LIMIT` | `256kb` | listener | Maximum JSON body size accepted by `express.json()`. |
| `API_WRITE_RATE_LIMIT_WINDOW_MS` | `60000` | listener | Window size for write-route rate limiting (milliseconds). |
| `API_WRITE_RATE_LIMIT_MAX` | `60` | listener | Max write requests per window per client key. |
| `API_STATS_RATE_LIMIT_WINDOW_MS` | `60000` | listener | Window size for stats/accessories read-route rate limiting (milliseconds). |
| `API_STATS_RATE_LIMIT_MAX` | `120` | listener | Max stats/accessories requests per window per client key. |
| `EVENTS_RATE_LIMIT_WINDOW_MS` | `60000` | listener | Window size for `/api/events*` read-route rate limiting (milliseconds). |
| `EVENTS_RATE_LIMIT_MAX` | `300` | listener | Max `/api/events*` requests per window per client key. |
| `EVENTS_EXPORT_RATE_LIMIT_MAX` | `10` | listener | Max Timeline export downloads per window per client key. Uses the `EVENTS_RATE_LIMIT_WINDOW_MS` window. |
| `EVENTS_MAX_EXPORT_ROWS` | `500000` | listener | Most rows one Timeline export may contain (1,000 to 10,000,000). A larger selection is cut off at this many rows. |
| `ALERTS_READ_RATE_LIMIT_WINDOW_MS` | `60000` | listener | Window size for `/api/alerts` GET rate limiting (milliseconds). |
| `ALERTS_READ_RATE_LIMIT_MAX` | `180` | listener | Max `/api/alerts` GET requests per window per client key. |
| `ALERTS_WRITE_RATE_LIMIT_WINDOW_MS` | `60000` | listener | Window size for `/api/alerts` write-route rate limiting (milliseconds). |
| `ALERTS_WRITE_RATE_LIMIT_MAX` | `60` | listener | Max `/api/alerts` write requests per window per client key. |
| `CORS_ALLOWED_ORIGINS` | empty | listener | Comma-separated browser origin allow-list for CORS. |
| `CORS_ALLOW_LOCALHOST` | `false` when `NODE_ENV` is `production` or unset; `true` otherwise | listener | If allow-list is empty, allow localhost/loopback browser origins. |
| `PAIRINGS_FILE` | `/app/data/pairings.json` in prod | listener | Pairings JSON storage path. |
| `ROOMS_FILE` | `/app/data/rooms.json` in prod | listener | Rooms JSON storage path. |
| `NOTES_FILE` | `/app/data/notes.json` in prod | listener | Device notes JSON storage path. |
| `KEEP_TOGETHER_FILE` | `/app/data/keep-together.json` in prod | listener | Bridged accessories kept as one device instead of split per service. |
| `CATEGORIES_FILE` | `/app/data/categories.json` in prod | listener | Device category overrides JSON storage path. |
| `RETENTION_FILE` | `/app/data/retention.json` in prod | listener | Retention settings JSON storage path. |
| `STORE_REFRESH_INTERVAL_MS` | `30000` | listener | Refresh interval for JSON stores. |
| `DISCOVERY_SCAN_ENABLED` | `true` | listener | Enable periodic HomeKit discovery scans. |
| `DISCOVER_IFACE` | auto | listener | Interface for mDNS discovery (example: `en0`). If Matter devices are on a separate VLAN, set this to the VLAN sub-interface (e.g. `bond0.20`). See [Networking › VLANs](guide/networking.md#vlans). |

## Listener Retention/Health

| Variable | Default | Used by | Description |
|---|---|---|---|
| `RETENTION_DAYS` | `365` | listener | Event retention window in days. |
| `RETENTION_SWEEP_MS` | `86400000` | listener | Retention sweep interval. |
| `RETENTION_ARCHIVE` | `true` | listener | Archive old events before delete. |
| `STALE_THRESHOLD_HOURS` | `12` | listener | Device stale threshold for health. |

## Alerts / Subscriber

| Variable | Default | Used by | Description |
|---|---|---|---|
| `ALERTS_WEBHOOK_TIMEOUT_MS` | — | listener | Timeout for alert webhook delivery, in ms. When set, it overrides the timeout saved in Settings; unset, the Settings value (default 5000) applies. |
| `ALERTS_ALLOW_PRIVATE_TARGETS` | `true` | listener | Allow webhook targets on RFC1918/private ranges. Set to `false` to block private IPs. Loopback/link-local targets are always blocked. |
| `ALERTS_MAX_RULES_PER_USER` | `25` | listener | Max alert rules a single user may own. `POST /api/alerts/rules` returns 400 once reached. |
| `ALERTS_MAX_RULES_TOTAL` | `100` | listener | Max alert rules across the whole household. `POST /api/alerts/rules` returns 400 once reached, even for a user under their own cap. |
| `ALERTS_FANOUT_CONCURRENCY` | `4` | listener | Max concurrent outbound sends (webhook/email) per matching-event fan-out. |
| `ALERTS_MAX_INFLIGHT` | `50` | listener | Module-global ceiling on concurrent in-flight sends across all events; rules beyond it are dropped with a log warning and no delivery row. |
| `ALERTS_FAILURE_BACKOFF_MS` | `60000` | listener | Minimum backoff after a rule's last delivery attempt failed, applied even when `quiet_minutes` is 0, so a broken target is not retried on every matching event. |
| `RUN_CYCLE_OFF_DELAY_MS` | `900000` | listener | Delay synthetic OFF for run-cycle switches. |
| `RECONNECT_BASE_MS` | `5000` | listener | Initial reconnect delay for HomeKit subscribers. |
| `RECONNECT_MAX_MS` | `60000` | listener | Max reconnect delay for HomeKit subscribers. |
| `HAP_REQUEST_TIMEOUT_MS` | `30000` | listener | Upper bound for a single HomeKit request (`getAccessories`, `subscribeCharacteristics`, `getCharacteristics`). On expiry the connection is closed and the normal reconnect path takes over instead of the device hanging forever. |
| `HAP_PAIR_TIMEOUT_MS` | `60000` | listener | Upper bound for a HomeKit pair-setup (SRP) handshake during auto/scheduled repair. Longer than the request timeout because slow accessories legitimately take a while. |
| `HAP_UNREACHABLE_RETRY_MS` | `600000` | listener | How often to retry a HomeKit device that has failed 5 times in a row and is not announced on the network (1 minute to 24 hours). It is retried quietly until it reappears. |

## Matter

| Variable | Default | Used by | Description |
|---|---|---|---|
| `MATTER_SUBSCRIBE_ENABLED` | `true` | listener | Use native Matter subscriptions (via matter.js in-process). Set `false` to poll instead. |
| `MATTER_RECONCILE_INTERVAL_MS` | `300000` | listener | With subscriptions on, how often every attribute is re-read as a safety net (default 5 min; values below `30000` fall back to `30000`). |
| `MATTER_POLL_INTERVAL_MS` | `5000` | listener | Poll interval, used only when `MATTER_SUBSCRIBE_ENABLED=false`. |
| `MATTER_SUBSCRIBE_RESTART_DELAY_MS` | `2000` | listener | Starting delay before re-establishing a failed subscription; doubles on each failure, capped at 5 min. |
| `MATTER_SUBSCRIBE_MIN_INTERVAL_SEC` | `1` | listener | Requested min subscription report interval. |
| `MATTER_SUBSCRIBE_MAX_INTERVAL_SEC` | `30` | listener | Requested max subscription report interval. |
| `MATTER_STORAGE_PATH` | `/app/data/matter-storage` (prod) | listener | Persistent storage directory for matter.js controller state. |
| `MATTER_SCAN_TIMEOUT_MS` | `15000` | listener | Timeout for Matter device discovery scan. |

## Web Build/Dev (usually not needed in Docker runtime)

| Variable | Default | Used by | Description |
|---|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3001` | web build/dev | Vite dev proxy target / build-time API base. |
| `VITE_API_TOKEN` | empty | web dev | Adds `x-api-token` from frontend fetch/proxy only in local dev mode. |

## Update Check

The listener checks the project's releases on GitHub and GitLab so **Settings › About** can show whether a newer version exists. Your browser never contacts a third-party site; it asks the listener (`GET /api/updates/latest`).

| Variable | Default | Used by | Description |
|---|---|---|---|
| `UPDATE_CHECK_ENABLED` | `true` | listener | Set `false` to turn off the outbound check entirely. |
| `UPDATE_CHECK_URL` | *(unset: GitHub and GitLab)* | listener | A single releases API to query instead of both. GitHub and GitLab release JSON are both understood. |

## API Authentication (important)

- With login on (`AUTH_ENABLED=true`, the default), every route except the public sign-in routes, `/api/health` and `/api/updates/latest` needs a session cookie or `API_TOKEN`, including reads. The rest of this section describes login off (`AUTH_ENABLED=false`).
- If `NODE_ENV=production` and `API_TOKEN` is empty: listener startup fails.
- If `API_TOKEN` is empty in non-production: all routes are open.
- If `API_TOKEN` is set:
  - Write routes (`POST`, `PATCH`, `DELETE`) require one of:
    - Header `X-API-Token: <token>`
    - Header `Authorization: Bearer <token>`
  - `GET/HEAD` remain open unless `API_TOKEN_READS_ENABLED=true`.

### Setting `API_TOKEN`

Generate a strong random token:

```bash
openssl rand -hex 32
```

Set it in `.env`:

```bash
API_TOKEN=<paste-generated-token>
```

Do not use a generic token value (for example `changeme` or `token123`).

## API Essentials

- Base URL:
  - Direct listener: `http://<listener-host>:${API_PORT}`
  - Through web container proxy: `http://<web-host>:${WEB_PORT}/api`
- Health check endpoint: `GET /api/health`
- Setup/discovery endpoints used by UI:
  - `GET /api/setup/discovered`
  - `POST /api/setup/scan`
  - `POST /api/setup/pair`
- Device notes endpoints:
  - `GET /api/setup/notes` returns all saved notes as a `{ accessoryId: note }` object.
  - `PATCH /api/setup/note` accepts `{ accessoryId, note }` to set or clear a note.
- Retention settings endpoint:
  - `GET /api/setup/retention` returns `retentionDays`, `staleThresholdHours`, `autoScanHomeKit`, and `archiveBeforeDelete`.
  - `PATCH /api/setup/retention` accepts the same fields; all are optional.
  - `archiveBeforeDelete` controls whether old events are copied into `event_logs_archive` before they are removed by retention sweep (`true`), or deleted directly without archival (`false`). Configurable from the Settings tab in the web UI.
- If `API_TOKEN` is configured, include one of these headers on write calls:
  - `X-API-Token: <token>`
  - `Authorization: Bearer <token>`
