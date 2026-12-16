---
name: documentation
description: >-
  Writes and maintains accurate setup guides, architecture notes, API contracts,
  environment variable references, and developer workflows for Moveon Motors (MVM)
  synchronized with the real repository state.
---

# Documentation

Keep MVM documentation accurate, actionable, and strictly aligned with what exists in the repository.

## Procedure

1. **Verify Current Implementation First:**
   - Inspect `package.json`, `Dockerfile.dev`, `compose.yaml`, `vite.config.ts`, `tailwind.config.js`, `src/App.tsx`, and `.agents/` before documenting anything.
   - Never document unimplemented scripts, endpoints, environment variables, or features as if they already exist.
2. **Structure Clearly:**
   - **Setup & Run:** Exact prerequisites (Node `24.13.0` or Docker Desktop), `npm install` / `docker compose up -d --build`, port `5173`, and troubleshooting (e.g., port `5173` conflicts).
   - **Scripts & Checks:** Document actual `package.json` scripts (`dev`, `build`, `lint`, `preview`) and `npx tsc --noEmit`.
   - **Architecture & Routes:** Map `src/pages/`, `src/components/`, `src/data/`, `src/services/`, and `public/images/`.
   - **Environment Variables & Integration Status:** Clearly list future placeholders (e.g., auth/OTP API base URL) separately from active config (`CHOKIDAR_USEPOLLING` in `compose.yaml`).
3. **Maintain Sync:**
   - Whenever routes, scripts, dependencies, or Docker configs change, update `README.md`, `AGENTS.md`, or target docs in the same task.
4. **Validate Links & Commands:**
   - Confirm every referenced file path and command exists and matches the repository.
