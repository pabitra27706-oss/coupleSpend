<!-- SPDX-License-Identifier: MIT -->

# Phase W0 — docs-baseline

- Status: ✅ · Date: 2027-01-01 · Branch: `arena/5257a075-couplespend`
- CI: none exists yet (web track gate = preview + regression checklist;
  adding CI/deploy workflow is a GATE — see DECISIONS) ·
  Provenance: AppFlow @ `6e3e3420d516eb3d93914fa9de4fd82915ade96a`
  (reference only; this repo is self-contained)
- **Artifact (web track):** live preview URL in `README.md` (unchanged
  site) — *shows: the existing couple app exactly as before; this phase
  changed docs only, zero feature code*
- Previous partial docs in this phase (first pass: `docs/WORKFLOW.md`,
  `docs/RULES.md` only) were superseded/completed by the full
  AppFlow docs-system set below, per owner request 2027-01-01
  ("full work", not a small part).

## Parts

- W0.1 — `rule.md` (root operating manual) + `prompt.md` (continuation
  prompt), adapted from AppFlow `templates/rule-app.md` /
  `prompt-app.md` to web-first + Spark reality — ✅
- W0.2 — `docs/` full set: WORKFLOW (web→app ladder, tracks A/W),
  RULES (§A Spark hard rules, §B product, §C data/security, §D
  notifications, §E–G gates), RESEARCH (assessment + options +
  comparables + reuse map + hosted-service review + kill test),
  ROADMAP, DECISIONS, UI_REFERENCE, WEBSITE — ✅
- W0.3 — `.gitignore` guard for `design/private-play-reference/`
  (comparator shots never committed) + README "Project Docs" links
  to the full set — ✅
- W0.4 — This record + ROADMAP/PR-style status updates — ✅

## Reused (reuse-first scan for this phase)

- Docs structure — ADAPT — AppFlow `templates/docs-system/*`,
  `templates/rule-app.md`, `prompt-app.md`, `next-chat-prompt.md`,
  `webplaybook/knowledge/web-to-app.md` + checklist §A–D at pinned
  commit above. Text rewritten for this repo (no copied personal
  addresses/secrets; law-15 email lives only in source repo).
- No code libraries added or changed in W0 — REJECT building features
  this phase (scope was docs by owner instruction).

## Evidence (before the change)

- Full-repo read 2027-01-01 chat: pages `app.html:116-167`, nav
  `:179-254`; collections `js/core/firebase-config.js:36-44`;
  month-scoped `onSnapshot` listeners in `js/core/store.js`;
  single-`partnerId` link flow in `js/pages/settings.js`;
  required Partner Name in `index.html` register form; txn fields
  (no paidBy/split/wallet) in `js/features/transactions.js`;
  PWA manifest/`sw.js:6-10` caches + icons in `assets/icons/`;
  storage SDK loaded but no upload code (grep `firebase.storage`/
  `upload` → only init + Google `photoURL` + "Coming soon" avatar);
  5 zero-size js files (`find js -size 0`).
- Online research 2027-01-01 (Splitwise/Honeydue/Monarch/Indian
  comparables, Firebase Spark quotas) — URLs + dates in
  `docs/RESEARCH.md` Sources.
- AppFlow repo read at pinned commit (RULES/PLAN/web-to-app/checklist/
  templates listed in RESEARCH sources).

## What shipped

Docs only (no `js/`, `css/`, HTML behaviour changed):
`rule.md`, `prompt.md`, `docs/WORKFLOW.md`, `docs/RULES.md`,
`docs/RESEARCH.md`, `docs/ROADMAP.md`, `docs/DECISIONS.md`,
`docs/UI_REFERENCE.md`, `docs/WEBSITE.md`, this record, `.gitignore`
entry, README doc links. Observable behaviour: **none** — site runs
identically; new readers/agents now find the full operating system
from README → docs.

## Tests (no-device gate, web-track form)

- Link check: every local markdown link in `docs/` + `rule.md` +
  `prompt.md` resolves to an existing file (scripted grep + `ls`,
  run 2027-01-01; fix-forward if any dangling).
- Placeholder sweep: no unfilled template tokens remain except
  deliberately-labelled future GATE items (package ID etc.).
- Regression baseline (for W1 onward, recorded not run against a
  browser here): login/register/Google, add-edit-delete txn, partner
  link/unlink, compare view, budget alert on txn save, recurring due
  on load, export PDF/CSV/Excel, JSON backup/restore, theme switch,
  offline reload. W1's "Done means" runs this list on the preview.
- Android no-device gate: N/A until A1 (CI + `app-progress-apk`).

## Security review (release phase only)

- N/A — docs phase, personal/no-launch. Noted for W1: README sample
  Firestore rules are too open for spaces data; member-scoped rules +
  2-account test are inside W1's Done-means. No secrets were added in
  W0 (grep for key patterns = firebase-config only, pre-existing).

## UI reference comparison (UI phases only)

- N/A — no UI changed. Baseline tokens/screens frozen in
  `docs/UI_REFERENCE.md` from live CSS reads for W1+ comparison.

## Visual Pass (UI phases only)

- N/A — docs phase. First scored at W1's new screens.

## Mirrors (owner-approved only)

- [ ] None created at W0 itself. Gmail/Drive connectors were on in
  the owner chat but **no** mail was sent and no Drive file was
  created/changed during W0; nothing outward-facing was done.
  Amplifier stays off until owner approves specific mirrors; repo
  wins on any conflict.
- **Addendum 2027-01-01 (same day, owner request):** (1) Complete
  first-reply findings register added as `docs/RESEARCH.md`
  Appendix A (audit found Trip Pass/pricing/Monely/BHIM/P2–P3
  specifics compressed or missing — now recorded in full).
  (2) **Completion-email rule ON** (owner decision in
  `docs/DECISIONS.md`): one `[CoupleSpend] Done — <topic>` Gmail at
  the end of every working reply while Gmail is connected; rule text
  in `rule.md` §4, `prompt.md`, `docs/RULES.md` law 15,
  `docs/WORKFLOW.md` step 6. Completion email #1 sent via the
  connected Gmail in the same turn the rule was added (sent-message
  ID in that chat's tool result; address not printed in this repo).
  No Drive/Gmail reads, no other outward action.

## Next-chat prompt

- [ ] Printed IN CHAT at phase end (fully filled, for **W1 — Spaces
  core**, "Done means" copied from `docs/ROADMAP.md`) — `prompt.md`
  updated in this commit as backup.

## Follow-ups

- W0-D optional comparator handoff (owner installs, private notes).
- W1 decisions needed at its start (GATE batch only if scope differs
  from ROADMAP): none expected — W1 row is fully specified.
- New roadmap item? No. Kill test unchanged (`docs/RESEARCH.md`).
