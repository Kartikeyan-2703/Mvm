# AGENTS.md — Moveon Motors (MVM) Project Rules

These rules govern all AI agents and contributors working in the **Moveon Motors (`MVM`)** repository.

---

## 1. Project Context

**Moveon Motors (MVM)** is a web platform focused on mobile food-business vehicles across Chennai and Tamil Nadu, covering:

1. **Vehicle Rentals (`Moveon Rentals`):** Renting food trucks, food carts, and food trailers for daily, weekly, monthly, and event durations, plus owner vehicle-listing submissions.
2. **Custom Manufacturing & Fabrication (`Moveon Builds`):** Custom-built food trucks, food carts, and trailers designed around customer menu and kitchen workflows.
3. **Vehicle Customization:** Kitchen interior setups, commercial equipment installation, utilities, and vehicle branding.
4. **Planned Future Capabilities:** Customer and vehicle-owner accounts (authentication & email OTP), persisted enquiries, bookings, owner payouts, and marketplace administration.

### Current Repository Reality
- This repository is currently a **frontend-only React + TypeScript + Vite application**.
- No backend server, database, authentication service, email OTP provider, or payment gateway exists yet.
- Existing data in `src/data/marketplaceData.ts` and handlers in `src/services/authService.ts` are **temporary client-side mock data / integration stubs** (`pendingIntegration: true`). Never treat them as production APIs.

---

## 2. Technology Rules

- **Core Stack (Locked):**
  - `react` (`^19.3.1`) & `react-dom` (`^19.3.1`)
  - `typescript` (`~7.0.2`) with strict compiler settings in `tsconfig.app.json` (`noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch`)
  - `vite` (`^8.4.0`) & `@vitejs/plugin-react`
  - `react-router-dom` (`^7.18.7`)
  - `tailwindcss` (`^3.4.19`) with `@tailwindcss/forms`, `@tailwindcss/container-queries`, and existing tokens in `tailwind.config.js`
  - `oxlint` (`^1.94.0`) configured in `.oxlintrc.json`
- **Typography & Icons:** Loaded in `index.html` (`Sora`, `Plus Jakarta Sans`, `Red Hat Mono`, `Roboto Slab`, and Google `Material Symbols Outlined`).
- **Docker Dev Environment:** `Dockerfile.dev` (`node:24.13.0-slim`) and `compose.yaml` (`moveon-web-dev` on port `5173`).
- **Strict Constraints:**
  - Never introduce another frontend framework, CSS framework, or state-management library without explicit user approval.
  - Do not install unnecessary dependencies.

---

## 3. Coding Standards

- Use strict TypeScript and meaningful, explicit interfaces/types (prefer `import type` where appropriate for `verbatimModuleSyntax`).
- Avoid `any`; if genuinely unavoidable, isolate it and document why.
- Build small, focused, reusable, modular components rather than monolithic page files.
- Keep business logic, validation, and future API calls in `src/services/` or `src/utils/`/`src/hooks/`, separate from presentation components.
- Avoid duplicated UI or business logic across pages; extract shared components and helpers cleanly.
- Explicitly handle **loading**, **empty**, **success**, and **error** states in interactive views and forms.
- Ensure responsive behavior across mobile, tablet, and desktop, plus accessible semantics (landmarks, labels, `aria-*` attributes, keyboard navigation, focus states).
- Respect `.oxlintrc.json` rules (`react/rules-of-hooks`, `react/only-export-components`) and preserve existing file/naming conventions.

---

## 4. Architecture Rules

- **Inspect before editing:** Always read the relevant files (`src/App.tsx`, `src/pages/`, `src/components/`, `src/data/`, `src/services/`, `tailwind.config.js`) before proposing or making changes.
- **Directory organization:**
  - `src/pages/`: Route-level page components (`/`, `/login`, `/register`, `/forgot-password`, `/browse`, `/vehicles/:id`, `/list-vehicle`, `/events`, `/admin`).
  - `src/components/`: Reusable UI and layout components (`Navbar.tsx`, `Footer.tsx`, `VehicleCard.tsx`, etc.).
  - `src/data/`: Typed static/demo marketplace datasets (clearly labeled as temporary mock data).
  - `src/services/`: API client modules and integration boundaries (`authService.ts`).
  - `src/hooks/` & `src/utils/`: Custom React hooks and pure helper functions (create as needed).
  - `public/images/`: Static photographic and brand logo assets.
- **No fake production integrations:** Do not fabricate successful login, OTP verification, payment, or database persistence when no backend is wired. Keep integration stubs honest and clearly documented.
- **Backend/Database decisions:** Do not introduce backend frameworks, databases, ORMs, or cloud provisioning until explicitly requested and approved by the user.

---

## 5. Design Rules

Preserve the Moveon Motors visual identity defined in `tailwind.config.js`:
- **Primary Green:** `#174C3C` (`primary`), hover `#1B4F3F` (`primary-hover`), container `#C6FCE6` (`primary-container`).
- **Accent Orange:** `#F28C45` (`accent`), container `#FFEDE5` (`accent-container`).
- **Warm Cream Background:** `#F8F6F0` (`surface-low`), `#FFFFFF` (`surface`), `#F3F1EB` (`surface-container`).
- **Text & Borders:** `#202522` (`on-surface`), `#434844` (`on-surface-variant`), `#DFE4DF` (`outline-variant`).
- **Fonts:** `Sora` (`display`/`headline`), `Plus Jakarta Sans` (`title`/`body`/`label`), `Red Hat Mono` (`mono`), `Roboto Slab` (typewriter eyebrow accent).
- Maintain a clean, trustworthy automotive and custom-manufacturing marketplace aesthetic.
- Avoid generic AI-generated multi-color gradients, neon glow effects, or decorative visual clutter.
- Maintain consistent button heights, border radii, card elevation, spacing, and typography scale across desktop, tablet, and mobile viewports.

---

## 6. Security Rules

- Never commit or expose secrets, API keys, tokens, credentials, or `.env` files.
- Validate and sanitize all untrusted user input on both client forms and future server boundaries.
- Never rely on client-side checks alone for authorization or access control (especially for `/admin` or owner actions once backend auth is introduced).
- Avoid `dangerouslySetInnerHTML`, `innerHTML`, or unescaped HTML rendering unless strictly necessary and sanitized.
- Enforce secure authentication, OTP verification, password hashing, and session/token handling when backend development begins.
- Never run destructive filesystem, Git, Docker, or database commands (`rm -rf`, `git reset --hard`, `docker system prune`, schema drops) or overwrite user data without explicit user permission.

---

## 7. Development Workflow & Verification

For every feature or fix:
1. **Understand:** Clarify functional, visual, and security requirements.
2. **Inspect:** Read existing related files and confirm current behavior.
3. **Plan:** Identify the smallest clean change set and note key architectural trade-offs.
4. **Implement:** Write clean, typed, modular code adhering to these rules.
5. **Verify:** Run the actual available checks from `package.json`:
   - `npx tsc --noEmit` (TypeScript type check)
   - `npm run lint` (`oxlint`)
   - `npm run build` (`tsc -b && vite build`)
   - *(Note: `npm test` is not configured in `package.json` yet; add and run tests only when a test runner is approved/configured.)*
6. **Report:** List exact modified/created files and report only commands and checks actually executed after the final edit. Never claim a test or check passed unless it was run and observed passing.
