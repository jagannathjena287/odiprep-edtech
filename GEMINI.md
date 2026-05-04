# Gemini CLI Project Guide

This file gives Gemini CLI durable project context for OdiPrep AI. Keep it updated when the architecture, deployment flow, or security rules change.

## Official Gemini CLI References

- Official docs: https://google-gemini.github.io/gemini-cli/
- Official GitHub repo: https://github.com/google-gemini/gemini-cli
- Install without global state: `npx https://github.com/google-gemini/gemini-cli`
- Install globally: `npm install -g @google/gemini-cli`
- Start in this repo: `gemini`
- Headless prompt: `gemini -p "Explain the architecture of this codebase"`
- Structured headless output: `gemini -p "Review this repo for auth risks" --output-format json`
- Inspect loaded project memory in an interactive session: `/memory show`
- Reload memory after editing this file: `/memory refresh`

Use only the official `google-gemini/gemini-cli` repository or the official `@google/gemini-cli` npm package. Do not install similarly named third-party Gemini CLI packages.

## Project Snapshot

- App: OdiPrep AI, an Odisha exam-prep platform.
- Framework: Next.js `16.2.x` App Router with React `19`.
- Hosting: Netlify, linked to GitHub `jagannathjena287/odiprep-edtech`.
- Database: Supabase.
- AI providers:
  - Gemini for generated practice questions where quota permits.
  - Cohere and built-in fallback questions for daily quiz generation.
- Production URL: https://odiprep-edtech.netlify.app

## Read Before Editing

- Read `AGENTS.md` first. This project uses a newer Next.js version with breaking changes.
- Before changing Next APIs, read the relevant guide under `node_modules/next/dist/docs/`.
- Prefer existing patterns in `src/app`, `src/lib`, and `netlify/functions`.
- Keep edits scoped. Do not refactor unrelated pages while fixing one feature.

## Security Rules

- Never expose server secrets in browser code.
- Never create new `NEXT_PUBLIC_*` variables for private keys.
- `GEMINI_API_KEY`, `COHERE_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_PASSWORD` must stay server-only.
- Admin question writes must stay protected by server-side auth in `src/lib/adminAuth.ts`.
- Supabase server writes should use `src/lib/supabaseAdmin.ts`, not the public anon client.
- Public reads can use `src/lib/supabase.ts`.
- Do not commit `.env`, `.env.local`, Netlify state, generated builds, or secret values.

## Current Daily Quiz Flow

- User page: `src/app/daily-quiz/page.tsx`
- Read endpoint: `src/app/api/daily-quiz/route.ts`
- Manual queue endpoint: `src/app/api/cron/generate-daily/route.ts`
- Scheduled trigger: `netlify/functions/generate-daily.ts`
- Background worker: `netlify/functions/generate-daily-background.ts`
- Shared generator: `src/lib/dailyQuizGenerator.ts`

Daily quiz generation is intentionally queued to a Netlify background function because scraping plus AI extraction can exceed normal request limits. If AI providers fail or return malformed JSON, the generator should not leave the subject empty; keep fallbacks in place for exam usability.

## Admin Flow

- Admin page: `src/app/admin/page.tsx`
- Login API: `src/app/api/admin/login/route.ts`
- Logout API: `src/app/api/admin/logout/route.ts`
- Auth helper: `src/lib/adminAuth.ts`
- Question mutation API: `src/app/api/questions/route.ts`

Do not put the admin password in client code. The UI should submit the password to the server and rely on the HttpOnly admin cookie.

## AI Practice Flow

- Page: `src/app/ai-practice/page.tsx`
- Server route: `src/app/api/generate-questions/route.ts`

The browser must not import Gemini SDKs or read `NEXT_PUBLIC_GEMINI_API_KEY`. All AI calls should go through the server route.

## Netlify Notes

- Config: `netlify.toml`
- Scheduled functions are configured in `netlify.toml`.
- Heavy scheduled work should be queued to background functions.
- Netlify is linked to GitHub. The normal publishing path is to commit and push to GitHub, then let Netlify auto-deploy from `main`.
- Do not use `npx netlify deploy --prod` as the default publishing flow. Use manual Netlify deploys only for urgent production debugging when the user explicitly asks for an immediate deploy or when GitHub-triggered deploys are unavailable.
- After local changes, run:

```bash
npm run lint
npm run build
```

- Default publish flow:

```bash
git status --short --branch
npm run lint
npm run build
git add <intended-files>
git commit -m "<clear message>"
git push origin main
```

The push to `origin main` should trigger Netlify automatically.

## Supabase Notes

- RLS should be enabled on exposed tables.
- Client-facing code should use anon/publishable keys only.
- Server-side admin writes need `SUPABASE_SERVICE_ROLE_KEY`.
- If daily quizzes are missing, first queue the subject:

```bash
curl "https://odiprep-edtech.netlify.app/api/cron/generate-daily?subject=Arithmetic"
```

Then wait for the background function and verify:

```bash
curl -X POST "https://odiprep-edtech.netlify.app/api/daily-quiz" \
  -H "Content-Type: application/json" \
  -d "{\"subject\":\"Arithmetic\"}"
```

## Git Workflow

- Check state first: `git status --short --branch`
- Run lint/build before committing.
- Commit only intended files.
- Push to `origin main` after verification so GitHub remains the source of truth and Netlify auto-publishes from the linked repository.
- If changes are experimental, use a feature branch instead of committing directly to `main`.

## Common Checks

```bash
npm run lint
npm run build
npm audit --audit-level=moderate
```

Known audit note: npm may report a moderate PostCSS advisory through Next's nested dependency. Do not run `npm audit fix --force` if it proposes downgrading Next to an old major version.
