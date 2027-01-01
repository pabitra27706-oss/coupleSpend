<!-- SPDX-License-Identifier: MIT -->

# Research — CoupleSpend

> Evidence-backed. Every claim links its source and its check date.
> Rejected options stay listed so nobody re-litigates them. Rules:
> `rule.md` in this repo. Plan chats happened 2027-01-01 (owner chat
> messages + web research that day; sources below).

## Niche verdict line

Couples (and small trusted groups) who keep separate + shared money
want one honest number — *who spent, who paid, who owes whom* — without
a bank login, ads-forced caps, or a second app for splitting.

## Current-product assessment (2027-01-01, this repo — evidence first)

| Area | Observed fact | Evidence |
|---|---|---|
| Shape | Static PWA at repo root, no build step, vanilla JS module scripts in fixed load order | `index.html`, `app.html` script order; `README.md` "File Load Order" |
| PWA (AppFlow checklist §A) | Manifest present (standalone, icons 72/96/128/192/512, shortcuts Add/Dashboard); service worker with `STATIC_CACHE couplespend-static-v2`, cache-first shell; registered on `index.html` load. Gaps to verify in W1: maskable icon safe-zone, offline reload on real phone, install prompt on owner's phone, cache bump discipline per deploy | `manifest.json`; `sw.js:6-10,52-67`; `assets/icons/` |
| Pages | Login/register (`index.html`); app pages Dashboard, Transactions, Compare, Analytics, Budget, Notifications, Settings (`app.html:116-167`); centre "+" add-transaction modal; `report.html` shared report view | `app.html:179-254` nav |
| Data | Firestore collections `users, transactions, budgets, recurring, notifications, reports, couple` (`js/core/firebase-config.js:36-44`); month-scoped queries + `onSnapshot` for own/partner current month and own notifications (`js/core/store.js`) | `store.js` listeners |
| Partner model | Single `partnerId`; link/unlink in Settings via raw User ID (+ `couple` link doc); register form **requires** Partner Name (`index.html` reg-partner) | `js/pages/settings.js` linkPartner/unlinkPartner; `js/core/auth.js` register |
| Money model gaps | Txn = amount/description/category/date/paymentMethod/tags/type. **No `paidBy`, no split, no wallet balance, no goal, no debt.** Compare = who-spent-more only. Payment method is a label, not an account | `js/features/transactions.js` txData; `js/features/compare.js` |
| Already strong | Budgets + alerts, recurring on-open, analytics charts, PDF/CSV/Excel/PNG export, share (WhatsApp/email/link), JSON backup merge/replace, themes/currencies, tags+search+filters | `README.md` Features; `js/features/*` |
| Tech debt noted | 5 empty files (`js/features/currency.js`, `js/utils/{formatters,helpers,offline,validators}.js`); Firebase compat SDK 9.22.2 + 4 other CDN libs; README sample Firestore rules are too open for shared data (any signed-in read) — must not be reused for Spaces | `find js -size 0`; CDN script tags in `app.html`/`index.html` |

## Options compared (3–5)

| Option | Target user & painful job | Evidence (link, date) | Competition | Scope | Risk | Verdict |
|---|---|---|---|---|---|---|
| 1. **Spaces inside CoupleSpend** (Solo/Couple/Family/Group, paid-by/split/settle, wallets, goals) — website first | Existing couple users + solo/group expansion; job = one place for *my money + our money + who-owes-whom* | Splitwise = split-only ledger, no budgets/goals, free daily cap, Pro adds receipt scan/charts/default splits (checked 2027-01-01) [1](https://getfinny.app/blog/splitwise-for-couples); Monarch = household dashboard + goals, one sub covers household [5](https://amppfy.com/budgeting-saving/honeydue-vs-monarch-money-for-couples/); Indian apps ship QR/code invites + UPI settle + pocket money [2](https://daily-expenses-five.vercel.app/) | Splitwise (split), Honeydue (couple+bank), Monarch (household) | W1–W4, Spark-safe, reuses everything current | Scope creep; rules per space must be right | ✅ **Chosen 2027-01-01** |
| 2. Stay couple-only, just polish | Current partner users only | Honeydue proves couple-only can work free (tips) with bank-link + privacy-per-account + chat [4](https://www.forbes.com/advisor/banking/honeydue-budgeting-app-review/) | Honeydue | Smallest | Name fits, but solo/group users locked out; no settle = core job unsolved | ❌ Rejected as the ceiling (kept as the W1 migration base) |
| 3. Generic split-only clone (Splitwise rival) | Friends/trips splitting | Simplify Debts + unequal splits are table stakes there [1](https://kb.splitwise.com/balances-and-expenses/what-is-simplify-debts); Indian rivals add UPI links [3](https://play.google.com/store/apps/details?id=com.anonymous.Splitzy&hl=en_US) | Splitwise + Indian clones | Medium | Head-on vs entrenched rival; loses budget/goals advantage; name mismatch | ❌ Rejected as standalone; its settle mechanics are adopted inside Option 1 |
| 4. Bank-sync-first personal finance (Monarch/Rocket clone) | Users wanting auto-import + net worth | Monarch/Rocket rely on Plaid-class aggregators, US-centric pricing $99/yr-ish, subscription-hunter upsells (checked 2027-01-01) [2](https://evenus.app/blog/splitwise-vs-honeydue/) | Monarch, Rocket Money, YNAB | Huge + server backend | Needs Blaze/server + paid aggregators; fails Spark/free rule; India bank sync = compliance cost | ❌ Rejected for now; revisit only via money GATE. CSV import (W4) is the free substitute |
| 5. Native Android rewrite first | Phone-native experience | AppFlow ladder Step 4: leaves playbook path, duplicates product [web-to-app](https://github.com/pabi277/AppFlow/blob/6e3e3420d516eb3d93914fa9de4fd82915ade96a/webplaybook/knowledge/web-to-app.md) | — | Largest | Duplicates working PWA; notifications alone don't justify it | ❌ Rejected. Android later = thinnest layer that fixes notifications (Gate A0: Capacitor/TWA/PWA-push) |

## Play Store / web comparables (behaviour research only)

| Comparable | Checked | Evidence / themes | Owner-used? |
|---|---|---|---|
| Splitwise (split/settle) | 2027-01-01 | Groups, unequal splits (%, exact, shares), Simplify Debts, settle via payment apps; Pro = receipt scan/charts/default splits/currency conversion; free daily cap [1](https://getfinny.app/blog/splitwise-for-couples) [1](https://kb.splitwise.com/balances-and-expenses/what-is-simplify-debts) | No — handoff offer only |
| Honeydue (couple-only) | 2027-01-01 | Free/tips; bank linking; per-account visibility (all/balances/none) + hide-one-txn; bills + in-app chat/reactions [4](https://www.forbes.com/advisor/banking/honeydue-budgeting-app-review/) | No |
| Monarch (household) | 2027-01-01 | Separate logins, one shared dashboard, mine/theirs/ours labels (filter, not privacy), joint goals; ~$99.99/yr household-included [1](https://fyn.fyi/blog/best-budget-apps-for-couples/) | No |
| Daily Expenses (India, web/PWA) | 2027-01-01 | 6-digit/QR invite, join by name; %/exact/shares/item splits; fewest-payments settle; pocket money; view-only roles; CSV import on-device [2](https://daily-expenses-five.vercel.app/) | No |
| Splitzy (India, Play) | 2027-01-01 | UPI settle prefilled, group balances, bill reminders; OCR/export "coming soon" at listing check [3](https://play.google.com/store/apps/details?id=com.anonymous.Splitzy&hl=en_US) | No |

Owner install/use handoff: **not done** (optional, private screenshots
only — `design/private-play-reference/`, gitignored; tell owner to
install free comparators from official listings only). No ranking is
claimed anywhere above. Behaviour notes → `docs/UI-REFERENCE.md`.
Never copy competitor code, text, icons, assets, or screen composition.

## Reuse map (scan before building — re-verify licences/activity per phase)

| Capability | Candidate (checked 2027-01-01) | Licence | Verdict | Why |
|---|---|---|---|---|
| Backend/auth/data | Firebase Auth + Firestore (already shipped, compat SDK 9.22.2 pinned in HTML) | Google SDK terms — verify at W1 scan | DEPEND (existing) | Spark quotas fit personal scale; rules per space still to build (§A.7) |
| Charts / PDF / Excel / screenshot | Chart.js 4.4.0, jsPDF 2.5.1 + AutoTable, SheetJS 0.18.5, html2canvas 1.4.1 (already in `app.html`) | Verify each at W1 scan before *adding* anything new | DEPEND (existing) | Client-side only = zero Spark cost; already proven in export flows |
| UI base | Existing app design system (`css/variables.css` tokens, `js/ui/components.js`, themes) | Owner's own code | ADAPT | Tokens frozen in UI_REFERENCE; new screens extend, never restyle silently |
| Settle math | Own implementation (balances + fewest-payments greedy) | — | BUILD (small) | ~pure function over split records; test with fixed cases; STUDY Splitwise's Simplify-Debts *behaviour* only |
| UPI settle link | `upi://pay?pa=&pn=&am=&cu=INR&tn=` client link (Indian-app pattern) | — (open URI scheme) | BUILD (small) | Zero cost/backend; validate UPI ID format client-side |
| CSV import | Browser File API + existing SheetJS if it parses the file, else a small dedicated parser | SheetJS: existing dep | ADAPT/STUDY at W4 | Must stay on-device preview-first; licence/activity re-check at phase scan |
| Receipt OCR (text only) | Browser OCR library — candidate only, licence/size/activity unverified | Verify at W4 scan | STUDY → maybe BUILD/defer | Heavy downloads hurt phone-first rule; photo never stored (Spark) |
| Voice entry | Browser Web Speech API (`webkitSpeechRecognition` where available) | Browser-provided | ADAPT at W4 | Free, no server; Chrome/Android only → manual fallback is mandatory |
| Android (later) | Capacitor / Bubblewrap-TWA / native starter — AppFlow toolbox checked 2026-12-08 in source [web-to-app](https://github.com/pabi277/AppFlow/blob/6e3e3420d516eb3d93914fa9de4fd82915ade96a/webplaybook/knowledge/web-to-app.md) | Per tool, verify at A0 | STUDY at A0 | Pick by notification evidence only; pin versions + licences then |

Rejected for reuse: any hosted "web-to-app converter" that owns the
package/signing (AppFlow toolbox rejects these — package ID and keys
stay the owner's); paid AI/bank APIs (Spark/money rule).

## Hosted service review (observed need = Firestore only)

| Capability + evidence | Candidate | Official terms (checked 2027-01-01) | Free-tier limits | Verdict |
|---|---|---|---|---|
| Auth + document DB for ≤~20 trusted users; app already on it | Firebase Spark | Spark = no-cost quotas, no card; Cloud Storage + Cloud Functions need Blaze [1](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) [4](https://stitchdb.com/blog/firebase-pricing-explained) | Firestore 50k reads / 20k writes / 20k deletes per day, 1 GiB stored, 10 GiB/mo egress; quota is **project-level**; exceeding shuts the product off until reset | ✅ Stay. Guardrails in `docs/RULES.md` §A. Blaze = money GATE |
| File storage for receipts/avatars | Cloud Storage | Not on Spark | — | ❌ Avoid by design (text-only receipts, initial avatars) |
| Scheduled/server push | Cloud Functions + FCM | Blaze required | — | ⏸ Gate A0 decision only (local notifications need no server) |

Community free-tier indexes are leads only; the Firebase rows above
were checked against official/pricing summaries on 2027-01-01 and must
be re-checked before quoting again.

## Chosen direction (owner, 2027-01-01)

Option 1, website first: implement **all** previously suggested
features phased W1→W4 on the PWA, staying free/personal on Spark, no
launch; Android app afterwards **for better notifications** (Gate A0
collapses Capacitor/TWA/PWA-push with evidence). Full order:
`docs/ROADMAP.md`.

## Rejected, and why

- Bank-sync-first (Monarch/Rocket shape) — needs paid backend/aggregators; breaks free/Spark decision. (2027-01-01)
- Native-first rewrite — duplicates a working PWA; notifications don't justify it yet. (2027-01-01)
- Split-only clone / rebrand away from couples now — abandons the
  budget/compare advantage and the existing name's clarity; reopen
  only at Gate A0. (2027-01-01)
- Monetisation/premium tiers — researched (Splitwise Pro ~$4.99/mo
  [1](https://getfinny.app/blog/splitwise-for-couples); Monarch
  household-included [5](https://amppfy.com/budgeting-saving/honeydue-vs-monarch-money-for-couples/);
  freemium norms [1](https://www.vibemart.app/learn/finance-apps/freemium))
  but **deferred by owner**: stay free for now. Recorded, not re-asked.

## Kill test (pre-written — personal-use adaptation)

After W2 (settle) and W4 ship: if, over the following 4 weeks of real
personal/couple use, (a) shared expenses are still tracked outside
the app (chat/Excel) **or** (b) the app is opened <3 days/week for
logging, then **hold**: stop new features, fix only the one observed
friction, and re-test once. Don't rewrite this test after seeing
results. (If a launch ever happens, replace with retention/downloads
criteria at that GATE.)

## Sources checked

- Splitwise/Honeydue/Monarch comparisons + pricing — checked 2027-01-01:
  [1](https://getfinny.app/blog/splitwise-for-couples),
  [2](https://evenus.app/blog/splitwise-vs-honeydue/),
  [4](https://www.forbes.com/advisor/banking/honeydue-budgeting-app-review/),
  [1](https://fyn.fyi/blog/best-budget-apps-for-couples/),
  [5](https://amppfy.com/budgeting-saving/honeydue-vs-monarch-money-for-couples/)
- Splitwise Simplify Debts behaviour — [1](https://kb.splitwise.com/balances-and-expenses/what-is-simplify-debts) (2027-01-01)
- Indian comparables (groups, UPI settle, QR/code invite) — [2](https://daily-expenses-five.vercel.app/), [3](https://play.google.com/store/apps/details?id=com.anonymous.Splitzy&hl=en_US), [4](https://www.livemint.com/money/personal-finance/bhim-app-family-mode-split-expenses-spend-analytics-upi-circle-bills-utilities-groceries-shopping-11746173319904.html) (2027-01-01)
- Budgeting-app feature norms (goals, subscription tracking) — [1](https://www.forbes.com/advisor/banking/best-budgeting-apps/), [3](https://www.quicken.com/blog/the-best-goal-based-budgeting-apps-for-savings-account-syncing-in-2026/) (2027-01-01)
- Firebase Spark quotas / Blaze boundary — [1](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [4](https://stitchdb.com/blog/firebase-pricing-explained) (2027-01-01)
- AppFlow playbook (ladder, toolbox, checklist §A–D) — pinned
  `6e3e3420d516eb3d93914fa9de4fd82915ade96a`, read 2027-01-01
- This repo's code (file:line evidence in the assessment table) — 2027-01-01

---

## Appendix A — First-reply findings register (complete — added 2027-01-01)

> Owner asked 2027-01-01: "Did you add all of your findings on the
> first reply?" Audit answer: the core plan was in the docs, but the
> specifics below were compressed or missing. This appendix records
> **every** finding/recommendation from the first research reply
> (2027-01-01, zero-code turn) verbatim-in-substance, mapped to where
> it now lives. Nothing here overrides later owner decisions
> (free/personal/Spark — DECISIONS.md); pricing items are research
> retained for a possible future money GATE, not current plans.

### A1. Current-app gaps found on the first full review

1. Only 1 partner (`partnerId`); link by raw User ID paste; register
   forces Partner Name → Solo mode impossible. → Roadmap W1.
2. No paid-by / split-among: Compare says *who spent more*, cannot say
   *"I paid ₹4,000, split 50/50, you owe me ₹2,000"* (Splitwise's core
   job). → W2. Assessment table above; `docs/RULES.md` §B.2–3.
3. No wallets/accounts: payment method is a label; no balance/opening/
   transfer → no net-worth picture. → W3.
4. No goals-as-targets and no debts: "Savings" is only a category; no
   lent/borrowed/EMI tracker, no settle-up. → W2/W3.
5. No import: no statement/UPI CSV import, no receipt scan, no voice/
   WhatsApp quick entry; all hand-typed. → W4.
6. No privacy controls: partner sees everything; benchmark was
   Honeydue per-account visibility (everything / balances only /
   nothing) + hide-one (e.g. a gift). → W2 private flag; wallet
   visibility later (W3/W4).
7. Missing product basics: invite link/QR/code, onboarding, real push,
   roles (owner/member/view-only), activity history, delete-account/
   privacy flows for any Play listing; README sample Firestore rules
   too open (any signed-in read) — security risk for a public product.
   → W1 (invite, rules), W4 (roles/activity), A3 (privacy/release).

### A2. Spaces model (the main recommendation)

Don't build separate Single/Couple/Group apps. One model — **Spaces**:
Solo (1), Couple (2), Family (3–6, assign bills, kids' pocket money,
view-only parents), Group (3+, roommates/trips/friends). Every shared
txn answers: who paid, split among whom, from which wallet, shared or
private. Benchmarks: Monarch "mine/theirs/ours" household labels;
Daily Expenses one-group-per-context (home/flat/trip). Naming was
Path A vs Path B: **A (recommended, adopted for now)** keep
CoupleSpend as couple-hero brand with Solo/Group inside ("Made for
couples, works for everyone"); B rebrand generic to fight Splitwise
head-on — reopen only at Gate A0.

### A3. Feature list P0–P3 (complete checklist → phase)

**P0 — must-have to become a product:** (1) mode chooser at signup,
partner optional → W1. (2) Invite link/QR/6-digit/WhatsApp replacing
raw UID → W1. (3) Multiple spaces + switcher → W1. (4) Paid-by + split
(equal/%/exact/shares/income-proportional, e.g. 60/40 by income;
space default split) → W2 (Splitwise sells default splits as Pro).
(5) Balances + Settle Up + Simplify Debts (fewest payments; US:
Venmo/PayPal; India: UPI deep-link) → W2. (6) Private/hidden txn +
per-space visibility → W2. (7) Wallets (Cash/Bank/UPI/Card/Credit,
opening balance, transfers) → W3. (8) Savings goals (target date,
monthly contribution, joint+personal) → W3. (9) Bills & subscriptions
hub over recurring (due date, who pays, reminders, forgotten-
subscription finder; Rocket Money's model is finding/cancelling
forgotten subscriptions and negotiating bills for a success fee) → W3.
(10) Lent/borrowed/EMI + informal IOUs → W3.

**P1 — India + retention:** (11) CSV bank/UPI import with dedupe;
explicitly **not** Plaid-style bank sync in India early (cost +
Account-Aggregator/compliance); BHIM precedent: UPI split requests,
Family Mode (assign bill tasks to spouse/adult children with
reminders), spend analytics, and UPI Circle delegated payments with
limits/revoke — source in Sources below. (12) Push notifications
(bill due, budget, partner added, settled, weekly summary) → A2
(local-first; server-sent needs Blaze GATE). (13) Monthly Money-Date
summary for couples (home total, who paid % of shared, fair share by
income, settle amount, goals on track) → W4 summary. (14) Comment on
a txn + emoji reaction/tag-partner ("was this yours?") → W4.
(15) Activity log ("who changed this?") → W4. (16) Search-all-spaces
+ bulk edit/categorise → W4 (still Spark-budgeted).

**P2 — premium/AI (charge-money candidates, deferred):** (17) Auto-
categorisation by merchant + smart rules ("Swiggy → Food"). (18)
Subscription hunter: forgotten subs, duplicate charges, price-hike
alerts, yearly-waste total. (19) AI insights: anomaly ("dining +18%
vs last month"), duplicate-charge alert, 90-day cash-flow forecast,
"safe-to-spend" number (income − bills − goals − essentials, cf.
PocketGuard "Leftover"). (20) Custom categories/sub-categories,
custom wallets, advanced reports, year-wise history.

**P3 — later ecosystem:** net-worth graph; investments (manual);
loan-payoff planner (snowball/avalanche); kids' pocket money with
limits; receipt/document vault; home-screen widget; Apple Watch/
wearables (noted, not planned); native store app (→ A-track).
Spark rule restated: **no photo vault in Firestore** (text/summary
only) — vault would need paid storage.

### A4. Competitor + pricing findings (full detail)

- **Splitwise:** split-only ledger (no budgets/goals); groups +
  balances + recurring bills; unequal splits; free tier ≈4 expenses/
  day with ads; Pro ≈ $4.99/mo or $39.99/yr (US listing) adding
  unlimited entries, receipt scan + itemisation, currency conversion,
  charts, search, card import (select countries), default splits;
  Duo/Trip-Pass variants exist. Settle via Splitwise Pay/Venmo/
  PayPal (US) or record-external. [A4 sources below]
- **Honeydue:** couple-native, free (optional $1–$10/mo tip, ads);
  bank linking via aggregator (20k+ institutions, 5 countries);
  per-account privacy (all/balances/nothing) + hide-one-txn; category
  limits + bill reminders; chat + emoji reactions; manual split/
  settle. Joint debit discontinued 2023 — dashboard only.
- **Monarch:** $14.99/mo or $99.99/yr Core (Plus $199.99/yr), 7-day
  trial, **one subscription covers household/partner at no extra
  cost**; separate logins, shared dashboard (labels ≠ privacy);
  net worth, investments, goals, recurring detection, AI forecasting
  (Plus). No settlement maths.
- **Rocket Money / YNAB / Goodbudget / Simplifi (norms):** free tiers
  with limits (1 account, ~10–20 envelopes, ~20 txns/mo, basic
  reports, no export) vs premium $8–15/mo for unlimited accounts,
  auto-categorisation, exports, forecasting; goals/subscription
  tracking are standard premium hooks. Healthy freemium conversion
  cited 2–5% (up to 6–8% niche) in the monetisation source below.
- **Monely (direct comparator for India-style entry):** WhatsApp AI
  assistant ("lunch 15 dollars" by text/voice/receipt photo →
  auto txn), receipt OCR via Gemini Vision, **proportional splitting
  by income** for couples/families, tiers Free/Essential/Pro/Family
  (Family = Pro shared up to 4 licences). No bank auto-sync by design.
- **India-specific:** Splitkaro (UPI-notification auto-import,
  item-wise receipt split incl. GST/service-charge calculators,
  free core + premium for scan/search/analytics/CSV); Daily Expenses
  (QR/6-digit join-by-name, pocket money, view-only parent/accountant
  roles, activity history, WhatsApp remind, Splitwise-import);
  Splitzy (UPI prefilled settle links, ₹-first, Hindi/Tamil/Bengali
  "coming soon" at check). Pattern: UPI settle link + QR invite +
  ₹-first + WhatsApp reminders beat generic US patterns here.
- **Suggested pricing (research only — deferred by owner 2027-01-01,
  stay free):** Free = 1 Solo + 1 Couple space, manual entry, basic
  budget/analytics, settle. Premium Duo/Family ≈ ₹149–199/mo or
  ~₹999/yr (India-test range), **one payer covers partner/family**
  (Monarch pattern): unlimited spaces/members, receipt-scan credits,
  AI categorise/insights, subscription hunter, advanced export,
  custom categories/wallets. **Trip Pass:** one-time ~₹99–199 unlocking
  full Group premium ~30 days for one trip/group (differentiator vs
  monthly subs). AI features carry inference cost → usage caps/credits
  if ever built (RevenueCat norms noted in source).

### A5. Recommended next release slice (from first reply)

"Spaces v1" = mode chooser + invite link/QR + paid-by/split/settle
with UPI link + private txn + basic wallets + basic goals — adopted
as W1+W2 core (wallets/goals split into W3 for phase size; recorded
in ROADMAP). Decisions asked then and their eventual answers:
(1) target customer — answered in part: personal/couple-first,
groups inside (DECISIONS). (2) name — keep for now, reopen at A0.
(3) money — **free for now** (owner, turn 2). (4) entry method —
manual+CSV/voice later (W4), bank sync rejected for now.

### A6. Sources for this appendix (checked 2027-01-01)

Splitwise for couples / Pro pricing & caps:
[1](https://getfinny.app/blog/splitwise-for-couples);
Splitwise vs Honeydue 2026: [2](https://evenus.app/blog/splitwise-vs-honeydue/);
Splitwise guide (groups/settle): [3](https://www.tapsmart.com/tips-and-tricks/splitwise-guide/);
Honeydue review 2026: [4](https://www.forbes.com/advisor/banking/honeydue-budgeting-app-review/);
Honeydue vs Monarch: [5](https://amppfy.com/budgeting-saving/honeydue-vs-monarch-money-for-couples/);
couples-apps comparison (Monarch household pricing): [1](https://fyn.fyi/blog/best-budget-apps-for-couples/);
budgeting-goals/subscription norms: [1](https://www.forbes.com/advisor/banking/best-budgeting-apps/),
[3](https://www.quicken.com/blog/the-best-goal-based-budgeting-apps-for-savings-account-syncing-in-2026/),
[5](https://www.thepennyhoarder.com/budgeting/best-expense-tracking-app/);
freemium finance pricing norms: [1](https://www.vibemart.app/learn/finance-apps/freemium),
[3](https://www.pitchanapp.com/learn/monetize/in-app-purchases/finance-budgeting);
Monely (WhatsApp AI, OCR, proportional split): [4](https://monely.app/blog/en/5-best-personal-finance-apps-in-2026/);
India: [1](https://www.splitkaro.com/),
[2](https://daily-expenses-five.vercel.app/),
[3](https://play.google.com/store/apps/details?id=com.anonymous.Splitzy&hl=en_US),
[4](https://www.livemint.com/money/personal-finance/bhim-app-family-mode-split-expenses-spend-analytics-upi-circle-bills-utilities-groceries-shopping-11746173319904.html);
Simplify Debts: [1](https://kb.splitwise.com/balances-and-expenses/what-is-simplify-debts).
