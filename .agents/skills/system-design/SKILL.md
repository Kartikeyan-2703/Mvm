---
name: system-design
description: >-
  Evaluates architecture, data models, API boundaries, authentication/OTP flows, and
  infrastructure trade-offs for Moveon Motors (MVM). Use when designing new features,
  backend/database integration plans, or scaling decisions before coding.
---

# System Design

Produce pragmatic, maintainable architectural proposals for Moveon Motors without over-engineering or locking in unapproved backends.

## Procedure

1. **Clarify Requirements & Constraints:**
   - Separate **functional** requirements (rentals, builds enquiries, owner listings, admin approvals, auth/OTP) from **non-functional** requirements (security, latency, reliability, auditability, cost).
   - Confirm current state by inspecting `src/data/`, `src/services/`, and `AGENTS.md`.
2. **Respect Approval Boundaries:**
   - Do **not** assume or provision a specific database, backend framework, cloud provider, email/OTP vendor, or payment gateway unless explicitly approved by the user.
   - Present viable options with clear trade-offs (complexity, operational cost, ecosystem fit with TypeScript/React).
3. **Define Clean Boundaries:**
   - Keep frontend presentation decoupled from API transport via typed modules in `src/services/`.
   - Design server-enforced authorization (especially for `/admin` and owner mutations), input validation, rate-limiting (for OTP/enquiries), and idempotency where payments/bookings are involved.
4. **Evaluate Failure Modes & Security:**
   - Identify PII handling (emails, phone numbers, RC/FSSAI documents), OTP brute-force/expiry, file upload validation, and audit logging.
5. **Deliver a Concrete Plan:**
   - Summarize proposed components, data flows, API contracts, trade-offs, and phased rollout steps for user review before implementation.
