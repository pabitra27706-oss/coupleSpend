// ─────────────────────────────────────────
//  Money Hub (W3) — Wallets · Goals · Bills · Lent/Borrowed/EMI
//  CoupleSpend — rendered at the bottom of the Budget page.
//  All data is space-scoped Firestore docs (one-shot loads, no
//  extra listeners). Wallet balances are computed from real
//  transactions (opening + income − expense ± transfers), never
//  stored as a typed number, so they always reconcile.
// ─────────────────────────────────────────

const MoneyHub = (() => {

  let wallets = [];
  let goals = [];
  let debts = [];
  let walletTxns = {};   // walletId -> txn[]
  let goalTxns = {};     // goalId -> txn[]
  let loading = false;

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function syn() { return store.getCurrencySymbol(); }
  function nameOf(uid) { return window.SpacesUI ? SpacesUI.memberName(uid) : 'Member'; }
  function spaceId() { return store.state.activeSpaceId || null; }
  function todayStr() { return typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().substring(0, 10); }

  // ── Loading ──────────────────────────────
  async function loadAll() {
    const sp = spaceId();
    wallets = []; goals = []; debts = []; walletTxns = {}; goalTxns = {};
    if (!sp) return;
    const load = async (col) => {
      try {
        const snap = await db.collection(col).where('spaceId', '==', sp).get();
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (e) {
        console.warn(`MoneyHub ${col} load skipped:`, e?.code || e?.message);
        return [];
      }
    };
    [wallets, goals, debts] = await Promise.all([load(COLLECTIONS.WALLETS), load(COLLECTIONS.GOALS), load(COLLECTIONS.DEBTS)]);

    // Wallet histories (all-time, capped) — needed for true balances.
    await Promise.all(wallets.map(async w => {
      try {
        const snap = await db.collection(COLLECTIONS.TRANSACTIONS)
          .where('walletId', '==', w.id).orderBy('date', 'desc').limit(500).get();
        walletTxns[w.id] = snap.docs.map(d => d.data());
      } catch (e) { walletTxns[w.id] = []; }
    }));
    await Promise.all(goals.map(async g => {
      try {
        const snap = await db.collection(COLLECTIONS.TRANSACTIONS)
          .where('goalId', '==', g.id).orderBy('date', 'desc').limit(500).get();
        goalTxns[g.id] = snap.docs.map(d => d.data());
      } catch (e) { goalTxns[g.id] = []; }
    }));
  }

  function walletBalance(w) {
    let bal = Number(w.openingBalance) || 0;
    (walletTxns[w.id] || []).forEach(t => {
      if (t.type === 'income') bal += Number(t.amount) || 0;
      else if (t.type === 'expense') bal -= Number(t.amount) || 0;
    });
    return bal;
  }
  function goalContributed(g) {
    return (goalTxns[g.id] || []).filter(t => t.type === 'expense')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  }

  // ── Populate txn-modal wallet select ─────
  function populateWalletSelect() {
    const sel = document.getElementById('tx-wallet');
    if (!sel) return;
    const cur = sel.value;
    sel.innerHTML = `<option value="">No wallet (just a payment label)</option>` +
      wallets.map(w => `<option value="${w.id}">${esc(w.name)} · ${esc(w.type || '')}</option>`).join('');
    if (cur) sel.value = cur;
  }

  // ── Render (Budget page mount) ───────────
  async function render() {
    const mount = document.getElementById('money-mount');
    if (!mount || loading) return;
    loading = true;
    try {
      await loadAll();
      const s = syn();
      const recurring = [...(store.state.recurring || [])]
        .sort((a, b) => String(a.nextDate || '').localeCompare(String(b.nextDate || '')));
      const today = todayStr();

      mount.innerHTML = `
      <!-- Wallets -->
      <div class="card">
        <div class="section-header mb-4">
          <span class="section-title">Wallets</span>
          <button class="btn btn-sm btn-secondary" onclick="MoneyHub.openWalletForm()">+ Add wallet</button>
        </div>
        ${wallets.length ? `<div class="money-grid">${wallets.map(w => `
          <div class="money-mini-card">
            <div class="money-mini-name">${esc(w.name)}</div>
            <div class="money-mini-sub">${esc(w.type || 'wallet')}${w.isShared ? ' · shared' : ' · mine'}</div>
            <div class="money-mini-amt">${s}${walletBalance(w).toFixed(2)}</div>
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              <button class="btn btn-sm btn-ghost" onclick="MoneyHub.openTransfer('${w.id}')">Transfer</button>
              <button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="MoneyHub.deleteWallet('${w.id}')">Delete</button>
            </div>
          </div>`).join('')}</div>`
        : `<p class="text-sm text-muted">No wallets yet. Add Cash / Bank / UPI / Card to see real balances per account.</p>`}
      </div>

      <!-- Goals -->
      <div class="card">
        <div class="section-header mb-4">
          <span class="section-title">Savings Goals</span>
          <button class="btn btn-sm btn-secondary" onclick="MoneyHub.openGoalForm()">+ Add goal</button>
        </div>
        ${goals.length ? goals.map(g => {
          const doneAmt = goalContributed(g);
          const pct = g.targetAmount > 0 ? Math.min(100, doneAmt / g.targetAmount * 100) : 0;
          return `
          <div class="money-row-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong>${esc(g.title)}</strong>
              <span class="text-sm text-muted">${s}${doneAmt.toFixed(2)} / ${s}${Number(g.targetAmount || 0).toFixed(2)} · ${pct.toFixed(0)}%</span>
            </div>
            <div class="progress-bar" style="height:8px;margin:8px 0">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
            <div class="text-sm text-muted">
              Target ${esc(g.targetDate || '—')}${g.monthlyContribution ? ` · plan ${s}${Number(g.monthlyContribution).toFixed(2)}/month` : ''}
              ${g.shared ? ' · joint goal' : ''}
            </div>
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              <button class="btn btn-sm btn-primary" onclick="MoneyHub.openContribution('${g.id}')">Add contribution</button>
              <button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="MoneyHub.deleteGoal('${g.id}')">Delete</button>
            </div>
          </div>`;
        }).join('') : `<p class="text-sm text-muted">No goals yet. A goal has a target + date — different from a monthly budget limit above.</p>`}
      </div>

      <!-- Bills (recurring hub) -->
      <div class="card">
        <div class="section-header mb-4">
          <span class="section-title">Bills &amp; Subscriptions</span>
          <button class="btn btn-sm btn-secondary" onclick="RecurringManager.showAddForm()">+ Add bill</button>
        </div>
        ${recurring.length ? recurring.map(r => {
          const overdue = r.isActive && r.nextDate && r.nextDate <= today;
          return `
          <div class="money-row-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong>${esc(r.description || r.category || 'Bill')}</strong>
              <span>${s}${Number(r.amount || 0).toFixed(2)}</span>
            </div>
            <div class="text-sm text-muted">
              ${esc(r.frequency || '')} · next ${esc(r.nextDate || '—')}
              ${r.paidByUid ? ` · pays: ${esc(nameOf(r.paidByUid))}` : ''}
              ${!r.isActive ? ' · <span style="color:var(--warning)">paused</span>' : ''}
            </div>
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              ${overdue ? `<button class="btn btn-sm btn-primary" onclick="MoneyHub.payBillNow('${r.id}')">Pay now</button>` : ''}
              <button class="btn btn-sm btn-ghost" onclick="RecurringManager.toggle('${r.id}', ${!r.isActive})">${r.isActive ? 'Pause' : 'Resume'}</button>
              <button class="btn btn-sm btn-ghost" onclick="RecurringManager.showRecurringList()">Manage</button>
            </div>
          </div>`;
        }).join('') : `<p class="text-sm text-muted">No bills yet. Add rent, subscriptions or EMIs — they will appear here by due date and auto-add when due (on app open).</p>`}
      </div>

      <!-- Lent / Borrowed / EMI -->
      <div class="card">
        <div class="section-header mb-4">
          <span class="section-title">Lent · Borrowed · EMI</span>
          <button class="btn btn-sm btn-secondary" onclick="MoneyHub.openDebtForm()">+ Add</button>
        </div>
        ${debts.length ? debts.map(d => {
          const pct = d.amount > 0 ? Math.min(100, (d.repaidAmount || 0) / d.amount * 100) : 0;
          const left = Number(d.amount || 0) - (Number(d.repaidAmount) || 0);
          const label = d.direction === 'lent' ? `You lent ${d.personName || 'someone'}`
            : d.direction === 'borrowed' ? `${d.personName || 'Someone'} lent you`
            : `EMI · ${d.personName || ''}`;
          return `
          <div class="money-row-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong>${esc(label)}</strong>
              <span class="text-sm" style="color:${left > 0 ? 'var(--warning)' : 'var(--success)'}">
                ${left > 0 ? `${s}${left.toFixed(2)} left` : 'Cleared ✓'}
              </span>
            </div>
            <div class="progress-bar" style="height:8px;margin:8px 0">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
            <div class="text-sm text-muted">
              ${s}${Number(d.repaidAmount || 0).toFixed(2)} repaid of ${s}${Number(d.amount || 0).toFixed(2)}
              ${d.dueDate ? ` · due ${esc(d.dueDate)}` : ''}
              ${d.emiMonthly ? ` · EMI ${s}${Number(d.emiMonthly).toFixed(2)}${d.emiCount ? ' × ' + esc(String(d.emiCount)) : ''}` : ''}
              ${d.note ? ` · ${esc(d.note)}` : ''}
            </div>
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              ${left > 0 ? `<button class="btn btn-sm btn-primary" onclick="MoneyHub.openRepay('${d.id}')">Record repayment</button>` : ''}
              <button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="MoneyHub.deleteDebt('${d.id}')">Delete</button>
            </div>
          </div>`;
        }).join('') : `<p class="text-sm text-muted">Nothing lent or borrowed outside splits. Add a loan/EMI here with its due date.</p>`}
      </div>`;
      populateWalletSelect();
    } finally {
      loading = false;
    }
  }

  // ── Wallets ──────────────────────────────
  function openWalletForm() {
    const body = `
      <div class="input-group"><label class="input-label">Wallet name</label>
        <input class="input" id="wallet-name" placeholder="e.g. HDFC Bank, Cash, GPay" maxlength="40" /></div>
      <div class="input-group"><label class="input-label">Type</label>
        <select class="input" id="wallet-type">
          <option value="bank">Bank account</option><option value="upi">UPI</option>
          <option value="cash">Cash</option><option value="card">Debit / Credit card</option><option value="other">Other</option>
        </select></div>
      <div class="input-group"><label class="input-label">Opening balance (${esc(syn())})</label>
        <input type="number" class="input" id="wallet-opening" placeholder="0.00" step="0.01" inputmode="decimal" /></div>
      <div class="settings-toggle-row"><div class="settings-row-info">
        <div class="settings-row-label">Shared wallet</div>
        <div class="settings-row-desc">Other space members can see its balance</div></div>
        <label class="toggle"><input type="checkbox" id="wallet-shared" />
        <div class="toggle-track"><div class="toggle-thumb"></div></div></label></div>
      <button class="btn btn-primary btn-full" onclick="MoneyHub.saveWallet()">Add wallet</button>`;
    Modal.create({ id: 'modal-wallet', title: 'Add wallet', body, position: 'bottom' });
    Modal.open('modal-wallet');
  }

  async function saveWallet() {
    const name = document.getElementById('wallet-name')?.value.trim();
    const opening = parseFloat(document.getElementById('wallet-opening')?.value) || 0;
    if (!name) { Toast.error('Name needed', 'Give the wallet a name'); return; }
    try {
      await db.collection(COLLECTIONS.WALLETS).add({
        spaceId: spaceId(), ownerId: store.state.user?.uid, name,
        type: document.getElementById('wallet-type')?.value || 'other',
        openingBalance: opening, isShared: !!document.getElementById('wallet-shared')?.checked,
        currency: store.state.profile?.currency || 'USD',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      Modal.close('modal-wallet');
      Toast.success('Wallet added', name);
      if (window.SpacesUI) SpacesUI.logActivity('added a wallet', { categoryLabel: name });
      await render();
    } catch (e) { Toast.error('Could not add', 'Check Firestore rules for wallets'); }
  }

  async function deleteWallet(id) {
    const ok = await Modal.confirm({ title: 'Delete wallet', message: 'Delete this wallet? Its transactions stay, they just lose the wallet link.', okText: 'Delete', okClass: 'btn-danger' });
    if (!ok) return;
    try { await db.collection(COLLECTIONS.WALLETS).doc(id).delete(); await render(); }
    catch (e) { Toast.error('Could not delete', 'Check Firestore rules'); }
  }

  function openTransfer(fromId) {
    const body = `
      <div class="input-group"><label class="input-label">From</label>
        <select class="input" id="transfer-from">
          ${wallets.map(w => `<option value="${w.id}" ${w.id === fromId ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
        </select></div>
      <div class="input-group"><label class="input-label">To</label>
        <select class="input" id="transfer-to">
          ${wallets.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('')}
        </select></div>
      <div class="input-group"><label class="input-label">Amount (${esc(syn())})</label>
        <input type="number" class="input" id="transfer-amount" step="0.01" min="0" inputmode="decimal" placeholder="0.00" /></div>
      <button class="btn btn-primary btn-full" onclick="MoneyHub.saveTransfer()">Transfer</button>
      <p class="text-sm text-muted" style="margin-top:8px">Transfers move money between your wallets. They are excluded from income/expense totals.</p>`;
    Modal.create({ id: 'modal-transfer', title: 'Transfer between wallets', body, position: 'bottom' });
    Modal.open('modal-transfer');
  }

  async function saveTransfer() {
    const fromId = document.getElementById('transfer-from')?.value;
    const toId = document.getElementById('transfer-to')?.value;
    const amount = parseFloat(document.getElementById('transfer-amount')?.value);
    if (!fromId || !toId || fromId === toId) { Toast.error('Check wallets', 'From and To must be different'); return; }
    if (!amount || amount <= 0) { Toast.error('Invalid amount', 'Enter an amount greater than 0'); return; }
    try {
      const uid = store.state.user?.uid;
      const date = todayStr(), month = date.substring(0, 7);
      const tid = 'tr_' + Date.now().toString(36);
      const base = {
        userId: uid, amount, category: 'other', date, month, paymentMethod: 'transfer',
        description: 'Wallet transfer', tags: [], spaceId: spaceId(), paidBy: uid,
        splitMode: 'personal', splits: { [uid]: amount }, splitAmong: [uid],
        isPrivate: false, isTransfer: true, transferId: tid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      const batch = db.batch();
      batch.set(db.collection(COLLECTIONS.TRANSACTIONS).doc(), { ...base, type: 'expense', walletId: fromId });
      batch.set(db.collection(COLLECTIONS.TRANSACTIONS).doc(), { ...base, type: 'income', walletId: toId, category: 'income' });
      await batch.commit();
      Modal.close('modal-transfer');
      Toast.success('Transferred', `${syn()}${amount.toFixed(2)} moved`);
      await render();
    } catch (e) { Toast.error('Transfer failed', 'Check Firestore rules'); }
  }

  // ── Goals ────────────────────────────────
  function openGoalForm() {
    const body = `
      <div class="input-group"><label class="input-label">Goal name</label>
        <input class="input" id="goal-title" placeholder="e.g. Goa trip, Emergency fund, Phone" maxlength="60" /></div>
      <div class="input-group"><label class="input-label">Target amount (${esc(syn())})</label>
        <input type="number" class="input" id="goal-target" step="0.01" min="0" inputmode="decimal" placeholder="0.00" /></div>
      <div class="form-row-2">
        <div class="input-group"><label class="input-label">Target date</label>
          <input type="date" class="input" id="goal-date" /></div>
        <div class="input-group"><label class="input-label">Plan / month (${esc(syn())})</label>
          <input type="number" class="input" id="goal-monthly" step="0.01" min="0" inputmode="decimal" placeholder="0.00" /></div>
      </div>
      <div class="settings-toggle-row"><div class="settings-row-info">
        <div class="settings-row-label">Joint goal</div>
        <div class="settings-row-desc">Both members contribute to the same target</div></div>
        <label class="toggle"><input type="checkbox" id="goal-shared" />
        <div class="toggle-track"><div class="toggle-thumb"></div></div></label></div>
      <button class="btn btn-primary btn-full" onclick="MoneyHub.saveGoal()">Add goal</button>`;
    Modal.create({ id: 'modal-goal', title: 'Add savings goal', body, position: 'bottom' });
    Modal.open('modal-goal');
  }

  async function saveGoal() {
    const title = document.getElementById('goal-title')?.value.trim();
    const target = parseFloat(document.getElementById('goal-target')?.value);
    if (!title) { Toast.error('Name needed', 'Give the goal a name'); return; }
    if (!target || target <= 0) { Toast.error('Invalid target', 'Enter a target above 0'); return; }
    try {
      await db.collection(COLLECTIONS.GOALS).add({
        spaceId: spaceId(), ownerId: store.state.user?.uid, title,
        targetAmount: target, targetDate: document.getElementById('goal-date')?.value || '',
        monthlyContribution: parseFloat(document.getElementById('goal-monthly')?.value) || 0,
        shared: !!document.getElementById('goal-shared')?.checked,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      Modal.close('modal-goal');
      Toast.success('Goal added', title);
      if (window.SpacesUI) SpacesUI.logActivity('added a savings goal', { categoryLabel: title });
      await render();
    } catch (e) { Toast.error('Could not add goal', 'Check Firestore rules for goals'); }
  }

  function openContribution(goalId) {
    const g = goals.find(x => x.id === goalId);
    if (!g) return;
    const body = `
      <p class="text-sm text-muted" style="margin-bottom:10px">Adding a contribution saves a real "Savings" expense linked to <strong>${esc(g.title)}</strong>, so progress is always reproducible.</p>
      <div class="input-group"><label class="input-label">Amount (${esc(syn())})</label>
        <input type="number" class="input" id="goal-amount" step="0.01" min="0" inputmode="decimal" placeholder="0.00" /></div>
      <div class="input-group"><label class="input-label">From wallet (optional)</label>
        <select class="input" id="goal-wallet">
          <option value="">No wallet</option>
          ${wallets.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('')}
        </select></div>
      <button class="btn btn-primary btn-full" onclick="MoneyHub.saveContribution('${g.id}')">Add contribution</button>`;
    Modal.create({ id: 'modal-goal-contrib', title: 'Add contribution', body, position: 'bottom' });
    Modal.open('modal-goal-contrib');
  }

  async function saveContribution(goalId) {
    const amount = parseFloat(document.getElementById('goal-amount')?.value);
    const g = goals.find(x => x.id === goalId);
    if (!amount || amount <= 0) { Toast.error('Invalid amount', 'Enter an amount greater than 0'); return; }
    try {
      const uid = store.state.user?.uid;
      const date = todayStr();
      await db.collection(COLLECTIONS.TRANSACTIONS).add({
        userId: uid, amount, category: 'savings', type: 'expense', date,
        month: date.substring(0, 7), paymentMethod: 'transfer',
        description: `Goal: ${g?.title || 'Savings'}`, tags: ['goal'],
        spaceId: spaceId(), paidBy: uid, splitMode: 'personal', splits: { [uid]: amount },
        splitAmong: [uid], isPrivate: false, goalId,
        walletId: document.getElementById('goal-wallet')?.value || null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      Modal.close('modal-goal-contrib');
      Toast.success('Contribution added', `${syn()}${amount.toFixed(2)} → ${g?.title || 'goal'}`);
      await render();
    } catch (e) { Toast.error('Could not add', 'Check Firestore rules'); }
  }

  async function deleteGoal(id) {
    const ok = await Modal.confirm({ title: 'Delete goal', message: 'Delete this goal? Past contributions stay in Transactions.', okText: 'Delete', okClass: 'btn-danger' });
    if (!ok) return;
    try { await db.collection(COLLECTIONS.GOALS).doc(id).delete(); await render(); }
    catch (e) { Toast.error('Could not delete', 'Check Firestore rules'); }
  }

  // ── Bills ────────────────────────────────
  async function payBillNow(recurringId) {
    const rec = (store.state.recurring || []).find(r => r.id === recurringId);
    if (!rec || !window.RecurringManager?.addNow) { Toast.error('Not available', 'Recurring module not loaded'); return; }
    try {
      await RecurringManager.addNow(rec, todayStr(), store.state.user?.uid);
      Toast.success('Bill paid', `${rec.description || rec.category} recorded for today`);
      await store.loadRecurring(store.state.user?.uid);
      await render();
    } catch (e) { Toast.error('Could not record payment', 'Check Firestore rules'); }
  }

  // ── Lent / Borrowed / EMI ────────────────
  function openDebtForm() {
    const body = `
      <div class="input-group"><label class="input-label">Type</label>
        <select class="input" id="debt-direction">
          <option value="lent">I lent money</option>
          <option value="borrowed">I borrowed money</option>
          <option value="emi">EMI / installment loan</option>
        </select></div>
      <div class="input-group"><label class="input-label">Person / loan name</label>
        <input class="input" id="debt-person" placeholder="e.g. Rahul, HDFC loan" maxlength="60" /></div>
      <div class="input-group"><label class="input-label">Space member (optional)</label>
        <select class="input" id="debt-member">
          <option value="">Outside the app / other</option>
          ${(store.state.spaceMembers || []).map(m => `<option value="${m.id}">${esc(m.name || 'Member')}</option>`).join('')}
        </select></div>
      <div class="form-row-2">
        <div class="input-group"><label class="input-label">Total amount (${esc(syn())})</label>
          <input type="number" class="input" id="debt-amount" step="0.01" min="0" inputmode="decimal" placeholder="0.00" /></div>
        <div class="input-group"><label class="input-label">Due date</label>
          <input type="date" class="input" id="debt-due" /></div>
      </div>
      <div class="form-row-2">
        <div class="input-group"><label class="input-label">EMI / month (optional)</label>
          <input type="number" class="input" id="debt-emi" step="0.01" min="0" inputmode="decimal" placeholder="0.00" /></div>
        <div class="input-group"><label class="input-label">No. of EMIs (optional)</label>
          <input type="number" class="input" id="debt-emi-count" min="0" inputmode="numeric" placeholder="12" /></div>
      </div>
      <div class="input-group"><label class="input-label">Note (optional)</label>
        <input type="text" class="input" id="debt-note" maxlength="80" /></div>
      <button class="btn btn-primary btn-full" onclick="MoneyHub.saveDebt()">Add</button>`;
    Modal.create({ id: 'modal-debt', title: 'Add lent / borrowed / EMI', body, position: 'bottom' });
    Modal.open('modal-debt');
  }

  async function saveDebt() {
    const person = document.getElementById('debt-person')?.value.trim();
    const amount = parseFloat(document.getElementById('debt-amount')?.value);
    if (!person) { Toast.error('Name needed', 'Who is this with?'); return; }
    if (!amount || amount <= 0) { Toast.error('Invalid amount', 'Enter an amount greater than 0'); return; }
    try {
      await db.collection(COLLECTIONS.DEBTS).add({
        spaceId: spaceId(), ownerId: store.state.user?.uid,
        direction: document.getElementById('debt-direction')?.value || 'lent',
        personName: person,
        memberId: document.getElementById('debt-member')?.value || null,
        amount, repaidAmount: 0,
        dueDate: document.getElementById('debt-due')?.value || '',
        emiMonthly: parseFloat(document.getElementById('debt-emi')?.value) || 0,
        emiCount: parseInt(document.getElementById('debt-emi-count')?.value) || 0,
        note: document.getElementById('debt-note')?.value.trim() || '',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      Modal.close('modal-debt');
      Toast.success('Added', person);
      await render();
    } catch (e) { Toast.error('Could not add', 'Check Firestore rules for debts'); }
  }

  function openRepay(debtId) {
    const d = debts.find(x => x.id === debtId);
    if (!d) return;
    const left = Number(d.amount || 0) - (Number(d.repaidAmount) || 0);
    const body = `
      <p class="text-sm text-muted" style="margin-bottom:10px">${esc(d.personName || '')} — ${esc(syn())}${left.toFixed(2)} remaining</p>
      <div class="input-group"><label class="input-label">Repayment amount (${esc(syn())})</label>
        <input type="number" class="input" id="debt-repay-amount" step="0.01" min="0" inputmode="decimal" placeholder="0.00" /></div>
      <button class="btn btn-primary btn-full" onclick="MoneyHub.saveRepay('${d.id}')">Record repayment</button>`;
    Modal.create({ id: 'modal-debt-repay', title: 'Record repayment', body, position: 'bottom' });
    Modal.open('modal-debt-repay');
  }

  async function saveRepay(debtId) {
    const amt = parseFloat(document.getElementById('debt-repay-amount')?.value);
    const d = debts.find(x => x.id === debtId);
    if (!d || !amt || amt <= 0) { Toast.error('Invalid amount', 'Enter an amount greater than 0'); return; }
    try {
      await db.collection(COLLECTIONS.DEBTS).doc(debtId).update({
        repaidAmount: (Number(d.repaidAmount) || 0) + amt,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      Modal.close('modal-debt-repay');
      Toast.success('Repayment recorded', `${syn()}${amt.toFixed(2)}`);
      await render();
    } catch (e) { Toast.error('Could not save', 'Check Firestore rules'); }
  }

  async function deleteDebt(id) {
    const ok = await Modal.confirm({ title: 'Delete record', message: 'Delete this lent/borrowed/EMI record?', okText: 'Delete', okClass: 'btn-danger' });
    if (!ok) return;
    try { await db.collection(COLLECTIONS.DEBTS).doc(id).delete(); await render(); }
    catch (e) { Toast.error('Could not delete', 'Check Firestore rules'); }
  }

  return {
    render, populateWalletSelect,
    openWalletForm, saveWallet, deleteWallet, openTransfer, saveTransfer,
    openGoalForm, saveGoal, openContribution, saveContribution, deleteGoal,
    payBillNow,
    openDebtForm, saveDebt, openRepay, saveRepay, deleteDebt
  };
})();

window.MoneyHub = MoneyHub;
