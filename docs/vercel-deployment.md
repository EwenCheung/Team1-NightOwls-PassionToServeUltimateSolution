# Vercel deployment

Deploy this repository as three Vercel projects. Each project uses one
subdirectory as its Root Directory:

| Vercel project | Root Directory | Runtime | Public purpose |
| --- | --- | --- | --- |
| `code-to-give-frontend` | `frontend` | Vite/Vue static app | Website |
| `code-to-give-backend` | `backend` | Express on Node.js | Auth and application API |
| `code-to-give-agent` | `ai_teacher_service` | FastAPI on Python | Server-to-server AI teacher API |

Keeping these as separate projects avoids relying on the beta Vercel Services
support for a mixed Vite, Node.js, and Python deployment. It also gives each
service separate logs, rollbacks, environment variables, and function limits.

## Current production deployment

- Website: <https://code-to-give-frontend-ewencheungs-projects.vercel.app>
- Backend: <https://code-to-give-backend-ewencheungs-projects.vercel.app>
- Agent: <https://code-to-give-agent-ewencheungs-projects.vercel.app>

Vercel Authentication is enabled for Preview deployments and disabled for
Production so the website and its service-to-service calls are publicly
reachable. The agent's `/chat` route still requires the shared bearer token;
only `/health` is intentionally unauthenticated.

## Deployment order

1. Deploy `ai_teacher_service` and note its production URL.
2. Deploy `backend`, setting `AI_TEACHER_SERVICE_URL` to the agent URL.
3. Deploy `frontend`, setting `VITE_API_URL` to the backend URL.
4. Set `BASE_URL` on the backend to the frontend URL, then redeploy the backend.
5. Add the frontend URL to the Supabase Auth allowed redirect URLs if OAuth or
   magic-link authentication is enabled.

The final backend redeploy is required because credentialed browser requests
are accepted only from exact configured origins.

## Environment variables

Set secrets in Vercel Project Settings, never in tracked `.env` files. Apply
the values to Production and use separate resources or credentials for Preview
where possible.

### Agent (`ai_teacher_service`)

| Name | Required | Notes |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | Sensitive server-only key |
| `OPENAI_MODEL` | No | Defaults to `gpt-4o-mini` |
| `AGENT_SERVICE_TOKEN` | Yes | Sensitive token shared only with the backend |

### Backend (`backend`)

| Name | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Supabase transaction pooler URL (`:6543`) for serverless traffic |
| `BASE_URL` | Yes | Exact production frontend origin, without a trailing slash |
| `CORS_ORIGINS` | No | Comma-separated additional exact origins; never use `*` with cookies |
| `SESSION_SECRET` | Yes | High-entropy sensitive value |
| `SUPABASE_URL` | Yes | Server-side Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Sensitive; backend only, never `VITE_`-prefixed |
| `SUPABASE_STORAGE_BUCKET` | No | Defaults to `uploads` |
| `SUPABASE_EVENT_PHOTO_BUCKET` | No | Defaults to `event-photos` |
| `AI_TEACHER_SERVICE_URL` | Yes for AI teacher | Production agent URL, without a trailing slash |
| `AI_TEACHER_SERVICE_TOKEN` | Yes for AI teacher | Same sensitive value as `AGENT_SERVICE_TOKEN` |
| `OPENAI_API_KEY` | No | Enables backend AI helpers |
| `TWILIO_ACCOUNT_SID` | No | Enables WhatsApp integration |
| `TWILIO_AUTH_TOKEN` | No | Sensitive Twilio credential |
| `TWILIO_WHATSAPP_FROM` | No | Approved sender number |
| `AUTH_DISABLED` | No | Must be unset or `false` in production |

Do not set `PORT`; Vercel manages the function runtime. The database URL should
use Supabase's transaction pooler because Vercel functions are transient. The
code already disables prepared statements for `postgres.js`.

### Frontend (`frontend`)

| Name | Required | Notes |
| --- | --- | --- |
| `VITE_API_URL` | Yes | Production backend URL, without a trailing slash |
| `VITE_SUPABASE_URL` | Yes | Public Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | Publishable/anon key; never use the service-role key |
| `VITE_AUTH_DISABLED` | No | Must be unset or `false` in production |
| `VITE_AUTH_ROLE` | No | Local auth-bypass role only |

`VITE_` values are compiled into the browser bundle. Treat every such value as
public.

## CLI workflow

Authenticate once, then link each directory to its matching project:

```bash
vercel login
vercel link --cwd ai_teacher_service --yes --project code-to-give-agent
vercel link --cwd backend --yes --project code-to-give-backend
vercel link --cwd frontend --yes --project code-to-give-frontend
```

Create preview deployments first:

```bash
vercel deploy --cwd ai_teacher_service
vercel deploy --cwd backend
vercel deploy --cwd frontend
```

After verifying the previews, promote the exact tested artifacts rather than
rebuilding them:

```bash
vercel promote <agent-preview-url>
vercel promote <backend-preview-url>
vercel promote <frontend-preview-url>
```

Health probes:

```bash
curl https://<agent-domain>/health
curl https://<backend-domain>/health
curl -I https://<frontend-domain>/
```

For protected previews, use `vercel curl` instead of disabling deployment
protection.
