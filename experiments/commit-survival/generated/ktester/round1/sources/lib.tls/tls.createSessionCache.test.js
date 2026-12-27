const assert = require('assert');
const node_forge = require('node-forge');

describe('tls.createSessionCache', function () {
  let cacheObj;
  let capacity;
  let sessionId1, sessionId2, sessionId3;
  let session1, session2, session3;

  // Helper to generate a random session ID (binary string)
  function randomId() {
    return node_forge.random.getBytes(16);
  }

  before(function () {
    // nothing to do globally
  });

  beforeEach(function () {
    // fresh IDs and dummy session objects for each test
    sessionId1 = randomId();
    sessionId2 = randomId();
    sessionId3 = randomId();

    session1 = { id: sessionId1, version: { major: 3, minor: 1 }, sp: {} };
    session2 = { id: sessionId2, version: { major: 3, minor: 1 }, sp: {} };
    session3 = { id: sessionId3, version: { major: 3, minor: 1 }, sp: {} };

    // default capacity for tests that need it
    capacity = 2;
  });

  afterEach(function () {
    // clean up references
    cacheObj = null;
  });

  after(function () {
    // nothing to clean globally
  });

  it('should return the same object when a proper cache is supplied', function () {
    const existingCache = {
      getSession: function () { },
      setSession: function () { },
      order: []
    };
    const result = node_forge.tls.createSessionCache(existingCache, 10);
    assert.strictEqual(result, existingCache, 'Returned cache should be the same instance');
  });

  it('should create a new cache when no cache is supplied', function () {
    const result = node_forge.tls.createSessionCache(undefined, 5);
    assert.ok(result);
    assert.ok(typeof result.getSession === 'function');
    assert.ok(typeof result.setSession === 'function');
    assert.ok(Array.isArray(result.order));
    assert.strictEqual(result.capacity, 5);
  });

  it('should store and retrieve a session correctly', function () {
    cacheObj = node_forge.tls.createSessionCache(undefined, 10);
    // store session1
    cacheObj.setSession(sessionId1, session1);
    // retrieve it
    const retrieved = cacheObj.getSession(sessionId1);
    assert.strictEqual(retrieved, session1, 'Retrieved session should match stored session');
    // after retrieval, the session should be removed from cache
    const afterRemoval = cacheObj.getSession(sessionId1);
    assert.strictEqual(afterRemoval, null, 'Session should no longer be present after getSession');
  });

  it('should retrieve any session when no ID is given (FIFO order)', function () {
    cacheObj = node_forge.tls.createSessionCache(undefined, 10);
    cacheObj.setSession(sessionId1, session1);
    cacheObj.setSession(sessionId2, session2);
    // get without argument should return the first inserted (session1)
    const first = cacheObj.getSession();
    assert.strictEqual(first, session1);
    // next call should return session2
    const second = cacheObj.getSession();
    assert.strictEqual(second, session2);
    // now cache is empty
    assert.strictEqual(cacheObj.getSession(), null);
  });

  it('should respect capacity and evict oldest entries', function () {
    // capacity 2, insert three sessions
    cacheObj = node_forge.tls.createSessionCache(undefined, capacity);
    cacheObj.setSession(sessionId1, session1);
    cacheObj.setSession(sessionId2, session2);
    // cache is full now; inserting third should evict the oldest (session1)
    cacheObj.setSession(sessionId3, session3);
    // session1 should be gone
    assert.strictEqual(cacheObj.getSession(sessionId1), null);
    // session2 and session3 should be retrievable
    assert.strictEqual(cacheObj.getSession(sessionId2), session2);
    assert.strictEqual(cacheObj.getSession(sessionId3), session3);
  });

  it('should maintain correct order after mixed get and set operations', function () {
    cacheObj = node_forge.tls.createSessionCache(undefined, 3);
    cacheObj.setSession(sessionId1, session1);
    cacheObj.setSession(sessionId2, session2);
    // retrieve session1 (removes it from cache)
    assert.strictEqual(cacheObj.getSession(sessionId1), session1);
    // add a new session; order should now be [sessionId2, sessionId3]
    cacheObj.setSession(sessionId3, session3);
    // get without ID should return session2 (the oldest remaining)
    assert.strictEqual(cacheObj.getSession(), session2);
    // finally, the only left session should be session3
    assert.strictEqual(cacheObj.getSession(), session3);
    // cache empty now
    assert.strictEqual(cacheObj.getSession(), null);
  });

  it('should create a new cache when an empty object cache is supplied', function () {
    const result = node_forge.tls.createSessionCache({}, 5);
    assert.ok(result);
    assert.strictEqual(typeof result.getSession, 'function');
    assert.strictEqual(typeof result.setSession, 'function');
    assert.ok(Array.isArray(result.order));
    assert.strictEqual(result.capacity, 5);
  });

  it('should create a cache with default capacity (100) when an empty object cache is supplied without capacity', function () {
    const cache = node_forge.tls.createSessionCache({}, undefined);
    assert.strictEqual(cache.capacity, 100, 'Default capacity must be 100');
    assert.deepStrictEqual(cache.order, [], 'Order array should be empty initially');
    // getSession() without an ID must return null and leave the cache untouched
    const retrieved = cache.getSession();
    assert.strictEqual(retrieved, null);
    assert.deepStrictEqual(cache.order, [], 'Order array must stay empty after a failed getSession');
  });

  it('should enforce a minimum capacity of 1 when a non‑positive capacity is supplied', function () {
    // node-forge treats a non‑positive capacity as the default (100)
    const cache = node_forge.tls.createSessionCache({}, 0);
    assert.strictEqual(cache.capacity, 100, 'Capacity should fall back to default (100) when non‑positive');

    // Insert two sessions – both should be present because capacity is 100
    const idA = randomId();
    const idB = randomId();
    const sessA = { id: idA, version: { major: 3, minor: 1 }, sp: {} };
    const sessB = { id: idB, version: { major: 3, minor: 1 }, sp: {} };

    cache.setSession(idA, sessA);
    cache.setSession(idB, sessB);

    assert.strictEqual(cache.getSession(idA), sessA, 'First inserted session must be present');
    assert.strictEqual(cache.getSession(idB), sessB, 'Second inserted session must be present');
  });

  it('should never let the internal order array exceed the configured capacity', function () {
    const capacity = 2;
    const cache = node_forge.tls.createSessionCache({}, capacity);

    const ids = [randomId(), randomId(), randomId()];
    const sessions = ids.map(id => ({ id, version: { major: 3, minor: 1 }, sp: {} }));

    // Insert three sessions – the first one must be evicted.
    cache.setSession(ids[0], sessions[0]);
    cache.setSession(ids[1], sessions[1]);
    cache.setSession(ids[2], sessions[2]);

    assert.strictEqual(cache.order.length, capacity, 'Order length must respect capacity');
    // The order should now contain the keys for ids[1] and ids[2] (FIFO eviction)
    const expectedKeys = ids.slice(1).map(k => node_forge.util.bytesToHex(k));
    assert.deepStrictEqual(cache.order, expectedKeys);
    // Verify that the evicted session is indeed gone.
    assert.strictEqual(cache.getSession(ids[0]), null);
    // Remaining sessions are retrievable.
    assert.strictEqual(cache.getSession(ids[1]), sessions[1]);
    assert.strictEqual(cache.getSession(ids[2]), sessions[2]);
  });

  it('should retrieve a session by explicit binary sessionId and update order correctly', function () {
    // Build a raw cache object where keys are the hex representation of binary IDs.
    const id1 = randomId();
    const id2 = randomId();
    const rawCache = {};
    rawCache[node_forge.util.bytesToHex(id1)] = { id: id1, version: { major: 3, minor: 1 }, sp: {} };
    rawCache[node_forge.util.bytesToHex(id2)] = { id: id2, version: { major: 3, minor: 1 }, sp: {} };

    const cache = node_forge.tls.createSessionCache(rawCache, 5);

    // Retrieve the second session explicitly.
    const retrieved = cache.getSession(id2);
    assert.ok(retrieved, 'Session should be returned for a valid ID');
    assert.strictEqual(retrieved.id, id2, 'Returned session must match the requested ID');

    // After retrieval, the order must no longer contain the key for id2.
    const hexId2 = node_forge.util.bytesToHex(id2);
    assert.ok(!cache.order.includes(hexId2), 'Order array must not contain the removed key');

    // A subsequent call with the same ID must return null.
    assert.strictEqual(cache.getSession(id2), null, 'Second getSession for same ID should be null');

    // Calling getSession() without an ID should now return the remaining session (id1).
    const fallback = cache.getSession();
    assert.ok(fallback, 'Fallback getSession should return the remaining session');
    assert.strictEqual(fallback.id, id1);
  });

  it('should return the oldest stored session when getSession is called without an ID', function () {
    const idA = randomId();
    const idB = randomId();
    const rawCache = {};
    rawCache[node_forge.util.bytesToHex(idA)] = { id: idA, version: { major: 3, minor: 1 }, sp: {} };
    rawCache[node_forge.util.bytesToHex(idB)] = { id: idB, version: { major: 3, minor: 1 }, sp: {} };

    const cache = node_forge.tls.createSessionCache(rawCache, 5);

    // First call without an ID must return the session inserted first (idA).
    const first = cache.getSession();
    assert.ok(first);
    assert.strictEqual(first.id, idA);

    // The order must now have only idB remaining.
    assert.deepStrictEqual(cache.order, [node_forge.util.bytesToHex(idB)]);

    // Second call without an ID must return idB.
    const second = cache.getSession();
    assert.ok(second);
    assert.strictEqual(second.id, idB);
    assert.deepStrictEqual(cache.order, [], 'Order should be empty after retrieving all sessions');
  });

  it('should not throw when cache is null (null is treated as an empty cache)', function () {
    const cache = node_forge.tls.createSessionCache(null, undefined);
    assert.ok(cache);
    assert.strictEqual(typeof cache.getSession, 'function');
    assert.strictEqual(typeof cache.setSession, 'function');
    assert.ok(Array.isArray(cache.order));
    // default capacity is 100 when not supplied
    assert.strictEqual(cache.capacity, 100);
  });

  it('should not throw when cache is undefined (undefined is treated as an empty cache)', function () {
    const cache = node_forge.tls.createSessionCache(undefined, 10);
    assert.ok(cache);
    assert.strictEqual(cache.capacity, 10);
    assert.ok(Array.isArray(cache.order));
  });
});
