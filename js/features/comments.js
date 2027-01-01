// ─────────────────────────────────────────
//  Transaction comments & quick reactions (W4)
//  CoupleSpend — mounted inside the transaction detail sheet.
//  Reactions are saved as emoji comments (one collection, honest
//  v1). Counts of writes stay tiny: one doc per comment.
// ─────────────────────────────────────────

const CommentsUI = (() => {

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function mount(txnId, mountEl) {
    if (!mountEl || !txnId) return;
    mountEl.innerHTML = `
      <div class="section-title" style="margin:14px 0 6px">Comments &amp; reactions</div>
      <div id="txn-comments-list"><p class="text-sm text-muted">Loading…</p></div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        ${['👍', '❤️', '😮', '👀'].map(e => `<button class="btn btn-sm btn-ghost" onclick="CommentsUI.react('${txnId}','${e}')">${e}</button>`).join('')}
      </div>
      <div style="display:flex;gap:8px;margin-top:6px">
        <input type="text" class="input" id="txn-comment-input" placeholder="Add a comment…" maxlength="200" style="flex:1" />
        <button class="btn btn-sm btn-primary" onclick="CommentsUI.add('${txnId}')">Post</button>
      </div>`;
    await loadList(txnId);
  }

  async function loadList(txnId) {
    const list = document.getElementById('txn-comments-list');
    if (!list) return;
    try {
      const snap = await db.collection(COLLECTIONS.COMMENTS)
        .where('txnId', '==', txnId).limit(50).get();
      const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.createdAt?.toDate?.() || 0) - (b.createdAt?.toDate?.() || 0));
      list.innerHTML = rows.length ? rows.map(r => `
        <div class="comment-item">
          <strong>${esc(r.authorName || 'Member')}:</strong> ${esc(r.text || '')}
        </div>`).join('')
        : `<p class="text-sm text-muted">No comments yet.</p>`;
    } catch (e) {
      list.innerHTML = `<p class="text-sm text-muted">Comments unavailable (check Firestore rules for comments).</p>`;
    }
  }

  async function add(txnId, textOverride) {
    const input = document.getElementById('txn-comment-input');
    const text = (textOverride ?? input?.value ?? '').trim();
    if (!text) return;
    try {
      await db.collection(COLLECTIONS.COMMENTS).add({
        txnId, spaceId: store.state.activeSpaceId || null,
        authorId: store.state.user?.uid,
        authorName: store.state.profile?.name || 'You',
        text: text.slice(0, 200),
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      if (input) input.value = '';
      await loadList(txnId);
    } catch (e) {
      Toast.error('Could not post', 'Check Firestore rules for comments');
    }
  }

  function react(txnId, emoji) { return add(txnId, emoji); }

  return { mount, add, react, loadList };
})();

window.CommentsUI = CommentsUI;
