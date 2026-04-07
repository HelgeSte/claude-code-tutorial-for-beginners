# Architectural Patterns

Patterns that appear across multiple files. Follow these when adding new code.

---

## 1. Centralized API Module

All HTTP calls go through `client/src/api.ts`. The generic `request<T>()` function (line 33) handles headers, status checking, and error parsing. Every endpoint is a named export typed with its return type.

```
request<TeamMember[]>('/api/members')          // GET
request<Chore>('/api/chores', { method: 'POST', body: ... })
```

Add new endpoints as named exports in `api.ts` — never call `fetch` directly in components.

---

## 2. Express Modular Routers

One router per resource in `server/src/routes/`. Each file creates its own `Router` instance and exports it as default. All routers are mounted in `server/src/index.ts:16-19` at `/api/<resource>`.

Pattern:
```ts
const router = Router();
router.get('/', async (req, res) => { ... });
export default router;
```

---

## 3. Database Singleton

`server/src/db.ts` exports a single `db` client instance. All route files import it via `import { db } from '../db'`. Never create a second client — pass the singleton.

Schema init and migrations run in `initDb()` (`db.ts:9`). Wrap migrations in try-catch for idempotency (`db.ts:39-43`).

---

## 4. Local Hook State (No Global Store)

No Redux, Zustand, or Context. State lives in the component that owns it and is lifted to the nearest common ancestor when shared.

- `useState` for values, `useCallback` for stable async fetch functions (`App.tsx:18-24`)
- Data flows down as props; changes flow up via callbacks (`onChanged`, `onSaved`, `onClose`)

---

## 5. Typed Props Interfaces

Every component defines an explicit `interface Props` immediately before the component function. No inline prop types, no `React.FC<>`.

```ts
interface Props {
  members: TeamMember[];
  onChanged: () => void;
}
export default function MembersPanel({ members, onChanged }: Props) { ... }
```

Files: `Calendar.tsx:8`, `ChoreModal.tsx:6`, `DayCell.tsx:5`, `ChoreChip.tsx:4`, `MembersPanel.tsx:6`

---

## 6. Callback Chaining for Data Refresh

After a successful mutation, components invoke a parent callback that refetches data. No optimistic updates — always refetch from server.

```
toggle completion → fetchCalendar()        (Calendar.tsx:77-84)
save chore        → onSaved()              (ChoreModal.tsx:58-68)
member change     → onChanged()            (MembersPanel.tsx:50-54)
delete chore      → fetchChores() + setCalKey()  (App.tsx:31-36)
```

---

## 7. Server-Side Validation: Early Return Pattern

All route handlers validate inputs at the top and return immediately on failure. No validation middleware — inline per route.

```ts
if (!name?.trim()) {
  res.status(400).json({ error: 'Name is required' });
  return;
}
```

Status codes used: 400 (bad input), 404 (not found), 409 (conflict), 500 (server error).  
See `server/src/routes/chores.ts:25-32` for multi-field validation example.

---

## 8. Modal Conditional Rendering

Modals are rendered at the parent level; a state variable controls visibility. Pass `null`/`undefined` to hide, a value to show.

```tsx
{editingChore && (
  <ChoreModal chore={editingChore} onClose={() => setEditingChore(null)} />
)}
```

Files: `App.tsx:91-105`, `Calendar.tsx:149-165`

---

## 9. Color Constants

Color palettes are module-level constant arrays. Default color is `#4f86f7` (blue) across client and server.

- `COLOR_PRESETS` (8 colors) — `ChoreModal.tsx:22`
- `COLORS` (16 colors) — `MembersPanel.tsx:12`
- Default `#4f86f7` — `db.ts:14,20`, `members.ts:13`, `chores.ts:17`

---

## 10. Duplicate Type Definitions (Known Pattern)

TypeScript interfaces are defined independently in both client and server — they are not shared as a package. When changing a type, update both files.

- Client types: `client/src/api.ts:1-31`
- Server types: `server/src/types.ts:1-39`

Affected interfaces: `RecurrenceType`, `TeamMember`, `Chore`, `CalendarInstance`, `Completion`
