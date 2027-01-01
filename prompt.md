<!-- SPDX-License-Identifier: MIT -->

# CoupleSpend — continuation prompt

Model request: I want a thinking (reasoning) model for this chat.
NOTICE (model): If this chat shows no thinking/reasoning model option, the
request above was placed in the prompt instead. Prompt requests are
best-effort, not guaranteed. If output seems shallow, stop, start a fresh
chat with the thinking option enabled, and re-paste — never continue a
weak chat and treat its output as final.

> **Self-contained handoff. Paste this file as the first message of the
> next chat, then give one command** (e.g. `start W1` or a bug report).
> This repo is self-contained: `rule.md` holds the full rules, `docs/`
> holds the plan and decisions, THIS FILE holds the living state.
> AppFlow is provenance only — nothing here depends on it. Update this
> file at the end of every phase, in the same commit as the phase record.

## Identity (fixed)

- App: CoupleSpend · package: **not set (GATE at Android phase A0)** ·
  license: MIT (`README.md` License)
- Official Play title: Not set (record only when confirmed)
- Provenance: bootstrapped/adapted from AppFlow @
  `6e3e3420d516eb3d93914fa9de4fd82915ade96a` (reference only — this repo
  is self-contained; `docs/WORKFLOW.md` is the web-first narrative,
  `docs/ROADMAP.md` the phase table)
- Git author: owner-approved only (verify with `git var`; see
  `docs/DECISIONS.md`) · session branch only · never push `main`
- Backend: Firebase **Spark** (free) · personal use, **no launch yet**

## Rules digest (full rules: `./rule.md` + `docs/RULES.md` in THIS repo)

- Work one **phase** per chat (2–4 parts, one whole capability), in
  `docs/ROADMAP.md` order. Nothing outside the phase's "Done means".
- Never create/switch branches, push `main`, force-push, or `reset --hard`.
- No PR, merge, release, publish, deploy, or Play submission without the
  owner's explicit command in chat. Green checks are not authorization.
- **Ask less, gate always:** GATE items once, in one Summary batch ≤4.
  DECIDE-ONCE answers in `docs/DECISIONS.md` are **never re-asked**.
- Evidence before hypothesis (`file:line`). Reuse first: DEPEND/ADAPT/
  STUDY/BUILD/REJECT per part in the phase record; one library per job;
  licences logged in `DECISIONS.md`.
- **Spark hard rules:** no Blaze/Functions/Storage/paid APIs · no files
  in Firestore · month-scoped reads · one live space at a time ·
  member-scoped rules for new collections (detail: `docs/RULES.md` §A).
- UI from `docs/UI-REFERENCE.md` tokens. Competitor screenshots never
  committed (only ignored `design/private-play-reference/` + clean-room
  notes). Security review before any launch; no open Critical/High ships.
- Time watchdog: note chat start; past 45 min follow AppFlow RULES
  law 15 in the source repo (one email/chat, pre-authorized there).
- **Completion email after EVERY reply** (owner decision 2027-01-01):
  one short Gmail to the owner — `[CoupleSpend] Done — <topic>` +
  done/files/next-step — sent at reply end while Gmail is connected;
  if unavailable or it fails, say so in the reply. Never print the
  address in docs/chat. ("Stop email" from owner ends this.)

## State (update at every phase end)

- **W0 ✅ Docs baseline** — `rule.md`, `prompt.md`, `docs/` full set
  (WORKFLOW, RULES, RESEARCH, ROADMAP, DECISIONS, UI_REFERENCE,
  WEBSITE, phases/00), README links. Record:
  `docs/phases/00-docs-baseline.md`. No feature code changed.
  (Web track artifact = preview URL of the live site; APK artifact
  applies from Android phase A1.)
- Decisions digest: website-first → Android-later · free/personal/no
  launch · Spark only · Spaces model, implement-all phased W1→W4 ·
  keep name CoupleSpend for now (reopen at A0) — full log:
  `docs/DECISIONS.md` (never re-ask; changing one is a GATE).
- **W1–W4 🚧 implemented 2027-01-01 (overnight session, owner-
  authorized)** — Spaces/invites/splits/balances/settle/wallets/
  goals/bills/lent/import/voice/receipt-text/comments/activity.
  Logic tests green (`node tests/logic.test.js`). Records:
  `docs/phases/01-spaces-core.md` … `04-quick-add-polish.md`.
  **NOT DONE (owner):** deploy `firestore.rules` in Firebase Console;
  phone-viewport verification; two-account rules test. Until rules
  deploy, app runs in legacy-couple fallback (by design).
- **Enhancement E1 🚧 implementation candidate 2027-01-01:**
  `docs/phases/05-enhancement-e1.md` — combined People & spaces settings,
  invite-first join with short-lived join proofs, `checkPendingLink()`,
  atomic link/unlink + active-space sync, unlink tombstones, honest
  permission errors, sole-room visibility/retry, and room/partner guidance
  (`docs/USER_GUIDE.md`). Owner selections recorded: **D1 join-proof,
  D2 publish updated rules once with E1, D4 legacy User-ID visible but
  secondary**. Full path: `docs/ENHANCEMENT-PLAN.md`; decisions:
  `docs/DECISIONS.md`. Local logic, render, room-flow/store, pending-link,
  syntax, and diff checks pass. **BLOCKER:** the static rules audit found shared list queries
  whose per-document membership lookups are not proven by the current flat
  queries. Do not publish the candidate as final until that issue is
  resolved/validated; then owner publishes once and runs phone-viewport W0
  regression + two-account matrix (invite, legacy both directions,
  wrong/expired/used code, unlink both ways, third-account denial).
  E2–E5 have not started; no deploy/PR/merge was performed.
- Next: owner reviews the E1 list-query blocker and approves any needed
  query/schema adjustment → validated rules publish + E1 matrix → if green
  and owner approves, **E2 spacing/density** → later **A0 decision gate**
  (Android mode/package/signing/Blaze), GATE, ask first.
- Open risks / owner items: [ ] E1 list-query resolution + rules publish +
  two-account phone matrix (next action) · [ ] A0 Android mode + package ID + signing (GATE, not yet)
  · [ ] Blaze/local-only notification choice (GATE) · [ ] CI/deploy workflow
  addition (GATE — changes publishing) · [ ] owner-used comparator screenshots
  for UI handoff (optional, private only)

## How to continue

1. Read `rule.md`, `docs/ROADMAP.md`, `docs/DECISIONS.md`, `docs/WORKFLOW.md`,
   and the latest `docs/phases/` record — trust the repo, not memory.
2. Give one command: `start E1 verification` (or a specific bug report).
   After E1 is green and approved, use `start E2` instead.
3. Implement only the named step, evidence-first, Spark rules held. For E1
   verification, first resolve or validate the recorded list-query blocker;
   any schema/data migration needs explicit owner approval. Do not deploy or
   publish without the owner's command, and record the matrix result in the
   E1 phase record.
4. End with: preview URL verified on phone viewport (console clean,
   W0 regression pass) · latest phase record · roadmap row status · this
   file updated · short report · **next-chat prompt printed in chat**
   (fully filled) · stop at the merge gate.
