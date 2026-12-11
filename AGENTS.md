# ALNOOR STORE (shopay) — Reference-Driven Engineering & Design Constitution

## 1. Project Standard & Reference-First Mandate
- **Flagship Commercial Standard:** ALNOOR STORE (`shopay`) is a high-value commercial e-commerce platform. Every architecture layer, query, and UI interaction must match top-tier global production standards.
- **Reference-Driven UI Fidelity:** Follow the exact structural blueprint, proportions, pill/rounded-2xl geometry, hover micro-interactions, modals, sticky bars, and view switchers extracted from the approved video reference (`Screen Recording 2026-12-10 190844.mp4`), adapted natively to Arabic `RTL` and `Cairo` typography.
- **Evolved Brand Palette:**
  - `#FFFFFF` (Primary crisp surface)
  - `#FAF6F2` (Warm cream secondary surface for spotlight sections, banners, and subtle cards)
  - `#F3EFEA` (Warm stone tint for pill search bars, category circle backdrops, and filter chips)
  - `#5C4033` (Deep espresso brown for primary CTAs, top announcement bar, active states, and headings)
  - `#B87333` (Warm copper accent for discount badges, `Under $10` highlight, sale prices, and active tabs)
- **Storefront Copy & Consistency:** Clean, direct modern retail copy (zero "جملة ومفرق" phrasing). Native browser `alert()`, `confirm()`, and `prompt()` are strictly forbidden (use `ConfirmDialog` and `sonner`). Every `<form>` must include `noValidate` with Arabic validation messages.

## 2. Architectural & Admin Parity Standards
- **Storefront ↔ Admin Parity:** Every homepage section, banner slot, countdown timer, spotlight, and display control visible to customers must be dynamically managed from `/admin` and persisted in the database.
- **Plan → Approve → Execute:** For multi-file architectural features, inspect existing files and present a concise engineering plan before writing code.
- **Database Safety:** Never delete or truncate existing rows in `products`, `categories`, or `users`. Any change to `prisma/schema.prisma` must be followed by `npx prisma generate` and actual database migration/sync.

## 3. Definition of Done (Mandatory Verification)
- `npm run lint` must pass with `0` errors and `0` warnings.
- `npx tsc --noEmit` must pass with `0` errors.
- Provide factual verification outputs (`git diff --stat`, lint/tsc outputs, and DB row counts when schema or data is modified).
