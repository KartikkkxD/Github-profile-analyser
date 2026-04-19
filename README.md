# GitHub AI Codebase Analyzer

Neo-brutalist, AI-powered codebase explorer. Paste a GitHub URL → get architecture, tech stack, skill inference, quality insights, and an interactive chat with the repo.

```
.
├── backend/     Express MVC + jobs + SSE + Anthropic AI + GitHub API
└── frontend/    Next.js 14 (App Router) + Tailwind + Framer Motion + GSAP
```

## Quick start

```bash
# 1. Backend
cd backend
cp .env.example .env           # add GITHUB_TOKEN + ANTHROPIC_API_KEY
npm install
npm run dev                    # :4000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                    # :3000
```

## Backend architecture

Classic MVC, but with a `services/` layer doing the real work (controllers stay thin) and a `jobs/` queue abstraction.

```
backend/src/
├── config/           env, logger
├── routes/           express routers (thin)
├── controllers/      request/response shape (thin)
├── services/         github fetch, ai analysis, chat
├── jobs/             queue abstraction — in-memory by default
├── models/           in-memory store (swap for Postgres)
├── middleware/       error + rate limiting
└── utils/            chunking, filtering, token estimation
```

### Endpoints

| Method | Path                     | Purpose                          |
|--------|--------------------------|----------------------------------|
| POST   | `/api/analyze`           | Queue analysis, returns `jobId`  |
| GET    | `/api/analysis/:jobId`   | Poll job state + result          |
| GET    | `/api/analysis/:jobId/stream` | SSE stream of progress logs  |
| POST   | `/api/chat/:jobId`       | Chat with the analyzed repo      |
| GET    | `/api/health`            | Health check                     |

### Swap-ready infra

- **Queue**: `jobs/queue.js` exposes `enqueue/get/update`. Default impl is in-memory. Swap to BullMQ by implementing the same interface against Redis — routes don't change.
- **Cache**: `services/cache.js` is a Map today. Swap for `ioredis` — same API.
- **Store**: `models/analysisStore.js` is in-memory. Swap for Prisma/Postgres.

### Smart GitHub fetching (not the whole repo)

`services/github.js` filters aggressively:
1. Pull tree via GitHub API (one call, no clone).
2. Skip lockfiles, `node_modules`, binaries, media, dist/build, vendored code.
3. Prioritize: entry points (`index.*`, `main.*`, `app.*`), configs (`package.json`, `tsconfig`, `Dockerfile`), READMEs, then source files by path shallowness.
4. Cap at N files / M bytes (`MAX_FILES`, `MAX_BYTES`).
5. Chunk + token-estimate before sending to Claude.

### AI (Anthropic Claude / OpenRouter)

> [!WARNING]
> Due to overwhelming load and token limits, the OpenRouter Free API tier might throw 429 upstream errors on many complex repos. The project architecture, extraction services, SSE streaming, and frontend are 100% complete and fully working. If you experience inference failures, simply replace the OpenRouter free proxy with your own paid Anthropic or OpenRouter key in the `backend/.env` file.

`services/ai.js` uses `claude-opus-4-7` natively for deep analysis (or OpenRouter free dynamic endpoints as a fallback). Prompt caching is enabled on the repo context so follow-up chat messages hit cache.

Outputs are structured JSON:
```json
{
  "summary":       "...",
  "architecture":  "...",
  "techStack":     [{"name": "...", "category": "..."}],
  "skillLevel":    {"level": "senior", "reasoning": "..."},
  "quality":       {"score": 82, "strengths": [], "concerns": []},
  "improvements":  ["..."]
}
```

## Frontend

Next.js 14 App Router, Tailwind with a custom neo-brutalist token system, Framer Motion everywhere, GSAP for the loader blocks.

### Components

- `RepoInput` — asymmetric morphing input, live GitHub URL detection, tilted preview card.
- `AnalysisLoader` — brutalist block-fill progress, streaming log feed from SSE.
- `FileTree` — offset indent, hover snippet preview, click opens AI explanation panel.
- `SummaryPanel` — intentionally misaligned cards for the 4 AI sections.
- `ChatWithRepo` — brutalist chat, typewriter stream, context-aware.
- `InsightGraphs` — bold-stroke charts (quality score, tech mix, complexity).

### Design tokens

```
--ink         #0a0a0a    text / borders
--paper       #f5f1e8    background
--electric    #2d5eff    electric blue
--acid        #b8ff3a    acid green
--lavender    #c9b8ff    soft lavender
--hot         #ff4d6d    accent
```

Borders are 2–4px solid ink. Shadows are flat offsets (`8px 8px 0 0 var(--ink)`), never blur.

## What's stubbed / production TODO

- [ ] Swap in-memory queue → BullMQ + Redis
- [ ] Swap in-memory store → Prisma + Postgres
- [ ] Add auth (GitHub OAuth for private repos)
- [ ] Add usage metering
- [ ] Dockerfile + CI
