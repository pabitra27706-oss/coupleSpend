<!-- SPDX-License-Identifier: MIT -->

# UI reference — CoupleSpend

> The design specification. For the **web track the shipped app itself
> is the reference** (owner-built, in daily personal use) — there is
> no disposable reference site to approve for W-phases; tokens below
> are frozen from the live CSS and every new screen must match them.
> For the **Android track (A1+)**, these same tokens generate the app
> theme — web code is never copied, only tokens/measurements/components
> cross over (AppFlow `knowledge/ui-reference-site.md` pattern, adapted).

## Reference

- Stack: existing vanilla HTML/CSS/JS (`css/variables.css` →
  `global.css` → `components.css` → page CSS, order is load-critical
  per `README.md`). No framework migration is planned in W-phases.
- Location of truth: `css/variables.css`, `css/global.css`,
  lines/tokens cited below — read from the repo 2027-01-01.
- Preview: live site URL in `README.md` (GitHub Pages). New screens
  are screenshot-compared against this spec in their phase record.

## Comparables — behavior research only (no copied assets/layouts)

Checked 2027-01-01, details in `docs/RESEARCH.md`. Behaviours studied
→ original CoupleSpend responses (never copied code/text/icons/screen
composition):

| Behaviour studied | CoupleSpend response (planned) |
|---|---|
| Splitwise: "Paid by X, split equally/%/exact/shares", group balance, Settle up | Add-transaction sheet gains Paid-by + Split rows defaulting from the space; this is W2, drawn in existing modal style |
| Honeydue: per-account visibility (all / balances-only / none) + hide-one | Private-transaction toggle; later per-wallet visibility flag (W3/W4) |
| Monarch: mine/theirs/ours filter labels | Space members filter chips (already a pattern in Transactions owner filter) — label, not privacy; privacy = Private flag |
| Indian apps: 6-digit/QR join, UPI settle button, pocket-money card | Invite sheet (link/QR/code + WhatsApp share button, existing share patterns); Settle sheet with UPI deep-link button |
| Rocket/Monarch: subscription list with next-charge + yearly total | Bills & Subscriptions hub cards (W3) reusing recurring rows |

Owner-used handoff: **not done** (optional). If used: private notes
only in `design/private-play-reference/` (gitignored, verify with
`git check-ignore` before copying anything), clean-room notes here,
working copies removed after final UI phase. Cleanup date: —.

## Approval

- Baseline (existing app incl. themes): owner-built and in use —
  treated as approved reference for W-phases from 2027-01-01.
- New-screen approvals happen per phase in chat (owner sees preview
  URL). Changes after a phase's approval are recorded here:
  - (none yet)

## Screens (one row per screen AND state) — current → planned

| Screen / state | Where (evidence) | Target | Status |
|---|---|---|---|
| Login / Register (+ Google, forgot, password strength) | `index.html` | Web (now) · Android later | ✅ shipped |
| Register — **mode chooser** (Solo/Couple/Family/Group, partner optional) | new in W1 | Web | 📋 W1 |
| Dashboard — hero balance, income/expense, partner strip, category card | `page-dashboard`, `js/pages/dashboard.js` | Web | ✅ shipped (extend: space switcher W1) |
| Dashboard — loading skeleton / empty | `app.html` skeleton block | Web | ✅ shipped |
| Transactions — search, filter chips (all/income/expense/category), owner filter, month | `js/pages/transactions-page.js` | Web | ✅ shipped |
| Add/Edit transaction modal (sheet) — amount, type toggle, category grid, date, payment, tags | `modal-add-transaction`, `js/features/transactions.js` | Web | ✅ shipped (extend: paid-by/split/private W2; wallet field W3) |
| Txn detail sheet | `js/features/transactions.js` detail render | Web | ✅ shipped (extend: split breakdown W2) |
| Compare — you-vs-partner, split bar, doughnuts | `page-compare`, `js/features/compare.js` | Web | ✅ shipped (extend: per-space members W1+, settle CTA W2 — never imply debt from spend here) |
| Analytics — trend/category/payment/day-of-week, period 1m–1y | `page-analytics`, `js/features/analytics.js` | Web | ✅ shipped |
| Budget — category limits, progress, donut, tips | `page-budget`, `js/features/budget.js` | Web | ✅ shipped |
| Notifications centre | `page-notifications`, `js/features/notifications.js` | Web (in-app) → Android delivery A2 | ✅ shipped (in-app) |
| Settings — profile, theme/accent/colours/font/currency, export/backup, danger zone | `page-settings`, `js/pages/settings.js` | Web | ✅ shipped |
| Settings — combined **People & spaces**: invite code/link primary, members/roles, legacy User-ID under Advanced / legacy | `js/features/spaces.js`, `js/pages/settings.js` | Web | 🚧 E1 code complete; phone approval pending |
| Invite sheet (link/QR/code, WhatsApp share) | `js/features/spaces.js` | Web | 🚧 E1 join-proof flow; live two-account test pending |
| Space switcher + members/roles | new | Web | 📋 W1 (roles UI W4) |
| Balances / Settle sheet (who→whom, UPI button, record payment) | new | Web | 📋 W2 |
| Wallets list + transfer; Goals list/detail; Bills hub; Lent/EMI list | new | Web | 📋 W3 |
| Import preview (CSV rows, duplicates flagged); voice-add state; receipt-text confirm | new | Web | 📋 W4 |
| Android: same screens in wrapper shell | A1 | Android | 📋 A1 (tokens below) |
| All screens — dark/light/AMOLED/Ocean/Rose, 7 accents, S/M/L font | `css/variables.css`, `js/ui/theme.js` | Web → Android tokens | ✅ shipped (web) |

## Tokens (frozen from shipped app — 2027-01-01 reads)

- Colours: bg-base `#0f172a`, bg-card `#1e293b`, bg-input `#334155`
  (`css/variables.css:8-10`); default accent indigo `#6366f1`,
  hover `#4f46e5` (`:15-17`); **you-colours**: indigo `#6366f1`, blue
  `#3b82f6`, violet `#8b5cf6`, cyan `#06b6d4`, emerald `#10b981`
  (`:129-133`); 7 accents total incl. pink `#ec4899`, rose `#f43f5e`,
  amber `#f59e0b` (`:103-125`). Category colours: see `README.md`
  Categories table (13 fixed today; custom categories W4 reuse this
  palette pattern). Partner colour set mirrors you-colours (Settings).
- Type: `--font-base: 'Inter', -apple-system, BlinkMacSystemFont,
  sans-serif` (`css/variables.css:25`); 3 sizes S/M/L via Settings
  (`js/ui/theme.js` font-size keys). Android: Inter if licence/
  availability verified at A0, else system sans — record decision.
- Spacing/shape: existing CSS variables in `variables.css`/`global.css`
  govern; bottom-nav + centre add-button is the signature pattern
  (`app.html` nav). Cards = bg-card on bg-base, pill chips, sheet modals.
- Icons: inline SVG set in `js/ui/components.js` (one set). PWA/app
  icons: `assets/icons/icon-{72,96,128,192,512}.png` (maskable
  safe-zone to re-verify, RESEARCH §A).
- Motion: existing CSS transitions in `components.css`/`global.css`;
  respect `prefers-reduced-motion` for any new animation (check at
  phase Visual Pass). No new animation language without owner approval.

## Component inventory (extend, don't reinvent)

- [x] Bottom nav (4 pages + centre add) · header w/ title + notification bell
- [x] Sheets/modals (`js/ui/modal.js`), toasts (`js/ui/toast.js`)
- [x] Cards, chips/filter-bar, progress bars, donut/track visuals (`js/ui/charts.js` Chart.js wrappers)
- [x] Inputs w/ icon, selects, toggles (Settings notification toggles)
- [x] Skeleton loaders, empty states, spinners
- [ ] Space switcher (header chip + spaces sheet) — W1
- [ ] Split editor rows (member × equal/%/exact/shares) — W2
- [ ] Settle card (from→to, amount, UPI button, mark-paid) — W2
- [ ] Wallet row w/ balance; Goal progress ring/card; Bill due row; Lent row w/ due + repaid — W3

## Deliberate adaptations (web → Android, planned not drift)

- Bottom nav + sheets stay; Android adds system back-button to
  sheet/page history (checklist §C), notification permission prompt
  in context, and local-notification delivery (Gate A0) — recorded
  properly at A0/A1, not improvised per screen.

## Screenshot comparison (per UI phase)

- W0 — docs only: N/A (no UI changed).
- Each W-phase: new/changed screens screenshot-compared vs this spec
  in `docs/phases/NN-<slug>.md`; differences fixed or waived by owner
  in DECISIONS. Visual Pass scores (AppFlow shape): spacing · colour/
  tokens · typography · component consistency · state finish ·
  motion & aliveness — pass = each ≥7 and total ≥48/60 for new screens.
