# Rules — CoupleSpend

> The operating rules for this repo. Written to follow the AppFlow
> playbook's rule system — <https://github.com/pabi277/AppFlow>
> (`RULES.md`, `webplaybook/RULES.md`, `templates/rule-app.md`) at pinned
> commit `6e3e3420d516eb3d93914fa9de4fd82915ade96a` — then narrowed to
> CoupleSpend's reality: **free, personal use, Firebase Spark, website
> first, Android later for notifications.** Where this file and AppFlow
> differ, this file wins inside this repo; AppFlow's own text (including
> its time-box email law and commit-identity addresses) is **not** copied
> here — follow it in the source repo, never paste its personal addresses
> or any secret into this repo's tracked files.

**How to use:** read this file before every chat. §A–§D are CoupleSpend
hard rules. §E–§G are the AppFlow process, adapted. Waiving any rule here
is a GATE (owner's explicit yes, recorded with a date).

---

## The 15 laws (adapted — numbering mirrors AppFlow on purpose)

1. **Discuss → decide → code.** No edit before the owner's permission for
   that phase. (The original "zero code" instruction held until the
   owner lifted it for docs, then phase-by-phase.)
2. **Diagnose first.** Evidence (`file:line`, a live URL, a checked
   quota) before proposals. No guessed facts about this codebase,
   Firebase, or Play policy.
3. **Ship small.** One phase per chat (see WORKFLOW.md), inside the
   owner's time budget. A phase is a whole capability, not a sliver.
4. **Kill fast / hold honestly.** This is a personal-use product for now:
   if a feature isn't used after its phase, hold or cancel it visibly
   (WORKFLOW.md) instead of polishing forever. No public-launch pressure.
5. **One repo per product.** This repo carries website **and** the future
   Android layer. The Android app consumes the same website/backend —
   never a copied fork, never a second repo, no reskin copies.
6. **Modern baseline from day one.** Website: HTTPS, responsive
   phone-first, fast on a mid-range phone, keyboard-accessible, PWA
   manifest + service worker + real icons. Android (when built):
   current Play `targetSdk` requirement **re-checked live at build
   time** — never hard-code an old API level as "the rule".
7. **Truthful paperwork before any launch.** Who runs it, contact,
   licence, and a privacy policy that matches reality — written when
   launch is actually planned, not before. Until then: personal use,
   stated plainly.
8. **Privacy is honest.** Private transactions stay private (§B);
   disclose every real data flow; no tracker/analytics without the
   owner's GATE; delete-on-request must actually work if claimed.
9. **Respectful by design.** No dark patterns, fake urgency, forced
   notifications, or surprise interstitials. Notifications are opt-in
   per type and stoppable in Settings (§D). Free here means no ads
   planned; adding any monetization later is a money GATE.
10. **Accounts are the crown jewel.** One clean Google/Firebase/GitHub
    setup. No fake reviews, no click-fraud, no multiple accounts, no
    shady networks — ever, including "just for testing" with real users.
11. **CI is the machine — proportionate to the track.** Website (no
    build today): the W0 regression checklist + console-clean phone run
    on the preview URL is the gate. Android (when built): nothing ships
    without green CI (build + tests + signed artifact). A green check
    is evidence, **not** deploy/merge authorization.
12. **Docs ride with code.** Every phase updates WORKFLOW.md status and
    `docs/DECISIONS.md` (created at W0) in the same commit. Cancelled
    rows stay visible. Facts (SHAs, versions, check dates) are read
    from the repo/tool, never guessed.
13. **No new backend unless earned.** Firebase Spark is the only backend
    (§A). No new paid service, server, or sync engine without a
    recorded need + money GATE. Offline-first where sensible: the PWA
    shell must still open offline; money data is never "offline-only"
    without a sync/conflict story.
14. **Money facts are the owner's.** The agent can build the calculator;
    the owner verifies their own amounts, splits, and settlement math
    feel right before relying on a balance.
15. **Time-box the chat + completion email after every reply.** Note
    the chat's start; if it runs long, wrap up with done / in-flight /
    next / resume-point (AppFlow RULES law 15 in the source repo —
    its personal address is deliberately not reproduced here).
    **Additionally (owner decision 2027-01-01):** at the end of every
    working reply, send ONE completion email via the connected Gmail
    to the owner's connected address — `[CoupleSpend] Done — <topic>`,
    body = done / files / next step — so the owner knows the work is
    finished and where to continue from. Pre-authorized; only while
    Gmail is connected/enabled; if unavailable or sending fails, say
    so in the reply. Never print the address in tracked files.

---

## §A. Free-plan hard rules (Firebase Spark) — never break these

Spark gives, at project level: **50,000 Firestore reads/day,
20,000 writes/day, 20,000 deletes/day, 1 GiB Firestore storage,
10 GiB/month egress** (re-verify in the Firebase console/pricing page
before quoting them). Crossing a quota shuts that product off until
reset — for a personal app, prevention is the whole strategy.

1. **No Blaze, no card, no paid API.** No Cloud Functions, no Cloud
   Storage, no Phone Auth, no paid AI/bank-sync/email service. Any of
   these is a **money GATE**. (Official basis: Firebase pricing/plans
   docs — Cloud Storage and Cloud Functions require Blaze.)
2. **No files in Firestore.** No photos, no base64 images, no PDFs as
   documents. Receipt scan = extracted **text only**; avatars =
   Google photo or coloured initials. Export/backup = a file the
   *user downloads* (already how PDF/CSV/Excel/JSON export works).
3. **Month-scoped reads, always.** Every transaction query keeps the
   existing `where('month','==', currentMonth)` pattern (or an explicit
   bounded date range for Analytics). Never load all-history/all-spaces.
4. **One live space at a time.** `onSnapshot` listeners only for the
   active space's current month + own notifications. Members lists and
   other spaces: one-shot `get()` + cache, refreshed on switch.
   Listener count must not grow per member — group data comes through
   the space's shared queries, not N per-user listeners.
5. **Writes are budgeted.** One user action ≈ one document write
   (+ its notification). Activity log: important events only
   (add/edit/settle/member change), never per-keystroke/per-click.
   Bulk import writes only confirmed, de-duplicated rows, in the
   preview the user approved.
6. **No server-only helpers.** No TTL jobs, scheduled functions,
   server-side settlement engines, or email sending. Expiry (invite
   codes, share-report links) is *checked on read* against a stored
   timestamp; recurring/bill due-work runs **on app open** (as today).
7. **Security rules are part of the feature.** New collections
   (`spaces`, invites, wallets, goals, splits/settlements) ship only
   with rules that scope read/write to space members — the current
   README's sample rules (any signed-in user can read transactions)
   are **not** acceptable for shared/group data. Test rules with a
   second account before calling a phase done. Rules cost nothing.
8. **Personal scale is the design point.** Optimise for correctness
   and quota safety for ~2–20 trusted users. If launch ever becomes
   real, Blaze/launch work is its own gated phase — not a silent
   config change.

---

## §B. Product rules (Spaces, splits, money)

1. **One model:** User → Spaces (Solo=1, Couple=2, Family/Group=3+).
   No separate "single app" code path. Partner is optional everywhere.
2. **Every shared transaction answers:** who paid (`paidBy`), split
   among whom and how (equal / % / exact / shares; space default
   allowed), from which wallet, shared or private. Personal
   transactions never leak into a shared space's balances or Compare.
3. **Compare ≠ Settle.** "Who spent more" (existing Compare) never
   implies "who owes whom". Balances come only from paid-by/split/
   settlement records. Simplify Debts may re-route *who pays whom*,
   never change anyone's total.
4. **Settlements are records, not transfers.** The app records
   cash/UPI/bank repayment and generates a UPI link; it never moves
   money and never asks for bank/UPI credentials.
5. **Wallets reconcile or they don't ship.** Balance = opening balance
   + income − expense + transfers in/out, computed from transactions.
   A wallet whose displayed balance can't be reproduced from its
   transactions is a bug that blocks the phase.
6. **Goals are not categories.** A goal has target amount, target date,
   and contributions; progress is contributions ÷ target. Category
   budgets (existing) stay limits, not goals.
7. **Currency:** one base currency per space/profile for now (existing
   profile currency). Multi-currency transactions/conversion are a
   later, separately-decided feature — never silently convert.
8. **Existing couples migrate, never reset.** W1 must carry current
   `partnerId` links and history into a 2-member space. Destructive
   migration = its own GATE with an export-first step.

---

## §C. Data, security & privacy rules

1. Least-data by default: collect only what the feature needs; no
   contacts/SMS/location permissions on web, and on Android only with
   a recorded, user-visible reason (AppFlow web-to-app honesty rule).
2. **Never commit secrets:** Firebase config keys are handled as in
   the existing `js/core/firebase-config.js` pattern (public web keys
   are not server secrets — but security *rules* are the protection);
   signing keystores, service-account keys, FCM server keys, and any
   password **never** enter this repo, its docs, or chat output.
3. Competitor screenshots/apps are private context only: never commit
   them, even though this repo may be private. Clean-room notes +
   dated citations only (AppFlow PLAN.md §1).
4. Export-before-delete: any action that deletes user data (clear
   data, unlink, remove member) first offers the existing JSON/CSV
   export and states plainly what will be gone. Member removal in a
   group requires settled/zero balance or an explicit owner-recorded
   override.
5. Pre-launch (if launch is ever gated on): run AppFlow's
   `knowledge/pre-launch-security-audit.md` checks — read-only first,
   test only owned systems, fix only owner-approved findings, block
   on open Critical/High.

---

## §D. Notification rules (applies to both tracks)

1. In-app notification centre stays the source of truth on web;
   Android adds *delivery*, never a second message store.
2. Types (each independently toggleable, reusing Settings toggles):
   bill/recurring due · budget threshold · partner/member activity ·
   settlement received/owed · weekly summary (opt-in).
3. Permission is asked in context with a plain reason ("to remind you
   before a bill is due"), never as a cold first-launch wall.
   Denied = fully respected, in-app still works.
4. Quiet hours + no night-time default alerts for partner activity.
5. Tap target: the exact transaction / bill / budget screen.
6. Server-sent push (partner activity with app closed) needs the §A.1
   money GATE. Local scheduled notifications (own bills/budgets) do
   not — that split is decided at WORKFLOW Gate A0, not by habit.

---

## §E. Question policy — ask less, gate always

- **GATE — always ask, never act without an explicit yes:** confirming
  this repo as the product repo · app name/package ID/signing owner
  (permanent once published) · git author identity · licence if
  unfixed · PR / merge / push to `main` / deploy / Play submission ·
  **any money** (Blaze, paid API/domain/tool) · legal/privacy-policy
  decisions · deleting/migrating user data · waiving a law above ·
  changing a recorded decision. One Summary batch per gate moment,
  ≤4 questions.
- **DECIDE-ONCE — ask once, record in `docs/DECISIONS.md`:** already
  recorded — website first, Android later · free/personal/no launch ·
  Spark only · Spaces model + phased features (all suggestions kept,
  ordered W1→W4) · Android later *for notifications specifically*.
  Re-asking a recorded answer is a defect.
- **DEFAULT — never ask:** researchable facts (research + cite + date),
  reversible implementation choices (decide, log as agent decision),
  anything already answered here or in WORKFLOW.md, obvious taste
  defaults.

---

## §F. GitHub authority (adapted from AppFlow)

- **Branch discipline:** work only on the assigned session branch.
  Never create/switch branches, push `main`, force-push, or
  `git reset --hard`. Commit/push only that branch, and only when the
  requested work calls for it.
- **Identity:** before any commit, verify author/committer identity
  with `git var GIT_AUTHOR_IDENT` / `GIT_COMMITTER_IDENT` and inspect
  the result. Use only owner-approved identities (AppFlow RULES.md
  holds the approved list — do not copy personal addresses into this
  repo). Never an agent's personal email/account.
- **PR/merge:** no PR without the owner's explicit command; no merge
  without a separate explicit command. "Open a PR" ≠ "merge it".
  Permission to edit/commit/push a branch ≠ permission to deploy.
- **Release:** no `main` push, tag, deploy, domain/DNS change, or Play
  submission without explicit authorization. For this repo, merging
  to the Pages source **is** the deploy act — it is gated as such.
- **One task at a time:** check branch, tree, open PRs and runs before
  GitHub actions; never duplicate a run or open a second PR in parallel.
- **Stop and report:** verified branch/commit/check status, then stop
  at the gate. A green check is evidence, not authorization.

---

## §G. Definition of done (every phase)

- [ ] Scope matches its WORKFLOW.md row — nothing extra slipped in
- [ ] Artifact opened by owner: preview URL (web) or APK (Android)
- [ ] Phone-viewport run, console clean, W0 regression flows pass
- [ ] §A quota impact checked (new reads/writes/listeners listed)
- [ ] New collections have member-scoped rules, tested with 2 accounts
- [ ] WORKFLOW.md status + DECISIONS.md updated in the same commit
- [ ] Report states: shipped / checks / artifact / next — then stops
      at the gate

*Last updated: 2027-01-01 (docs phase W0). Next review: at W1 start,
or whenever Spark quotas / Play targetSdk policy are re-checked.*
