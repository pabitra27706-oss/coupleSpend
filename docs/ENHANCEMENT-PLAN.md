<!-- SPDX-License-Identifier: MIT -->

# Enhancement plan — CoupleSpend website (2027-01-01)

**Status: E1 implementation candidate; local checks pass, but the static
Firestore list-query audit and owner publish/two-account verification are
pending. E2–E5 have not started.** The owner directed (2027-01-01):
*"you don't have to fix anything… research, document everything and push…
I will check then I will do in several steps so nothing will break or remain
unsolved."* The plan was reviewed and D1/D2/D4 were selected for E1;
implementation remains stepwise, with each step verified on the owner's
phone before the next begins. See `docs/phases/05-enhancement-e1.md`.

---

## 1. What you experienced (owner's report, paraphrased)

1. Connecting two accounts in couple mode does not work — the old
   "paste a username/User-ID" method is still what you are offered,
   and even that fails. Tried with two accounts in separate browsers.
2. Some spacing in the app is very big (pages/sections feel bloated).

## 2. Diagnosis — why (evidence from the code as of commit `4982930`)

### 2.1 Connecting two accounts — four stacked causes

**Cause A — the live Firebase rules block the first read.**
`linkPartner()` (`js/pages/settings.js:560`) starts by reading the
partner's user document (step 1). Until `firestore.rules` is deployed
in the Firebase console, the live rules can deny that cross-user
read, the whole flow aborts, and the app only shows a generic
"Could not link partner" toast. The README already knew rules were
unpublished (`README.md:510` "Firestore security rules not
published"). **This is why your test failed even before any new
code mattered.**

**Cause B — the partner-side completion step was never built.**
Because rules block writing to *another user's* doc, the old design
says the partner's app completes the link on next load via a
`checkPendingLink()` in `store.js` (comments at
`js/pages/settings.js:551`, `:661`, `:762`). That function does not
exist anywhere in `store.js`. So whenever the direct write is
blocked (the normal case), one side links and the other never
finds out. Your two accounts "could not connect" exactly like this.

**Cause C — new accounts' spaces never gain the partner.**
When rules *are* deployed, a new signup creates a starter space at
registration (`js/core/auth.js`). The link flow's space-sync step
(5b, `settings.js` ~665) only adds the partner to **legacy** spaces
(`if (_sp?.legacy …)`). A new couple space created at signup is not
legacy, so the partner is never added as a member — and space-mode
loading (partner transactions included) then never sees them.

**Cause D — invite-join is blocked by my own new rules.**
`joinByCode()` (`js/features/spaces.js:311`) reads the space document
*before* the user is a member. `firestore.rules` currently allows
space reads only by members — so even after deploying the rules, a
first-time joiner gets permission-denied. This needs a deliberate
rules design (see E1.4 and research §5).

**Cause E (UX) — the raw User-ID method is the front door.**
Settings still leads with "Copy User ID / paste User ID"
(`copyUserId`, `settings.js:533`). Competitors do not do this:
Splitwise invites by email/phone or an invite link that lands you
in the group when opened on the right account
[2](https://feedback.splitwise.com/knowledgebase/articles/493592-how-can-i-merge-a-group-invite-or-friend-invite-in);
Honeydue invites by name + email and emails the signup link
[1](https://support.honeydue.com/en/articles/3179655-how-do-i-invite-my-partner-to-honeydue)
(Honeydue's flaw — an already-registered partner must delete their
account first — is marked **avoid** in §6).

### 2.2 Oversized spacing — where it comes from

- New feature blocks (Balances, Money Hub, Quick Add) are mounted as
  **separate `.page-content` blocks** under their pages
  (`app.html` mounts). `.page-content` already carries full padding
  + flex gap (`css/components.css:167`), so each mount adds a *second*
  full layer of padding — sections look far apart.
- Cards use `--card-padding: var(--space-5)` = 1.25rem everywhere
  (`css/global.css:163`, `css/variables.css:78`) with no density
  tiers: small utility cards get the same airy padding as hero cards.
- Settings gained a whole Spaces block (3–4 cards, `settingsSection`
  at `spaces.js:103`) *above* the existing Partner card, so the page
  grew long with two competing "connect people" areas.
- Research anchor: good mobile density is about *consistent* rhythm —
  touch targets ≥48dp with ≥8dp separation (Material 3
  [1](https://m3.material.io/foundations/designing/structure),
  BBC guidance [3](https://www.bbc.co.uk/accessibility/forproducts/guides/mobile/target-touch-size/)),
  important actions near top/bottom reach zones. "Smaller
  everywhere" is not the goal; **one rhythm, tighter mounts, less
  double-padding** is.

### 2.3 Discoverability (secondary, found during audit)

Balances lives at the *bottom* of Compare, Money Hub at the *bottom*
of Budget, Quick Add at the *bottom* of Dashboard. Features work but
nobody finds them. E3 addresses placement/labelling without changing
any routes.

## 3. Guarantees — how "nothing breaks" is ensured at every step

1. **Backward compatible by construction.** Legacy transactions
   (no `spaceId`) keep showing in the migrated space; the
   `partnerId` field is never removed, only supplemented.
2. **Safe deploy order either way.** New rules preserve legacy
   behaviour, so rules-first or code-first both work. Until rules
   deploy, the app already falls back to legacy couple mode
   (`store.js` space-query failure path).
3. **One step = one commit = one phone check.** Each E-step below
   ends with a pass/fail checklist you run; we do not stack steps.
4. **No destructive migrations.** Nothing deletes or rewrites
   existing documents; membership changes are additive
   (`arrayUnion`/remove-self only).
5. **Spark-safe.** No paid services, no stored files; month-scoped
   reads remain.
6. **Rollback = revert one commit** (or re-publish previous rules —
   the file is versioned in git).

## 4. The path (E0 → E5) — implement later, in this order

### E0 — Deploy current rules + baseline (unblocks all diagnosis)
- **Owner action:** Firebase Console → Firestore → Rules → paste
  `firestore.rules` → Publish (3 minutes, guide in git history of
  this plan's companion notes; full click-list to be added to
  `docs/USER-GUIDE.md` when E0 is scheduled).
- **Then test:** Account A/B link attempt. Expected after E0 alone:
  Cause A disappears (partner doc readable); B and C may still bite —
  that is fine, E0's job is a clean baseline, not a full fix.
- **Risk:** none identified — rules preserve legacy access (§3.2).

### E1 — Connecting two accounts, rebuilt invite-first
1. **Promote invite code/link as the primary method** in Settings:
   one combined "People & spaces" area (merge Spaces section +
   Partner card). Raw User-ID paste moves under an "Advanced /
   legacy" fold — kept working, no longer the front door.
2. **Build `checkPendingLink()` in `store.js`** and call it in
   `init()` after `loadProfile`, before space resolution: if my
   `partnerId` is empty, look up the `couple` doc (`userA`/`userB`
   == me) and adopt the partner. Fixes Cause B for the legacy path.
3. **Sync ANY active space on link/unlink** (settings step 5b):
   drop the `legacy`-only condition; set `type: 'couple'` when the
   space was solo; after sync, `reloadSpaces()` +
   `reloadSpaceData(currentMonth)`. In space mode skip the legacy
   `loadPartnerTransactions` one-shot (space load is authoritative).
   Fixes Cause C.
4. **Fix joiner-read in rules (Cause D)** — owner picks one
   (decision D1 below). Recommended target: the **"joins proof"**
   pattern from production apps — the joiner writes a short-lived
   `spaces/{id}/joins/{uid}` doc nobody can read; rules then allow
   reading the space + adding self only when already in the space
   or holding a valid join proof + invite code
   [2](https://github.com/gaurav-gandhi-2411/mindmeld/pull/114).
   Simpler interim: allow any signed-in user to read a space *by
   ID* (IDs are random, shared only via codes; all data collections
   stay member-gated) — the QuestBook pattern restricts joins to
   "add only yourself, only with the code"
   [1](https://github.com/fredrikhangaard/QuestBook/pull/52).
5. **Honest errors:** permission-denied anywhere in link/join shows
   "Blocked by Firestore rules — deploy firestore.rules (USER-GUIDE
   step 0)" instead of a generic failure; wrong/expired/used code
   each get their own message (join flow already distinguishes
   these — keep, and mirror in legacy link).
- **Verify (two accounts, incognito for B):** invite-code join;
  legacy ID link both directions; wrong code rejected; expired
  code rejected; partner transactions visible to both; unlink
  removes visibility both ways; old data intact throughout.

### E2 — Spacing & density pass (pure CSS/markup, zero logic risk)
1. Mounts: `#balances-mount/#money-mount/#quickadd-mount` lose the
   duplicate top padding (one-line CSS) — removes the "huge gaps"
   exactly where you saw them.
2. Density tiers: add `--card-padding-sm` for utility cards
   (Money Hub mini-cards, comment items, activity rows); keep hero
   cards as-is. Audit against 48dp touch-target / 8dp separation
   [1](https://m3.material.io/foundations/designing/structure).
3. Settings restructure (with E1.1): one People & spaces group,
   consistent 12–16px card rhythm, no stacked duplicate headings.
4. **Verify:** screenshot checklist per page (Dashboard, Compare,
   Budget, Settings) before/after — you approve the "after" set.

### E3 — Findability & labels (no route changes)
- Compare tab keeps its route; Balances card gains a clear header
  action ("Balances & Settle Up" already the title — add anchor
  jump from Compare header when debts exist).
- Money Hub becomes a named Budget-page section with its own
  heading style; Quick Add card pinned directly under dashboard
  summary (already a mount — move mount position only).
- Bottom-nav labels unchanged (muscle memory), hashes unchanged.

### E4 — Onboarding empty states ("Connect your partner" moments)
- Solo/empty spaces show one friendly card: **Invite someone**
  button (opens the E1 invite UI) + "Link by User ID (legacy)"
  small text. Same pattern in Balances empty state.
- Copy follows Splitwise's lesson [2](https://feedback.splitwise.com/knowledgebase/articles/493592-how-can-i-merge-a-group-invite-or-friend-invite-in):
  if B opens A's invite while logged into the wrong account, tell
  B exactly that ("You're logged in as X — switch accounts to join
  this space") instead of failing silently.

### E5 — Hardening & the two-account test matrix (becomes `docs/TESTING.md`)
- Full matrix: signup modes × connect methods × roles (owner/
  member/viewer) × private visibility × unlink.
- Rules tests with a throwaway third account (non-member reads
  nothing in data collections).
- W0 regression list re-run; Firestore quota screenshot-for-record.

## 5. Research summary (2027-01-01)

- **Linking UX:** invite link/QR/code and email invites are the
  norm; raw-ID pasting is not offered by Splitwise or Honeydue
  [2](https://feedback.splitwise.com/knowledgebase/articles/493592-how-can-i-merge-a-group-invite-or-friend-invite-in)
  [1](https://support.honeydue.com/en/articles/3179655-how-do-i-invite-my-partner-to-honeydue).
  E1.1/E4 adopt invite-first; legacy ID remains as fallback.
- **Invite-code rules patterns (production-proven):** code-lookup
  doc + "non-member may add only themselves, only with the code"
  [1](https://github.com/fredrikhangaard/QuestBook/pull/52);
  join-proof subcollection doc checked by rules
  [2](https://github.com/gaurav-gandhi-2411/mindmeld/pull/114);
  requiring the active code inside the join write itself
  [3](https://github.com/ShaneRich5/built-daily/pull/142).
  E1.4 turns one of these into our rules.
- **Spacing/density:** ≥48dp targets, ≥8dp separation, consistent
  spacing rhythm, primary actions in reach zones
  [1](https://m3.material.io/foundations/designing/structure)
  [3](https://www.bbc.co.uk/accessibility/forproducts/guides/mobile/target-touch-size/).
  E2 applies this; it does not shrink tap targets.

## 6. Explicitly NOT doing (learned traps)

- ❌ Honeydue's "already registered? delete your account first"
  [1](https://support.honeydue.com/en/articles/3179655-how-do-i-invite-my-partner-to-honeydue) — never.
- ❌ Removing the `partnerId` field or the legacy link method
  (existing couples depend on both; E1 only demotes it).
- ❌ Big-bang rewrite of Settings or navigation — E1/E2/E3 are
  surgical, one commit each.
- ❌ Opening data collections to non-members to "make joins work" —
  only the space *settings doc* read is ever in question (E1.4).

## 7. Decisions needed from owner (pick when ready — no rush)

- **D1 (E1.4):** joiner-read approach — (a) simple: signed-in users
  may read a space by ID, or (b) stronger: join-proof docs +
  code-checked joins. Recommendation: (b) if we can spare the time,
  (a) is safe enough for personal use and simpler.
- **D2 (E0 timing):** deploy current rules now for a clean baseline,
  or wait and deploy once with E1's rules change?
  Recommendation: E0 now — it also makes the *current* app's legacy
  link failure mode informative (E1.5 messages) instead of silent.
- **D3 (E2 density):** compact (tighter, more per screen) vs
  comfortable (current hero padding, only mount gaps fixed)?
  Recommendation: fix mounts + utility density; keep hero cards.
- **D4 (E1.1):** keep legacy User-ID linking visible-but-secondary,
  or hide behind "Advanced"? Recommendation: visible-but-secondary
  for one release, then hide.

**Owner selections for E1 (2027-01-01):** D1 = join-proof docs + code-checked
joins; D2 = publish the updated rules once together with E1; D4 = legacy
User-ID linking visible but secondary. D3 remains open for E2. The E1
implementation and its outstanding live checks are recorded in
`docs/phases/05-enhancement-e1.md`. That record also flags an unresolved
shared-list-query proof issue; resolve/validate it before publishing the
rules candidate or starting E2.

## 8. Appendix — touchpoint map (for the implementing chat)

| Step | Files |
|---|---|
| E0 | `firestore.rules` (console publish only) |
| E1.1 | `js/features/spaces.js` (`settingsSection`), `js/pages/settings.js` (Partner card markup) |
| E1.2 | `js/core/store.js` (`init`, new `checkPendingLink`) |
| E1.3 | `js/pages/settings.js` (`linkPartner` 5b/6, `unlinkPartner`) |
| E1.4 | `firestore.rules` (spaces read/update, invites), `spaces.js` (`joinByCode`), maybe new `joins` subcollection |
| E1.5 | `settings.js` link/join error paths, `spaces.js` toasts |
| E2 | `css/components.css`, `css/global.css`, `css/variables.css`, mounts in `app.html` |
| E3 | `app.html` mount positions, `compare.js`/`budget.js` headers (labels only) |
| E4 | `spaces.js` empty states, `balances.js` solo state |
| E5 | new `docs/TESTING.md`, owner-run checks |

*Companion records: `docs/phases/01-spaces-core.md` (what W1 built
and its known gaps), `docs/phases/05-enhancement-e1.md` (E1 implementation
and verification status), and `docs/ROADMAP.md` (E-track rows). The plan
itself is the diagnosis/handoff document; code changes are recorded in the
phase record and git history.*
