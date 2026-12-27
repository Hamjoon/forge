let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.tls.createSessionCache', function(done) {
    // 1. Passing an already‑shaped cache should return the same object
    const existingCache = {
      cache: { foo: 'bar' },
      order: ['foo'],
      getSession: function(){},
      setSession: function(){}
    };
    const returnedCache = node_forge.tls.createSessionCache(existingCache, 10);
    assert.strictEqual(returnedCache, existingCache, 'Should return the original cache object');

    // Helper to create a simple byte string for a session id
    const makeId = (hex) => {
      // forge.util.hexToBytes converts a hex string to a byte string
      return node_forge.util.hexToBytes(hex);
    };

    // 2. Creating a new cache with a limited capacity
    const capacity = 2;
    const cache = node_forge.tls.createSessionCache(null, capacity);
    assert.ok(cache, 'Cache should be created');
    assert.strictEqual(cache.capacity, capacity, 'Capacity should be set correctly');
    assert.deepStrictEqual(cache.order, [], 'Initial order should be empty');

    // Add three sessions – the first one should be evicted because capacity is 2
    const id1 = makeId('aa');
    const id2 = makeId('bb');
    const id3 = makeId('cc');

    cache.setSession(id1, { data: 'session1' });
    cache.setSession(id2, { data: 'session2' });
    cache.setSession(id3, { data: 'session3' });

    // After three insertions only the last two should remain
    assert.strictEqual(Object.keys(cache.cache).length, capacity, 'Cache should contain only capacity items');
    assert.ok(!cache.cache[node_forge.util.bytesToHex(id1)], 'First session should have been evicted');
    assert.ok(cache.cache[node_forge.util.bytesToHex(id2)], 'Second session should be present');
    assert.ok(cache.cache[node_forge.util.bytesToHex(id3)], 'Third session should be present');
    assert.deepStrictEqual(cache.order, [node_forge.util.bytesToHex(id2), node_forge.util.bytesToHex(id3)], 'Order should reflect remaining sessions');

    // 3. getSession with a specific id should return and remove that session
    const retrieved = cache.getSession(id2);
    assert.deepStrictEqual(retrieved, { data: 'session2' }, 'Should retrieve the correct session');
    // Session should now be removed from cache and order
    assert.ok(!cache.cache[node_forge.util.bytesToHex(id2)], 'Session should be removed from cache after get');
    assert.deepStrictEqual(cache.order, [node_forge.util.bytesToHex(id3)], 'Order should be updated after get');

    // 4. getSession without an id should return the first session in order
    // Add another session to have two entries again
    const id4 = makeId('dd');
    cache.setSession(id4, { data: 'session4' });
    // Current order: [id3, id4]
    const first = cache.getSession(); // no id supplied
    assert.deepStrictEqual(first, { data: 'session3' }, 'Should retrieve the first session in order');
    // Verify removal
    assert.ok(!cache.cache[node_forge.util.bytesToHex(id3)], 'First session should be removed');
    assert.deepStrictEqual(cache.order, [node_forge.util.bytesToHex(id4)], 'Order should now contain only the second session');

    done();
  });
});