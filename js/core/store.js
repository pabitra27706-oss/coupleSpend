// ─────────────────────────────────────────
//  App State Manager
//  CoupleSpend App
// ─────────────────────────────────────────

const store = (() => {

  // ── Private State ──────────────────────
  const state = {
    user:            null,   // Firebase auth user
    profile:         null,   // Firestore user doc
    partnerProfile:  null,   // Partner's Firestore doc
    transactions:    [],     // Current user transactions
    partnerTxns:     [],     // Partner transactions
    spaces:          [],     // My spaces (W1)
    spacesError:     false,  // Room list could not be refreshed; keep known rooms
    activeSpace:     null,   // Active space doc or null (legacy fallback)
    activeSpaceId:   null,
    spaceMembers:    [],     // Member profiles of active space (one-shot)
    spaceTxns:       [],     // All visible txns in active space/month
    budgets:         [],     // Current month budgets
    recurring:       [],     // Recurring transactions
    notifications:   [],     // Unread notifications
    currentMonth:    '',     // e.g. "2024-01"
    isLoading:       false,
    listeners:       {}      // Firestore listeners
  };

  // ── Subscribers ────────────────────────
  const subscribers = {};

  // ── Subscribe to state changes ─────────
  function subscribe(key, callback) {
    if (!subscribers[key]) subscribers[key] = [];
    subscribers[key].push(callback);
    return () => {
      subscribers[key] = subscribers[key]
        .filter(cb => cb !== callback);
    };
  }

  // ── Notify subscribers ─────────────────
  function notify(key) {
    if (subscribers[key]) {
      subscribers[key].forEach(cb => cb(state[key]));
    }
  }

  // ── Set state helper ───────────────────
  function setState(key, value) {
    state[key] = value;
    notify(key);
  }

  // ── Initialize store ───────────────────
  async function init(firebaseUser) {
    setState('user', firebaseUser);

    // ── Smart month detection ──────────────
    // Try to find the most recent transaction month.
    // Falls back to current calendar month if none found
    // or if the index is not yet created.
    try {
      const recentSnap = await db
        .collection(COLLECTIONS.TRANSACTIONS)
        .where('userId', '==', firebaseUser.uid)
        .orderBy('date', 'desc')
        .limit(1)
        .get();

      if (!recentSnap.empty) {
        const lastMonth = recentSnap.docs[0].data().month;
        if (lastMonth) {
          state.currentMonth = lastMonth;
          console.log('📅 Auto-detected month:', lastMonth);
        } else {
          setCurrentMonthFallback();
        }
      } else {
        setCurrentMonthFallback();
      }
    } catch (err) {
      // Index not ready yet or permission error —
      // fall back silently to current month
      console.warn('📅 Month detection fallback:', err.message);
      setCurrentMonthFallback();
    }

    // Load user profile
    await loadProfile(firebaseUser.uid);
    mergeCustomCategories();

    // E1: complete a pending legacy link before choosing a space.
    // The couple document also carries the space shared by the link.
    const linkResult = await checkPendingLink(firebaseUser.uid);

    // W1: resolve spaces (creates the legacy solo/couple space once;
    // falls back to legacy partner mode if spaces query fails, e.g.
    // firestore.rules not yet deployed for the spaces collection).
    await _ensureActiveSpace(firebaseUser.uid);

    // If the other account initiated a link, prefer the space recorded
    // on that link. This avoids leaving two new accounts in separate
    // solo spaces after a successful legacy link.
    if (linkResult?.spaceId) {
      const preferred = (state.spaces || []).find(s => s.id === linkResult.spaceId);
      if (preferred && preferred.id !== state.activeSpaceId) {
        state.activeSpace = preferred;
        state.activeSpaceId = preferred.id;
        updateProfile({ activeSpaceId: preferred.id });
        notify('spaces');
        try {
          await db.collection(COLLECTIONS.USERS).doc(firebaseUser.uid)
            .update({ activeSpaceId: preferred.id });
        } catch (e) {
          console.warn('Persist linked space skipped:', e?.code || e?.message);
        }
      }
    }

    await _loadMemberProfiles();

    // Load initial data
    if (state.activeSpace) {
      await Promise.all([
        _loadSpaceData(state.currentMonth),
        loadBudgets(firebaseUser.uid, state.currentMonth),
        loadRecurring(firebaseUser.uid),
        loadNotifications(firebaseUser.uid)
      ]);
    } else {
      await Promise.all([
        loadTransactions(firebaseUser.uid, state.currentMonth),
        loadBudgets(firebaseUser.uid, state.currentMonth),
        loadRecurring(firebaseUser.uid),
        loadNotifications(firebaseUser.uid)
      ]);
      if (state.profile?.partnerId) {
        await Promise.all([
          loadPartnerProfile(state.profile.partnerId),
          loadPartnerTransactions(state.profile.partnerId, state.currentMonth)
        ]);
      }
      setState('spaceTxns', [...state.transactions, ...state.partnerTxns]);
    }

    // Start real-time listeners
    startListeners(firebaseUser.uid);
  }

  // ── E1: legacy link completion ─────────
  // Read both directions separately. Single-field queries keep this
  // Spark-safe (no composite index) and the rules can prove each query
  // from userA/userB instead of relying on a document-ID string.
  async function _readCoupleDocs(uid) {
    const docs = [];
    let found = false;
    let failed = false;
    for (const field of ['userA', 'userB']) {
      try {
        const snap = await db.collection(COLLECTIONS.COUPLE)
          .where(field, '==', uid).limit(10).get();
        found = found || !snap.empty;
        snap.docs.forEach(doc => {
          if (!docs.some(existing => existing.id === doc.id)) docs.push(doc);
        });
      } catch (err) {
        failed = true;
        console.warn('Couple link lookup skipped:', err?.code || err?.message);
      }
    }
    return { docs, found, failed };
  }

  function _coupleId(a, b) {
    return [a, b].sort().join('_');
  }

  // Complete the partner side of the old User-ID flow. New link writes
  // include status/spaceId; old couple documents without status are still
  // understood so an existing one-sided link can be repaired.
  async function checkPendingLink(uid) {
    const result = { changed: false, spaceId: null, found: false };
    if (!uid || !state.profile) return result;

    const lookup = await _readCoupleDocs(uid);
    result.found = lookup.found;

    for (const doc of lookup.docs) {
      const data = doc.data();
      const otherId = data.userA === uid ? data.userB : data.userA;
      if (!otherId || otherId === uid) continue;
      const status = data.status || (data.linkedBy ? 'pending' : 'linked');

      if (status === 'unlinked') {
        // An unlink is a tombstone, not a deleted audit trail. It lets the
        // other account clear a stale partnerId on its next app open.
        if (state.profile?.partnerId === otherId) {
          try {
            await db.collection(COLLECTIONS.USERS).doc(uid).update({ partnerId: null });
            updateProfile({ partnerId: null });
            setState('partnerProfile', null);
            setState('partnerTxns', []);
            result.changed = true;
          } catch (err) {
            console.warn('Pending unlink completion failed:', err?.code || err?.message);
          }
        }
        continue;
      }

      if (status !== 'pending' && status !== 'linked') continue;
      if (data.spaceId) result.spaceId = data.spaceId;

      const currentPartner = state.profile?.partnerId;
      if (currentPartner && currentPartner !== otherId) continue;
      if (currentPartner === otherId) continue;

      let otherSnap;
      try {
        otherSnap = await db.collection(COLLECTIONS.USERS).doc(otherId).get();
      } catch (err) {
        console.warn('Linked profile lookup skipped:', err?.code || err?.message);
        continue;
      }
      if (!otherSnap.exists) continue;
      const other = otherSnap.data();
      // Never overwrite an existing different partner link.
      if (other.partnerId && other.partnerId !== uid) continue;

      try {
        await db.collection(COLLECTIONS.USERS).doc(uid).update({ partnerId: otherId });
        updateProfile({ partnerId: otherId });
        if (data.spaceId) updateProfile({ activeSpaceId: data.spaceId });
        result.changed = true;
        if (status === 'pending' || !data.status) {
          await doc.ref.update({
            status: 'linked',
            completedBy: uid,
            linkedAt: firebase.firestore.FieldValue.serverTimestamp()
          }).catch(err => console.warn('Link status update skipped:', err?.code || err?.message));
        }
      } catch (err) {
        console.warn('Pending link completion failed:', err?.code || err?.message);
      }
    }

    // Repair a pre-E1 one-sided link when no couple document exists.
    // This is additive metadata only; no transactions or profiles are reset.
    if (!lookup.found && !lookup.failed && state.profile?.partnerId) {
      const otherId = state.profile.partnerId;
      try {
        const otherSnap = await db.collection(COLLECTIONS.USERS).doc(otherId).get();
        if (otherSnap.exists && otherId !== uid) {
          const other = otherSnap.data();
          if (!other.partnerId || other.partnerId === uid) {
            let savedSpace = null;
            try { savedSpace = localStorage.getItem('cs_active_space'); } catch (e) {}
            const spaceId = state.profile.activeSpaceId || savedSpace || null;
            const [userA, userB] = [uid, otherId].sort();
            await db.collection(COLLECTIONS.COUPLE).doc(_coupleId(uid, otherId)).set({
              userA, userB, linkedBy: uid, status: 'pending', spaceId,
              createdAt: firebase.firestore.FieldValue.serverTimestamp(),
              linkedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
            result.found = true;
            result.spaceId = spaceId;
          }
        }
      } catch (err) {
        console.warn('Legacy link repair skipped:', err?.code || err?.message);
      }
    }
    return result;
  }

  // ── Fallback: use current calendar month ──
  function setCurrentMonthFallback() {
    const now = new Date();
    state.currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    console.log('📅 Using current month:', state.currentMonth);
  }

  // ── Load Profile ───────────────────────
  async function loadProfile(uid) {
    try {
      const doc = await db
        .collection(COLLECTIONS.USERS)
        .doc(uid)
        .get();

      if (doc.exists) {
        setState('profile', { id: doc.id, ...doc.data() });
      }
    } catch (err) {
      console.error('Load profile error:', err);
    }
  }

  // ── Load Partner Profile ───────────────
  async function loadPartnerProfile(partnerId) {
    try {
      const doc = await db
        .collection(COLLECTIONS.USERS)
        .doc(partnerId)
        .get();

      if (doc.exists) {
        setState('partnerProfile', { id: doc.id, ...doc.data() });
      }
    } catch (err) {
      console.error('Load partner profile error:', err);
    }
  }

  // ── W1: Spaces core ────────────────────
  function mergeCustomCategories() {
    try {
      (state.profile?.customCategories || []).forEach(c => {
        if (c && c.id && !CATEGORIES.some(x => x.id === c.id)) {
          CATEGORIES.push({ id: c.id, label: c.label || c.id, color: c.color || '#94a3b8', icon: c.icon || 'other' });
        }
      });
    } catch (e) { console.warn('Custom categories merge skipped:', e?.message); }
  }

  function effectiveMemberIds() {
    const sp = state.activeSpace;
    const uid = state.user?.uid || state.profile?.uid || state.profile?.id;
    let ids = sp ? [...(sp.memberIds || [])] : [];
    if (uid && !ids.includes(uid)) ids.unshift(uid);
    // Legacy couple fallback: a migrated (legacy) space always includes
    // the linked partner even if their doc was never added to memberIds.
    if (sp?.legacy && state.profile?.partnerId && !ids.includes(state.profile.partnerId)) {
      ids.push(state.profile.partnerId);
    }
    return ids;
  }

  function belongsToActiveSpace(t) {
    if (!t) return false;
    const sp = state.activeSpace;
    if (!sp) return true; // legacy fallback mode: everything own/partner visible
    if (t.spaceId) return t.spaceId === sp.id;
    return !!sp.legacy; // pre-W1 transactions belong to the legacy space only
  }

  async function _loadSpaces(uid) {
    try {
      const snap = await db.collection(COLLECTIONS.SPACES)
        .where('memberIds', 'array-contains', uid).get();
      state.spacesError = false;
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
      // A failed read is not evidence that the user has no rooms. Keep the
      // last known list and let the UI offer a retry instead of hiding it.
      state.spacesError = true;
      console.warn('Load spaces failed:', err?.code || err?.message);
      return null;
    }
  }

  async function _ensureActiveSpace(uid) {
    const spaces = await _loadSpaces(uid);
    if (spaces === null) {
      // Preserve any rooms already held locally. A later retry can reconcile
      // the server list without making existing rooms disappear.
      notify('spaces');
      return;
    }
    state.spacesError = false;
    if (!spaces.length) {
      // One-time migration: legacy couple -> couple space, else solo space.
      try {
        const partnerId = state.profile?.partnerId || null;
        const type = partnerId ? 'couple' : 'solo';
        const memberIds = partnerId ? [uid, partnerId] : [uid];
        const roles = { [uid]: 'owner' };
        if (partnerId) roles[partnerId] = 'member';
        const ref = await db.collection(COLLECTIONS.SPACES).add({
          name: partnerId
            ? `${state.profile?.name || 'Me'} & Partner`
            : 'Personal',
          type, ownerId: uid, memberIds, roles,
          defaultSplit: { mode: 'equal', percents: {}, shares: {} },
          currency: state.profile?.currency || 'USD',
          legacy: true,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        const created = { id: ref.id, type, ownerId: uid, memberIds, roles, legacy: true,
          name: partnerId ? 'Couple Space' : 'Personal' };
        setState('spaces', [created]);
        state.activeSpace = created; state.activeSpaceId = ref.id;
        notify('spaces');
        return;
      } catch (err) {
        console.warn('Create legacy space failed:', err?.code || err?.message);
        state.spacesError = true;
        notify('spaces');
        return;
      }
    }
    setState('spaces', spaces);
    let saved = null;
    try { saved = localStorage.getItem('cs_active_space'); } catch (e) {}
    const pick = spaces.find(s => s.id === state.profile?.activeSpaceId)
      || spaces.find(s => s.id === saved)
      || spaces.find(s => s.legacy)
      || spaces[0];
    state.activeSpace = pick; state.activeSpaceId = pick.id;
    notify('spaces');
  }

  async function _loadMemberProfiles() {
    const uid = state.user?.uid;
    const ids = effectiveMemberIds();
    const members = [];
    for (const mid of ids) {
      if (mid === uid) { members.push({ id: uid, ...(state.profile || {}) }); continue; }
      try {
        const doc = await db.collection(COLLECTIONS.USERS).doc(mid).get();
        if (doc.exists) members.push({ id: doc.id, ...doc.data() });
        else members.push({ id: mid, name: 'Member' });
      } catch (e) {
        members.push({ id: mid, name: mid === state.profile?.partnerId ? (state.profile?.partnerName || 'Partner') : 'Member' });
      }
    }
    setState('spaceMembers', members);
    const firstOther = members.find(m => m.id !== uid) || null;
    setState('partnerProfile', firstOther);
  }

  async function _loadSpaceData(month) {
    const uid = state.user?.uid;
    if (!state.activeSpace) {
      await loadTransactions(uid, month);
      if (state.profile?.partnerId) await loadPartnerTransactions(state.profile.partnerId, month);
      setState('spaceTxns', [...state.transactions, ...state.partnerTxns]);
      return;
    }
    const ids = effectiveMemberIds();
    let all = [];
    for (const mid of ids) {
      try {
        const snap = await db.collection(COLLECTIONS.TRANSACTIONS)
          .where('userId', '==', mid).where('month', '==', month)
          .orderBy('date', 'desc').get();
        all.push(...snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error('Space txn load failed for member:', err?.code || err?.message);
      }
    }
    const seen = new Set();
    all = all.filter(t => {
      if (seen.has(t.id)) return false; seen.add(t.id);
      if (!belongsToActiveSpace(t)) return false;
      if (t.isPrivate && t.userId !== uid) return false; // private = creator only
      return true;
    }).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    setState('spaceTxns', all);
    setState('transactions', all.filter(t => t.userId === uid));
    setState('partnerTxns', all.filter(t => t.userId !== uid));
  }

  // Add a newly written room to the local list immediately. The next
  // reload can replace this with the server version without losing it.
  function registerSpace(space) {
    if (!space?.id) return;
    const spaces = (state.spaces || []).filter(s => s.id !== space.id);
    spaces.push(space);
    setState('spaces', spaces);
  }

  async function reloadSpaces() {
    const uid = state.user?.uid;
    if (!uid) {
      state.spacesError = true;
      notify('spaces');
      return null;
    }
    const spaces = await _loadSpaces(uid);
    if (spaces !== null) setState('spaces', spaces);
    const current = (state.spaces || []).find(s => s.id === state.activeSpaceId);
    if (current) { state.activeSpace = current; }
    await _loadMemberProfiles();
    notify('spaces');
    return spaces;
  }

  // Reload after a link/join/unlink changed membership. Unlike a plain
  // switchSpace call this also works when the space id did not change,
  // and falls back to another space (or legacy mode) after leaving one.
  async function refreshSpace(spaceId) {
    const uid = state.user?.uid;
    if (!uid) return false;
    stopListeners();
    // Never leave the previous shared month/listeners on screen while a
    // membership refresh is in flight or fails. This matters after unlink.
    setState('spaceTxns', []);
    setState('partnerTxns', []);
    const spaces = await reloadSpaces();

    if (spaces === null) {
      // Do not turn a failed read into an empty room list. The list remains
      // available for retry/selection while shared data is cleared for safety.
      state.spacesError = true;
      state.activeSpace = null;
      state.activeSpaceId = null;
      setState('spaceMembers', []);
      setState('transactions', []);
      updateProfile({ activeSpaceId: null });
      try { localStorage.removeItem('cs_active_space'); } catch (e) {}
      // Only the owner's own month is retried. No partner/space listener is
      // restarted until a subsequent refresh has verified membership.
      await loadTransactions(uid, state.currentMonth);
      notify('spaces');
      return false;
    }

    let selected = (state.spaces || []).find(s => s.id === spaceId) || null;
    if (!selected && spaces !== null) {
      selected = (state.spaces || [])[0] || null;
    }
    state.activeSpace = selected;
    state.activeSpaceId = selected?.id || null;
    updateProfile({ activeSpaceId: state.activeSpaceId });
    try {
      if (state.activeSpaceId) localStorage.setItem('cs_active_space', state.activeSpaceId);
      else localStorage.removeItem('cs_active_space');
    } catch (e) {}
    try {
      await db.collection(COLLECTIONS.USERS).doc(uid)
        .update({ activeSpaceId: state.activeSpaceId });
    } catch (e) {
      console.warn('Persist refreshed space skipped:', e?.code || e?.message);
    }

    await _loadMemberProfiles();
    if (state.activeSpace) {
      await _loadSpaceData(state.currentMonth);
    } else {
      await loadTransactions(uid, state.currentMonth);
      if (state.profile?.partnerId) {
        await loadPartnerTransactions(state.profile.partnerId, state.currentMonth);
      }
      setState('spaceTxns', [...state.transactions, ...state.partnerTxns]);
    }
    startListeners(uid);
    notify('spaces');
    return !!selected && selected.id === spaceId;
  }

  async function switchSpace(spaceId, options = {}) {
    const sp = (state.spaces || []).find(s => s.id === spaceId);
    if (!sp) return false;
    if (!options.force && spaceId === state.activeSpaceId) return true;
    stopListeners();
    state.activeSpace = sp; state.activeSpaceId = spaceId;
    try { localStorage.setItem('cs_active_space', spaceId); } catch (e) {}
    updateProfile({ activeSpaceId: spaceId });
    try { await db.collection(COLLECTIONS.USERS).doc(state.user.uid).update({ activeSpaceId: spaceId }); }
    catch (e) { console.warn('Persist activeSpaceId skipped:', e?.code || e?.message); }
    await _loadMemberProfiles();
    await _loadSpaceData(state.currentMonth);
    startListeners(state.user.uid);
    notify('spaces');
    return true;
  }

  // ── Load Transactions ──────────────────
  async function loadTransactions(uid, month) {
    try {
      const snap = await db
        .collection(COLLECTIONS.TRANSACTIONS)
        .where('userId', '==', uid)
        .where('month', '==', month)
        .orderBy('date', 'desc')
        .get();

      const txns = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setState('transactions', txns);
    } catch (err) {
      console.error('Load transactions error:', err);
    }
  }

  // ── Load Partner Transactions ──────────
  async function loadPartnerTransactions(partnerId, month) {
    try {
      const snap = await db
        .collection(COLLECTIONS.TRANSACTIONS)
        .where('userId', '==', partnerId)
        .where('month', '==', month)
        .orderBy('date', 'desc')
        .get();

      const txns = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setState('partnerTxns', txns);
    } catch (err) {
      console.error('Load partner transactions error:', err);
    }
  }

  // ── Load Budgets ───────────────────────
  async function loadBudgets(uid, month) {
    try {
      const snap = await db
        .collection(COLLECTIONS.BUDGETS)
        .where('userId', '==', uid)
        .where('month', '==', month)
        .get();

      const budgets = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setState('budgets', budgets);
    } catch (err) {
      console.error('Load budgets error:', err);
    }
  }

  // ── Load Recurring ─────────────────────
  async function loadRecurring(uid) {
    try {
      const snap = await db
        .collection(COLLECTIONS.RECURRING)
        .where('userId', '==', uid)
        .where('isActive', '==', true)
        .get();

      const recurring = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setState('recurring', recurring);
    } catch (err) {
      console.error('Load recurring error:', err);
    }
  }

  // ── Load Notifications ─────────────────
  async function loadNotifications(uid) {
    try {
      const snap = await db
        .collection(COLLECTIONS.NOTIFICATIONS)
        .where('toUserId', '==', uid)
        .where('isRead', '==', false)
        .orderBy('createdAt', 'desc')
        .limit(20)
        .get();

      const notifs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setState('notifications', notifs);
      updateNotifBadge(notifs.length);
    } catch (err) {
      console.error('Load notifications error:', err);
    }
  }

  // ── Real-time Listeners ────────────────
  function startListeners(uid) {
    // Transactions listener
    state.listeners.transactions = db
      .collection(COLLECTIONS.TRANSACTIONS)
      .where('userId', '==', uid)
      .where('month', '==', state.currentMonth)
      .orderBy('date', 'desc')
      .onSnapshot((snap) => {
        let txns = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        txns = txns.filter(t => belongsToActiveSpace(t));
        setState('transactions', txns);
        if (state.activeSpace) {
          setState('spaceTxns', [...txns, ...state.partnerTxns]);
        }
      }, err => console.error('Txn listener:', err));

    // Notifications listener
    state.listeners.notifications = db
      .collection(COLLECTIONS.NOTIFICATIONS)
      .where('toUserId', '==', uid)
      .where('isRead', '==', false)
      .onSnapshot((snap) => {
        const notifs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setState('notifications', notifs);
        updateNotifBadge(notifs.length);
      }, err => console.error('Notif listener:', err));

    // Partner transactions listener (if linked)
    if (state.profile?.partnerId) {
      state.listeners.partnerTxns = db
        .collection(COLLECTIONS.TRANSACTIONS)
        .where('userId', '==', state.profile.partnerId)
        .where('month', '==', state.currentMonth)
        .orderBy('date', 'desc')
        .onSnapshot((snap) => {
          let txns = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          const uid = state.user?.uid;
          txns = txns.filter(t => belongsToActiveSpace(t) && !(t.isPrivate && t.userId !== uid));
          setState('partnerTxns', txns);
          if (state.activeSpace) {
            setState('spaceTxns', [...state.transactions, ...txns]);
          }
        }, err => console.error('Partner txn listener:', err));
    }
  }

  // ── Stop all listeners ─────────────────
  function stopListeners() {
    Object.values(state.listeners).forEach(unsub => {
      if (typeof unsub === 'function') unsub();
    });
    state.listeners = {};
  }

  // ── Change Month ───────────────────────
  async function changeMonth(month) {
    state.currentMonth = month;

    // Stop existing listeners
    stopListeners();

    // Reload data for new month
    const uid = state.user.uid;
    await Promise.all([
      state.activeSpace ? _loadSpaceData(month) : loadTransactions(uid, month),
      loadBudgets(uid, month)
    ]);

    if (!state.activeSpace && state.profile?.partnerId) {
      await loadPartnerTransactions(state.profile.partnerId, month);
    }

    // Restart listeners with new month
    startListeners(uid);
    notify('currentMonth');
  }

  // ── Update profile locally ─────────────
  function updateProfile(data) {
    setState('profile', { ...state.profile, ...data });
  }

  // ── Helpers ────────────────────────────
  function updateNotifBadge(count) {
    const badge = document.getElementById('notif-badge');
    if (!badge) return;
    if (count > 0) {
      badge.textContent = count > 9 ? '9+' : count;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  // ── Get computed values ────────────────
  function getTotalSpend(transactions) {
    return transactions
      .filter(t => t.type === 'expense' && !t.isTransfer)
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  }

  function getTotalIncome(transactions) {
    return transactions
      .filter(t => t.type === 'income' && !t.isTransfer)
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  }

  function getSpendByCategory(transactions) {
    const map = {};
    transactions
      .filter(t => t.type === 'expense' && !t.isTransfer)
      .forEach(t => {
        if (!map[t.category]) map[t.category] = 0;
        map[t.category] += t.amount || 0;
      });
    return map;
  }

  function getCurrencySymbol() {
    const currency = state.profile?.currency || 'USD';
    const found    = CURRENCIES.find(c => c.code === currency);
    return found?.symbol || '$';
  }

  function formatAmount(amount) {
    const symbol = getCurrencySymbol();
    return `${symbol}${Number(amount).toFixed(2)}`;
  }

  function formatMonth(monthStr) {
    if (!monthStr) return '';
    const [year, month] = monthStr.split('-');
    const date = new Date(year, parseInt(month) - 1, 1);
    return date.toLocaleDateString('en-US', {
      month: 'long',
      year:  'numeric'
    });
  }

  // ── Expose public API ──────────────────
  return {
    state,
    init,
    subscribe,
    setState,
    changeMonth,
    updateProfile,
    loadProfile,
    loadTransactions,
    loadPartnerTransactions,
    loadBudgets,
    loadNotifications,
    switchSpace,
    refreshSpace,
    reloadSpaces,
    registerSpace,
    checkPendingLink,
    reloadSpaceData: _loadSpaceData,
    belongsToActiveSpace,
    effectiveMemberIds,
    stopListeners,
    getTotalSpend,
    getTotalIncome,
    getSpendByCategory,
    getCurrencySymbol,
    formatAmount,
    formatMonth
  };

})();

window.store = store;