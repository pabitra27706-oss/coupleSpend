<!-- SPDX-License-Identifier: MIT -->

# Decisions — CoupleSpend

> The anti-re-ask register (`rule.md` §3). Every question is answered
> here ONCE. Later chats read this file before asking anything.
> Re-asking a recorded answer is a defect. Changing an owner answer
> is a GATE. (Personal addresses/contacts are never printed here —
> identities are verified with `git var` at commit time.)

## Owner decisions

- 2027-01-01 — **Zero-code research first** — owner instructed
  research + full-repo review before any code ("Strict rule zero code";
  voice-to-text corrections applied by agent, owner accepted output).
- 2027-01-01 — **Implement all suggested features, phased** — owner:
  "all suggestions very good… I want to implement all of them" →
  Spaces model ordered W1→W4→A-phases in `docs/ROADMAP.md`.
  Monetisation/premium **deferred** (see next lines).
- 2027-01-01 — **Stay free, personal use, no launch for now** — owner:
  "I just want to stay free for now and I am not going to launch the
  app". Product plans, pricing tiers, and Play submission are out of
  scope until a new explicit owner command.
- 2027-01-01 — **Firebase Spark free plan is the ceiling** — owner:
  using Spark, "can't handle many users", no storage. Agreed readings:
  50k reads/20k writes/day project-wide is ample for trusted personal
  scale and unsafe for public launch; Cloud Storage/Functions stay
  off (Blaze = future money GATE). Guardrails: `docs/RULES.md` §A.
- 2027-01-01 — **Website first, Android later for notifications** —
  owner: "I will update the website 1st then I will go for an android
  app for better notification function". Android mode (Capacitor /
  TWA / PWA-push) is deliberately **not** pre-picked — Gate A0 decides
  with evidence; package ID + signing remain open GATE items.
- 2027-01-01 — **Use AppFlow as the reference system, in full** —
  owner pointed at `pabi277/AppFlow`, then asked for the complete
  work (not a small part): root `rule.md` + `prompt.md` and the full
  `docs/` set adapted from AppFlow templates at pinned commit
  `6e3e3420d516eb3d93914fa9de4fd82915ade96a`. This file set is that
  deliverable (phase W0).
- 2027-01-01 — **Completion email after every reply** — owner: "I
  want after every reply was end send me a email so I can know when
  the work is done in I can continue from there". Rule added to
  `rule.md` §4, `prompt.md`, `docs/RULES.md` law 15, `docs/WORKFLOW.md`
  step 6: one short Gmail via the connected account at each working
  reply's end (`[CoupleSpend] Done — <topic>`; done/files/next step),
  pre-authorized, only while Gmail is connected — otherwise the reply
  must say it could not be sent. Address never printed in tracked
  docs. Owner can stop it anytime ("stop email").
- License? — MIT (existing statement in `README.md`; ratified here
  2027-01-01 — changing it is a GATE).
- Git author identity? — Owner-approved identity only, verified per
  commit via `git var` (never an agent's). Designated addresses live
  in AppFlow's `RULES.md` source only and are not reproduced here.

## Law waivers (owner-approved exceptions to `rule.md`)

- 2027-01-01 — No fixed time budget set (personal-use pace; phases run
  one-per-chat when the owner starts them). Scope reason: free/
  personal project, no launch date. Revisit = DECIDE-ONCE at W1 start
  if the owner wants one recorded.

## Agent decisions (reversible — object if wrong)

- 2027-01-01 — **One "Spaces" model instead of separate Solo/Couple/
  Group apps** — same code path, member count differs; matches
  Monarch/Honeydue/Indian-app evidence in `docs/RESEARCH.md`.
- 2027-01-01 — **PWA is ladder Step 0 and already half-done** — build
  the website track first; Android = thinnest layer fixing
  notifications (AppFlow web-to-app ladder §1).
- 2027-01-01 — **Split notification scope in two** — local scheduled
  (own bills/budgets; free, no server) vs server-sent partner alerts
  (needs Functions/Blaze = money GATE at A0). See `docs/WORKFLOW.md` §4.
- 2027-01-01 — **Site stays at repo root** — AppFlow's `web/`+`app/`
  topology is recorded as a held migration, not smuggled into a
  feature phase (Pages source + service-worker scope at stake).
- 2027-01-01 — **No deploy/CI workflow file added in W0** — adding
  `.github/workflows/*` changes how the site publishes = deploy GATE.
  W-phases verify via preview URL + regression checklist until then.
- 2027-01-01 — **Receipt photos never stored** — OCR (W4) keeps
  extracted text only; storing base64 in Firestore would burn Spark
  quota. Avatars stay Google-photo/initials (current behaviour).

## 2027-01-01 (overnight session, owner-authorized) — W1–W4 implementation notes

- **Security rules now live in-repo** (`firestore.rules` +
  `firebase.json`): member-scoped spaces/invites/settlements/wallets/
  goals/debts/comments/activity; legacy partner read preserved.
  **Deployment is an owner console action — NOT DONE yet.** Deploying
  before/after the code release is safe (legacy behaviour preserved).
- **Balances scope:** selected month's split expenses minus that
  month's settlements only; legacy (no-`splits`) transactions never
  create debt. Revisit only if owner asks for all-time balances.
- **New runtime dependencies:** qrcode-generator 1.4.4 (jsDelivr,
  invite QR — upstream licence MIT; verify row at next licence scan) ·
  Tesseract.js 5 (lazy-loaded on first receipt scan only; Apache-2.0
  upstream; verify at next scan). Both degrade cleanly when offline.
- Exit-gate honesty: W1–W4 are 🚧 not ✅ until owner phone
  verification + rules deploy + two-account test are done.

## 2027-01-01 — Owner directive: enhancement PLAN first, fixes stepwise later

- Owner reported: two-account couple linking fails (raw User-ID
  method), some spacing very big. Then directed: **do not fix now** —
  research + document a comprehensive enhancement path, push it,
  owner reviews, implementation follows in several verified steps
  (`docs/ENHANCEMENT-PLAN.md`, steps E0–E5).
- Draft code fixes prepared mid-turn were **reverted uncommitted**;
  shipped code remains at `4982930`. Diagnosis recorded in the plan:
  rules-undeployed partner-read denial (`settings.js` link step 1),
  `checkPendingLink()` referenced but never implemented, space sync
  legacy-only, space-read rule blocks invite joiners, separate
  `.page-content` mounts double the padding.
- Research adopted: invite-first linking (Splitwise/Honeydue
  patterns, avoiding Honeydue's delete-account trap); production
  invite-join rules patterns (code-lookup docs, join-proof
  subcollection, code-checked joins); ≥48dp targets / ≥8dp
  separation density rhythm (Material 3, BBC). Owner decisions
  D1–D4 in the plan gate E1/E2 choices — ask once, in that batch.

## 2027-01-01 — E1 owner selections and implementation notes

- **D1 — join-proof joins selected:** use short-lived
  `spaces/{spaceId}/joins/{uid}` proofs plus valid, unused, unexpired
  invite checks for the space read/self-join and invite consumption.
- **D2 — deploy E0+E1 once together:** after the E1 list-query blocker is
  resolved/validated, the owner will publish the updated `firestore.rules`
  once in Firebase Console; the agent does not deploy. A separate baseline-
  rules publish is not required.
- **D4 — legacy User-ID link visible but secondary:** invite code/link is
  primary; the old form remains under **Advanced / legacy** for existing
  couples. D3 (E2 density) was not decided and remains for E2.
- **Agent implementation decisions (reversible):** couple documents now
  carry `status` and `spaceId`; `unlinked` is a metadata tombstone, not a
  transaction deletion. Link/unlink use batches and `refreshSpace()` so a
  same-space membership change reloads data and listeners once. New invites
  store a Timestamp plus `expiresAtMs` for compatibility with numeric expiries.
- **E1 licence scan:** no new runtime dependency or external asset was added;
  existing dependency rows above are unchanged. E1 remains 🚧 until the
  shared-list-query issue is resolved/validated, the owner publishes, and
  the two-account phone matrix passes.

## Third-party licences (everything shipped — verify rows at each phase scan)

Current shipped dependencies (pinned in HTML; licence column to be
re-verified against upstream at the W1 reuse scan — detection date
2027-01-01, code read, licences not yet line-checked):

- Firebase compat SDK 9.22.2 (auth/firestore/storage-compat loaded;
  storage unused) — DEPEND (existing) — licence: verify at W1
- Chart.js 4.4.0 — DEPEND (existing) — licence: verify at W1
- jsPDF 2.5.1 + autoTable 3.5.31 — DEPEND (existing) — licence: verify at W1
- SheetJS (xlsx) 0.18.5 — DEPEND (existing) — licence: verify at W1
  (and before relying on it for W4 import)
- html2canvas 1.4.1 — DEPEND (existing) — licence: verify at W1

Rule: no **new** dependency enters a phase without its licence +
activity row added here first (reuse-first, `docs/RESEARCH.md`).

## Open (decide-once items not yet asked — ask at their gate, ≤4 batch)

- W1 start: time budget (optional, see waivers) · languages/locales
  beyond current English UI (DECIDE-ONCE, only if owner wants them)
- A0 (all GATEs): Android mode · package ID · signing-key owner ·
  Blaze yes/no for server push · keep CoupleSpend name or rename
  before any publish
- Any future: premium/monetisation · CI/deploy workflow · site
  root→`web/` migration · multi-currency per space · public launch
