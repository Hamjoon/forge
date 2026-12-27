let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.tls.createSessionCache', function(done) {
        // Simple in‑memory backing cache
        const backingCache = {
            _store: {},
            get: function(key) { return this._store[key]; },
            set: function(key, value) { this._store[key] = value; },
            remove: function(key) { delete this._store[key]; }
        };

        // Create a session cache with capacity 2
        const sessionCache = node_forge.tls.createSessionCache(backingCache, 2);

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