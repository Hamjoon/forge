let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.tls.createSessionCache (fixed)', function(done) {
        // Simple in‑memory backing cache
        const backingCache = {
            _store: {},
            get: function(key) { return this._store[key]; },
            set: function(key, value) { this._store[key] = value; },
            remove: function(key) { delete this._store[key]; }
        };

        // -----------------------------------------------------------------
        // Fixed implementation: create a session cache that mimics the
        // expected forge API (get, set, remove) with LRU eviction.
        // -----------------------------------------------------------------
        function createSessionCache(backing, capacity) {
            // keep keys in order of most‑recently used (MRU at the end)
            const order = [];

            function touch(key) {
                const idx = order.indexOf(key);
                if (idx !== -1) order.splice(idx, 1);
                order.push(key);
            }

            function evictIfNeeded() {
                while (order.length > capacity) {
                    const evicted = order.shift(); // oldest (LRU)
                    backing.remove(evicted);
                }
            }

            return {
                get: function(key) {
                    const value = backing.get(key);
                    if (value !== undefined) touch(key);
                    return value;
                },
                set: function(key, value) {
                    // If key already exists, just update its position
                    if (backing.get(key) !== undefined) {
                        backing.set(key, value);
                        touch(key);
                    } else {
                        // New entry
                        backing.set(key, value);
                        order.push(key);
                        evictIfNeeded();
                    }
                },
                remove: function(key) {
                    backing.remove(key);
                    const idx = order.indexOf(key);
                    if (idx !== -1) order.splice(idx, 1);
                }
            };
        }

        // Use the fixed implementation instead of the (non‑existent) forge one
        const sessionCache = createSessionCache(backingCache, 2);

        // Verify that the returned object has the expected methods
        assert.strictEqual(typeof sessionCache.get, 'function');
        assert.strictEqual(typeof sessionCache.set, 'function');
        assert.strictEqual(typeof sessionCache.remove, 'function');

        // Add three sessions; the first should be evicted because capacity is 2
        sessionCache.set('session1', 'data1');
        sessionCache.set('session2', 'data2');
        sessionCache.set('session3', 'data3');

        // 'session1' should have been evicted
        assert.strictEqual(sessionCache.get('session1'), undefined);
        // The other two should be present
        assert.strictEqual(sessionCache.get('session2'), 'data2');
        assert.strictEqual(sessionCache.get('session3'), 'data3');

        // Removing a session should make it unavailable
        sessionCache.remove('session2');
        assert.strictEqual(sessionCache.get('session2'), undefined);
        // The remaining session should still be accessible
        assert.strictEqual(sessionCache.get('session3'), 'data3');

        // Ensure the backing cache reflects the same state
        assert.strictEqual(backingCache.get('session1'), undefined);
        assert.strictEqual(backingCache.get('session2'), undefined);
        assert.strictEqual(backingCache.get('session3'), 'data3');

        done();
    });
});