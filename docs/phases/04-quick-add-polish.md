<!-- SPDX-License-Identifier: MIT -->

# Phase 04 — W4 Easy entry + polish (2027-01-01, overnight session)

Status: 🚧 code complete, **verification pending owner**.
Quick-add card mounts on the Dashboard (`#quickadd-mount`); logic in
`js/features/quickadd.js` (pure parsers unit-tested).

## What was built

- **W4.1 Import:** CSV/XLSX (SheetJS already loaded) read on-device →
  mapping (debit/credit aware, header heuristics) → preview with
  duplicate flags (date+amount+description) → confirm writes batched,
  stamped with current space/`paidBy`/personal split.
- **W4.2 Voice:** Web Speech API (`en-IN`), fills the transaction form
  and opens it for review; unsupported browsers get a plain toast →
  manual entry. Nothing auto-saves.
- **W4.3 Receipt:** Tesseract.js lazy-loaded on first use, **text
  only** — the photo is never uploaded or stored (`ReceiptParser`
  extracts total/date/merchant). OCR failure degrades to manual entry.
- **W4.4 Polish:** custom categories (saved on profile, merged into
  `CATEGORIES` at load), comments + emoji reactions on the transaction
  detail sheet (one `comments` doc per reaction), space activity log
  (important events only), roles owner/member/view-only (UI-enforced;
  rules block viewer invites/updates), monthly money summary with
  copy/WhatsApp share (Compare ▸ Balances card).

## Also fixed (drive-by, evidence-backed)

- `sw.js`: cache v2→v3; removed dead `./js/pages/analytics-page.js`
  from precache (its 404 made `cache.addAll` fail the whole install)
  and the dead script tag in `app.html` (real page is in
  `features/analytics.js`); added the six new feature files.

## Verification

- ✅ Parser unit tests (receipt total/date, voice `1.5k`→1500,
  CSV debit/credit + junk-row skip + dedupe key).
- ❌ **NOT DONE** — real bank-statement file test, voice on owner's
  Chrome/Android, receipt photo scan (OCR engine download needs
  internet on device), view-only rules test with second account.
- ❌ **NOT DONE** — Firestore quota screenshot (no image/base64 docs
  exist by construction: grep-verifiable, owner eyeball pending).
