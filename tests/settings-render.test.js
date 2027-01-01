// E1 Settings composition regression test (no browser/Firebase dependency).
// Run: node tests/settings-render.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

const content = { innerHTML: '' };
const context = {
  console,
  document: { getElementById: id => id === 'settings-content' ? content : null },
  location: { origin: 'https://example.test', pathname: '/app.html', search: '' },
  navigator: {},
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  store: {
    state: {
      user: { uid: 'a' },
      profile: { name: 'A', partnerName: 'Partner' },
      partnerProfile: null,
      spaces: [], activeSpace: null, activeSpaceId: null,
      spaceMembers: [], currentMonth: '2027-01'
    },
    subscribe() {}, updateProfile() {}, setState() {}
  },
  COLLECTIONS: {
    SPACES: 'spaces', INVITES: 'invites', ACTIVITY: 'activity',
    USERS: 'users', COUPLE: 'couple', NOTIFICATIONS: 'notifications'
  },
  firebase: {
    firestore: {
      FieldValue: { serverTimestamp: () => ({}) },
      Timestamp: { fromMillis: ms => ({ ms }) }
    }
  },
  Toast: { success() {}, error() {}, info() {}, warn() {} },
  Modal: {}, router: { getCurrent: () => 'settings' },
  ThemeManager: {
    getCurrent: () => ({}), buildThemeOptions: () => '', buildAccentOptions: () => ''
  },
  Icons: new Proxy({}, { get: () => '' }),
  formatMemberDate: () => 'today', copyToClipboard() {},
  capitalise: value => String(value || ''), db: {}
};
context.window = context;
vm.createContext(context);

vm.runInContext(fs.readFileSync('js/features/spaces.js', 'utf8'), context);
const section = context.SpacesUI.settingsSection('<div id="legacy-cards">legacy</div>');
assert(section.includes('People &amp; spaces'));
assert(section.includes('Join a space with a code'));
assert(section.includes('legacy-cards'));
assert(section.includes('How to add a partner or find a room'));
assert(section.includes('Generate invite code'));
assert(section.includes('Ask the room owner'));

const room = {
  id: 'room-one', name: 'Family room', type: 'family', ownerId: 'a',
  memberIds: ['a'], roles: { a: 'owner' }
};
context.store.state.spaces = [room];
context.store.state.activeSpace = room;
context.store.state.activeSpaceId = room.id;
const roomSection = context.SpacesUI.settingsSection('');
assert(roomSection.includes('id="room-list"'));
assert(roomSection.includes('Family room'));
assert(roomSection.includes('Your rooms'));
context.store.state.spacesError = true;
const roomErrorSection = context.SpacesUI.settingsSection('');
assert(roomErrorSection.includes('couldn\'t refresh the room list'));
assert(roomErrorSection.includes('Try again'));
context.store.state.spacesError = false;

vm.runInContext(fs.readFileSync('js/pages/settings.js', 'utf8'), context);
context.settingsPage.render();
assert(content.innerHTML.includes('People &amp; spaces'));
assert(content.innerHTML.includes('Advanced / legacy'));
assert(content.innerHTML.includes('id="join-code"'));
assert(!content.innerHTML.includes('id="legacy-partner-section"'));

console.log('SETTINGS RENDER TEST PASSED');
