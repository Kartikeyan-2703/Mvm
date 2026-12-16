---
name: code-review
description: >-
  Reviews changed or targeted files in the Moveon Motors (MVM) repository for bugs,
  security vulnerabilities, TypeScript strictness, maintainability, accessibility, and
  design-system compliance. Use when asked to review PRs, diffs, or existing code.
---

# Code Review

Perform a structured, severity-prioritized code review aligned with `AGENTS.md`.

## Procedure

1. **Identify Scope:**
   - Run `git status -sb` and `git diff` (or inspect the requested files) to list all modified and created files.
   - Read the surrounding context in each changed file before judging a diff.
2. **Check Correctness & Edge Cases:**
   - Verify state transitions, URL query/route param handling, form validation, loading/empty/error states, and React hook dependencies (`react/rules-of-hooks`).
3. **Check TypeScript & Maintainability:**
   - Flag unsafe `any` usage, missing types, unused variables/params (`tsconfig.app.json` strict flags), duplicated UI/logic, oversized components, and blurred boundaries between `src/services/` and presentation components.
4. **Check Security & Trust Boundaries:**
   - Look for hardcoded secrets, `.env` exposure, `dangerouslySetInnerHTML`/`innerHTML`, unvalidated external/user inputs, or client-side checks presented as real authorization.
   - Confirm temporary mocks (`src/data/`, `src/services/authService.ts`) are not disguised as production backends.
5. **Check Design & Accessibility:**
   - Confirm Moveon tokens (`tailwind.config.js`), responsive breakpoints, accessible labels, and keyboard navigation are preserved.
6. **Verify Tooling:**
   - Run `npx tsc --noEmit`, `npm run lint`, and `npm run build` (only report results actually executed).

## Output Format

Group findings strictly by severity (`Critical`, `High`, `Medium`, `Low`) with exact file paths, line numbers, impact, and concrete fix recommendations. If no issues are found, explicitly state what was checked and any remaining test/runtime gaps.
