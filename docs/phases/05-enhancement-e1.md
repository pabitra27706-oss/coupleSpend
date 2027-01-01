<!-- SPDX-License-Identifier: MIT -->

# Phase 05 — E1 Connecting accounts, invite-first (2027-01-01)

Status: 🚧 **implementation candidate; local checks pass, but the
Firestore list-query audit and owner Firebase/two-account verification are
not complete.** E2–E5 have not started. This is not a ✅ phase yet, and the
current rules candidate should not be treated as publish-ready until the
query issue below is resolved or explicitly validated.

## Owner choices recorded for this step

- **D1:** use a short-lived `spaces/{spaceId}/joins/{uid}` join proof plus
  code-checked invite rules (the stronger option).
- **D2:** publish the updated `firestore.rules` once, together with E1,
  rather than publishing a separate baseline first. The publish is an
  owner Firebase Console action and has **not** been performed by the agent.
- **D4:** keep legacy User-ID linking visible but secondary under
  **Advanced / legacy**; invite code/link is the primary connection UI.
- D3 (E2 density) remains for the E2 gate and was not asked or changed here.

## Reuse and evidence

- **E1.1 — ADAPT:** `SpacesUI.settingsSection()` already owned the Spaces
  and invite UI (`js/features/spaces.js:103`); the existing Partner cards
  and actions remain in `js/pages/settings.js:263-361`. The render now passes
  those cards into one **People & spaces** section (`js/pages/settings.js:58-63`).
- **E1.2 — BUILD:** the old comments referenced `checkPendingLink()` but no
  implementation existed. It is now implemented in `js/core/store.js:181`
  and called after `loadProfile` before space resolution (`store.js:88-105`).
- **E1.3 — ADAPT:** the old link/unlink functions are retained as the legacy
  path, but now use atomic batches and the store's `refreshSpace()`
  (`js/pages/settings.js:559-758`, `js/core/store.js:469-505`). Space sync is
  no longer restricted to `legacy` spaces.
- **E1.4 — BUILD:** `joinByCode()` now creates a join proof before reading
  the space and commits membership + invite consumption together
  (`js/features/spaces.js:348-440`). Rules for `joins`, space get/list,
  invite redemption, and couple status are in `firestore.rules`.
- **E1.5 — ADAPT:** permission-denied errors now ask the user to request room
  access from the owner instead of telling them to inspect or publish rules;
  unknown, used, expired, and malformed codes retain separate messages.
- **REJECT:** writing another user's `users/{uid}` document directly, and
  opening transaction/data collections to non-members to make joining work.
  The former is blocked by the owner-only user rules; the latter remains denied.

## What changed

1. **Combined People & spaces settings.** Invite generation, QR/link sharing,
   and join-by-code are visible even when there is no active space. The old
   raw User-ID form is inside a keyboard-accessible `<details>` disclosure.
2. **Pending link completion.** `checkPendingLink()` reads both participant
   directions with single-field queries, adopts a pending partner without
   overwriting a different link, and handles `unlinked` tombstones. A missing
   pre-E1 couple record can be repaired additively; no transactions are reset.
3. **Atomic link/unlink and space refresh.** Link writes the initiator's
   profile, couple status, and active-space membership in one batch. Unlink
   writes a status tombstone and adjusts membership without deleting user
   transactions. A two-person space returns to `solo` when one member remains.
   `refreshSpace()` reloads members/month data and restarts listeners once.
4. **Invite join proof and rules.** New invites store a Firestore Timestamp
   plus a millisecond compatibility field. The proof expires after 15 minutes
   or the invite expiry, whichever is earlier. Rules require the proof and a
   valid, unused, unexpired invite for the space read/self-join and invite
   consumption. Existing numeric invite expiry values remain supported.
5. **Unlink-aware reads.** A `couple.status === 'unlinked'` tombstone hides
   the pair's shared transaction reads in both directions while preserving
   the documents. Couple participant reads/updates are scoped to the pair;
   the UID pair may be normalized in either order for old records.
6. **Room visibility and guidance.** Every room is listed under **Your rooms**,
   including a sole room; a newly written or successfully joined room is
   registered locally and opened explicitly. A failed room-list read preserves
   known rooms and offers an inline retry instead of treating the failure as an
   empty list. Refresh/activation failures no longer misreport a successful
   write. The Settings screen includes an in-app guide, with a full step-by-step
   guide at `docs/USER_GUIDE.md`.
7. **Cache and regression tests.** `sw.js` cache version is v5 so installed PWAs
   receive the updated static assets. No-dependency mocked tests cover Settings
   rendering, room creation/activation, failed refreshes, and invite links.

## Verification completed in this sandbox

- ✅ `node tests/logic.test.js` — existing split/balance/parser tests pass.
- ✅ `node tests/settings-render.test.js` — combined People & spaces markup,
  sole-room listing, invite join input, and legacy disclosure render in the
  mocked DOM.
- ✅ `node tests/spaces-flow.test.js` — first-room activation, local room
  registration after refresh failures, actionable activation failure, failed
  writes, in-app guidance, and invite-link URL construction.
- ✅ `node tests/spaces-store.test.js` — failed room-list refreshes preserve
  known rooms while clearing shared data for safety.
- ✅ `node tests/pending-link.test.js` — missing pre-E1 couple records are
  repaired with the correct sorted participants and no undefined variables.
- ✅ `node --check` on every `js/**/*.js` file, `sw.js`, and the tests.
- ✅ `git diff --check` — no whitespace errors.
- ✅ Local static preview on `0.0.0.0:8080`: the latest check returned HTTP 200
  for `/`, `/app.html`, the changed room store/UI scripts, `css/settings.css`,
  `sw.js`, and `docs/USER_GUIDE.md`. No server host/origin warning was reported.
- ✅ No new runtime library or external asset was added; existing CDN
  dependencies and their licence rows were not changed.

## Rules/query audit — publication blocker

The final static audit found that the candidate's shared **list** rules still
use per-document `get()`/`exists()` membership checks (`canReadTxn()` and
`isSpaceMember(resource.data.spaceId)`), while the app's flat transaction
queries are constrained by `userId`/`month` (and some shared queries do not
constrain `spaceId`). Firestore evaluates a query against its potential
result set; rules are not filters, and a dynamic per-document lookup is not a
valid proof for that list. Single-document `get` rules do not prove that the
corresponding queries/listeners will work.

No emulator or live Firebase evaluation was available, so this is an
**unresolved candidate issue, not a passing test**. Before publishing as a
final E1 ruleset, validate or revise the query/access design (for example,
query-compatible denormalized reader access or a path/schema revision) while
preserving old documents and month-scoped reads. Do not weaken the rules to
`allow list` for every signed-in user. If a schema/data migration is needed,
it requires a separate owner-approved step.

## NOT DONE — owner / live Firebase verification

- ❌ **Resolve/validate the list-query issue above before publication.** The
  agent has not deployed anything; D2 remains an owner Console action after
  the candidate is ready.
- ❌ **Real browser/phone viewport:** no physical phone or browser runner is
  available here. The HTTP preview check is not a phone-viewport or console-
  clean certification. Run the W0 regression checklist on the Arena preview.
- ❌ **Two-account rules matrix:** invite join; legacy ID link in both
  directions; wrong/expired/used code; unlink visibility both ways; old data
  intact; a third non-member account reads no shared data. Include the
  existing month-scoped transaction queries and listeners in this test.
- ❌ **Rules emulator/compile test:** not run (no Java/Firebase emulator
  runtime in the sandbox). The rules file is source-complete but not
  certified by a live Firebase evaluation.
- ❌ **Firestore quota record:** no live quota screenshot or usage measurement
  was taken. Expected additional operations are the couple lookups on app
  open, join-proof write/delete, and the small link/join/unlink batches;
  transaction reads remain month-scoped and no files are stored.

## Next step

Owner reviews the list-query blocker with an emulator or Firebase rules
simulation and approves any required query/schema adjustment. Once the
candidate is ready, the owner publishes the updated rules once (D2), then
runs the two-account phone matrix above. If anything fails, keep E1 🚧 and
report the exact console error and account role; do not start E2. After a
green matrix and owner approval, E2 (spacing/density) is the next separate
step.
