// Regression tests for preserving known rooms when Firestore cannot refresh.
// Run: node tests/spaces-store.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

const room = { id: 'room-one', name: 'Family room', memberIds: ['owner'], roles: { owner: 'owner' } };
const emptyQuery = () => ({
  where() { return this; },
  orderBy() { return this; },
  limit() { return this; },
  async get() { return { empty: true, docs: [] }; }
});
const db = {
  collection(name) {
    if (name === 'spaces') {
      return {
        where() {
          return { async get() { throw new Error('offline'); } };
        }
      };
    }
    if (name === 'transactions') return emptyQuery();
    throw new Error(`Unexpected collection: ${name}`);
  }
};
const context = {
  window: {},
  console: { log() {}, warn() {}, error() {} },
  db,
  COLLECTIONS: {
    SPACES: 'spaces', TRANSACTIONS: 'transactions', USERS: 'users'
  },
  firebase: { firestore: { FieldValue: { serverTimestamp: () => 'now' } } },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: { getElementById: () => null },
  CATEGORIES: [], CURRENCIES: [], setTimeout, clearTimeout
};
vm.createContext(context);
vm.runInContext(fs.readFileSync('js/core/store.js', 'utf8'), context);
const store = context.window.store;
store.state.user = { uid: 'owner' };
store.state.profile = { id: 'owner' };
store.state.spaces = [room];
store.state.activeSpace = room;
store.state.activeSpaceId = room.id;
store.state.spaceMembers = [{ id: 'owner', name: 'Owner' }];
store.state.spaceTxns = [{ id: 'old-transaction' }];
store.state.currentMonth = '2027-01';

(async () => {
  const reloaded = await store.reloadSpaces();
  assert.strictEqual(reloaded, null);
  assert.strictEqual(store.state.spacesError, true);
  assert.deepStrictEqual(store.state.spaces.map(item => item.id), ['room-one']);

  // A membership refresh failure may clear shared data, but must not erase the
  // room buttons needed to retry or select the room.
  const refreshed = await store.refreshSpace('room-one');
  assert.strictEqual(refreshed, false);
  assert.strictEqual(store.state.spacesError, true);
  assert.deepStrictEqual(store.state.spaces.map(item => item.id), ['room-one']);
  assert.strictEqual(store.state.activeSpace, null);
  assert.strictEqual(store.state.spaceTxns.length, 0);

  console.log('SPACES STORE TEST PASSED');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
