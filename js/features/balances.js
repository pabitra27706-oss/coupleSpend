// ─────────────────────────────────────────
//  Balances & Settle Up (W2) + Monthly Summary (W4)
//  CoupleSpend — rendered inside the Compare page.
//  Maths: BalancesCalc (splits.js, unit-tested).
//  Scope note (honest v1): balances cover the SELECTED month's
//  split expenses minus settlements recorded in that month.
//  Legacy transactions without a `splits` object never create debt.
// ─────────────────────────────────────────

const BalancesUI = (() => {

  let settlements = [];

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function nameOf(uid) {
    return window.SpacesUI ? SpacesUI.memberName(uid) : 'Member';
  }
  function memberProfile(uid) {
    return (store.state.spaceMembers || []).find(m => m.id === uid) || null;
  }
  function symbol() { return store.getCurrencySymbol(); }
  function currencyCode() { return store.state.profile?.currency || 'USD'; }

  async function loadSettlements() {
    settlements = [];
    const spaceId = store.state.activeSpaceId;
    if (!spaceId) return;
    try {
      const snap = await db.collection(COLLECTIONS.SETTLEMENTS)
        .where('spaceId', '==', spaceId)
        .where('month', '==', store.state.currentMonth)
        .get();
      settlements = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.warn('Settlements load failed (rules?):', e?.code || e?.message);
      settlements = [];
    }
  }

  function compute() {
    const memberIds = store.effectiveMemberIds ? store.effectiveMemberIds() : [store.state.user?.uid];
    const txns = store.state.spaceTxns || [];
    const nets = BalancesCalc.computeNets(txns, settlements, memberIds);
    const stats = BalancesCalc.perMember(txns, settlements, memberIds);
    const debts = BalancesCalc.simplifyDebts(nets);
    return { memberIds, txns, nets, stats, debts };
  }

  function sharedSpend(txns) {
    return txns.filter(t =>
      t.type === 'expense' && !t.isPrivate && !t.isTransfer &&
      t.splits && Object.keys(t.splits).length > 1
    ).reduce((s, t) => s + (Number(t.amount) || 0), 0);
  }

  function incomeByMember(txns, memberIds) {
    const inc = {};
    memberIds.forEach(u => { inc[u] = 0; });
    txns.filter(t => t.type === 'income' && !t.isTransfer)
      .forEach(t => { if (inc[t.userId] !== undefined) inc[t.userId] += Number(t.amount) || 0; });
    return inc;
  }

  function monthlySummaryText(c) {
    const syn = symbol();
    const total = sharedSpend(c.txns);
    const inc = incomeByMember(c.txns, c.memberIds);
    const totalInc = Object.values(inc).reduce((a, b) => a + b, 0);
    const lines = [
      `CoupleSpend — ${store.formatMonth(store.state.currentMonth)} summary`,
      `Shared spending: ${syn}${total.toFixed(2)}`
    ];
    c.memberIds.forEach(u => {
      const st = c.stats[u] || { paid: 0, share: 0, net: 0 };
      const fairPct = totalInc > 0 ? (inc[u] / totalInc) * 100 : 100 / Math.max(1, c.memberIds.length);
      lines.push(`• ${nameOf(u)}: paid ${syn}${st.paid.toFixed(2)}, fair share ~${fairPct.toFixed(0)}% (${syn}${(total * fairPct / 100).toFixed(2)}), net ${st.net >= 0 ? '+' : ''}${syn}${st.net.toFixed(2)}`);
    });
    if (c.debts.length) {
      lines.push('Settle: ' + c.debts.map(d => `${nameOf(d.fromId)} → ${nameOf(d.toId)} ${syn}${d.amount.toFixed(2)}`).join(' · '));
    } else if (total > 0) {
      lines.push('All settled up. 🎉');
    }
    return lines.join('\n');
  }

  // ── Render into Compare page mount ───────
  async function render() {
    const mount = document.getElementById('balances-mount');
    if (!mount) return;
    await loadSettlements();
    const c = compute();
    const syn = symbol();
    const me = store.state.user?.uid;
    const total = sharedSpend(c.txns);
    const inc = incomeByMember(c.txns, c.memberIds);
    const totalInc = Object.values(inc).reduce((a, b) => a + b, 0);

    if (c.memberIds.length < 2) {
      mount.innerHTML = `
        <div class="card">
          <div class="section-title mb-4">Balances &amp; Settle Up</div>
          <p class="text-sm text-muted">Solo space — balances appear when you add people
          (Settings → Spaces → Invite, or link a partner). Your private spending stays yours.</p>
          ${buildMonthlySummaryCard(c, inc, totalInc, total)}
        </div>`;
      return;
    }

    mount.innerHTML = `
      <div class="card">
        <div class="section-header mb-4">
          <span class="section-title">Balances &amp; Settle Up</span>
          <span class="badge">${esc(store.state.activeSpace?.name || '')}</span>
        </div>
        <p class="text-sm text-muted" style="margin-bottom:12px">
          Based on this month's split expenses only (older history without splits
          never creates debt). Positive = should receive overall.
        </p>
        ${c.memberIds.map(u => {
          const st = c.stats[u] || { paid: 0, share: 0, net: 0 };
          const fairPct = totalInc > 0 ? (inc[u] / totalInc) * 100 : 100 / c.memberIds.length;
          return `
          <div class="balance-row">
            <div class="balance-main">
              <span class="balance-name" ${u === me ? 'style="color:var(--you-color)"' : ''}>${esc(nameOf(u))}${u === me ? ' (you)' : ''}</span>
              <span class="balance-nums">paid ${syn}${st.paid.toFixed(2)} · share ${syn}${st.share.toFixed(2)} · fair ~${fairPct.toFixed(0)}%</span>
            </div>
            <span class="balance-net" style="color:${st.net > 0.005 ? 'var(--success)' : st.net < -0.005 ? 'var(--danger)' : 'var(--text-muted)'}">
              ${st.net > 0.005 ? `+${syn}${st.net.toFixed(2)}` : st.net < -0.005 ? `−${syn}${Math.abs(st.net).toFixed(2)}` : `${syn}0.00`}
            </span>
          </div>`;
        }).join('')}

        <div class="section-title" style="margin:16px 0 8px">Who pays whom (fewest payments)</div>
        ${c.debts.length ? c.debts.map((d, i) => {
          const toProf = memberProfile(d.toId);
          const upi = toProf?.upiId || '';
          const upiLink = upi
            ? `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(nameOf(d.toId))}&am=${d.amount.toFixed(2)}&cu=${currencyCode()}&tn=${encodeURIComponent('CoupleSpend settle')}`
            : '';
          return `
          <div class="balance-row">
            <div class="balance-main">
              <span class="balance-name">${esc(nameOf(d.fromId))} → ${esc(nameOf(d.toId))}</span>
              <span class="balance-nums">${syn}${d.amount.toFixed(2)}${upi ? ' · UPI ready' : ' · no UPI ID saved for ' + esc(nameOf(d.toId))}</span>
            </div>
            <span style="display:flex;gap:6px;flex-wrap:wrap">
              ${upiLink ? `<a class="btn btn-sm btn-primary" href="${esc(upiLink)}">Pay via UPI</a>` : ''}
              <button class="btn btn-sm btn-secondary" onclick="BalancesUI.openSettle(${i})">Record payment</button>
            </span>
          </div>`;
        }).join('') : `<p class="text-sm" style="color:var(--success)">All settled up for splits this month. 🎉</p>`}

        ${settlements.length ? `
          <div class="section-title" style="margin:16px 0 8px">Settlements this month</div>
          ${settlements.map(s => `
            <div class="balance-row">
              <span class="balance-nums">${esc(nameOf(s.fromId))} → ${esc(nameOf(s.toId))} · ${syn}${Number(s.amount || 0).toFixed(2)} · ${esc(s.method || '')}${s.note ? ' · ' + esc(s.note) : ''}</span>
              <button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="BalancesUI.undoSettle('${s.id}')" aria-label="Undo settlement">${Icons.delete || 'Undo'}</button>
            </div>`).join('')}` : ''}

        ${buildMonthlySummaryCard(c, inc, totalInc, total, true)}
      </div>`;

    // stash debts for openSettle(i)
    mount._debts = c.debts;
  }

  function buildMonthlySummaryCard(c, inc, totalInc, total, withActions) {
    const syn = symbol();
    const st = c.stats[store.state.user?.uid] || { net: 0 };
    return `
      <div style="margin-top:16px;border-top:1px solid var(--border);padding-top:12px">
        <div class="section-title" style="margin-bottom:6px">Monthly money summary</div>
        <p class="text-sm text-muted">
          Shared split spending: <strong>${syn}${total.toFixed(2)}</strong> ·
          Your net: <strong>${st.net >= 0 ? '+' : ''}${syn}${st.net.toFixed(2)}</strong>
          ${totalInc > 0 ? `· Household income recorded: ${syn}${totalInc.toFixed(2)}` : ''}
        </p>
        ${withActions ? `
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <button class="btn btn-sm btn-secondary" onclick="BalancesUI.copySummary()">Copy summary</button>
          <button class="btn btn-sm btn-secondary" onclick="BalancesUI.shareSummary()">WhatsApp summary</button>
        </div>` : ''}
      </div>`;
  }

  // ── Settle recording ─────────────────────
  let currentDebts = [];
  function openSettle(index) {
    const mount = document.getElementById('balances-mount');
    currentDebts = (mount && mount._debts) || compute().debts;
    const d = currentDebts[index];
    if (!d) return;
    const syn = symbol();
    const body = `
      <div class="input-group">
        <label class="input-label">From</label>
        <select class="input" id="settle-from">
          ${(store.state.spaceMembers || []).map(m => `<option value="${m.id}" ${m.id === d.fromId ? 'selected' : ''}>${esc(m.name || 'Member')}</option>`).join('')}
        </select>
      </div>
      <div class="input-group">
        <label class="input-label">To</label>
        <select class="input" id="settle-to">
          ${(store.state.spaceMembers || []).map(m => `<option value="${m.id}" ${m.id === d.toId ? 'selected' : ''}>${esc(m.name || 'Member')}</option>`).join('')}
        </select>
      </div>
      <div class="input-group">
        <label class="input-label" for="settle-amount">Amount (${esc(syn)})</label>
        <input type="number" class="input" id="settle-amount" value="${d.amount.toFixed(2)}" step="0.01" min="0" inputmode="decimal" />
      </div>
      <div class="input-group">
        <label class="input-label" for="settle-method">How was it paid?</label>
        <select class="input" id="settle-method">
          <option value="UPI">UPI</option><option value="Cash">Cash</option>
          <option value="Bank">Bank transfer</option><option value="Other">Other</option>
        </select>
      </div>
      <div class="input-group">
        <label class="input-label" for="settle-note">Note (optional)</label>
        <input type="text" class="input" id="settle-note" maxlength="80" placeholder="e.g. GPay done" />
      </div>
      <button class="btn btn-primary btn-full" onclick="BalancesUI.saveSettle()">Record payment</button>`;
    Modal.create({ id: 'modal-settle', title: 'Record settlement', body, position: 'bottom' });
    Modal.open('modal-settle');
  }

  async function saveSettle() {
    const fromId = document.getElementById('settle-from')?.value;
    const toId = document.getElementById('settle-to')?.value;
    const amount = parseFloat(document.getElementById('settle-amount')?.value);
    const method = document.getElementById('settle-method')?.value || 'UPI';
    const note = document.getElementById('settle-note')?.value.trim() || '';
    if (!fromId || !toId || fromId === toId) { Toast.error('Check members', 'From and To must be different people'); return; }
    if (!amount || amount <= 0) { Toast.error('Invalid amount', 'Enter an amount greater than 0'); return; }
    try {
      await db.collection(COLLECTIONS.SETTLEMENTS).add({
        spaceId: store.state.activeSpaceId, fromId, toId, amount, method, note,
        currency: currencyCode(), month: store.state.currentMonth,
        createdBy: store.state.user?.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      // Notify the other member (in-app notification, existing pattern)
      const other = toId === store.state.user?.uid ? fromId : toId;
      if (other && other !== store.state.user?.uid) {
        try {
          await db.collection(COLLECTIONS.NOTIFICATIONS).add({
            toUserId: other, fromUserId: store.state.user?.uid, type: 'settlement',
            title: 'Settlement recorded',
            message: `${nameOf(fromId)} → ${nameOf(toId)}: ${symbol()}${amount.toFixed(2)} (${method})`,
            isRead: false, data: { amount, method },
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        } catch (e) { /* non-fatal */ }
      }
      if (window.SpacesUI) SpacesUI.logActivity('recorded a settlement', { amount: `${symbol()}${amount.toFixed(2)} ${fromId === toId ? '' : nameOf(fromId) + ' → ' + nameOf(toId)}` });
      Modal.close('modal-settle');
      Toast.success('Recorded', 'Balances updated');
      await render();
    } catch (e) {
      console.error('saveSettle error:', e);
      Toast.error('Could not record', 'Check Firestore rules for settlements');
    }
  }

  async function undoSettle(id) {
    const ok = await Modal.confirm({ title: 'Undo settlement', message: 'Remove this settlement record? Balances will update.', okText: 'Undo', okClass: 'btn-danger' });
    if (!ok) return;
    try {
      await db.collection(COLLECTIONS.SETTLEMENTS).doc(id).delete();
      Toast.success('Undone', 'Settlement removed');
      await render();
    } catch (e) {
      Toast.error('Could not undo', 'Check Firestore rules');
    }
  }

  function copySummary() {
    const text = monthlySummaryText(compute());
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => Toast.success('Copied', 'Monthly summary copied'));
    else Toast.info('Summary', text.slice(0, 120) + '…');
  }
  function shareSummary() {
    const text = monthlySummaryText(compute());
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  }

  return { render, openSettle, saveSettle, undoSettle, copySummary, shareSummary, computeSummaryText: () => monthlySummaryText(compute()) };
})();

window.BalancesUI = BalancesUI;
