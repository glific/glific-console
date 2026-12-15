# Glific Console: agent guide

The new Glific frontend (2.0). Vite + React 19 + TypeScript (strict), Tailwind v4 + shadcn/ui (Radix), React Router,
TanStack Query, i18next. Single app, pnpm.

## Commands

| Command                            | What it does                                                                                                            |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                         | Dev server on https://glific.test:3000 against the local backend; `pnpm dev:mock` uses MSW; `GLIFIC_DEV_PORT` to change |
| `pnpm check`                       | typecheck + lint + DS lint + unit/component tests. **Must pass before you say you're done.**                            |
| `pnpm typecheck`                   | `tsc -b`                                                                                                                |
| `pnpm lint` / `pnpm lint:fix`      | Biome check (format, lint, imports, DS rules)                                                                           |
| `pnpm lint:ds`                     | Design-system rules only, plus the fixture self-test proving each rule fires                                            |
| `pnpm test` / `pnpm test:coverage` | Vitest Browser Mode (Chromium). Coverage gate: 80% on `src/components`                                                  |
| `pnpm test:e2e`                    | Playwright flows + axe a11y against the real local backend with dev seeds (see README)                                  |
| `pnpm test:explore`                | Opens every page on mock data and clicks every control: fails on errors, unmocked requests and stray form submits       |
| `pnpm build` / `pnpm size`         | Production build / bundle budgets (`.size-limit.js`: first load, and each lazy page)                                    |
| `pnpm changeset`                   | Record a user-facing change                                                                                             |

## Layout

```
src/components/ui/     shadcn components: owned code, customised in place
src/components/        app-level composed components (EmptyState, ErrorState, PageHeader, StatTile, ...)
src/components/chat/   chat: MessageBubble, MessageMedia, PollMessage, ChatHeader, ChatComposer, ...
src/components/whatsapp/  WhatsApp previews: TemplateMessage, ListMessage, QuickReplyMessage, WhatsAppText
src/components/ai/     Glific AI: AiMark, PromptBox, ThinkingIndicator, PromptSuggestions, AiMessage
src/components/data-table/  DataTable (TanStack Table v9): sorting, selection, client/server pagination
src/features/<name>/   feature code: components, hooks, api.ts, types.ts, tests, index.ts (public surface)
src/features/design-system/  the /design-system brandbook page: check it before building anything new
                       (internal: Glific admins only)
src/routes/            route tree (router.tsx), layout, pages, 404, error boundary
src/lib/               api-client, query-client, env/config, i18n, storage, utils (cn)
src/styles/tokens.css  ALL design tokens; tokens.ts is the manifest the design-system page reads
src/styles/fonts.css   self-hosted Google Sans Flex + Noto Sans Devanagari (Latin, Latin Ext, Devanagari only)
src/locales/           UI strings: en.json and hi.json, same keys
src/mocks/             MSW handlers (dev + tests)
src/test/              test helpers: renderWithProviders, renderRoute, expectNoA11yViolations, MSW worker
e2e/                   Playwright: flows/, a11y/
tools/ds-lint/         GritQL rules + fixtures for the design-system guardrails
docs/specs/            feature specs
```

## UI rules (enforced by `pnpm lint:ds`)

- **Compose from `@/components/ui` and `@/components` only. Never inline one-off styles.** If a component or
  variant you need is missing, **stop and propose it** (name, variants, where it's used) instead of building a
  local one.
- Need a different look for an existing component? Add a **variant** (cva) to the ui component; don't wrap it in a
  new `FooButton`/`FooInput`. Composing a feature dialog (`CreateContactDialog` from `@/components/ui/dialog`) is fine.
- Colours: semantic tokens only (`bg-primary`, `text-muted-foreground`, `bg-success`, `text-warning-foreground`, ...).
  Raw colour values (hex/rgb/hsl/oklch) live **only** in `src/styles/tokens.css`.
- No arbitrary Tailwind values (`p-[13px]`, `text-[15px]`). Arbitrary _variants_ (`data-[state=open]:`) are fine.
- Type scale: `text-display | title | heading | subheading | body | body-sm | caption`.
  Spacing: `p-page`, `gap-section`, `gap-stack`, `gap-inline`, plus Tailwind's numeric scale.
- No `style={...}` outside `src/components/ui`. Allowlist: add the file as a `!path` to the `no-inline-style`
  plugin `includes` in `biome.json`, with a one-line reason in the PR.
- No `radix-ui` / `@radix-ui/*` imports outside `src/components/ui`. Import `cn` from `@/lib/utils`, never from `cn`.
- Every screen handles **loading, empty, error** (Skeleton/Spinner, EmptyState, ErrorState).
- All user-facing text goes through `t()` (`useTranslation`) with keys in `src/locales/en.json`. Add the Hindi in
  `hi.json` in the same change, reusing the current app's wording (glific-frontend `src/i18n/hi/hi.json`, keyed by the
  English text) where it exists; a test fails when the keys or `{{placeholders}}` differ.
- Comments only explain a non-obvious **why** (an a11y fix, a perf trap, a deliberate deviation). No comments that
  restate a name, a prop or what the code does; prefer a clearer name.

## Tokens

Add or change tokens in `src/styles/tokens.css` (primitive → semantic → `@theme inline`) **and**
`src/styles/tokens.ts`. `src/styles/tokens.test.ts` fails if they drift. The app is light-only (the 2.0 designs
have no dark theme); ignore shadcn's `dark:` classes rather than adding `.dark` tokens.

## shadcn components are owned code

`src/components/ui` was generated by the shadcn CLI and has since been customised (imports `cn` from
`@/lib/utils`, translated labels, a11y fixes). Add new ones with `pnpm dlx shadcn@<pinned> add <name>`.
When re-running the CLI over an existing component, **review the diff and keep our customisations**: never
accept an overwrite blindly. The `form` registry item is empty in this style; use `field` with your own state.

## Data

- The API is Glific's GraphQL. Write each operation inline with `graphql<NameQuery, NameQueryVariables>(\`query Name ...\`)`  from`@/graphql/document`, in `features/<name>/api.ts`; the two types come from `@/graphql/generated/graphql`. Run
  them with `request()`from`@/graphql/client`, wrap them in TanStack Query hooks with a key factory
  (`contactKeys`). Live updates: `subscribe()`from`@/graphql/subscriptions`. Codegen writes only types, so each page
  ships only its own operations.
- After adding or changing an operation run `pnpm codegen` and commit `src/graphql/generated/graphql.ts` (CI fails if stale).
  Backend schema changed? `pnpm schema:pull` (needs the `glific` repo at `../glific` or `GLIFIC_BACKEND_DIR`).
- REST (auth only) goes through `apiClient`. Never call `fetch` from components.
- Add an MSW handler for every operation (`glificApi.query("Name", ...)` in `src/mocks/handlers.ts`) so dev and tests
  work offline. In `pnpm dev:mock`, sign in with any phone and password `password`.
- One component per file, named exactly after it in PascalCase (`FormField` in `FormField.tsx`, its test in
  `FormField.test.tsx`); small helpers a component uses get their own file too. Hooks, utilities and data stay
  kebab-case (`use-zod-form.ts`, `api-client.ts`). Folders re-export through `index.ts`. The only kebab-case
  components are the ones the shadcn CLI generates into `src/components/ui`, with related parts like `Card` and
  `CardHeader` together; components we write ourselves in `ui` are PascalCase too (`ResizablePanel.tsx`).
- Pages are lazy routes in `src/routes/router.tsx` (`lazy: () => import(...)`), so the first load stays small.
- Every page and nav item opens to the same roles as in the current app: wrap the route in
  `<RequireAccess allow={managers}>` and give the nav item the same `allow` (`everyone`, `managers`, `admins`,
  `staffManagers`, `glificAdmins` from `features/auth/current-user.ts`). Custom roles count as managers, as they do
  today.
- The IA lives in `src/features/shell/navigation.ts`: every section and page, who sees it and which organisation
  feature it needs. A page not rebuilt yet has `currentAppPath` and opens in the current app; when you rebuild one,
  swap it for `to` with the new route. Pages inside a section show their siblings with `<PageSections section="…" />`
  (pass it to `ListPage`/`PageHeader` as `sections`); deeper pages pass `breadcrumbs`.
- Right-panel apps are listed in `src/features/shell/side-apps.ts`; open one from any page with
  `useSideApps().show("glificAi")`. Panels are lazy, so a new one adds nothing to the first load.
- Forms use `@/components/form`: a zod schema with `useZodForm`, each field in `FormField` (label, hint, error wired
  to the control), `FormActions` for Save and Cancel, and `UnsavedChangesGuard` on every edit page. Lists too long to
  load at once use `AsyncSearchSelect`.
- List screens use `ListPage` (`src/components/ListPage.tsx`): search, filters, server pagination and all states.
- Env vars: add to `src/lib/env.ts` (typed + validated) and `.env.example`. Never read `import.meta.env` elsewhere.

## Tests

- Component tests: `*.test.tsx` next to the component. Use `renderWithProviders`, Testing Library queries by role,
  `userEvent` from `vitest/browser`, and `expectNoA11yViolations()` (scope it to the open overlay for modals).
  Cover: render, variants, keyboard interaction, axe.
- Feature tests: drive states with `worker.use(http.get(...))` from `@/test/msw`.
- E2E: `e2e/flows` for user journeys, `e2e/a11y` for axe per page. They hit the real backend with its dev seeds, never
  MSW. Sign in with `test.use({ signedInAs: "staff" })` (seed users in `e2e/fixtures.ts`); a test that creates data
  gives it a unique name so tests stay independent.
- Explorer: a new page goes in `e2e/explore/routes.ts` (CI fails if a menu links to a page that isn't listed). A new
  or changed user journey goes in `docs/review/user-flows.md`, and a rebuilt page's place in the prototype in
  `docs/review/design-map.md`; the AI review (the `review` label on a PR) walks and compares from those.

## Verifying a change

1. `pnpm check` passes.
2. UI change: `pnpm test:e2e` and `pnpm test:explore` pass.
3. Conventional Commit messages (`feat(contacts): ...`); add a changeset for user-facing changes.
