# Office Chore Manager

Team-based chore scheduling web app with a calendar UI. Users create recurring or one-time chores, assign them to team members, and track completions on a monthly calendar.

## Tech Stack

- **Client:** React 19, TypeScript, Vite, vanilla CSS
- **Server:** Express 4, TypeScript, LibSQL (@libsql/client), SQLite (`chores.db`)
- **Tooling:** concurrently (parallel dev servers), ts-node-dev (server HMR), ESLint

## Key Directories

| Path | Purpose |
|------|---------|
| `client/src/components/` | React components; one `.css` file per component |
| `client/src/api.ts` | All HTTP client functions; single `request<T>()` wrapper |
| `server/src/routes/` | One Express router per resource: `members`, `chores`, `calendar`, `completions` |
| `server/src/db.ts` | LibSQL client singleton + schema init/migrations |
| `server/src/types.ts` | Shared TypeScript interfaces (mirrored in `client/src/api.ts`) |

## Commands

```bash
# Install all workspaces
npm run install:all

# Start dev servers (client :5173, server :3001)
npm run dev

# Production build (type-check + bundle client, compile server)
npm run build

# Lint (run from client/)
cd client && npm run lint

# Start compiled server
cd server && npm run start
```

Vite proxies `/api/*` to `http://localhost:3001` — no CORS issues in development.

## Database

SQLite file at `chores.db`. Three tables: `team_members`, `chores`, `completions`.  
Schema is created automatically on server startup via `initDb()` in `server/src/db.ts:9`.

Recurrence types (union): `'once' | 'daily' | 'weekly' | 'monthly' | 'every_n'`

## Additional Documentation

- [`.claude/docs/architectural_patterns.md`](.claude/docs/architectural_patterns.md) — recurring patterns across client and server; check this before adding new components, API calls, or route handlers
