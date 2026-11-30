# Engineering & Design Standards (Senior Bar)

## 1. Architecture & File Structure

- Keep a clean, predictable structure: `src/app/` (routes only), `src/components/` (reusable UI), `src/features/<domain>/` (domain components & hooks), `src/lib/` (pure utilities & config), `convex/` (schema, queries, mutations, http).
- Keep files focused and cohesive (<250 lines per file when practical); extract shared types, validators, and helpers instead of duplicating logic.
- Use strict TypeScript (`strict: true`); never use `any`, `@ts-ignore`, or empty `catch` blocks.

## 2. Security & Performance (Non-Negotiable)

- Enforce authentication and RBAC server-side inside every mutation/query/HTTP handler—never rely on UI-only hiding.
- Never commit `.env` files or hardcode secrets; never expose private secrets via `NEXT_PUBLIC_` variables.
- Validate and sanitize all external inputs; minimize data returned to public/unauthenticated endpoints (zero PII leakage).
- Use constant-time signature verification for webhooks and deterministic idempotency keys for write-backs.
- Avoid N+1 queries, unnecessary client-side waterfalls, and bloated dependencies; prefer Server Components where possible.

## 3. Anti-AI-Slop UI & Copy Rules

- ZERO emojis in UI copy, headings, buttons, badges, or code comments. Use crisp monochrome SVG icons (e.g., `lucide-react`) only where functionally helpful.
- NO generic AI aesthetics: ban neon/purple-pink gradients, glowing glassmorphism cards, decorative sparkles, or oversized hero banners.
- Typography: avoid generic AI default styling; use a clean, intentional neutral font pairing (e.g., `Plus Jakarta Sans` or `DM Sans` + `JetBrains Mono` for codes/dates) with clear size/weight hierarchy and generous whitespace.
- Copywriting: write concise, direct, human product copy—ban clichés like "Supercharge", "Seamless", "Elevate", "Unlock", or "Revolutionize".
- Always implement real empty states, loading states, inline validation errors, and clean keyboard focus states.
