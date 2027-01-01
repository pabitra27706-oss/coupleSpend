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
    label.textContent = sp ? (sp.name || sp.type || 'Room') : 'Select room';
  }
  function openSwitcher() {
    const spaces = store.state.spaces || [];
    const body = `
      <div class="settings-row-desc" style="margin-bottom:10px">
        Your money is grouped into rooms. Switch to see only that
        room's transactions, balances and reports.
      </div>
      ${store.state.spacesError ? `
        <div class="settings-row-desc room-load-error" role="alert">
          We couldn't refresh rooms. Open Settings → Your rooms to retry.
        </div>` : ''}
      ${spaces.length ? spaces.map(sp => `
        <button class="btn ${sp.id === store.state.activeSpaceId ? 'btn-primary' : 'btn-secondary'} btn-full"
          style="margin-bottom:8px;justify-content:space-between"
          onclick="SpacesUI.switchTo('${sp.id}')">
          <span>${esc(sp.name || sp.type)}</span>
          <span class="badge">${esc(sp.type || '')} · ${(sp.memberIds || []).length} member(s)</span>
        </button>`).join('')
        : `<p class="text-sm text-muted">No rooms yet. Create one in Settings.</p>`}
      <button class="btn btn-ghost btn-full" onclick="Modal.close('modal-spaces'); router.navigate('settings')">
        Manage rooms &amp; invites in Settings
      </button>`;
    Modal.create({ id: 'modal-spaces', title: 'Switch room', body, position: 'bottom' });
    Modal.open('modal-spaces');
  }

  function openGuide() {
    const body = `
      <div class="settings-row-desc guide-intro">
        Use these steps to create a room, find it again, and add a partner.
      </div>
      <ol class="guide-steps">
        <li>
          <strong>Find your rooms</strong><br>
          Open <strong>Settings → People &amp; spaces → Your rooms</strong>.
          Every room appears there, including your first room. Tap a room to
          make it active; the header also shows the active room.
        </li>
        <li>
          <strong>Create a room</strong><br>
          In <strong>Your rooms</strong>, enter a name, choose Solo, Couple,
          Family, or Group, then tap <strong>Create room</strong>. The new room
          becomes active immediately.
        </li>
        <li>
          <strong>Add a partner</strong><br>
          Open the room you want to share, then go to
          <strong>People &amp; spaces → Add a partner to your room</strong>
          and tap <strong>Generate invite code</strong>. Tap
          <strong>Copy code + link</strong>, or share the QR, with your partner.
        </li>
        <li>
          <strong>Join from the partner's account</strong><br>
          Your partner opens <strong>Settings → People &amp; spaces → Join with
          an invite</strong>. Opening the link tries to join automatically;
          otherwise they enter the 6-digit code and tap <strong>Join</strong>.
        </li>
        <li>
          <strong>Need another code?</strong><br>
          Ask the room owner or a member to generate one. View-only members
          cannot generate invites. Existing couples can also use
          <strong>Advanced / legacy → link by User ID</strong>.
        </li>
      </ol>`;
    Modal.create({ id: 'modal-user-guide', title: 'Rooms & partners: quick guide', body, position: 'bottom' });
    Modal.open('modal-user-guide');
  }

  async function retryRooms() {
    try {
      const spaces = await store.reloadSpaces();
      if (spaces === null) {
        Toast.error('Rooms unavailable', 'Check your connection and try again');
      } else {
        Toast.success('Rooms refreshed', `${spaces.length} room${spaces.length === 1 ? '' : 's'} found`);
      }
    } catch (e) {
      console.error('reloadRooms error:', e);
      Toast.error('Rooms unavailable', 'Check your connection and try again');
    }
    if (window.settingsPage && router.getCurrent() === 'settings') settingsPage.render();
  }

  async function switchTo(spaceId) {
    try {
      Modal.close('modal-spaces');
      const switched = await store.switchSpace(spaceId);
      if (!switched) {
        Toast.error('Room unavailable', 'Refresh the room list and try again');
        return;
      }
      updateChip();
      Toast.success('Room switched', activeSpace()?.name || '');
      if (router.getCurrent() === 'settings' && window.settingsPage) settingsPage.render();
    } catch (e) {
      console.error('switchSpace error:', e);
      Toast.error('Could not switch room', 'Check your connection and try again');
    }
  }

  // ── Settings section ─────────────────────
  function settingsSection(legacyPartnerHtml = '') {
    const sp = activeSpace();
    const spaces = store.state.spaces || [];
    const members = store.state.spaceMembers || [];
    const role = myRole();
    const typeLabel = { solo: 'Solo — just me', couple: 'Couple — 2 people', family: 'Family', group: 'Group / trip / flatmates' };
    return `
    <div class="settings-section" id="spaces-section">
      <div class="settings-section-title">People &amp; spaces</div>
      <button class="btn btn-ghost btn-full guide-button" onclick="SpacesUI.openGuide()">
        How to add a partner or find a room
      </button>

      <div class="card">
        <div class="settings-row-info" style="margin-bottom:10px">
          <div class="settings-row-label">Active room</div>
          <div class="settings-row-desc">
            ${sp ? `${esc(sp.name || '')} · ${esc(typeLabel[sp.type] || sp.type || '')} · you are <strong>${esc(role)}</strong>`
                 : 'No room selected. Create a room below or choose an existing room.'}
          </div>
        </div>
        <div class="settings-row-label room-list-title">Your rooms</div>
        ${store.state.spacesError ? `
          <div class="settings-row-desc room-load-error" role="alert">
            We couldn't refresh the room list. Your saved rooms are still shown when available.
            <button class="btn btn-sm btn-ghost" onclick="SpacesUI.retryRooms()">Try again</button>
          </div>` : ''}
        ${spaces.length ? `
          <div id="room-list" class="room-list">
            ${spaces.map(s => `
              <button class="btn ${s.id === store.state.activeSpaceId ? 'btn-primary' : 'btn-secondary'} btn-full room-button"
                onclick="SpacesUI.switchTo('${s.id}')" aria-pressed="${s.id === store.state.activeSpaceId}">
                <span>${s.id === store.state.activeSpaceId ? '● ' : ''}${esc(s.name || s.type)}</span>
                <span class="badge">${esc(typeLabel[s.type] || s.type || 'Room')} · ${(s.memberIds || []).length} member(s)</span>
              </button>`).join('')}
          </div>`
          : `<div class="settings-row-desc empty-rooms">No rooms yet. Create your first room below.</div>`}

        <div class="input-group" style="margin-top:12px">
          <label class="input-label" for="space-name">New room name</label>
          <input class="input" id="space-name" placeholder="e.g. Goa Trip, Flat 302, Family" maxlength="40" />
        </div>
        <div class="input-group">
          <label class="input-label" for="space-type">Room type</label>
          <select class="input" id="space-type">
            ${Object.entries(typeLabel).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-secondary btn-full" id="create-space-btn" onclick="SpacesUI.createSpaceUI()">Create room</button>
      </div>

      <div class="card" id="invite-card">
        <div class="settings-row-label" style="margin-bottom:4px">Add a partner to your room</div>
        <div class="settings-row-desc" style="margin-bottom:10px">
          To get a code, tap <strong>Generate invite code</strong> below.
          Then share that code, link, or QR with your partner. It expires in
          7 days and works once.
        </div>
        ${sp
          ? (role !== 'viewer'
            ? `<button class="btn btn-primary btn-full" onclick="SpacesUI.createInvite()">Generate invite code</button>
               <div class="settings-row-desc invite-help">Your partner will enter this code under <strong>Join with an invite</strong> below.</div>
               <div id="invite-result" style="margin-top:10px"></div>`
            : `<div class="settings-row-desc">Your role is view-only. Ask the room owner or a member to generate an invite.</div>`)
          : `<div class="settings-row-desc">Create or select a room first. After it appears under <strong>Your rooms</strong>, select it and tap <strong>Generate invite code</strong> to get a code for your partner.</div>`}
        <div class="input-group invite-join-group">
          <div class="settings-row-label">Join with an invite</div>
          <div class="settings-row-desc" id="join-code-help">
            Ask the room owner to open <strong>Settings → People &amp; spaces →
            Add a partner to your room → Generate invite code</strong>. Then
            enter that code here, or open the invite link they shared.
          </div>
          <label class="input-label" for="join-code">Join a space with a code</label>
          <div style="display:flex;gap:8px">
            <input class="input" id="join-code" placeholder="Enter 6-digit code" maxlength="6" inputmode="numeric" aria-describedby="join-code-help" style="flex:1" />
            <button class="btn btn-secondary" onclick="SpacesUI.joinByCodeUI()">Join</button>
          </div>
        </div>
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
      </div>` : ''}

      ${legacyPartnerHtml}

      ${sp ? `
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
      mount.innerHTML = `<div class="settings-row-desc">Activity is unavailable right now. Try again later.</div>`;
    }
  }
  function tsMs(v) { try { return v?.toDate ? v.toDate().getTime() : 0; } catch (e) { return 0; } }
  function fmtDate(v) { const ms = tsMs(v); return ms ? new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''; }

  // ── Actions ──────────────────────────────
  async function createSpaceUI() {
    const name = document.getElementById('space-name')?.value.trim();
    const type = document.getElementById('space-type')?.value || 'group';
    const button = document.getElementById('create-space-btn');
    const uid = myUid();
    if (!uid) {
      Toast.error('Sign in required', 'Sign in before creating a room');
      return;
    }
    if (isViewer()) {
      Toast.error('View-only', 'Ask the room owner to create a room for you');
      return;
    }
    if (button) {
      button.disabled = true;
      button.textContent = 'Creating…';
    }
    const spaceName = name || ({ solo: 'Personal', couple: 'Couple Space', family: 'Family', group: 'Group' }[type] || 'Room');
    let ref;
    try {
      ref = await db.collection(COLLECTIONS.SPACES).add({
        name: spaceName,
        type, ownerId: uid, memberIds: [uid], roles: { [uid]: 'owner' },
        defaultSplit: { mode: 'equal', percents: {}, shares: {} },
        currency: store.state.profile?.currency || 'USD', legacy: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (e) {
      // Only a failed write belongs here. A later refresh failure must not
      // make the user retry and accidentally create a duplicate room.
      console.error('createSpace error:', e);
      Toast.error('Could not create room', 'Check your connection and try again');
      if (button) {
        button.disabled = false;
        button.textContent = 'Create room';
      }
      return;
    }

    const created = {
      id: ref.id, name: spaceName, type, ownerId: uid,
      memberIds: [uid], roles: { [uid]: 'owner' }, legacy: false,
      defaultSplit: { mode: 'equal', percents: {}, shares: {} },
      currency: store.state.profile?.currency || 'USD'
    };
    // Show the successful write immediately, even if the list read is slow.
    store.registerSpace(created);
    let listIncludesCreated = false;
    try {
      const spaces = await store.reloadSpaces();
      listIncludesCreated = Array.isArray(spaces)
        && spaces.some(space => space.id === ref.id);
      if (!listIncludesCreated) store.registerSpace(created);
    } catch (e) {
      // Keep the locally registered room if the server list is unavailable.
      console.warn('Room list refresh skipped:', e?.code || e?.message);
      store.registerSpace(created);
    }

    let opened = false;
    try {
      opened = await store.switchSpace(ref.id, { force: true });
    } catch (e) {
      console.warn('Open created room skipped:', e?.code || e?.message);
    }

    if (opened) {
      Toast.success(
        'Room created',
        listIncludesCreated
          ? `${spaceName} is now active. Find it in Your rooms or the header space menu.`
          : `${spaceName} is active on this device. Refresh when your connection is available to sync the room list.`
      );
    } else {
      Toast.warning(
        'Room created',
        `${spaceName} was saved and is listed under Your rooms. Tap it to open it.`
      );
    }
    if (window.settingsPage) settingsPage.render();
    if (button) {
      button.disabled = false;
      button.textContent = 'Create room';
    }
  }

  function inviteLink(code) {
    const pathname = location.pathname || '/';
    const directory = pathname.endsWith('/')
      ? pathname
      : (pathname.slice(0, pathname.lastIndexOf('/') + 1) || '/');
    return `${location.origin}${directory}app.html?invite=${encodeURIComponent(code)}`;
  }

  function randomCode() {
    const arr = new Uint32Array(1);
    (window.crypto || Math).getRandomValues ? window.crypto.getRandomValues(arr) : arr.fill(Date.now() % 1000000);
    return String(arr[0] % 1000000).padStart(6, '0');
  }

  function timeMs(value) {
    if (!value) return 0;
    if (typeof value === 'number') return value;
    if (typeof value.toMillis === 'function') return value.toMillis();
    if (typeof value.toDate === 'function') return value.toDate().getTime();
    return 0;
  }

  function inviteExpiryMs(data) {
    return timeMs(data?.expiresAt) || timeMs(data?.expiresAtMs) || 0;
  }

  function isPermissionFailure(err) {
    return err?.code === 'permission-denied'
      || /permission.*denied|missing or insufficient permissions/i.test(err?.message || '');
  }

  function showSpacesError(err, title, fallback) {
    if (isPermissionFailure(err)) {
      Toast.error(title, 'You do not have permission for this action. Ask the room owner for access.');
    } else {
      Toast.error(title, fallback);
    }
  }

  async function createInvite() {
    const sp = activeSpace();
    if (!sp) { Toast.error('No room selected', 'Create or select a room first, then tap Generate invite code'); return; }
    if (isViewer()) { Toast.error('View-only', 'Only members can invite'); return; }
    try {
      const code = randomCode();
      const expiresMs = Date.now() + 7 * 24 * 60 * 60 * 1000;
      await db.collection(COLLECTIONS.INVITES).add({
        code,
        spaceId: sp.id,
        createdBy: myUid(),
        // Timestamp for rules; expiresAtMs keeps older numeric invites
        // readable by the client during the transition.
        expiresAt: firebase.firestore.Timestamp.fromMillis(expiresMs),
        expiresAtMs: expiresMs,
        usedAt: null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      const link = inviteLink(code);
      const mount = document.getElementById('invite-result');
      if (mount) {
        mount.innerHTML = `
          <div style="text-align:center;padding:12px;border:1px dashed var(--border);border-radius:12px">
            <div class="settings-row-desc">Invite ready for ${esc(sp.name || 'this room')} (7 days, single use)</div>
            <div class="settings-row-desc">Share this code with your partner. They can enter it under Join with an invite.</div>
            <div style="font-size:32px;font-weight:800;letter-spacing:8px">${esc(code)}</div>
            <div id="invite-qr" style="display:flex;justify-content:center;margin:8px 0"></div>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
              <button class="btn btn-sm btn-secondary" onclick="SpacesUI.copyInvite('${esc(code)}','${esc(link)}')">Copy code + link</button>
              <a class="btn btn-sm btn-secondary" target="_blank" rel="noopener"
                 href="https://wa.me/?text=${encodeURIComponent(`Join my CoupleSpend space "${sp.name || ''}" — code ${code} or open: ${link}`)}">WhatsApp</a>
            </div>
          </div>`;
        try {
          if (window.qrcode) {
            const qr = window.qrcode(0, 'M');
            qr.addData(link); qr.make();
            const qm = document.getElementById('invite-qr');
            if (qm) qm.innerHTML = qr.createImgTag(4, 8);
          }
        } catch (e) { console.warn('QR skipped:', e?.message); }
      }
      Toast.success('Invite ready', `Code ${code} — share it with your partner`);
      logActivity('created an invite', {});
    } catch (e) {
      console.error('createInvite error:', e);
      showSpacesError(e, 'Could not create invite', 'Check your connection and try again');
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
    const fail = (title, message) => {
      if (!opts.silent) Toast.error(title, message);
      return false;
    };
    if (!/^\d{6}$/.test(code)) return fail('Invalid code', 'Enter the 6-digit code');

    try {
      const snap = await db.collection(COLLECTIONS.INVITES).where('code', '==', code).limit(1).get();
      if (snap.empty) return fail('Not found', 'That code does not exist');
      const inv = snap.docs[0];
      const data = inv.data();
      if (data.usedAt) return fail('Already used', 'This invite was already used');
      const expiresMs = inviteExpiryMs(data);
      if (!expiresMs) return fail('Invalid invite', 'This invite has no valid expiry');
      if (Date.now() > expiresMs) return fail('Expired', 'Ask for a new invite code');

      const uid = myUid();
      if (!uid) return fail('Sign in required', 'Sign in before joining a space');
      const spaceRef = db.collection(COLLECTIONS.SPACES).doc(data.spaceId);
      const proofRef = spaceRef.collection('joins').doc(uid);

      // D1: the proof is short-lived and rules check the invite before
      // allowing the space read or the self-join write. No data collection
      // is opened to non-members.
      const proofExpiry = Math.min(expiresMs, Date.now() + 15 * 60 * 1000);
      await proofRef.set({
        uid,
        spaceId: data.spaceId,
        inviteId: inv.id,
        code,
        expiresAt: firebase.firestore.Timestamp.fromMillis(proofExpiry),
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      const spaceDoc = await spaceRef.get();
      if (!spaceDoc.exists) return fail('Space gone', 'This space no longer exists');
      const space = spaceDoc.data();

      if ((space.memberIds || []).includes(uid)) {
        store.registerSpace({ ...space, id: data.spaceId });
        await proofRef.delete().catch(() => {});
        try { await store.refreshSpace(data.spaceId); } catch (e) {
          console.warn('Already-member refresh skipped:', e?.code || e?.message);
        }
        if (!opts.silent) Toast.info('Already a member', space.name || '');
        return true;
      }

      const spaceUpdate = {
        memberIds: firebase.firestore.FieldValue.arrayUnion(uid),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      spaceUpdate[`roles.${uid}`] = 'member';
      if (space.type === 'solo') spaceUpdate.type = 'couple';

      // Membership and invite consumption commit together. If either rules
      // check fails, neither half of the join is left behind.
      const batch = db.batch();
      batch.update(spaceRef, spaceUpdate);
      batch.update(inv.reference, {
        usedAt: firebase.firestore.FieldValue.serverTimestamp(),
        usedBy: uid
      });
      await batch.commit();
      const joinedSpace = {
        ...space,
        id: data.spaceId,
        memberIds: [...new Set([...(space.memberIds || []), uid])],
        roles: { ...(space.roles || {}), [uid]: 'member' },
        type: space.type === 'solo' ? 'couple' : space.type
      };
      // The membership write succeeded; keep the room available even if the
      // subsequent list refresh cannot complete.
      store.registerSpace(joinedSpace);
      await proofRef.delete().catch(() => {});

      try {
        await db.collection(COLLECTIONS.NOTIFICATIONS).add({
          toUserId: space.ownerId,
          fromUserId: uid,
          type: 'space_joined',
          title: 'New space member',
          message: `${store.state.profile?.name || 'Someone'} joined "${space.name || 'a space'}"`,
          isRead: false,
          data: { spaceId: data.spaceId },
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      } catch (e) { /* non-fatal */ }

      try { await store.refreshSpace(data.spaceId); } catch (e) {
        console.warn('Post-join refresh skipped:', e?.code || e?.message);
      }
      if (!opts.silent) Toast.success('Joined!', `Welcome to "${space.name || 'the space'}"`);
      logActivity('joined the space', {});
      return true;
    } catch (e) {
      console.error('joinByCode error:', e);
      if (!opts.silent) {
        showSpacesError(e, 'Could not join', 'Check the code, connection, and try again');
      }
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
      Toast.error('Could not save role', 'Check your connection and try again');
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
      Toast.error('Could not leave room', 'Check your connection and try again');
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
      Toast.error('Could not save', 'Check your connection and try again');
    }
  }

  function init() {
    updateChip();
    store.subscribe('spaces', () => updateChip());
    // Invite link arrival: ?invite=XXXXXX
    const params = new URLSearchParams(location.search);
    const code = params.get('invite');
    if (code && /^\d{6}$/.test(code)) {
      setTimeout(async () => {
        const joined = await joinByCode(code, { silent: false });
        if (joined && window.settingsPage && router.getCurrent() === 'settings') {
          settingsPage.render();
        }
      }, 1200);
    }
  }

  return {
    init, updateChip, openSwitcher, openGuide, switchTo, retryRooms,
    settingsSection, afterSettingsRender, loadActivity,
    createSpaceUI, createInvite, inviteLink, copyInvite, joinByCode, joinByCodeUI,
    setRoleUI, leaveSpace, saveUpi, logActivity,
    myRole, isViewer, memberName, others, memberExp
  };
})();

window.SpacesUI = SpacesUI;
