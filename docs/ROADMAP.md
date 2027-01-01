<!-- SPDX-License-Identifier: MIT -->

# Roadmap — CoupleSpend

Bootstrapped from AppFlow @ `6e3e3420d516eb3d93914fa9de4fd82915ade96a` on 2027-01-01

> One phase = one chat (`rule.md` §4). A phase is a decent chunk:
> one whole capability, 2–4 parts in its `docs/phases/NN-<slug>.md`
> record. Narrative + gates: `docs/WORKFLOW.md`. Rules:
> `rule.md` + `docs/RULES.md`. Status: 📋 planned · 🚧 in progress ·
> ✅ done · ❌ cancelled (keep the row, never delete).
> **Web-track "done" = preview URL verified** (phone viewport, console
> clean, W0 regression pass). **Android-track "done" additionally
> needs green CI + downloadable `app-progress-apk`** that installs and
> shows the increment.

## Web track — website first (Firebase Spark, no storage)

| # | Phase (2–4 parts) | Done means | Status |
|---|---|---|---|
| W0 | Docs baseline: full AppFlow docs-system adapted (`rule.md`, `prompt.md`, WORKFLOW/RULES/RESEARCH/ROADMAP/DECISIONS/UI_REFERENCE/WEBSITE, phase record 00), README links, current-state assessment + PWA §A gaps listed | Docs committed on session branch; no feature code changed; baseline flows listed for regression | ✅ done |
| W0-D | UI/comparator reference refresh: owner optionally installs a free comparator (Splitwise/Honeydue/Daily Expenses) from its official listing and shares **private** notes/screenshots (never committed; gitignored folder only). Behaviour notes → UI_REFERENCE | Notes recorded clean-room in `docs/UI-REFERENCE.md`, or owner waives handoff in DECISIONS — W1 new screens still follow frozen tokens either way | 📋 planned |
| W1 | **Spaces core** — W1.1 mode chooser at signup (Solo/Couple/Family/Group; partner optional) · W1.2 invite by link/QR/6-digit code (expiry checked on read) · W1.3 space switcher + migrate existing `partnerId` couples to 2-member spaces · member-scoped Firestore rules for `spaces`/invites, tested with 2 accounts | Preview URL: Solo signup needs no partner; existing couple data intact in migrated space; invite link joins 2nd account; a non-member third account reads nothing (rules test); W0 regression passes | 🚧 in progress |
| W2 | **Split & settle** — W2.1 `paidBy` + split (equal/%/exact/shares + space default) on transactions · W2.2 balances + Simplify Debts (fewest payments, unit-tested cases) · W2.3 Settle Up records + UPI settle link · W2.4 Private transaction flag (excluded from shared balances/Compare, kept in owner's views) | Preview URL: ₹4,000 dinner paid by A split 50/50 → "B owes A ₹2,000" → UPI link opens with amount → settle → zero; private ₹ gift invisible to B everywhere shared; settle math tests pass | 🚧 in progress |
| W3 | **Money complete** — W3.1 Wallets (Cash/Bank/UPI/Card, opening balance, transfers; balance reproducible from txns) · W3.2 Savings Goals (target amount+date, monthly contribution, personal + joint) · W3.3 Bills & Subscriptions hub over existing Recurring (due date, who-pays, remind-on-open) · W3.4 Lent/Borrowed/EMI tracker (due dates, partial repayments) | Preview URL: all four work in Solo **and** Couple spaces; wallet balances reconcile to transaction sums on screen; goal progress = contributions/target everywhere shown | 🚧 in progress |
| W4 | **Easy entry + polish** — W4.1 CSV/UPI statement import (on-device parse → preview → dedupe → confirm-to-save) · W4.2 voice quick-add (browser speech + manual fallback) · W4.3 receipt scan, **text only** (no photo stored; defer cleanly if OCR lib fails reuse scan) · W4.4 custom categories · comments/reactions + activity log · roles (owner/member/view-only) · monthly money summary | Preview URL: import writes nothing before confirmation and skips duplicates; voice failure path is plain manual entry; **zero** image/base64 docs in Firestore (quota check reported); view-only role cannot add/edit (rules test) | 🚧 in progress |

## Enhancement track — owner-directed polish path (plan first, then step-by-step)

Full diagnosis + step definitions: `docs/ENHANCEMENT-PLAN.md`.
Owner directive 2027-01-01: document the path, review, then implement
in several verified steps so nothing breaks. No code changes land
until the owner approves each step.

| # | Step | Done means | Status |
|---|---|---|---|
| E0 | Deploy current `firestore.rules` in Firebase Console (owner action) + two-account baseline link attempt | Partner-doc read no longer denied; baseline behaviour recorded | 📋 planned — publish once with the validated E1 candidate per D2 |
| E1 | Connecting accounts rebuilt invite-first: combined People & spaces settings · build missing `checkPendingLink()` · link/unlink sync ANY active space · joiner-read rules fix (decision D1) · honest permission errors | Two-account matrix passes: invite join, legacy ID link both directions, wrong/expired code rejected, unlink hides data both ways, old data intact | 🚧 implementation candidate — local checks pass; list-query audit + owner rules/two-account verification pending (`docs/phases/05-enhancement-e1.md`) |
| E2 | Spacing & density pass: mount double-padding removed, density tiers, Settings rhythm; 48dp target audit | Owner approves before/after screenshots for Dashboard/Compare/Budget/Settings | 📋 planned |
| E3 | Findability: Balances/Money Hub/Quick Add placement + labels (routes unchanged) | Features discoverable in ≤2 taps from their tab; no hash changes | 📋 planned |
| E4 | Onboarding empty states ("Invite someone" CTA; wrong-account invite message) | Solo/empty states offer one clear connect action | 📋 planned |
| E5 | Hardening: `docs/TESTING.md` two-account matrix, third-account rules test, W0 regression, quota record | Matrix fully green or gaps listed honestly | 📋 planned |

## Android track — later, only for better notifications

| # | Phase (2–4 parts) | Done means | Status |
|---|---|---|---|
| A0 | **Decision gate:** notification requirements (local scheduled vs server-sent partner alerts) · mode pick with evidence (Capacitor / TWA-Play / PWA-push → checklist §A gap) · package ID · signing owner · Blaze yes/no (money GATE) · brand keep/rename | One-page decision + evidence recorded in `docs/DECISIONS.md`; unresolved = phase does not start. Native rewrite only if evidence kills all wrapper options | 📋 planned |
| A1 | **Android shell** — wrapper in `app/` consuming the same website + Firebase project (version pins + licences logged) · CI build (names-only secrets pattern) · back-button/offline behaviour coherent | Green CI run uploads **`app-progress-apk`**; APK installs on owner's phone, same login/data/screens as website; no forked content (checklist §C or §B per mode) | 📋 planned |
| A2 | **Notifications** — agreed types only (bill due, budget %, partner activity, settle owed/received, opt-in weekly), each behind its Settings toggle · contextual Android 13+ permission · deep-link to exact txn/bill · quiet hours | APK: alerts arrive with app closed as scoped at A0 (local types at minimum); toggle off stops that type; denied permission leaves in-app fully working | 📋 planned |
| A3 | **Release prep — stops before submit:** privacy policy + Data Safety match the app's real flows · pre-launch security review clean (no Critical/High) · current `targetSdk` re-checked live · listing draft + real screenshots · web-to-app checklist §B/C + §D | Signed AAB ready, every checklist item green or honestly `CAN'T VERIFY` — **submission only on owner's separate explicit command** | 📋 planned |

## Held / cancelled (keep visible)

- Monetisation/premium tiers — ⏸ held 2027-01-01 (owner: stay free;
  researched in RESEARCH.md, revisit only as a money GATE)
- Bank auto-sync / paid AI — ❌ rejected for now (needs Blaze/paid
  APIs; CSV import + browser voice are the free substitutes)
- Moving site root → `web/` + `app/` topology — ⏸ held: migration
  phase of its own (Pages source, SW scope/paths) if ever needed;
  Android A1 must consume the root site as-is until then

*History: W0 ✅ 2027-01-01 (`docs/phases/00-docs-baseline.md`).
Enhancement plan written 2027-01-01 (`docs/ENHANCEMENT-PLAN.md`, E0–E5 📋,
owner review pending; diagnosis: rules-undeployed read denial +
missing `checkPendingLink()` + legacy-only space sync + joiner-read
rules gap + mount double-padding).
W1–W4 🚧 2027-01-01 overnight session: code complete + logic tests
green; **owner phone verification + `firestore.rules` console deploy
still pending** (records: `docs/phases/01…04`). Next after owner
verification: W0-D (optional) → A0 decision gate. E1 🚧 2027-01-01:
invite-first People & spaces, join proofs, pending-link completion and
link/unlink sync implemented; local checks pass. The static audit found an
unresolved shared-list-query proof issue, so the owner must resolve/validate
it before publishing the updated rules once and running the two-account phone
matrix before E2 (`docs/phases/05-enhancement-e1.md`).*
