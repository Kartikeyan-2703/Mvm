---
name: debugging
description: >-
  Diagnoses and resolves bugs in the Moveon Motors (MVM) React, TypeScript, Vite,
  Tailwind, or Docker setup by reproducing the failure, isolating the root cause,
  applying the smallest safe fix, and verifying against regressions.
---

# Debugging

Follow a disciplined root-cause-first debugging workflow rather than guessing fixes.

## Procedure

1. **Reproduce & Observe:**
   - Reproduce the exact symptom (compiler error, lint failure, Vite HMR/build failure, Docker port/volume issue, or UI runtime bug).
   - Capture exact error messages, stack traces, browser console logs, or `docker compose logs`.
2. **Inspect Relevant Files:**
   - Read the failing component, route, Tailwind token, or config file (`package.json`, `tsconfig.app.json`, `vite.config.ts`, `compose.yaml`, `Dockerfile.dev`).
   - Check recent changes with `git diff` if the issue is a regression.
3. **Isolate the Root Cause:**
   - Trace data flow, state updates, URL params, CSS class generation, or container networking/ports until the underlying cause is confirmed.
   - Do not mask errors with `any`, `@ts-ignore`, empty catch blocks, or relaxed assertions.
4. **Apply the Smallest Safe Fix:**
   - Change only what is necessary to resolve the root cause while obeying `AGENTS.md`.
   - Do not modify unrelated files or introduce unapproved dependencies.
5. **Verify & Check Regressions:**
   - Re-run the failing reproduction steps.
   - Run `npx tsc --noEmit`, `npm run lint`, and `npm run build`.
   - Report the root cause, exact fix, and verified command results.
