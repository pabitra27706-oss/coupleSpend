<!-- SPDX-License-Identifier: MIT -->

# Phase 03 — W3 Money complete (2027-01-01, overnight session)

Status: 🚧 code complete, **verification pending owner**.
All UI lives in `js/features/moneyhub.js`, mounted at the bottom of
the Budget page (`#money-mount`).

## What was built

- **W3.1 Wallets:** Cash/Bank/UPI/Card/Other, opening balance, shared
  flag; balances computed from real transactions (opening + income −
  expense + transfers), never typed. Transfers write paired
  expense/income docs flagged `isTransfer` (excluded from totals in
  `store.js`). Wallet picker added to the transaction modal.
- **W3.2 Goals:** target amount + date, monthly plan, personal/joint;
  contributions are real linked `savings` expenses (`goalId`) so
  progress always reconciles.
- **W3.3 Bills hub:** existing Recurring rendered by due date with
  who-pays, overdue highlight, Pay-now (reuses `RecurringManager.addNow`),
  pause/resume — no duplicate bill engine.
- **W3.4 Lent/Borrowed/EMI:** direction, person, optional space member,
  total, due date, EMI/month + count, partial repayments with progress.

## Verification

- ✅ Syntax checks; totals exclusion unit-covered indirectly via splits
  tests (transfer flag checked in code review).
- ❌ **NOT DONE** — Solo + Couple on-phone pass; wallet reconciliation
  eyeball check by owner.
