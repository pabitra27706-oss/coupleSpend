// Focused regression tests for room creation and invitation guidance.
// Run: node tests/spaces-flow.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

function makeContext({ initialSpaces = [], reloadResult = null, reloadError = null, addError = null, switchResult = true, switchError = null } = {}) {
  const state = {
    user: { uid: 'owner' },
    profile: { currency: 'USD' },
    spaces: initialSpaces,
    activeSpace: initialSpaces[0] || null,
    activeSpaceId: initialSpaces[0]?.id || null,
    spaceMembers: [],
    partnerProfile: null,
    currentMonth: '2027-01'
  };
  const calls = { registered: [], switched: [], toasts: [], renders: 0, added: null };
  const elements = {
    'space-name': { value: 'Family room' },
    'space-type': { value: 'family' },
    'create-space-btn': { disabled: false, textContent: 'Create room' }
  };
  const store = {
    state,
    registerSpace(space) {
      calls.registered.push(space);
      state.spaces = [...state.spaces.filter(item => item.id !== space.id), space];
    },
    async reloadSpaces() {
      if (reloadError) throw reloadError;
      return reloadResult;
    },
    async switchSpace(id, options) {
      calls.switched.push({ id, options });
      if (switchError) throw switchError;
      if (switchResult) {
        state.activeSpace = state.spaces.find(item => item.id === id) || null;
        state.activeSpaceId = id;
      }
      return switchResult;
    },
    subscribe() {}, updateProfile() {}, setState() {}
  };
  const db = {
    collection(name) {
      assert.strictEqual(name, 'spaces');
      return {
        async add(data) {
          calls.added = data;
          if (addError) throw addError;
          return { id: 'room-new' };
        }
      };
    }
  };
  const context = {
    // Failure cases are asserted through Toast; keep expected logs out of the
    // test output so a passing run is easy to read.
    console: { log: console.log, warn() {}, error() {} },
    document: { getElementById: id => elements[id] || null },
    store,
    db,
    COLLECTIONS: { SPACES: 'spaces', INVITES: 'invites', ACTIVITY: 'activity' },
    firebase: { firestore: { FieldValue: { serverTimestamp: () => 'server-time' } } },
    Toast: {
      success: (...args) => calls.toasts.push({ type: 'success', args }),
      warning: (...args) => calls.toasts.push({ type: 'warning', args }),
      error: (...args) => calls.toasts.push({ type: 'error', args }),
      info: (...args) => calls.toasts.push({ type: 'info', args })
    },
    Modal: { close() {} },
    router: { getCurrent: () => 'settings' },
    settingsPage: { render() { calls.renders += 1; } },
    location: { origin: 'https://example.test', pathname: '/app.html', search: '' },
    navigator: {},
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} }
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('js/features/spaces.js', 'utf8'), context);
  return { context, state, calls, elements };
}

(async () => {
  // A first room is registered and opened even when it was the only room.
  const first = makeContext({ reloadResult: [{ id: 'room-new', name: 'Family room' }] });
  await first.context.SpacesUI.createSpaceUI();
  assert.strictEqual(first.calls.switched.length, 1);
  assert.strictEqual(first.calls.switched[0].id, 'room-new');
  assert.strictEqual(first.calls.switched[0].options.force, true);
  assert.strictEqual(first.state.activeSpaceId, 'room-new');
  assert.strictEqual(first.calls.renders, 1);
  assert.strictEqual(first.elements['create-space-btn'].disabled, false);
  const registeredRoom = first.calls.registered.find(room => room.id === 'room-new');
  assert(registeredRoom);
  assert.strictEqual(registeredRoom.defaultSplit.mode, 'equal');
  assert.strictEqual(registeredRoom.currency, 'USD');
  assert(first.calls.toasts.some(item => item.type === 'success' && item.args[0] === 'Room created'));

  // A delayed list read must not hide the successful write or claim a clean sync.
  const delayed = makeContext({ reloadResult: null });
  await delayed.context.SpacesUI.createSpaceUI();
  assert.strictEqual(delayed.calls.switched.length, 1);
  assert(delayed.calls.registered.some(room => room.id === 'room-new'));
  const delayedToast = delayed.calls.toasts.find(item => item.type === 'success');
  assert(delayedToast && delayedToast.args[1].includes('active on this device'));

  // A failed list refresh keeps the saved room visible and does not turn a
  // successful write into a misleading creation error.
  const refreshFailed = makeContext({ reloadError: new Error('list unavailable') });
  await refreshFailed.context.SpacesUI.createSpaceUI();
  assert(refreshFailed.calls.registered.some(room => room.id === 'room-new'));
  assert.strictEqual(refreshFailed.calls.switched.length, 1);
  assert(!refreshFailed.calls.toasts.some(item => item.type === 'error'));

  // If activation itself fails, the saved room remains selectable and the
  // user gets an actionable warning rather than a duplicate-write prompt.
  const openFailed = makeContext({ switchResult: false });
  await openFailed.context.SpacesUI.createSpaceUI();
  assert(openFailed.calls.registered.some(room => room.id === 'room-new'));
  assert(openFailed.calls.toasts.some(item => item.type === 'warning' && item.args[0] === 'Room created'));
  assert(!openFailed.calls.toasts.some(item => item.type === 'error'));

  // A failed write never opens a room or shows a success toast.
  const failed = makeContext({ addError: new Error('network unavailable') });
  await failed.context.SpacesUI.createSpaceUI();
  assert.strictEqual(failed.calls.switched.length, 0);
  assert.strictEqual(failed.calls.renders, 0);
  assert(failed.calls.toasts.some(item => item.type === 'error' && item.args[0] === 'Could not create room'));
  assert.strictEqual(failed.elements['create-space-btn'].disabled, false);

  // The in-app guide explains both room discovery and invitation generation.
  let guide;
  first.context.Modal = {
    create(options) { guide = options; },
    open() {}
  };
  first.context.SpacesUI.openGuide();
  const guideText = guide?.body.replace(/\s+/g, ' ') || '';
  assert(guideText.includes('Your rooms'));
  assert(guideText.includes('Generate invite code'));
  assert(guideText.includes('Join with an invite'));

  // A failed selection is reported instead of showing a false switched toast.
  const unavailable = makeContext({
    initialSpaces: [{ id: 'room-one', name: 'Family room', memberIds: ['owner'] }],
    switchResult: false
  });
  await unavailable.context.SpacesUI.switchTo('room-one');
  assert(unavailable.calls.toasts.some(item => item.type === 'error' && item.args[0] === 'Room unavailable'));
  assert(!unavailable.calls.toasts.some(item => item.type === 'success' && item.args[0] === 'Room switched'));

  // Invite links always point at the app shell, including when the site root
  // or a login page is the current URL.
  first.context.location.pathname = '/';
  assert.strictEqual(first.context.SpacesUI.inviteLink('123456'), 'https://example.test/app.html?invite=123456');
  first.context.location.pathname = '/index.html';
  assert.strictEqual(first.context.SpacesUI.inviteLink('123456'), 'https://example.test/app.html?invite=123456');
  first.context.location.pathname = '/nested/app.html';
  assert.strictEqual(first.context.SpacesUI.inviteLink('123456'), 'https://example.test/nested/app.html?invite=123456');

  console.log('SPACES FLOW TEST PASSED');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
