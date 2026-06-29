# Bot Admin Frontend

Separated React/Vite admin dashboard for the Telegram bot backend.

## v1.3.0 new features

This version keeps the frontend fully separated from the API-only backend and adds new debugging/admin features that do not require backend changes:

- **API Explorer** page for safe read-only testing of known backend endpoints.
- **Diagnostics** page with one-click health/session/API checks.
- Copy/export JSON tools for API responses and diagnostic reports.
- Better backend failover debugging with active backend, latency, and endpoint status.
- Mobile bottom navigation changed to horizontal scroll so new pages remain usable on small phones.
- More robust clipboard fallback for browsers where `navigator.clipboard.writeText` is unavailable.

## v1.2.0 API fetch/display fix

This version fixes the dashboard cards showing `unknown` even when the backend is online. The frontend now reads flexible API-only backend fields such as:

- `webhook_ready`
- `supabase_on`
- `redis_on`
- `ffmpeg_ok`
- `bot_mode`
- `uptime`
- `counts`
- `metrics`
- `performance.web.active_requests`

It also adds safe raw-payload debug panels so you can quickly confirm what each backend endpoint returns without crashing the UI.

## Tech stack

- React 18
- Vite
- TypeScript
- Tailwind CSS
- TanStack Query
- React Router
- Zustand
- Recharts
- lucide-react

## Environment

Create `.env` from `.env.example`:

```env
VITE_API_BASE_URL=https://bot-voice-q52r.onrender.com
VITE_API_BASE_URL_SECONDARY=https://bot-voice-hesq.onrender.com
VITE_API_BASE_URLS=https://bot-voice-q52r.onrender.com,https://bot-voice-hesq.onrender.com
```

## Windows clean install

If npm tries to use an old/internal registry, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\fix_npm_windows.ps1
```

Or run:

```powershell
.\clean_install_windows.cmd
```

Manual commands:

```powershell
npm config set registry https://registry.npmjs.org/
npm config delete proxy
npm config delete https-proxy
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue
npm install --registry=https://registry.npmjs.org/ --prefer-online
npm run dev
```

## Development

```bash
npm install
npm run dev
```

Open the local Vite URL shown in the terminal.

## Production build

```bash
npm run build
```

Deploy the generated `dist/` folder to Vercel, Netlify, Cloudflare Pages, Render static site, or any static hosting provider.

## Backend requirements

The backend should allow the deployed frontend origin for credentialed CORS and use cookie settings that work cross-origin:

```env
BACKEND_ONLY=true
WEB_ADMIN_FRONTEND_ENABLED=false
WEB_COOKIE_SAMESITE=none
WEB_COOKIE_SECURE=true
ADMIN_FRONTEND_URL=https://your-frontend-domain.com
FRONTEND_ALLOWED_ORIGINS=https://your-frontend-domain.com,http://localhost:5173
```

For development-only allow-all CORS, use your backend's explicit development flag if available. Avoid wildcard credentialed CORS in production.

## Pages

- Dashboard
- Live Monitor
- Performance
- Errors
- Broadcast Jobs
- Reports
- API Explorer
- Diagnostics
- Settings

## Notes

- The frontend never stores admin passwords or tokens in localStorage.
- All API requests use `credentials: "include"` for cookie/session auth.
- Backend failover uses the primary server first and falls back to secondary on network/server failure.
- The UI does not render backend-provided HTML strings such as `jobs_html` or `schedules_html`; it displays safe JSON and structured data only.
- API Explorer only calls a fixed whitelist of known backend endpoints.
