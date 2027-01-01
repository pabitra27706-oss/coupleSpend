// ─────────────────────────────────────────
//  Spaces UI + invites (W1)
//  CoupleSpend — Solo / Couple / Family / Group
//  Data/core lives in store.js (loadSpaces/switchSpace).
//  This module renders Settings section, header switcher,
//  invite create/join, member roles, UPI id, activity log.
//  NOTE: Firestore security rules for the new collections are
//  in firestore.rules at repo root — they must be deployed by
//  the owner in the Firebase console (agent cannot deploy them).
//  Until then the app falls back to legacy behaviour on errors.
// ─────────────────────────────────────────

const SpacesUI = (() => {

  // ── Helpers ──────────────────────────────
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function myUid() { return store.state.user?.uid; }
  function activeSpace() { return store.state.activeSpace || null; }
  function myRole() {
    const sp = activeSpace();
    if (!sp) return 'owner';
    return sp.roles?.[myUid()] || (sp.ownerId === myUid() ? 'owner' : 'member');
  }
  function isViewer() { return myRole() === 'viewer'; }
  function memberName(uid) {
    if (!uid) return 'Someone';
    if (uid === myUid()) return store.state.profile?.name || 'You';
    const m = (store.state.spaceMembers || []).find(x => x.id === uid);
    if (m?.name) return m.name;
    if (uid === store.state.profile?.partnerId) {
      return store.state.partnerProfile?.name || store.state.profile?.partnerName || 'Partner';
    }
    return 'Member';
  }
  function others() {
    return (store.state.spaceMembers || []).filter(m => m.id !== myUid());
  }
  function memberExp(uids) {
    return (uids || []).map(memberName).join(', ');
  }

  // ── Activity log (best-effort, never blocks the caller) ──
  async function logActivity(action, details = {}) {
    try {
      const spaceId = store.state.activeSpaceId;
      if (!spaceId) return;
      await db.collection(COLLECTIONS.ACTIVITY).add({
        spaceId,
        actorId: myUid(),
        actorName: store.state.profile?.name || 'Someone',
        action,
        ...details,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (e) { console.warn('Activity log skipped:', e?.code || e?.message); }
  }

  // ── Header chip ──────────────────────────
  function updateChip() {
    const label = document.getElementById('space-chip-label');
    if (!label) return;
    const sp = activeSpace();
    label.textContent = sp ? (sp.name || sp.type || 'Space') : 'Personal';
  }
  function openSwitcher() {
    const spaces = store.state.spaces || [];
    const body = `
      <div class="settings-row-desc" style="margin-bottom:10px">
        Your money is grouped into Spaces. Switch to see only that
        space's transactions, balances and reports.
      </div>
      ${spaces.length ? spaces.map(sp => `
        <button class="btn ${sp.id === store.state.activeSpaceId ? 'btn-primary' : 'btn-secondary'} btn-full"
          style="margin-bottom:8px;justify-content:space-between"
          onclick="SpacesUI.switchTo('${sp.id}')">
          <span>${esc(sp.name || sp.type)}</span>
          <span class="badge">${esc(sp.type || '')} · ${(sp.memberIds || []).length} member(s)</span>
        </button>`).join('')
        : `<p class="text-sm text-muted">No spaces yet — they are created automatically.</p>`}
      <button class="btn btn-ghost btn-full" onclick="Modal.close('modal-spaces'); router.navigate('settings')">
        Manage spaces &amp; invites in Settings
      </button>`;
    Modal.create({ id: 'modal-spaces', title: 'Switch Space', body, position: 'bottom' });
    Modal.open('modal-spaces');
  }

  async function switchTo(spaceId) {
    try {
      Modal.close('modal-spaces');
      await store.switchSpace(spaceId);
      updateChip();
      Toast.success('Space switched', activeSpace()?.name || '');
      if (router.getCurrent() === 'settings' && window.settingsPage) settingsPage.render();
    } catch (e) {
      console.error('switchSpace error:', e);
      Toast.error('Could not switch', 'Check connection / Firestore rules');
    }
  }

  // ── Settings section ─────────────────────
  function settingsSection() {
    const sp = activeSpace();
    const spaces = store.state.spaces || [];
    const members = store.state.spaceMembers || [];
    const role = myRole();
    const typeLabel = { solo: 'Solo — just me', couple: 'Couple — 2 people', family: 'Family', group: 'Group / trip / flatmates' };
    return `
    <div class="settings-section" id="spaces-section">
      <div class="settings-section-title">Spaces &amp; Members</div>

      <div class="card">
        <div class="settings-row-info" style="margin-bottom:10px">
          <div class="settings-row-label">Active space</div>
          <div class="settings-row-desc">
            ${sp ? `${esc(sp.name || '')} · ${esc(typeLabel[sp.type] || sp.type || '')} · you are <strong>${esc(role)}</strong>`
                 : 'Legacy mode (your old partner link). Spaces will appear here once created.'}
          </div>
        </div>
        ${spaces.length > 1 ? spaces.map(s => `
          <button class="btn ${s.id === store.state.activeSpaceId ? 'btn-primary' : 'btn-secondary'} btn-full"
            style="margin-bottom:6px" onclick="SpacesUI.switchTo('${s.id}')">
            ${s.id === store.state.activeSpaceId ? '● ' : ''}${esc(s.name || s.type)}
            <span class="badge" style="margin-left:6px">${(s.memberIds || []).length} member(s)</span>
          </button>`).join('') : ''}

        <div class="input-group" style="margin-top:12px">
          <label class="input-label" for="space-name">New space name</label>
          <input class="input" id="space-name" placeholder="e.g. Goa Trip, Flat 302, Family" maxlength="40" />
        </div>
        <div class="input-group">
          <label class="input-label" for="space-type">New space type</label>
          <select class="input" id="space-type">
            ${Object.entries(typeLabel).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-secondary btn-full" onclick="SpacesUI.createSpaceUI()">Create space</button>
      </div>

      ${sp ? `
      <div class="card">
        <div class="settings-row-label" style="margin-bottom:8px">Members</div>
        ${members.map(m => `
          <div class="settings-row-info" style="margin-bottom:6px">
            <div class="settings-row-desc">
              <strong>${esc(m.id === myUid() ? (m.name || 'You') : (m.name || 'Member'))}</strong>
              ${m.id === myUid() ? ' (you)' : ''} — ${esc(sp.roles?.[m.id] || (sp.ownerId === m.id ? 'owner' : 'member'))}
            </div>
          </div>`).join('')}
        ${role === 'owner' ? `
          <div class="input-group">
            <label class="input-label">Change a member's role</label>
            <div style="display:flex;gap:8px">
              <select class="input" id="role-member" style="flex:1">
                ${members.filter(m => m.id !== myUid()).map(m => `<option value="${m.id}">${esc(m.name || 'Member')}</option>`).join('')}
              </select>
              <select class="input" id="role-value" style="flex:1">
                <option value="member">Member (can add/edit own)</option>
                <option value="viewer">View-only</option>
                <option value="owner">Owner</option>
              </select>
            </div>
          </div>
          <button class="btn btn-secondary btn-full" onclick="SpacesUI.setRoleUI()">Save role</button>` : ''}
        ${role !== 'owner' ? `<button class="btn btn-ghost btn-full" style="color:var(--danger)" onclick="SpacesUI.leaveSpace()">Leave this space</button>` : ''}
      </div>

      <div class="card">
        <div class="settings-row-label" style="margin-bottom:4px">Invite to this space</div>
        <div class="settings-row-desc" style="margin-bottom:10px">
          Share the code/link. It expires in 7 days and works once.
          QR shows when you generate the invite.
        </div>
        <button class="btn btn-primary btn-full" onclick="SpacesUI.createInvite()">Generate invite code</button>
        <div id="invite-result" style="margin-top:10px"></div>
        <div class="input-group" style="margin-top:14px">
          <label class="input-label" for="join-code">Join a space with a code</label>
          <div style="display:flex;gap:8px">
            <input class="input" id="join-code" placeholder="Enter 6-digit code" maxlength="6" inputmode="numeric" style="flex:1" />
            <button class="btn btn-secondary" onclick="SpacesUI.joinByCodeUI()">Join</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="settings-row-label" style="margin-bottom:4px">Your UPI ID (for settle links)</div>
        <div class="settings-row-desc" style="margin-bottom:10px">Optional. Used only to pre-fill "Settle via UPI" for others. e.g. yourname@okhdfcbank</div>
        <div style="display:flex;gap:8px">
          <input class="input" id="my-upi" placeholder="name@bank" value="${esc(store.state.profile?.upiId || '')}" style="flex:1" maxlength="60" />
          <button class="btn btn-secondary" onclick="SpacesUI.saveUpi()">Save</button>
        </div>
      </div>

      <div class="card">
        <div class="settings-row-label" style="margin-bottom:8px">Recent activity in this space</div>
        <div id="activity-mount"><div class="settings-row-desc">Loading…</div></div>
      </div>` : ''}
    </div>`;
  }

  async function afterSettingsRender() {
    updateChip();
    loadActivity();
  }

  async function loadActivity() {
    const mount = document.getElementById('activity-mount');
    if (!mount || !store.state.activeSpaceId) return;
    try {
      const snap = await db.collection(COLLECTIONS.ACTIVITY)
        .where('spaceId', '==', store.state.activeSpaceId).limit(50).get();
      const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt)).slice(0, 15);
      mount.innerHTML = rows.length ? rows.map(r => `
        <div class="settings-row-desc" style="margin-bottom:4px">
          <strong>${esc(r.actorName || 'Someone')}</strong> ${esc(r.action || '')}
          ${r.amount ? `· ${esc(String(r.amount))}` : ''} ${r.categoryLabel ? `· ${esc(r.categoryLabel)}` : ''}
          <span class="text-muted">· ${esc(fmtDate(r.createdAt))}</span>
        </div>`).join('')
        : `<div class="settings-row-desc">No activity yet. Adds, edits, settlements and joins will appear here.</div>`;
    } catch (e) {
      mount.innerHTML = `<div class="settings-row-desc">Activity unavailable (check Firestore rules for the activity collection).</div>`;
    }
  }
  function tsMs(v) { try { return v?.toDate ? v.toDate().getTime() : 0; } catch (e) { return 0; } }
  function fmtDate(v) { const ms = tsMs(v); return ms ? new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''; }

  // ── Actions ──────────────────────────────
  async function createSpaceUI() {
    const name = document.getElementById('space-name')?.value.trim();
    const type = document.getElementById('space-type')?.value || 'group';
    if (isViewer()) { Toast.error('View-only', 'You cannot create spaces in this role'); return; }
    try {
      const uid = myUid();
      const ref = await db.collection(COLLECTIONS.SPACES).add({
        name: name || ({ solo: 'Personal', couple: 'Couple Space', family: 'Family', group: 'Group' }[type] || 'Space'),
        type, ownerId: uid, memberIds: [uid], roles: { [uid]: 'owner' },
        defaultSplit: { mode: 'equal', percents: {}, shares: {} },
        currency: store.state.profile?.currency || 'USD', legacy: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      await store.reloadSpaces();
      Toast.success('Space created', 'Switch to it from the header chip or above');
      if (window.settingsPage) settingsPage.render();
      if (ref) { /* created */ }
    } catch (e) {
      console.error('createSpace error:', e);
      Toast.error('Could not create space', 'Deploy firestore.rules first (see repo root), then retry');
    }
  }

  function randomCode() {
    const arr = new Uint32Array(1);
    (window.crypto || Math).getRandomValues ? window.crypto.getRandomValues(arr) : arr.fill(Date.now() % 1000000);
    return String(arr[0] % 1000000).padStart(6, '0');
  }

  async function createInvite() {
    const sp = activeSpace();
    if (!sp) { Toast.error('No active space', 'Create or select a space first'); return; }
    if (isViewer()) { Toast.error('View-only', 'Only members can invite'); return; }
    try {
      const code = randomCode();
      await db.collection(COLLECTIONS.INVITES).add({
        code, spaceId: sp.id, createdBy: myUid(),
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
        usedAt: null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      const link = `${location.origin}${location.pathname.replace(/app\.html$/, '')}app.html?invite=${code}`;
      const mount = document.getElementById('invite-result');
      if (mount) {
        mount.innerHTML = `
          <div style="text-align:center;padding:12px;border:1px dashed var(--border);border-radius:12px">
            <div class="settings-row-desc">Invite code (7 days, single use)</div>
            <div style="font-size:32px;font-weight:800;letter-spacing:8px">${esc(code)}</div>
            <div id="invite-qr" style="display:flex;justify-content:center;margin:8px 0"></div>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
              <button class="btn btn-sm btn-secondary" onclick="SpacesUI.copyInvite('${esc(code)}','${esc(link)}')">Copy code + link</button>
              <a class="btn btn-sm btn-secondary" target="_blank" rel="noopener"
                 href="https://wa.me/?text=${encodeURIComponent(`Join my CoupleSpend space "${sp.name || ''}" — code ${code} or open: ${link}`)}">WhatsApp</a>
            </div>
          </div>`;
        // QR (optional enhancement; library failure never blocks the code)
        try {
          if (window.qrcode) {
            const qr = window.qrcode(0, 'M');
            qr.addData(link); qr.make();
            const qm = document.getElementById('invite-qr');
            if (qm) qm.innerHTML = qr.createImgTag(4, 8);
          }
        } catch (e) { console.warn('QR skipped:', e?.message); }
      }
      Toast.success('Invite ready', `Code ${code}`);
      logActivity('created an invite', {});
    } catch (e) {
      console.error('createInvite error:', e);
      Toast.error('Could not create invite', 'Deploy firestore.rules first, then retry');
    }
  }

  function copyInvite(code, link) {
    const txt = `CoupleSpend invite — code: ${code}\n${link}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(() => Toast.success('Copied', 'Code + link copied'));
    } else { Toast.info('Invite', txt); }
  }

  async function joinByCode(code, opts = {}) {
    code = String(code || '').trim();
    if (!/^\d{6}$/.test(code)) { if (!opts.silent) Toast.error('Invalid code', 'Enter the 6-digit code'); return false; }
    try {
      const snap = await db.collection(COLLECTIONS.INVITES).where('code', '==', code).limit(1).get();
      if (snap.empty) { if (!opts.silent) Toast.error('Not found', 'That code does not exist'); return false; }
      const inv = snap.docs[0];
      const data = inv.data();
      if (data.usedAt) { if (!opts.silent) Toast.error('Already used', 'This invite was already used'); return false; }
      if (data.expiresAt && Date.now() > data.expiresAt) { if (!opts.silent) Toast.error('Expired', 'Ask for a new invite code'); return false; }
      const uid = myUid();
      const spaceRef = db.collection(COLLECTIONS.SPACES).doc(data.spaceId);
      const spaceDoc = await spaceRef.get();
      if (!spaceDoc.exists) { if (!opts.silent) Toast.error('Space gone', 'This space no longer exists'); return false; }
      const space = spaceDoc.data();
      if ((space.memberIds || []).includes(uid)) {
        if (!opts.silent) Toast.info('Already a member', space.name || '');
        await store.reloadSpaces(); await store.switchSpace(data.spaceId);
        return true;
      }
      const update = {
        memberIds: firebase.firestore.FieldValue.arrayUnion(uid),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      update[`roles.${uid}`] = 'member';
      await spaceRef.update(update);
      await inv.reference.update({ usedAt: firebase.firestore.FieldValue.serverTimestamp(), usedBy: uid });
      try {
        await db.collection(COLLECTIONS.NOTIFICATIONS).add({
          toUserId: space.ownerId, fromUserId: uid, type: 'space_joined',
          title: 'New space member',
          message: `${store.state.profile?.name || 'Someone'} joined "${space.name || 'a space'}"`,
          isRead: false, data: { spaceId: data.spaceId },
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      } catch (e) { /* non-fatal */ }
      await store.reloadSpaces();
      await store.switchSpace(data.spaceId);
      Toast.success('Joined!', `Welcome to "${space.name || 'the space'}"`);
      logActivity('joined the space', {});
      return true;
    } catch (e) {
      console.error('joinByCode error:', e);
      if (!opts.silent) Toast.error('Could not join', 'Check the code, connection, and Firestore rules');
      return false;
    }
  }

  function joinByCodeUI() {
    const v = document.getElementById('join-code')?.value || '';
    joinByCode(v).then(ok => { if (ok && window.settingsPage) settingsPage.render(); });
  }

  async function setRoleUI() {
    const uid = document.getElementById('role-member')?.value;
    const role = document.getElementById('role-value')?.value;
    const sp = activeSpace();
    if (!uid || !role || !sp || myRole() !== 'owner') return;
    try {
      const update = { updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
      update[`roles.${uid}`] = role;
      await db.collection(COLLECTIONS.SPACES).doc(sp.id).update(update);
      await store.reloadSpaces();
      Toast.success('Role saved', `${memberName(uid)} is now ${role}`);
      logActivity(`set ${memberName(uid)} as ${role}`, {});
      if (window.settingsPage) settingsPage.render();
    } catch (e) {
      console.error('setRole error:', e);
      Toast.error('Could not save role', 'Check Firestore rules');
    }
  }

  async function leaveSpace() {
    const sp = activeSpace();
    if (!sp || sp.ownerId === myUid()) { Toast.error('Owner cannot leave', 'Transfer ownership first (change a role to Owner), then leave'); return; }
    const ok = await Modal.confirm({
      title: 'Leave space', message: `Leave "${sp.name || 'this space'}"? You will lose access to its shared transactions.`,
      okText: 'Leave', okClass: 'btn-danger'
    });
    if (!ok) return;
    try {
      const update = {
        memberIds: firebase.firestore.FieldValue.arrayRemove(myUid()),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      update[`roles.${myUid()}`] = firebase.firestore.FieldValue.delete();
      await db.collection(COLLECTIONS.SPACES).doc(sp.id).update(update);
      await store.reloadSpaces();
      const next = (store.state.spaces || [])[0];
      if (next) await store.switchSpace(next.id);
      Toast.success('Left space', sp.name || '');
      if (window.settingsPage) settingsPage.render();
    } catch (e) {
      console.error('leaveSpace error:', e);
      Toast.error('Could not leave', 'Check Firestore rules');
    }
  }

  async function saveUpi() {
    const v = document.getElementById('my-upi')?.value.trim() || '';
    if (v && !/^[\w.\-]{2,}@[a-zA-Z]{2,}/.test(v)) {
      Toast.error('Check UPI ID', 'It should look like name@bank');
      return;
    }
    try {
      await db.collection(COLLECTIONS.USERS).doc(myUid()).update({ upiId: v });
      store.updateProfile({ upiId: v });
      Toast.success('Saved', v ? 'UPI ID saved for settle links' : 'UPI ID cleared');
    } catch (e) {
      Toast.error('Could not save', 'Check connection / Firestore rules');
    }
  }

  function init() {
    updateChip();
    store.subscribe('spaces', () => updateChip());
    // Invite link arrival: ?invite=XXXXXX
    const params = new URLSearchParams(location.search);
    const code = params.get('invite');
    if (code && /^\d{6}$/.test(code)) {
      setTimeout(() => joinByCode(code, { silent: false }), 1200);
    }
  }

  return {
    init, updateChip, openSwitcher, switchTo,
    settingsSection, afterSettingsRender, loadActivity,
    createSpaceUI, createInvite, copyInvite, joinByCode, joinByCodeUI,
    setRoleUI, leaveSpace, saveUpi, logActivity,
    myRole, isViewer, memberName, others, memberExp
  };
})();

window.SpacesUI = SpacesUI;
