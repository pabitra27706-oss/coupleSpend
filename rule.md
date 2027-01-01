<!-- SPDX-License-Identifier: MIT -->

# CoupleSpend — rules

> The operating manual for THIS repository — **self-contained**: follow it
> even if no other repo is reachable. Derived from AppFlow @
> `6e3e3420d516eb3d93914fa9de4fd82915ade96a`
> (`templates/rule-app.md`, provenance only; the text below is authoritative
> for this app). Owner answers and waivers live in `docs/DECISIONS.md`;
> the living state lives in `prompt.md`; phase order lives in
> `docs/ROADMAP.md` + `docs/WORKFLOW.md`; Spark/product detail lives in
> `docs/RULES.md` §A–§D (part of this manual — read it with this file).

## 1. Identity

- App: CoupleSpend (working name, existing) · package: **not set — GATE**
  (Android phase A0) · license: MIT (per `README.md` License section)
- Git author: owner-approved identity only (see `docs/DECISIONS.md`;
  verify with `git var` before committing — personal addresses are
  deliberately not printed in tracked prose) · session branch only
- Track order (owner decision, 2027-01-01): **website first** (W-phases),
  **Android later for better notifications** (A-phases, Gate A0 decides mode)
- Money: **free / personal use / no public launch yet** · backend:
  Firebase **Spark** only (see Invariants). Any spend is a money GATE.

## 2. Branching and the merge gate (law)

- Work only on the assigned session branch. Never create/switch branches,
  push `main`, force-push, or `git reset --hard`.
- Commit and push the session branch only when the requested work calls
  for it. Before committing, verify author/committer identity with
  `git var GIT_AUTHOR_IDENT` / `git var GIT_COMMITTER_IDENT` and inspect
  the commit before pushing. Never use an agent's personal email/account.
- The agent never opens a PR, merges, pushes `main`, tags, releases,
  publishes, deploys (including the GitHub Pages source act), or submits
  to Play without the owner's explicit command in chat. Green checks are
  evidence, not authorization. "Open a PR" does not mean "merge".
- One phase at a time; never a second PR while one is open. Check branch,
  tree, PRs and runs before GitHub actions; never duplicate a run.

## 3. Questions — ask less, gate always

**GATE — always ask; never act without an explicit yes:**
confirming this repo as the product repo · app name/package ID/signing
owner (permanent once published) · git author identity · licence if
unfixed · PR · merge · `main` push · release · publish · deploy · Play
submission · money in any form (Blaze, paid API/hosting/domain) ·
legal/privacy decisions · deleting/migrating user data · waiving a law
of this file · changing an answer recorded in `docs/DECISIONS.md`.
→ One Summary batch per gate moment, ≤ 4 questions, each naming its gate.

**DECIDE-ONCE — ask once, record in `docs/DECISIONS.md` with date:**
languages/locales · monetization (currently: none/free) · scope cuts ·
time budget · design direction · website-first/Android-later order.
→ Never re-ask a recorded answer — that is a defect, not caution.
Changing one is a GATE.

**DEFAULT — never ask:** researchable facts (research, cite source +
date) · reversible implementation choices (log under Agent decisions) ·
anything already answered in chat or docs · taste with an obvious default.

## 4. Work cycle — one phase per chat

1. Verify state first: `git status`, `git log`, PRs, CI runs. Read
   `docs/ROADMAP.md`, `docs/DECISIONS.md`, latest `docs/phases/` record,
   and this file. Trust the repository, not memory.
2. Evidence before hypothesis: `file:line` reads against the current
   tree (e.g. collections in `js/core/firebase-config.js:36-44`, pages
   in `app.html:116-167`). No fix on a guess.
3. Reuse scan first, then implement the current phase only (2–4 parts;
   one whole capability). Open the phase record with its "Reused" line
   (DEPEND/ADAPT/STUDY/BUILD/REJECT per part, from `docs/RESEARCH.md`'s
   reuse map). Its "Done means" cell in `docs/ROADMAP.md` is the
   acceptance test. Nothing outside it.
4. Verify without a device farm, proportionate to the track:
   - **Web phases:** live preview URL on a phone viewport, console
     clean, W0 regression checklist (auth, CRUD txn, partner flow,
     budget alert, recurring-on-open, export/backup) still passing,
     offline shell reload works. No CI exists today — adding one is a
     GATE decision (deploy-affecting), recorded at its phase.
   - **Android phases (A1+):** CI green (build + tests + lint) and the
     run uploads a downloadable `app-progress-apk` artifact the owner
     can sideload. A physical device never gates a phase.
5. Docs ride with the code commit: `docs/phases/NN-<slug>.md` record
   (incl. what the preview/APK shows), roadmap status, `DECISIONS.md`
   if anything new, `prompt.md` updated.
6. Report (artifact: preview URL and/or CI run + tip sha + APK name,
   what is now visible), then **print the next-chat prompt IN CHAT** —
   one fully-filled copyable block (AppFlow `templates/next-chat-prompt.md`
   shape, adapted: preview URL instead of APK during W-phases). The
   owner starts the next chat from that block; `prompt.md` in the commit
   is backup only. Then **stop at the merge gate** (§2).

**Completion email — after EVERY reply (owner decision 2027-01-01):**
at the end of every working reply, before/while sending the final
message, send ONE short completion email via the connected Gmail to
the owner's connected Gmail address (never print the address in
tracked docs or chat). Subject: `[CoupleSpend] Done — <topic>`.
Body: what is done, files changed, artifact (preview URL / phase
record), and the exact next step ("continue from here" = next phase
prompt or "Start W1"). This is pre-authorized by the owner's recorded
decision — not a GATE per email. Limits: Gmail must be connected and
enabled for that chat; if it is off, unavailable, or sending fails,
say so plainly in the reply instead of claiming it was sent. No
secrets, keys, or personal data beyond the work summary in the mail.
Owner stops it anytime by saying "stop email".

**Time watchdog:** note this chat's start time at the first message. If
it passes 45 minutes, follow AppFlow RULES law 15 in the source repo
(one status email per chat, pre-authorized there — its personal address
is deliberately not reproduced in this repo), then continue. The
per-reply completion email above is separate and additional.

## 5. Invariants — do not break

**Spark / free-tier invariants (hard — full detail `docs/RULES.md` §A):**

- Firebase **Spark only**. No Blaze, Cloud Functions, Cloud Storage,
  Phone Auth, paid AI/bank-sync/email — all are money GATEs.
- **No files in Firestore:** no photos/base64/PDFs as documents.
  Receipt scan stores extracted text only; avatars are Google photo or
  coloured initials; exports/backups are user downloads.
- Month-scoped transaction reads (`where month == YYYY-MM`, or bounded
  range for Analytics). Never all-history/all-spaces loads.
- Live listeners (`onSnapshot`) only for the active space's current
  month + own notifications. No per-member listener fan-out.
- One user action ≈ one write (+ its notification). Activity log =
  important events only. Bulk import writes only confirmed,
  de-duplicated preview rows.
- Expiry (invite codes, share links) checked on read; recurring/bill
  work runs on app-open. No server jobs, no TTL assumptions.
- New collections ship only with **member-scoped security rules**,
  tested with two accounts. The sample rules in `README.md` (any
  signed-in user may read) must not be copied for shared/group data.

**Product invariants (full detail `docs/RULES.md` §B):**

- One model: User → Spaces (Solo=1, Couple=2, Family/Group=3+). No
  separate solo code path; partner optional everywhere.
- Shared txn = `paidBy` + split (equal/%/exact/shares, space default) +
  wallet + shared/private. Private never enters shared balances/Compare.
- Compare (who spent more) ≠ Settle (who owes whom). Simplify Debts
  re-routes payers, never changes totals. Settlements are records +
  UPI links; the app never moves money or asks bank credentials.
- Wallet balance must be reproducible: opening + income − expense ±
  transfers. Goals ≠ budgets (target+date+contributions vs limits).
- Existing couples migrate (`partnerId` → 2-member space), never reset.
  Destructive migration/export-first = GATE.
- One base currency per space/profile for now. No silent conversion.

**Process/quality invariants:**

- No secrets, signing keys, service-account keys, FCM server keys,
  real ad IDs, account IDs, or tester personal data in git or chat.
  Never commit competitor screenshots: if needed, only in
  `design/private-play-reference/` (gitignored — see `.gitignore`),
  clean-room notes only in `docs/`, remove working copies after final
  UI approval. Never copy competitor code/text/icons/distinctive layout.
- UI follows `docs/UI-REFERENCE.md` (tokens frozen from the shipped
  app). New screens in W-phases are compared against it; Android UI
  copies tokens, not web code. Visual changes go reference-first.
- No ads/analytics/notifications-by-default: ads = none (any change is
  a money/product GATE); notifications opt-in per type (§D of
  `docs/RULES.md`); privacy text must match the shipped build before
  any launch.
- Reuse stays lawful: one library per job; licence recorded in
  `DECISIONS.md`; studied products are re-implemented clean-room.
  Security before production (AppFlow
  `knowledge/pre-launch-security-audit.md` shape): before any launch,
  read-only security review on owned
  systems only, owner-approved fixes, no open Critical/High ships.
- Kill test in `docs/RESEARCH.md` decides ship-next vs hold. Never
  rewrite the test after seeing results. Personal-use adaptation:
  flat usage after W1–W4 → hold/cancel visibly, don't polish forever.
- Agent-invented facts never ship. Money figures/splits the owner
  must verify are their own (RULES law 14).

## 6. Definition of done (any change)

Web: preview URL opened on phone viewport · console clean · W0
regression pass · quota impact listed · rules tested (2 accounts, if
collections changed) · phase record + roadmap + `prompt.md` updated ·
next-chat prompt printed in chat · short report — then stop at the gate.
Android additionally: CI green · `app-progress-apk` uploaded.
A release additionally needs the web-to-app checklist section for its
path (see `docs/RESEARCH.md` §A–§D summary) green and the owner's
explicit command.
