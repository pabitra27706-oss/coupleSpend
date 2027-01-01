// ─────────────────────────────────────────
//  Quick Add — CSV import · voice · receipt (W4)
//  CoupleSpend
//  Pure parsers (ReceiptParser/VoiceParser/CsvMapper) work in Node
//  tests and the browser. The QuickAdd UI only runs in a browser,
//  reads files ON THE DEVICE, and writes nothing until the user
//  confirms the preview. No photo is ever stored (Spark rule).
// ─────────────────────────────────────────

(function (root) {
  'use strict';

  // ── Shared date helpers (pure) ───────────
  function pad2(n) { return String(n).padStart(2, '0'); }
  function normalizeDate(raw) {
    if (!raw) return null;
    const s = String(raw).trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return `${m[1]}-${pad2(+m[2])}-${pad2(+m[3])}`;
    m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
    if (m) {
      let y = +m[3]; if (y < 100) y += 2000;
      // Assume day-first (India format); swap only if impossible as month.
      let d = +m[1], mo = +m[2];
      if (mo > 12 && d <= 12) { const t = d; d = mo; mo = t; }
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
      return `${y}-${pad2(mo)}-${pad2(d)}`;
    }
    return null;
  }
  function parseAmountLoose(v) {
    if (v === null || v === undefined) return NaN;
    if (typeof v === 'number') return v;
    const s = String(v).replace(/[^0-9.\-]/g, '');
    return s ? parseFloat(s) : NaN;
  }

  // ── ReceiptParser (pure) ─────────────────
  const ReceiptParser = {
    parse(text) {
      const raw = String(text || '');
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const merchant = lines.length ? lines[0].slice(0, 60) : '';

      // Amount: prefer a labelled total, else the largest money-like number.
      let amount = null;
      const moneyRe = /(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+\.\d{2})/;
      const labelRe = /(grand\s*total|total|amount\s*due|balance\s*due|amount\s*payable|to\s*pay)/i;
      let best = 0;
      lines.forEach(line => {
        const m = line.match(moneyRe);
        if (!m) return;
        const val = parseFloat(m[1].replace(/,/g, ''));
        if (labelRe.test(line)) best = val;               // labelled wins (last one)
        else if (paymentish(line) && val > (amount || 0) && !labelRe.test(line)) { /* keep scanning */ }
      });
      if (best > 0) amount = best;
      if (!amount) {
        let max = 0;
        lines.forEach(line => {
          const m = line.match(moneyRe);
          if (m) { const v = parseFloat(m[1].replace(/,/g, '')); if (v > max) max = v; }
        });
        amount = max > 0 ? max : null;
      }

      // Date: first parseable date in text.
      let date = null;
      const dateRes = [/\d{4}-\d{1,2}-\d{1,2}/, /\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}/];
      for (const re of dateRes) {
        const m = raw.match(re);
        if (m) { date = normalizeDate(m[0]); if (date) break; }
      }
      function paymentish(l) { return /(cash|card|upi|paid)/i.test(l); }

      return { merchant, amount, date, text: raw };
    }
  };

  // ── VoiceParser (pure) ───────────────────
  const CATEGORY_KEYWORDS = [
    ['food', ['swiggy', 'zomato', 'food', 'lunch', 'dinner', 'breakfast', 'restaurant', 'cafe', 'coffee', 'groceries', 'grocery', 'blinkit', 'zepto', 'bigbasket']],
    ['transport', ['uber', 'ola', 'cab', 'taxi', 'petrol', 'diesel', 'fuel', 'bus', 'train', 'flight', 'metro']],
    ['housing', ['rent', 'electricity', 'water bill', 'gas bill']],
    ['shopping', ['amazon', 'flipkart', 'myntra', 'shopping', 'mall', 'clothes']],
    ['health', ['pharmacy', 'medicine', 'doctor', 'hospital', 'gym']],
    ['entertainment', ['movie', 'netflix', 'spotify', 'game', 'ticket']],
    ['education', ['book', 'course', 'school', 'tuition', 'fees']],
    ['utilities', ['recharge', 'wifi', 'internet', 'broadband', 'mobile bill', 'phone bill']],
    ['income', ['salary', 'income', 'received', 'credited', 'bonus', 'refund']]
  ];

  const VoiceParser = {
    parse(text, todayDate) {
      const raw = String(text || '').trim();
      const lower = raw.toLowerCase();
      const today = todayDate instanceof Date ? todayDate : new Date();

      // Amount: first number, optional k thousand suffix.
      let amount = null;
      const m = raw.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k|thousand)?/);
      if (m) {
        amount = parseFloat(m[1]);
        if (m[2]) amount *= 1000;
      }

      let category = 'other';
      for (const [cat, words] of CATEGORY_KEYWORDS) {
        if (words.some(w => lower.includes(w))) { category = cat; break; }
      }
      let type = 'expense';
      if (/(salary|received|credited|bonus|refund|paid me|payment received)/.test(lower)) type = 'income';

      // Date: yesterday / today / explicit dd-mm-yyyy-ish
      let date = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
      if (/yesterday|kal\b/.test(lower) && !/tomorrow/.test(lower)) {
        const y = new Date(today); y.setDate(y.getDate() - 1);
        date = `${y.getFullYear()}-${pad2(y.getMonth() + 1)}-${pad2(y.getDate())}`;
      } else {
        const dm = raw.match(/\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}/);
        if (dm) { const nd = normalizeDate(dm[0]); if (nd) date = nd; }
      }

      const description = raw
        .replace(/\d+(?:\.\d+)?\s*(k|thousand|rupees|rs\.?|inr)?/i, '')
        .replace(/\b(yesterday|today)\b/i, '')
        .trim().slice(0, 100);

      return { amount, category, type, date, description: description || raw.slice(0, 100) };
    }
  };

  // ── CsvMapper (pure) ─────────────────────
  const CsvMapper = {
    /**
     * rows: array of plain objects from any CSV/XLSX sheet.
     * Returns [{date, amount, type, description}] skipping junk rows.
     */
    mapRows(rows) {
      const out = [];
      (rows || []).forEach(row => {
        if (!row || typeof row !== 'object') return;
        const keys = Object.keys(row);
        const find = (...names) => {
          for (const n of names) {
            const k = keys.find(kk => kk.toLowerCase().includes(n));
            if (k) return row[k];
          }
          return undefined;
        };
        const dateRaw = find('date', 'day', 'txn date', 'value date');
        const descRaw = find('narration', 'description', 'details', 'particulars', 'merchant', 'shop', 'note', 'remarks');
        const debit = parseAmountLoose(find('debit', 'dr', 'withdrawal'));
        const credit = parseAmountLoose(find('credit', 'cr', 'deposit'));
        let amount = parseAmountLoose(find('amount', 'amt', 'value', 'sum'));
        let type = 'expense';
        if ((!isFinite(amount) || !amount) && isFinite(credit) && credit) { amount = credit; type = 'income'; }
        else if ((!isFinite(amount) || !amount) && isFinite(debit) && debit) { amount = debit; type = 'expense'; }
        else if (isFinite(credit) && credit && (!isFinite(debit) || !debit)) type = 'income';
        const date = normalizeDate(dateRaw);
        if (!date || !isFinite(amount) || !amount) return;
        out.push({
          date,
          amount: Math.abs(amount),
          type,
          description: String(descRaw || 'Imported').trim().slice(0, 100) || 'Imported'
        });
      });
      return out;
    },

    /** Duplicate key vs existing txns: same date + amount + first words of desc. */
    dedupeKey(t) {
      const d = String(t.description || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 3).join(' ');
      return `${t.date}|${Math.round((Number(t.amount) || 0) * 100)}|${d}`;
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ReceiptParser, VoiceParser, CsvMapper, normalizeDate, parseAmountLoose };
  }
  if (typeof window !== 'undefined') {
    root.ReceiptParser = ReceiptParser;
    root.VoiceParser = VoiceParser;
    root.CsvMapper = CsvMapper;
  }

  // ── Browser UI (QuickAdd) ────────────────
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const QuickAdd = (() => {
    let pendingImport = null; // mapped+deduped rows awaiting confirm

    function esc(s) {
      return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    // ── CSV import ─────────────────────────
    function openImport() {
      const syn = store.getCurrencySymbol();
      const body = `
        <div class="input-group">
          <label class="input-label">Bank / UPI statement file (CSV, XLSX)</label>
          <input type="file" id="import-file" class="input" accept=".csv,.xlsx,.xls" />
          <div class="settings-row-desc" style="margin-top:6px">
            The file is read on your phone only. Nothing is saved until
            you check the preview and tap Import. Duplicates (same date +
            amount + description as existing) are skipped.
          </div>
        </div>
        <div id="import-preview"></div>
        <button class="btn btn-primary btn-full" id="import-confirm-btn"
          onclick="QuickAdd.confirmImport()" disabled>
          Import checked rows
        </button>`;
      Modal.create({ id: 'modal-import', title: `Import transactions (${syn})`, body, position: 'bottom' });
      Modal.open('modal-import');
      document.getElementById('import-file')?.addEventListener('change', onImportFile);
    }

    async function onImportFile(ev) {
      const file = ev.target.files?.[0];
      if (!file) return;
      try {
        Toast.info('Reading file', file.name);
        let rows;
        if (file.name.toLowerCase().endsWith('.csv')) {
          const text = await file.text();
          const json = splitCsv(text);
          rows = json;
        } else {
          if (typeof XLSX === 'undefined') throw new Error('Spreadsheet reader not loaded');
          const buf = await file.arrayBuffer();
          const wb = XLSX.read(buf);
          const ws = wb.Sheets[wb.SheetNames[0]];
          rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
        }
        const mapped = CsvMapper.mapRows(rows);
        const existing = new Set([
          ...store.state.transactions, ...store.state.partnerTxns
        ].map(CsvMapper.dedupeKey));
        const seen = new Set();
        pendingImport = mapped.map((r, i) => {
          const key = CsvMapper.dedupeKey(r);
          const dup = existing.has(key) || seen.has(key);
          seen.add(key);
          return { ...r, idx: i, dup };
        });
        renderImportPreview();
      } catch (err) {
        console.error('Import read error:', err);
        Toast.error('Could not read file', 'Try a CSV export from your bank app');
      }
    }

    function splitCsv(text) {
      const lines = String(text).split(/\r?\n/).filter(l => l.trim());
      if (lines.length < 2) return [];
      const splitLine = line => {
        const out = []; let cur = '', q = false;
        for (let i = 0; i < line.length; i++) {
          const c = line[i];
          if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
          else if (c === '"') q = true;
          else if (c === ',') { out.push(cur.trim()); cur = ''; }
          else cur += c;
        }
        out.push(cur.trim());
        return out;
      };
      const head = splitLine(lines[0]);
      return lines.slice(1).map(line => {
        const vals = splitLine(line);
        const o = {};
        head.forEach((h, i) => { o[h] = vals[i] ?? ''; });
        return o;
      });
    }

    function renderImportPreview() {
      const mount = document.getElementById('import-preview');
      const btn = document.getElementById('import-confirm-btn');
      if (!mount) return;
      if (!pendingImport || !pendingImport.length) {
        mount.innerHTML = `<p class="text-sm text-muted" style="margin:12px 0">No recognisable rows found. Check the file has Date / Description / Amount (or Debit/Credit) columns.</p>`;
        if (btn) btn.disabled = true;
        return;
      }
      const syn = store.getCurrencySymbol();
      const show = pendingImport.slice(0, 50);
      mount.innerHTML = `
        <p class="text-sm" style="margin:12px 0">
          ${pendingImport.length} row(s) recognised,
          ${pendingImport.filter(r => !r.dup).length} new ·
          ${pendingImport.filter(r => r.dup).length} duplicate(s) skipped.
          First ${show.length} shown:
        </p>
        <div style="overflow-x:auto;max-height:300px;overflow-y:auto">
        <table class="import-table">
          <thead><tr><th></th><th>Date</th><th>Description</th><th>Amount</th><th>Type</th></tr></thead>
          <tbody>
          ${show.map(r => `
            <tr style="${r.dup ? 'opacity:.45' : ''}">
              <td><input type="checkbox" data-import-idx="${r.idx}" ${r.dup ? '' : 'checked'} ${r.dup ? 'disabled' : ''} /></td>
              <td>${esc(r.date)}</td><td>${esc(r.description)}</td>
              <td>${syn}${Number(r.amount).toFixed(2)}</td><td>${esc(r.type)}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>`;
      if (btn) btn.disabled = !pendingImport.some(r => !r.dup);
    }

    async function confirmImport() {
      const chosen = pendingImport.filter(r => {
        if (r.dup) return false;
        const cb = document.querySelector(`[data-import-idx="${r.idx}"]`);
        return cb ? cb.checked : true;
      });
      if (!chosen.length) { Toast.info('Nothing selected', 'Tick at least one new row'); return; }
      const uid = store.state.user?.uid;
      const spaceId = store.state.activeSpaceId || null;
      try {
        let batch = db.batch();
        let n = 0;
        for (const r of chosen) {
          const ref = db.collection(COLLECTIONS.TRANSACTIONS).doc();
          batch.set(ref, {
            userId: uid, amount: r.amount, category: r.type === 'income' ? 'income' : 'other',
            type: r.type, date: r.date, month: r.date.substring(0, 7),
            paymentMethod: 'transfer', description: r.description, tags: ['imported'],
            spaceId, paidBy: uid, splitMode: 'personal', splits: { [uid]: r.amount },
            splitAmong: [uid], isPrivate: false, walletId: null,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          n++;
          if (n % 400 === 0) { await batch.commit(); batch = db.batch(); }
        }
        await batch.commit();
        Toast.success('Imported', `${n} transaction(s) added`);
        Modal.close('modal-import');
        pendingImport = null;
      } catch (err) {
        console.error('Import write error:', err);
        Toast.error('Import failed', 'Check Firestore rules/connection, then retry');
      }
    }

    // ── Voice ──────────────────────────────
    function startVoice() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        Toast.info('Voice not supported here', 'Use Chrome on Android, or type manually');
        return;
      }
      const rec = new SR();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      Toast.info('Listening…', 'Say e.g. "lunch swiggy 450 yesterday"');
      rec.onresult = ev => {
        const text = ev.results[0][0].transcript;
        applyVoiceText(text);
      };
      rec.onerror = ev => {
        console.warn('Voice error', ev.error);
        Toast.error('Voice failed', 'Microphone was not used — please type manually');
      };
      try { rec.start(); } catch (e) { Toast.error('Voice failed', 'Please type manually'); }
    }

    function applyVoiceText(text) {
      const v = VoiceParser.parse(text, new Date());
      if (typeof openAddTransaction === 'function') openAddTransaction();
      const amtEl = document.getElementById('tx-amount');
      const descEl = document.getElementById('tx-description');
      const dateEl = document.getElementById('tx-date');
      if (amtEl && v.amount) amtEl.value = v.amount;
      if (descEl) descEl.value = v.description;
      if (dateEl && v.date) dateEl.value = v.date;
      if (typeof setTransactionType === 'function') setTransactionType(v.type);
      if (v.category && typeof selectCategory === 'function') {
        try { selectCategory(v.category); } catch (e) { /* unknown cat */ }
      }
      Toast.success('Heard you', `"${String(text).slice(0, 60)}" — check, then Save`);
    }

    // ── Receipt (text only, photo never stored) ──
    function loadTesseract() {
      return new Promise((resolve, reject) => {
        if (window.Tesseract) return resolve(window.Tesseract);
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
        s.onload = () => resolve(window.Tesseract);
        s.onerror = () => reject(new Error('OCR library failed to load'));
        document.head.appendChild(s);
      });
    }

    function pickReceipt() {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        try {
          Toast.info('Reading receipt…', 'First scan downloads the OCR engine (needs internet)');
          const T = await loadTesseract();
          const { data } = await T.recognize(file, 'eng');
          const parsed = ReceiptParser.parse(data.text);
          if (typeof openAddTransaction === 'function') openAddTransaction();
          const amtEl = document.getElementById('tx-amount');
          const descEl = document.getElementById('tx-description');
          const dateEl = document.getElementById('tx-date');
          if (amtEl && parsed.amount) amtEl.value = parsed.amount;
          if (descEl && parsed.merchant) descEl.value = parsed.merchant;
          if (dateEl && parsed.date) dateEl.value = parsed.date;
          Toast.success('Receipt read', 'Check amount/date carefully, then Save. Photo is NOT saved.');
        } catch (err) {
          console.error('OCR error:', err);
          Toast.error('Receipt scan failed', 'Type the amount manually — nothing was saved');
        }
      };
      input.click();
    }

    // Mount point: dashboard quick-actions card (W4)
    function init() {
      const mount = document.getElementById('quickadd-mount');
      if (!mount || mount._qaInit) return;
      mount._qaInit = true;
      mount.innerHTML = `
        <div class="card">
          <div class="section-title" style="margin-bottom:4px">Quick add</div>
          <p class="text-sm text-muted" style="margin-bottom:10px">
            Import a bank/UPI statement, speak an expense, or read a receipt photo.
            Everything stays on this device until you tap Save.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-sm btn-secondary" onclick="QuickAdd.openImport()">Import CSV / Excel</button>
            <button class="btn btn-sm btn-secondary" onclick="QuickAdd.startVoice()">Voice add</button>
            <button class="btn btn-sm btn-secondary" onclick="QuickAdd.pickReceipt()">Receipt photo</button>
          </div>
        </div>`;
    }

    return { openImport, confirmImport, startVoice, pickReceipt, init };
  })();

  root.QuickAdd = QuickAdd;
})(typeof window !== 'undefined' ? window : globalThis);
