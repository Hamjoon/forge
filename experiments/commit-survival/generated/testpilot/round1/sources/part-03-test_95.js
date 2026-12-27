let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use the correct variable name

describe('test node_forge', function() {
    it('test node_forge.util.removeItem', function(done) {
        // ---- Mock storage implementation ----
        function createMockStorage(initialData) {
            const store = Object.assign({}, initialData);
            return {
                getItem: function(key) {
                    return store.hasOwnProperty(key) ? store[key] : null;
                },
                setItem: function(key, value) {
                    store[key] = value;
                },
                removeItem: function(key) {
                    delete store[key];
                },
                // expose the internal map for assertions
                _raw: store
            };
        }

        // Prepare a mock API with a storage location called "myLocation"
        const mockStorage = createMockStorage({
            // pre‑populate an entry with two keys
            'test-id': JSON.stringify({ keepMe: 'keep', removeMe: 'gone' })
        });
        const mockApi = {
            myLocation: mockStorage
        };

        // Call the function under test: it should delete the "removeMe" key
        forge.util.removeItem(mockApi, 'test-id', 'removeMe', 'myLocation');

        // Verify that the storage still contains the entry
        const raw = mockStorage.getItem('test-id');
        assert.ok(raw, 'Item should still exist after removal');

        // Parse the JSON and ensure the targeted key is gone while others remain
        const parsed = JSON.parse(raw);
        assert.strictEqual(parsed.removeMe, undefined, 'removeMe should have been removed');
        assert.strictEqual(parsed.keepMe, 'keep', 'Other keys must stay untouched');

        // Also verify that calling removeItem on a non‑existent key does not throw
        // and leaves the object unchanged
        forge.util.removeItem(mockApi, 'test-id', 'nonExistentKey', 'myLocation');
        const afterNoOp = JSON.parse(mockStorage.getItem('test-id'));
        assert.deepStrictEqual(afterNoOp, parsed, 'Object should be unchanged when key does not exist');

        done();
    });
});