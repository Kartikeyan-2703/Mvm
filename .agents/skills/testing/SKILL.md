---
name: testing
description: >-
  Plans and implements unit, component, integration, and browser tests for the Moveon
  Motors (MVM) application. Use when asked to add test coverage, verify user flows,
  or validate regressions across routes, forms, and responsive layouts.
---

# Testing

Design and run reproducible tests tailored to the current MVM toolchain.

## Procedure

1. **Inspect Existing Test Infrastructure:**
   - Read `package.json` to check installed test runners and scripts.
   - Note: Currently `package.json` defines `dev`, `build`, `lint`, and `preview` — **no unit/E2E test runner is installed yet**. Never assume `npm test` exists unless configured and approved.
2. **Plan Test Cases Before Writing:**
   - Cover **positive** flows (valid form submits, filter combinations, tab switches, route navigation), **negative** flows (invalid email/OTP/password mismatch, empty required fields), and **edge** cases (unknown `/vehicles/:id`, zero filter results, mobile drawer/lightbox keyboard handling, `prefers-reduced-motion`).
3. **Request Approval Before Adding Test Dependencies:**
   - If Vitest, React Testing Library, or Playwright is needed, ask for explicit approval before installing new packages or adding scripts to `package.json`.
4. **Browser & Responsive Verification:**
   - When running browser checks against `http://localhost:5173/`, verify desktop (`1280px+`), tablet (`768px`), and mobile (`375px`) viewports for horizontal overflow, broken images, console errors, and keyboard accessibility.
5. **Report Evidence Accurately:**
   - Report exact commands run, pass/fail counts, mocked boundaries (`authService.ts`, `marketplaceData.ts`), and any skipped checks (e.g., if Chrome debugging is unavailable). Never claim coverage without observed execution.
