<!-- SPDX-License-Identifier: MIT -->

# Phase 02 — W2 Split & settle (2027-01-01, overnight session)

Status: 🚧 code complete, **verification pending owner**.

## What was built

- **W2.1 Splits:** `paidBy` + split engine (`js/features/splits.js`,
  integer-cents math): equal / percent / exact / shares / personal;
  space default split stored on the space doc; split controls in the
  Add/Edit transaction modal (`#tx-split-host`), live preview line.
- **W2.2 Balances:** Balances & Settle card on the Compare page
  (`js/features/balances.js`): per-member paid/share/net, fair-share %
  from recorded income, Simplify Debts (fewest payments).
- **W2.3 Settle up:** settlement records (member-scoped collection),
  `upi://pay` deep link when the receiver saved a UPI ID (Settings ▸
  Spaces), in-app notification to the other member, undo.
- **W2.4 Private:** `isPrivate` flag — excluded from other members'
  space loads, from balances and from shared views; owner still sees
  it in their own lists.

**Scope honesty:** balances cover the selected month's split expenses
minus that month's settlements. Legacy transactions without a `splits`
object never create retroactive debt (by design).

## Verification

- ✅ Unit tests (`tests/logic.test.js`): equal/percent/exact/shares sums,
  remainder-to-payer, simplify-debts fewest payments, legacy/private/
  income exclusion.
- ❌ **NOT DONE** — ₹4,000-dinner end-to-end on a phone with the partner
  account (needs owner + rules deployed).
