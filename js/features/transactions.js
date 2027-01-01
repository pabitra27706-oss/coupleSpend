// ─────────────────────────────────────────
//  Transactions Feature
//  CoupleSpend App
// ─────────────────────────────────────────

const Transactions = (() => {

  // ── State ────────────────────────────────
  let editingId    = null;
  let extraState   = { splitMode: 'equal', splitAmong: [], singleMember: null };
  let currentTags  = [];
  let currentType  = 'expense';

  // ── Initialize modal form ─────────────────
  function initModal() {
    // Build category grid
    buildCategoryGrid(null);

    // Set default date to today
    const dateInput = document.getElementById('tx-date');
    if (dateInput) dateInput.value = getTodayStr();

    // Set currency symbol
    const sym = document.getElementById('amount-currency-symbol');
    if (sym) sym.textContent = store.getCurrencySymbol();

    fillPaidByOptions();
    const amtEl = document.getElementById('tx-amount');
    if (amtEl && !amtEl._splitHooked) { amtEl._splitHooked = true; amtEl.addEventListener('input', updateSplitSummary); }
    const pbEl = document.getElementById('tx-paidby');
    if (pbEl && !pbEl._splitHooked) { pbEl._splitHooked = true; pbEl.addEventListener('change', () => { renderSplitControls(); }); }
    if (window.MoneyHub?.populateWalletSelect) { try { MoneyHub.populateWalletSelect(); } catch(e) {} }
    renderSplitControls();
  }

  // ── Reset form ────────────────────────────
  function resetForm() {
    editingId   = null;
    currentTags = [];
    currentType = 'expense';

    // Reset fields
    const fields = ['tx-amount', 'tx-description'];
    fields.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    // Reset date
    const dateInput = document.getElementById('tx-date');
    if (dateInput) dateInput.value = getTodayStr();

    // Reset payment
    const payment = document.getElementById('tx-payment');
    if (payment) payment.value = 'card';

    // Reset type buttons
    setTransactionType('expense');

    // Reset category
    selectedCategory = null;
    buildCategoryGrid(null);

    // Reset tags
    currentTags = [];
    renderTags();

    // Reset tags input
    const tagsInput = document.getElementById('tx-tags-input');
    if (tagsInput) tagsInput.value = '';

    // Reset edit id on modal
    const modal = document.getElementById('modal-add-inner');
    if (modal) modal.removeAttribute('data-edit-id');

    // W2/W3 resets
    extraState = { splitMode: 'equal', splitAmong: [], singleMember: null };
    const pb = document.getElementById('tx-paidby');
    if (pb) pb.value = store.state.user?.uid || '';
    const wsel = document.getElementById('tx-wallet');
    if (wsel) wsel.value = '';
    const priv = document.getElementById('tx-private');
    if (priv) priv.checked = false;
    renderSplitControls();
  }

  // ── Set transaction type ──────────────────
  function setType(type) {
    currentType = type;

    const expBtn = document.getElementById('type-expense');
    const incBtn = document.getElementById('type-income');

    if (expBtn) expBtn.classList.toggle('active', type === 'expense');
    if (incBtn) incBtn.classList.toggle('active', type === 'income');

    renderSplitControls();
  }

  // ── Populate form for editing ─────────────
  function populateForm(tx) {
    editingId   = tx.id;
    currentTags = tx.tags || [];
    currentType = tx.type || 'expense';

    // Set type
    setType(currentType);

    // Set amount
    const amountEl = document.getElementById('tx-amount');
    if (amountEl) amountEl.value = tx.amount;

    // Set category
    selectedCategory = tx.category;
    buildCategoryGrid(tx.category);

    // Set date
    const dateEl = document.getElementById('tx-date');
    if (dateEl) dateEl.value = tx.date;

    // Set payment
    const payEl = document.getElementById('tx-payment');
    if (payEl) payEl.value = tx.paymentMethod || 'card';

    // Set description
    const descEl = document.getElementById('tx-description');
    if (descEl) descEl.value = tx.description || '';

    // Render tags
    renderTags();

    // W2/W3 fields
    extraState = {
      splitMode: tx.splitMode || 'equal',
      splitAmong: [...(tx.splitAmong || [])],
      singleMember: (tx.splitMode === 'personal' && tx.paidBy && tx.paidBy !== tx.userId) ? tx.paidBy : null
    };
    fillPaidByOptions();
    const pb = document.getElementById('tx-paidby');
    if (pb) pb.value = tx.paidBy || tx.userId || store.state.user?.uid || '';
    const wsel = document.getElementById('tx-wallet');
    if (wsel && tx.walletId) wsel.value = tx.walletId;
    const privc = document.getElementById('tx-private');
    if (privc) privc.checked = !!tx.isPrivate;
    renderSplitControls();
  }

  // ── Handle tag input ──────────────────────
  function handleTagInput(event) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      const input = document.getElementById('tx-tags-input');
      const val   = input?.value.trim().replace(',', '');

      if (val && !currentTags.includes(val) && currentTags.length < 5) {
        currentTags.push(val);
        renderTags();
      }
      if (input) input.value = '';
    }

    // Backspace to remove last tag
    if (event.key === 'Backspace') {
      const input = document.getElementById('tx-tags-input');
      if (input?.value === '' && currentTags.length > 0) {
        currentTags.pop();
        renderTags();
      }
    }
  }

  // ── Render tags ───────────────────────────
  function renderTags() {
    const display = document.getElementById('tags-display');
    if (!display) return;

    display.innerHTML = currentTags.map((tag, i) => `
      <span class="tag-chip">
        ${tag}
        <button
          type="button"
          class="tag-chip-remove"
          onclick="Transactions.removeTag(${i})"
          aria-label="Remove tag"
        >
          <svg viewBox="0 0 24 24" width="10" height="10"
            fill="none" stroke="currentColor"
            stroke-width="2.5" stroke-linecap="round">
            <line x1="18" y1="6" x2="6"  y2="18"/>
            <line x1="6"  y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </span>
    `).join('');
  }

  // ── Remove tag ────────────────────────────
  function removeTag(index) {
    currentTags.splice(index, 1);
    renderTags();
  }

  // ── W2/W3: paid-by, split, wallet, privacy ──
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function allMembers() {
    const ms = store.state.spaceMembers || [];
    if (ms.length) return ms;
    return [{ id: store.state.user?.uid, name: store.state.profile?.name || 'You' }];
  }
  function memberName(id) {
    return (allMembers().find(m => m.id === id)?.name) || (id === store.state.user?.uid ? (store.state.profile?.name || 'You') : 'Member');
  }
  function fillPaidByOptions() {
    const sel = document.getElementById('tx-paidby');
    if (!sel) return;
    const cur = sel.value || store.state.user?.uid || '';
    sel.innerHTML = allMembers().map(m =>
      `<option value="${m.id}">${esc(m.id === store.state.user?.uid ? ((m.name || 'You') + ' (you)') : (m.name || 'Member'))}</option>`
    ).join('');
    if (cur) sel.value = cur;
    if (!sel.value) sel.value = store.state.user?.uid || (allMembers()[0]?.id || '');
  }

  function renderSplitControls() {
    const host = document.getElementById('tx-split-host');
    if (!host) return;
    fillPaidByOptions();
    const members = allMembers();
    if (!extraState.splitAmong || !extraState.splitAmong.length) {
      extraState.splitAmong = members.map(m => m.id);
    }
    const paidBy = document.getElementById('tx-paidby')?.value || store.state.user?.uid;
    const isMulti = members.length > 1 && currentType === 'expense';
    if (!isMulti) {
      host.innerHTML = `
        <div class="text-sm text-muted" style="padding:4px 0">
          ${members.length < 2 ? 'Solo space — this amount is yours.' : 'Income stays with the person who received it.'}
        </div>
        ${members.length > 1 ? `
        <select class="input" id="tx-single-member" style="margin-top:4px">
          <option value="">For ${esc(memberName(paidBy))}</option>
          ${members.filter(m => m.id !== paidBy).map(m => `<option value="${m.id}" ${extraState.singleMember === m.id ? 'selected' : ''}>For someone else: ${esc(memberName(m.id))}</option>`).join('')}
        </select>` : ''}`;
      const sel = document.getElementById('tx-single-member');
      if (sel) sel.addEventListener('change', e => { extraState.singleMember = e.target.value || null; });
      return;
    }
    const mode = extraState.splitMode || 'equal';
    const chips = members.map(m => {
      const on = extraState.splitAmong.includes(m.id);
      return `<label class="balance-chip"><input type="checkbox" class="tx-split-member" value="${m.id}" ${on ? 'checked' : ''} /> ${esc(memberName(m.id))}</label>`;
    }).join('');
    let modeInputs = '';
    const selMembers = members.filter(m => extraState.splitAmong.includes(m.id));
    if (mode === 'percent') {
      modeInputs = selMembers.map(m => `
        <div class="input-group" style="margin-bottom:6px"><label class="input-label">${esc(memberName(m.id))} %</label>
        <input type="number" class="input tx-split-pct" data-uid="${m.id}" min="0" max="100" step="0.1" placeholder="0" /></div>`).join('');
    } else if (mode === 'exact') {
      modeInputs = selMembers.map(m => `
        <div class="input-group" style="margin-bottom:6px"><label class="input-label">${esc(memberName(m.id))} amount</label>
        <input type="number" class="input tx-split-exact" data-uid="${m.id}" min="0" step="0.01" placeholder="0.00" /></div>`).join('');
    } else if (mode === 'shares') {
      modeInputs = selMembers.map(m => `
        <div class="input-group" style="margin-bottom:6px"><label class="input-label">${esc(memberName(m.id))} shares (1 = equal)</label>
        <input type="number" class="input tx-split-shares" data-uid="${m.id}" min="0" step="1" placeholder="1" value="1" /></div>`).join('');
    }
    host.innerHTML = `
      <div class="input-group" style="margin-bottom:6px">
        <label class="input-label">Split among</label>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${chips}</div>
      </div>
      <div class="input-group" style="margin-bottom:6px">
        <label class="input-label">Split how?</label>
        <select class="input" id="tx-split-mode">
          <option value="equal" ${mode === 'equal' ? 'selected' : ''}>Equal</option>
          <option value="percent" ${mode === 'percent' ? 'selected' : ''}>By percent</option>
          <option value="exact" ${mode === 'exact' ? 'selected' : ''}>Exact amounts</option>
          <option value="shares" ${mode === 'shares' ? 'selected' : ''}>By shares</option>
          <option value="personal" ${mode === 'personal' ? 'selected' : ''}>Personal (only payer)</option>
        </select>
      </div>
      ${modeInputs}
      <div class="text-sm text-muted" id="tx-split-summary"></div>`;
    host.querySelectorAll('.tx-split-member').forEach(cb => cb.addEventListener('change', () => {
      extraState.splitAmong = [...host.querySelectorAll('.tx-split-member:checked')].map(x => x.value);
      renderSplitControls();
    }));
    const modeSel = document.getElementById('tx-split-mode');
    if (modeSel) modeSel.addEventListener('change', e => { extraState.splitMode = e.target.value; renderSplitControls(); });
    ['tx-split-pct', 'tx-split-exact', 'tx-split-shares'].forEach(cls => {
      host.querySelectorAll('.' + cls).forEach(inp => inp.addEventListener('input', updateSplitSummary));
    });
    updateSplitSummary();
  }

  function collectSplitMap() {
    if (!document.getElementById('tx-split-host')) return {};
    const mode = extraState.splitMode || 'equal';
    const read = (cls, num) => {
      const map = {};
      document.querySelectorAll('.' + cls).forEach(i => { map[i.dataset.uid] = num(i.value); });
      return map;
    };
    if (mode === 'percent') return read('tx-split-pct', v => parseFloat(v) || 0);
    if (mode === 'exact') return read('tx-split-exact', v => parseFloat(v) || 0);
    if (mode === 'shares') return read('tx-split-shares', v => parseInt(v) || 1);
    return {};
  }

  function currentSplitPreview() {
    const amount = parseFloat(document.getElementById('tx-amount')?.value) || 0;
    const paidBy = document.getElementById('tx-paidby')?.value || store.state.user?.uid;
    const members = allMembers();
    const among = (extraState.splitAmong && extraState.splitAmong.length) ? extraState.splitAmong : members.map(m => m.id);
    if (currentType !== 'expense' || members.length < 2) {
      return { splitMode: 'personal', splits: { [paidBy]: amount }, splitAmong: [paidBy] };
    }
    return SplitsCalc.computeShares({
      amount, paidById: paidBy, memberIds: among,
      mode: extraState.splitMode || 'equal', splitMap: collectSplitMap(),
      currency: store.state.profile?.currency || 'USD'
    });
  }

  function updateSplitSummary() {
    const el = document.getElementById('tx-split-summary');
    if (!el) return;
    try {
      const prev = currentSplitPreview();
      const syn = store.getCurrencySymbol();
      el.textContent = '\u2192 ' + Object.entries(prev.splits || {}).map(([u, v]) => `${memberName(u)} ${syn}${Number(v).toFixed(2)}`).join(' \u00b7 ');
    } catch (e) { el.textContent = 'Check the split adds up to the amount.'; }
  }

  // ── Validate form ─────────────────────────
  function validate() {
    const amount = parseFloat(document.getElementById('tx-amount')?.value);
    const cat    = getSelectedCategory();

    if (!amount || amount <= 0) {
      Toast.error('Invalid amount', 'Please enter a valid amount');
      return false;
    }
    if (!cat) {
      Toast.error('No category', 'Please select a category');
      return false;
    }
    return true;
  }

  // ── Save transaction ──────────────────────
  async function save() {
    if (!validate()) return;

    const uid    = store.state.user?.uid;
    const btn    = document.getElementById('save-transaction-btn');
    const spinner = document.getElementById('save-tx-spinner');
    const btnText = btn?.querySelector('.btn-text');

    // Loading state
    if (btn)      btn.disabled      = true;
    if (spinner)  spinner.classList.remove('hidden');
    if (btnText)  btnText.classList.add('hidden');

    try {
      const amount  = parseFloat(document.getElementById('tx-amount').value);
      const cat     = getSelectedCategory();
      const date    = document.getElementById('tx-date').value;
      const payment = document.getElementById('tx-payment').value;
      const desc    = document.getElementById('tx-description').value.trim();
      const month   = date.substring(0, 7); // "YYYY-MM"
      const paidBy  = document.getElementById('tx-paidby')?.value || uid;

      // W2 split computation (throws with a human message if invalid)
      let computedSplit;
      if (currentType === 'expense' && allMembers().length > 1) {
        computedSplit = currentSplitPreview();
      } else if (currentType === 'expense' && extraState.singleMember) {
        computedSplit = { splitMode: 'personal', splits: { [extraState.singleMember]: amount }, splitAmong: [extraState.singleMember] };
      } else {
        computedSplit = { splitMode: 'personal', splits: { [paidBy]: amount }, splitAmong: [paidBy] };
      }

      const txData = {
        userId:        uid,
        amount:        amount,
        category:      cat,
        type:          currentType,
        date:          date,
        month:         month,
        paymentMethod: payment,
        description:   desc,
        tags:          currentTags,
        paidBy:        paidBy,
        splitMode:     computedSplit.splitMode,
        splits:        computedSplit.splits,
        splitAmong:    computedSplit.splitAmong,
        spaceId:       store.state.activeSpaceId || null,
        walletId:      document.getElementById('tx-wallet')?.value || null,
        isPrivate:     !!document.getElementById('tx-private')?.checked,
        updatedAt:     firebase.firestore.FieldValue.serverTimestamp()
      };

      if (editingId) {
        // Update existing
        await db
          .collection(COLLECTIONS.TRANSACTIONS)
          .doc(editingId)
          .update(txData);

        Toast.success('Updated', 'Transaction updated successfully');

      } else {
        // Create new
        txData.createdAt = firebase.firestore.FieldValue.serverTimestamp();

        await db
          .collection(COLLECTIONS.TRANSACTIONS)
          .add(txData);

        Toast.success('Saved', 'Transaction added successfully');

        // Check budget alerts after adding
        checkBudgetAlert(uid, cat, month);
      }

      // Notify partner if linked
      if (store.state.profile?.partnerId) {
        await sendPartnerNotification(editingId ? 'updated' : 'added', amount, cat);
      }

      // Close modal & reset
      closeAddTransaction();
      resetForm();

    } catch (err) {
      console.error('Save transaction error:', err);
      Toast.error('Failed', 'Could not save transaction. Try again');
    } finally {
      if (btn)      btn.disabled      = false;
      if (spinner)  spinner.classList.add('hidden');
      if (btnText)  btnText.classList.remove('hidden');
    }
  }

  // ── Delete transaction ────────────────────
  async function remove(txId) {
    const confirmed = await Modal.confirm({
      title:   'Delete Transaction',
      message: 'Are you sure you want to delete this transaction? This cannot be undone.',
      okText:  'Delete',
      okClass: 'btn-danger'
    });

    if (!confirmed) return;

    try {
      await db
        .collection(COLLECTIONS.TRANSACTIONS)
        .doc(txId)
        .delete();

      Toast.success('Deleted', 'Transaction removed');

    } catch (err) {
      console.error('Delete transaction error:', err);
      Toast.error('Failed', 'Could not delete transaction');
    }
  }

  // ── Show transaction detail ────────────────
  function showDetail(txId) {
    // Find in store
    const allTxns = [
      ...(store.state.spaceTxns || []),
      ...store.state.transactions,
      ...store.state.partnerTxns
    ];
    const tx = allTxns.find(t => t.id === txId);
    if (!tx) return;

    const cat     = CATEGORIES.find(c => c.id === tx.category) || CATEGORIES.at(-1);
    const symbol  = store.getCurrencySymbol();
    const isExp   = tx.type === 'expense';
    const isOwn   = tx.userId === store.state.user?.uid;
    const profile = store.state.profile;

    const body = `
      <div class="tx-detail">

        <!-- Amount header -->
        <div class="tx-detail-header"
          style="background: ${cat.color}15; border-color: ${cat.color}30"
        >
          <div class="tx-detail-icon"
            style="color: ${cat.color}; background: ${cat.color}20"
          >
            ${Icons[cat.icon] || Icons.other}
          </div>
          <div class="tx-detail-amount ${isExp ? 'expense' : 'income'}">
            ${isExp ? '-' : '+'}${symbol}${Number(tx.amount).toFixed(2)}
          </div>
          <div class="tx-detail-category">${cat.label}</div>
        </div>

        <!-- Details list -->
        <div class="tx-detail-list">
          ${tx.description ? `
            <div class="tx-detail-row">
              <span class="tx-detail-label">Description</span>
              <span class="tx-detail-value">${tx.description}</span>
            </div>` : ''
          }
          <div class="tx-detail-row">
            <span class="tx-detail-label">Date</span>
            <span class="tx-detail-value">${formatDate(tx.date)}</span>
          </div>
          <div class="tx-detail-row">
            <span class="tx-detail-label">Payment</span>
            <span class="tx-detail-value">${capitalise(tx.paymentMethod || 'card')}</span>
          </div>
          <div class="tx-detail-row">
            <span class="tx-detail-label">Type</span>
            <span class="tx-detail-value">${capitalise(tx.type)}</span>
          </div>
          ${tx.tags?.length ? `
            <div class="tx-detail-row">
              <span class="tx-detail-label">Tags</span>
              <div class="tx-detail-tags">
                ${tx.tags.map(t => `
                  <span class="tag-chip">${t}</span>
                `).join('')}
              </div>
            </div>` : ''
          }
          ${tx.paidBy && tx.paidBy !== tx.userId ? `
            <div class="tx-detail-row">
              <span class="tx-detail-label">Paid by</span>
              <span class="tx-detail-value">${esc(memberName(tx.paidBy))}</span>
            </div>` : ''}
          ${tx.splits && Object.keys(tx.splits).length > 1 ? `
            <div class="tx-detail-row">
              <span class="tx-detail-label">Split</span>
              <span class="tx-detail-value">${Object.entries(tx.splits).map(([u2, v]) => `${esc(memberName(u2))} ${symbol}${Number(v).toFixed(2)}`).join(' \u00b7 ')}</span>
            </div>` : ''}
          ${tx.isPrivate ? `
            <div class="tx-detail-row">
              <span class="tx-detail-label">Visibility</span>
              <span class="tx-detail-value">Private (only you)</span>
            </div>` : ''}
          <div class="tx-detail-row">
            <span class="tx-detail-label">Added by</span>
            <span class="tx-detail-value" style="color: ${
              isOwn ? 'var(--you-color)' : 'var(--her-color)'
            }">
              ${isOwn
                ? profile?.name || 'You'
                : store.state.partnerProfile?.name || 'Partner'
              }
            </span>
          </div>
        </div>

        <div id="txn-comments-mount"></div>

        <!-- Actions (only for own transactions) -->
        ${isOwn ? `
          <div class="tx-detail-actions">
            <button
              class="btn btn-secondary"
              onclick="
                Modal.close('modal-tx-detail');
                openAddTransaction(${JSON.stringify(tx).replace(/"/g, '&quot;')})
              "
            >
              ${Icons.edit}
              Edit
            </button>
            <button
              class="btn btn-danger"
              onclick="
                Modal.close('modal-tx-detail');
                Transactions.remove('${tx.id}')
              "
            >
              ${Icons.delete}
              Delete
            </button>
          </div>` : ''
        }
      </div>
    `;

    Modal.create({
      id:       'modal-tx-detail',
      title:    'Transaction Detail',
      body,
      position: 'bottom'
    });
    Modal.open('modal-tx-detail');
    if (window.CommentsUI) {
      CommentsUI.mount(tx.id, document.getElementById('txn-comments-mount'));
    }
  }

  // ── Check budget alert ─────────────────────
  async function checkBudgetAlert(uid, category, month) {
    try {
      const budget = store.state.budgets.find(
        b => b.category === category && b.month === month
      );
      if (!budget) return;

      // Sum spending for this category
      const spent = store.state.transactions
        .filter(t => t.category === category && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      const pct = (spent / budget.amount) * 100;

      if (pct >= 100) {
        Toast.warning(
          'Budget exceeded',
          `${CATEGORIES.find(c => c.id === category)?.label} budget is over limit`
        );
        await createNotification(uid, {
          type:    'budget_exceeded',
          title:   'Budget Exceeded',
          message: `Your ${CATEGORIES.find(c => c.id === category)?.label} budget is 100% used`,
          data:    { category, budget: budget.amount, spent }
        });

      } else if (pct >= 80) {
        Toast.warning(
          'Budget warning',
          `${CATEGORIES.find(c => c.id === category)?.label} is at ${Math.round(pct)}%`
        );
      }

    } catch (err) {
      console.error('Budget alert check error:', err);
    }
  }

  // ── Send partner notification ──────────────
  async function sendPartnerNotification(action, amount, category) {
    const partnerId = store.state.profile?.partnerId;
    const myName    = store.state.profile?.name || 'Partner';
    const cat       = CATEGORIES.find(c => c.id === category);
    const symbol    = store.getCurrencySymbol();

    if (!partnerId) return;

    try {
      await createNotification(partnerId, {
        type:      'partner_transaction',
        title:     `${myName} ${action} a transaction`,
        message:   `${symbol}${amount.toFixed(2)} in ${cat?.label || category}`,
        fromUserId: store.state.user.uid,
        data:      { action, amount, category }
      });
    } catch (err) {
      console.error('Partner notification error:', err);
    }
  }

  // ── Create notification in Firestore ───────
  async function createNotification(toUserId, data) {
    await db.collection(COLLECTIONS.NOTIFICATIONS).add({
      toUserId,
      fromUserId: store.state.user?.uid || null,
      isRead:     false,
      createdAt:  firebase.firestore.FieldValue.serverTimestamp(),
      ...data
    });
  }

  // ── Get transactions for a date range ──────
  async function fetchRange(uid, startDate, endDate) {
    try {
      const snap = await db
        .collection(COLLECTIONS.TRANSACTIONS)
        .where('userId', '==', uid)
        .where('date', '>=', startDate)
        .where('date', '<=', endDate)
        .orderBy('date', 'desc')
        .get();

      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
      console.error('Fetch range error:', err);
      return [];
    }
  }

  // ── Expose ────────────────────────────────
  return {
    initModal,
    resetForm,
    setType,
    populateForm,
    renderSplitControls,
    handleTagInput,
    removeTag,
    save,
    remove,
    showDetail,
    fetchRange
  };

})();

// ── Global bindings ────────────────────────
function initTransactionModal() {
  Transactions.initModal();
}
function setTransactionType(type) {
  Transactions.setType(type);
}
function handleTagInput(event) {
  Transactions.handleTagInput(event);
}
function saveTransaction() {
  Transactions.save();
}
function showTransactionDetail(id) {
  Transactions.showDetail(id);
}
function resetTransactionForm() {
  Transactions.resetForm();
}
function populateTransactionForm(tx) {
  Transactions.populateForm(tx);
}

window.Transactions          = Transactions;
window.initTransactionModal  = initTransactionModal;
window.setTransactionType    = setTransactionType;
window.handleTagInput        = handleTagInput;
window.saveTransaction       = saveTransaction;
window.showTransactionDetail = showTransactionDetail;
window.resetTransactionForm  = resetTransactionForm;
window.populateTransactionForm = populateTransactionForm;