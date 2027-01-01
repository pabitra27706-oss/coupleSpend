<!-- SPDX-License-Identifier: MIT -->

# Website — CoupleSpend

> **Every page described fully before it is built** (AppFlow
> `templates/docs-system/WEBSITE.md` shape). Facts from this repo,
> checked 2027-01-01 — never invented. CoupleSpend has two different
> things AppFlow calls apart, kept separate here honestly:
> **(1) the product site itself** (the PWA people log into — the
> "website first" track), and **(2) a future dedicated marketing/
> answers site** (AppFlow's two-face pattern — later, gated, only if
> launch ever becomes real).

## 1. Product site today (the website track — W-phases)

Deployed from repo root on GitHub Pages; URL in `README.md`
(Live Demo). Installable PWA (manifest + `sw.js`, AppFlow ladder
Step 0). Pages in build/visit order:

| Page | File | Purpose | Key content & elements | Notes |
|---|---|---|---|---|
| Login / Register | `index.html` | Auth entry (email+password, Google, forgot-password, strength meter) | Tab switcher login/register; register asks name, **Partner Name (required today)**, currency, password+confirm | W1 changes register: mode chooser, partner optional |
| App shell | `app.html` | The product after login (SPA sections toggled by `js/core/router.js`) | Header (title, bell), bottom nav, centre "+" sheet | Never down during phases; preview URL is its proof |
| Dashboard | `page-dashboard` | Month at a glance | Hero total expenses + income + net; partner strip; category spend card; loading skeleton | W1: space switcher in header |
| Transactions | `page-transactions` | Every record, findable | Search, chips (all/income/expense/categories), owner filter (me/partner/all), month nav | W2: paid-by/split badges; private marker for owner only |
| Add/Edit sheet | `modal-add-transaction` | Create/edit a record | Type toggle, amount (+currency symbol), description, 13-category grid, date, payment method, tags | W2 adds Paid-by/Split/Private; W3 wallet; W4 voice/receipt shortcuts |
| Compare | `page-compare` | Couple fairness view | Side-by-side monthly, who-spent-more, split bar, category doughnuts (you/partner colours) | W1+: per-space members; W2: link to Balances (never imply debt from spend alone) |
| Analytics | `page-analytics` | Trends | 6-month trend, category bars, payment-method, day-of-week, period 1m/3m/6m/1y | Unchanged shape; gains space scope W1 |
| Budget | `page-budget` | Limits + alerts | Per-category month budgets, progress, donut overview, tips; alerts at 50/70/80/90/100% | Goals (W3) are a **separate** hub, not this page renamed |
| Notifications | `page-notifications` | In-app inbox | Budget alerts, partner activity, recurring notices; mark-read/clear | Android A2 adds delivery, same list |
| Settings | `page-settings` | Profile + preferences + data | Profile card, Partner link/unlink (raw UID today) → **Invite/members (W1)**, themes (5), accents (7), you/partner colours, font size, currency (16), notification toggles, Export, Backup & Restore, danger zone | W1/W3/A2 add entries here; toggles are the notification contract |
| Shared report | `report.html` | Public-ish share view (7-day link) | Snapshot report from `reports` collection | Expiry checked on read; no file storage |
| Balances/Settle · Wallets · Goals · Bills · Lent | new W2/W3 | *(planned — see ROADMAP)* | Who→whom cards, UPI settle button; wallet balances; goal rings; due bills; lent rows | Specs frozen at their phase records before building |
| Import/Voice/Receipt confirm | new W4 | *(planned)* | CSV preview+duplicates; voice listening state w/ manual fallback; OCR text confirm (no photo shown/stored) | Preview-before-write is the page's whole point |

**What the product site never does:** store photos/files server-side,
ask for bank/UPI credentials, show another space's/private data to a
non-owner, or require a partner for a Solo user (from W1).

## 2. Dedicated marketing + AI site (future — only if launch is gated on)

AppFlow pattern: one repo, a `website/` folder, two faces sharing
brand/facts. **Not built in W-phases.** Spec now, build later:

| Page | Face | Purpose | Key content | SEO / AI notes |
|---|---|---|---|---|
| `website/index.html` | Human | Honest landing: what CoupleSpend is, Solo/Couple/Family/Group, screenshots of the **real shipped** app, privacy stance (Spark, no ads-forced caps if still free…), FAQ teaser | Hero + feature sections mirroring ROADMAP reality only; CTA to the live PWA | meta/OG, canonical, llms.txt link |
| `website/answers.html` | AI | Every question answered in one crawlable page | Q&A grouped: cost, accounts, offline, privacy/delete, UPI/settle, Android notifications, limitations (no bank sync etc.) + FAQPage JSON-LD | FAQPage + Organization JSON-LD, llms.txt |
| `website/llms.txt` | AI | Machine summary, same facts | One-paragraph + link list | — |
| `website/privacy.html` | Human | Truthful privacy policy for the shipped build | Real data flows (Firebase Auth/Firestore, what's stored, deletion path) | Linked from app Settings footer (today's Terms/Privacy links in `index.html` are `#` placeholders — fix at that phase, not before) |
| `robots.txt` / `sitemap.xml` | Both | Crawl hygiene | List every page above; don't block AI crawlers | — |

Rules for §2 when built: no invented ratings/downloads/launch dates;
no competitor screenshots (private Drive/ignored folder only, per
`rule.md`); screenshots from the real current build (W4 state);
the marketing URL never becomes a second tracker — repo + live app
win on any conflict. Publishing `website/` (Pages folder change or
workflow) is a deploy GATE.

## 3. Today vs tomorrow — honesty list

- Today: **no** dedicated landing/answers/privacy pages exist;
  `index.html` Terms/Privacy footer links are placeholders (`#`).
  That's acceptable for personal/no-launch use and is recorded here
  so nobody claims otherwise. Launch prep (A3) closes it.
- Tomorrow (W1–W4): product pages above grow features; this file
  gains a dated row per shipped page change (phase record is the
  source — update this table in the same commit).
