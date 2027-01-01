<!-- SPDX-License-Identifier: MIT -->

# Phase 01 — W1 Spaces core (2027-01-01, overnight session)

Status: 🚧 code complete, **verification pending owner** (see NOT DONE).

## What was built

- **W1.1 Mode chooser:** register now asks Solo/Couple/Family/Group
  (`index.html #reg-mode`); Partner Name optional. Initial space created
  at signup (best-effort) / on first app load; legacy `partnerId` kept.
- **W1.2 Invites:** 6-digit codes, 7-day expiry, single-use
  (`js/features/spaces.js`); invite link (QR via qrcode-generator CDN),
  WhatsApp share, join-by-code, join via `?invite=` link arrival.
- **W1.3 Switcher + migration:** header chip + switcher modal;
  `store._ensureActiveSpace` migrates existing couples to a legacy
  2-member space once; pre-W1 transactions (no `spaceId`) show only in
  that space. Space-scoped month loading (`spaceTxns`), private-txn
  filtering (creator only), link/unlink partner also syncs legacy-space
  membership (`js/pages/settings.js`).
- **Rules:** `firestore.rules` + `firebase.json` written from scratch
  (repo had none): member-scoped spaces/invites, legacy partner read
  preserved, all new collections covered.

## Verification

- ✅ `node --check` clean on every touched file.
- ✅ Pure-logic tests pass (`tests/logic.test.js`).
- ❌ **NOT DONE — browser/phone verification:** no browser available in
  the build sandbox; owner must open the preview on their phone.
- ❌ **NOT DONE — two-account rules test:** needs a second account.
- ❌ **NOT DONE — rules deployment:** owner must paste `firestore.rules`
  into Firebase Console ▸ Firestore ▸ Rules (or `firebase deploy --only
  firestore:rules`). Until then the app runs in legacy fallback mode
  (spaces query fails soft) — existing couple flow keeps working.

## Risks / notes

- If rules are deployed BEFORE this code is live: legacy collections
  behaviour preserved, new collections simply unused. Safe either order.
- Space doc updates allow a signed-in user to add themselves only if
  existing members are preserved; invite codes gate knowledge of the ID.
