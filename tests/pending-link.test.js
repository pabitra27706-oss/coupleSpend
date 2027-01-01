// Regression test for the pre-E1 one-sided couple-link repair.
// Run: node tests/pending-link.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

const writes = [];
const emptyQuery = () => ({
  limit() { return this; },
  async get() { return { empty: true, docs: [] }; }
});
const db = {
  collection(name) {
    if (name === 'couple') {
      return {
        where() { return emptyQuery(); },
        doc(id) {
          return {
            async set(data) { writes.push({ id, data }); }
          };
        }
      };
    }
    if (name === 'users') {
      return {
        doc(id) {
          return {
            async get() {
              return {
                exists: true,
                data() { return { id, name: 'Existing partner' }; }
              };
            }
          };
        }
      };
    }
    throw new Error(`Unexpected collection: ${name}`);
  }
};
const context = {
  window: {},
  console,
  db,
  COLLECTIONS: { USERS: 'users', COUPLE: 'couple' },
  firebase: {
    firestore: {
      FieldValue: { serverTimestamp: () => 'SERVER_TIMESTAMP' }
    }
  },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: { getElementById: () => null },
  CATEGORIES: [],
  CURRENCIES: [],
  setTimeout,
  clearTimeout
};
vm.createContext(context);
vm.runInContext(fs.readFileSync('js/core/store.js', 'utf8'), context);
const store = context.window.store;
store.state.user = { uid: 'uid-a' };
store.state.profile = {
  id: 'uid-a',
  partnerId: 'uid-b',
  activeSpaceId: 'space-old'
};

(async () => {
  const result = await store.checkPendingLink('uid-a');
  assert.strictEqual(result.found, true);
  assert.strictEqual(writes.length, 1, 'missing pre-E1 couple document should be repaired');
  const { id, data } = writes[0];
  assert.strictEqual(id, 'uid-a_uid-b');
  assert.strictEqual(data.userA, 'uid-a');
  assert.strictEqual(data.userB, 'uid-b');
  assert.strictEqual(data.linkedBy, 'uid-a');
  assert.strictEqual(data.status, 'pending');
  assert.strictEqual(data.spaceId, 'space-old');
  console.log('PENDING LINK REPAIR TEST PASSED');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
