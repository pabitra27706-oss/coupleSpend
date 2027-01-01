# Workflow — CoupleSpend

> **Website first. Android later, for better notifications.**
> One repo (`pabitra27706-oss/coupleSpend`), one source of truth, one phase
> per chat. Nothing deploys, merges, spends money, or submits to a store
> without the owner's explicit command — see [RULES.md](RULES.md).

- **Plan basis:** AppFlow playbook — <https://github.com/pabi277/AppFlow>
  at pinned commit `6e3e3420d516eb3d93914fa9de4fd82915ade96a`
  (`common-prompt-web-to-app.md`, `webplaybook/knowledge/web-to-app.md`,
  `PLAN.md`, `RULES.md`). Adapted to this repo; AppFlow stays the reference,
  this file is the local truth.
- **Recorded owner decisions (2027-01-01):** stay free for now · personal
  use, no public launch yet · Firebase **Spark** free plan only · update
  the website first · Android app later for better notifications.
- **Status:** W0 ✅; W1–W4 code complete with owner phone/rules verification
  pending. **E1 implementation candidate** (invite-first linking + join proofs);
  local checks pass, but its shared-list-query audit and owner Firebase/two-account
  verification are not complete. Resolve/validate that blocker before the owner
  publishes rules once and runs the matrix; E2 has not started. No deploy, PR,
  merge, or release is authorized by this status.

---

## 1. Where we are today (observed, not assumed)

| Fact | Evidence in this repo |
|---|---|
| Static site at repo **root** (not `web/`) | `index.html`, `app.html`, `report.html`, `manifest.json`, `sw.js` at root; GitHub Pages |
| Already a PWA (AppFlow ladder Step 0) | `manifest.json`: name/short_name, `display: standalone`, icons 72–512, shortcuts; `sw.js` service worker registered in `index.html` |
| Vanilla JS, no build step | `js/core`, `js/features`, `js/pages`, `js/ui`, `css/` loaded by `<script>`/`<link>` order in `app.html` |
| Backend = Firebase Spark | Auth (email + Google) + Firestore. Collections include `users`, `transactions`, `budgets`, `recurring`, `notifications`, `reports`, `couple`, `spaces`, `invites`, and join proofs |
| Storage loaded but unused | `firebase-storage-compat.js` is included and `storageBucket` is configured, but there is **no upload code** — avatar is "Coming soon", `photoURL` only comes from Google. Fits Spark (Cloud Storage needs Blaze). |
| Spaces + optional legacy partner | User → Spaces (Solo/Couple/Family/Group); `profile.partnerId` remains for existing couples, with invite-first linking and legacy User-ID as secondary |
| Notifications today are in-app only | Firestore `notifications` + live listeners in `js/core/store.js`; alerts are generated on app-open (budget check in `js/features/transactions.js`, due recurring in `js/features/recurring.js`) |

**Conclusion:** the web→app conversion is not "build an app from scratch".
It is: **harden the existing PWA (website track), then add the thinnest
Android layer that honestly fixes notifications (Android track).**

---

## 2. The ladder decision (AppFlow web-to-app §1)

| Step | Meaning | Decision for CoupleSpend |
|---|---|---|
| **0 · PWA** | Installable from the site itself: home-screen icon, standalone, offline shell | ✅ **Now — the website track.** Already partly done; this is where "update the website first" happens |
| **1 · TWA / Play package** | Same PWA in Google Play via Trusted Web Activity | ⏸ Later gate. Needs package ID (permanent), signing, `assetlinks.json`. Only if store presence is wanted |
| **2 · Capacitor wrapper** | Native shell embedding the site + plugin bridge (real push/local notifications, camera, etc.) | ⏸ **Leading Android candidate — decide at Gate A0.** Chosen only if "better notifications" cannot be met honestly by the PWA |
| **3 · Tauri** | Desktop + mobile from one frontend | ❌ Not needed — mobile is the goal |
| **4 · Native rewrite (Kotlin/Compose)** | A separate real Android app | ❌ Rejected for now — duplicates the whole product; revisit only if the web experience itself is proven wrong |

**Gate A0 (Android mode pick)** is a GATE question batch (≤4 questions,
with evidence): Capacitor vs TWA vs stay-PWA-with-web-push, package-ID
direction, signing-key owner, and notification scope. "Feels more native"
is not evidence; the evidence is the notification requirement in §4.

**Layout note:** AppFlow's default topology is `web/` + `app/` in one
repo. CoupleSpend's site lives at the repo **root** today and is deployed
from there. Moving it to `web/` is a migration phase with its own
checklist (Pages source, `sw.js` scope/root registration, manifest paths,
report links) — **not** done silently inside a feature phase. Until that
gate, "the website" = the repo root, and any future `app/` folder must
consume that same site/backend — never a copied fork.

---

## 3. Two tracks, one rhythm

Every phase = one chat, 2–4 parts, ends with an artifact the owner can
open, plus updated docs. A web phase ends with a **live preview URL**;
an Android phase ends with a **green-CI APK artifact** that installs and
shows the increment. Phases run in order; a new phase starts only when
the previous one is recorded done (or explicitly held by the owner).

### WEB track — website first (Spark-safe, no storage)

| # | Phase (2–4 parts) | Done means | Status |
|---|---|---|---|
| W0 | Docs + baseline: this WORKFLOW + RULES, current-state inventory (§1), regression checklist of today's flows (login, add/edit txn, partner link, budget alert, recurring on open, export/backup) | Docs committed on the session branch; checklist written before any feature code touches working flows | ✅ done |
| W1 | **Spaces core:** mode chooser at signup (Solo/Couple/Family/Group, partner optional) · invite by link/QR/6-digit code (replaces raw User ID paste) · space switcher · migrate existing `partnerId` couples into a 2-member space without breaking them | Preview URL: a Solo user needs no partner; an existing couple still sees each other's month; invite link joins a second account; no console errors on phone viewport | 🚧 code complete; owner verification pending |
| W2 | **Split & settle:** `paidBy` + split (equal / % / exact / shares / by-income default per space) · balances + Simplify Debts (fewest payments) · Settle Up (record cash/UPI/bank) + one-tap UPI settle link · Private transaction (hidden from other members) | Preview URL: "A pays ₹4,000 dinner, split 50/50" → "B owes A ₹2,000" → settle → balance zero; a private txn is invisible to the other member but visible in owner's own analytics | 🚧 code complete; owner verification pending |
| W3 | **Money complete:** Wallets (Cash/Bank/UPI/Card, opening balance, transfer, balance = opening + txns) · Savings Goals (target amount+date, monthly contribution, joint + personal) · Bills & Subscriptions hub on top of existing Recurring (due date, who pays, remind) · Lent/Borrowed/EMI tracker | Preview URL: each of the four works end-to-end for Solo **and** Couple spaces; wallet balances reconcile with transaction sums | 🚧 code complete; owner verification pending |
| W4 | **Easy entry + polish:** CSV/UPI statement import (client-side parse, preview, duplicate check, confirm-to-save) · voice quick-add (browser speech, manual fallback) · receipt scan reading **text only** (no photo stored) · custom categories · comments/reactions + activity log · roles (owner/member/view-only) · monthly money summary | Preview URL: import preview shows matches/duplicates before any write; no photo/base64 ever reaches Firestore; quota guardrails in RULES.md §A still hold | 🚧 code complete; owner verification pending |

### ANDROID track — later, only for better notifications

| # | Phase (2–4 parts) | Done means | Status |
|---|---|---|---|
| A0 | **Decision gate:** notification requirements written down (§4) · mode pick with evidence (Capacitor / TWA / PWA-push / native reconsidered) · package ID + signing owner confirmed (both GATEs) · Blaze/money question answered explicitly (server push needs a sender — see §4) | Owner-approved one-page decision recorded in `docs/DECISIONS.md` (created at W0); nothing built before it | 📋 planned |
| A1 | **Android shell:** wrapper project in `app/` consuming the **same** website + same Firebase project · CI build producing signed-capable APK · app-icon/splash, back-button behaviour, offline reload still works | Downloadable APK installs on owner's phone, opens the same CoupleSpend, same login/data; no forked content | 📋 planned |
| A2 | **Notifications:** the agreed notification types from §4, each behind its own on/off toggle (Settings already has per-type toggles — reuse them) · permission requested in context (Android 13+), never on first launch unexplained · tap opens the right screen (txn / bill / budget) | APK shows: bill-due, budget, partner-activity and settle alerts arriving with the app closed (as scoped at A0); turning a toggle off stops that type | 📋 planned |
| A3 | **Release prep (stops before submit):** privacy policy + Data Safety truthful for the app's real data flows · pre-launch security review (Firestore rules per space) · targetSdk re-checked against live Play policy · listing draft | Checklist green, signed AAB ready — **submission only on the owner's separate explicit command** | 📋 planned |

Held/cancelled rows stay visible with ❌ + reason + date — never deleted.

---

## 4. Notifications — why Android, and what "better" must mean

**Today (website/PWA):** notifications are Firestore docs shown in-app.
They appear when the app is opened. Browser push is unreliable for this
use (iOS PWA limits, browser throttling, no guaranteed background
delivery), and bill/budget timing depends on the user opening the app.

**"Better notifications" (Android track) means, concretely:**

1. **On-device scheduled reminders with app closed** — bill due dates,
   recurring due, budget-percent alerts. These can be *local*
   notifications computed on the phone: no server, no cost, Spark-safe.
2. **Partner-activity alerts with app closed** — "partner added ₹1,240
   Food" needs a sender that notices the write: that is a Cloud
   Function / server sender, which **Spark does not provide**. Options,
   to be picked at Gate A0 with eyes open: (a) stay Spark → local-only
   notifications in A2, partner alerts remain in-app; (b) Blaze →
   money GATE, pay-as-you-go with budget alerts set before enabling.
   Never embed a server key in the website/app client.
3. **Rules regardless of track:** opt-in per type, plain-language
   permission reason, quiet hours respected, every type stoppable in
   Settings, deep-link to the exact transaction/bill, no marketing push.

---

## 5. Per-phase rhythm (every chat)

1. Re-read this WORKFLOW + [RULES.md](RULES.md) + `docs/DECISIONS.md`
   before asking or building anything. **Ask less, gate always.**
2. Confirm: current branch, clean tree, phase scope, "done means".
3. Build only that phase. Web: keep the site live at every step; never
   take the preview URL down. Android: CI green + APK artifact.
4. Verify with evidence: phone-viewport run, console clean, regression
   checklist (W0) still passes, Firestore read/write impact eyeballed
   against RULES.md §A guardrails.
5. Update docs in the same commit (phase status here, decisions there).
6. Report: what shipped, artifact (URL/APK), checks run, next phase.
   Then send the per-reply **completion email** (RULES.md law 15 /
   DECISIONS 2027-01-01): `[CoupleSpend] Done — <topic>` via Gmail
   while connected; if that fails, state it in the report.
   **Stop at the gate.** PR / merge / deploy / store submission are
   separate owner commands — see RULES.md §F.

**Next-chat starter (paste as a new chat's first message):**

```text
Read docs/WORKFLOW.md and docs/RULES.md in this repo first, plus the
AppFlow playbook at https://github.com/pabi277/AppFlow
(commit 6e3e3420d516eb3d93914fa9de4fd82915ade96a) web-to-app ladder.
Phase: W1 Spaces core only. Rules: Spark free only, no storage, no
Blaze, no deploy/merge/PR without my explicit command.
Done means: [copy the W1 row]. Stop at the gate and report the preview URL.
```

---

## 6. Open decisions (not yet asked — ask once, at their gate)

- Gate A0 items (§2/§4): Android mode, package ID, signing owner,
  server-push vs local-only notifications, Blaze yes/no.
- Brand: keep "CoupleSpend" as couple-hero name with Solo/Group inside,
  or rename before Android (renaming after a Play publish is costly).
- Pricing: free/personal is recorded for now; any future premium/Blaze
  decision is a money GATE.
- Site location: stay at repo root vs migrate to `web/` + `app/`
  topology (migration phase + checklist, §2 note).
