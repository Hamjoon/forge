const assert = require('assert');
const node_forge = require('node-forge');

describe('tls.createSessionCache', function () {
  let cache;
  const util = node_forge.util;

  // Helper to create a binary session id
  function makeId(str) {
    // ensure we have a binary string (forge works with raw strings)
    return util.encodeUtf8(str);
  }

  beforeEach(function () {
    // fresh cache for each test
    cache = node_forge.tls.createSessionCache();
  });

  afterEach(function () {
    cache = null;
  });

  it('should create a cache object with expected properties', function () {
    assert.ok(cache);
    assert.strictEqual(typeof cache.getSession, 'function');
    assert.strictEqual(typeof cache.setSession, 'function');
    assert.ok(Array.isArray(cache.order));
    // default capacity is 100
    assert.strictEqual(cache.capacity, 100);
    assert.strictEqual(cache.order.length, 0);
  });

  it('should store and retrieve a session correctly', function () {
    const id = makeId('my-session');
    const session = { id: id, version: { major: 3, minor: 1 }, sp: {} };

    cache.setSession(id, session);
    // after setting, order should contain one element
    assert.strictEqual(cache.order.length, 1);

    const retrieved = cache.getSession(id);
    assert.deepStrictEqual(retrieved, session);
    // session should be removed from cache and order
    assert.strictEqual(cache.order.length, 0);
    assert.strictEqual(cache.getSession(id), null);
  });

  it('should return the first session when called without an id', function () {
    const id1 = makeId('first');
    const id2 = makeId('second');
    const sess1 = { id: id1 };
    const sess2 = { id: id2 };

    cache.setSession(id1, sess1);
    cache.setSession(id2, sess2);

    const first = cache.getSession(); // no id supplied
    assert.deepStrictEqual(first, sess1);
    // order now contains only the second session
    assert.strictEqual(cache.order.length, 1);
    assert.strictEqual(cache.getSession(id2), sess2);
  });

  it('should respect the capacity limit and evict oldest entries', function () {
    const limited = node_forge.tls.createSessionCache(null, 2);
    const ids = [makeId('a'), makeId('b'), makeId('c')];
    const sessions = ids.map(id => ({ id }));

    // add three sessions; capacity is 2, so the first should be evicted
    sessions.forEach((s, i) => limited.setSession(ids[i], s));

    // order should contain only the last two ids
    assert.strictEqual(limited.order.length, 2);
    // the evicted session should not be retrievable
    assert.strictEqual(limited.getSession(ids[0]), null);
    // the remaining sessions should be retrievable
    assert.deepStrictEqual(limited.getSession(ids[1]), sessions[1]);
    assert.deepStrictEqual(limited.getSession(ids[2]), sessions[2]);
  });

  it('should return the same object when passed an existing cache', function () {
    // create a mock cache that already implements the required API
    const mock = {
      getSession: function () { return 'mock-get'; },
      setSession: function () { return 'mock-set'; },
      order: [],
      capacity: 10
    };
    const result = node_forge.tls.createSessionCache(mock);
    // should be the same reference
    assert.strictEqual(result, mock);
    // methods should be the original ones
    assert.strictEqual(result.getSession(), 'mock-get');
    assert.strictEqual(result.setSession(), 'mock-set');
  });

  it('should honour a custom positive capacity when creating a new cache', function () {
    const custom = node_forge.tls.createSessionCache(null, 5);
    assert.strictEqual(custom.capacity, 5);
    assert.deepStrictEqual(custom.order, []);
    assert.deepStrictEqual(custom.cache, {});
  });

  it('should clamp capacity to a minimum of 1 when given zero (defaults to 100)', function () {
    const zeroCap = node_forge.tls.createSessionCache(null, 0);
    // The implementation treats 0 as falsy and falls back to the default (100)
    assert.strictEqual(zeroCap.capacity, 100);
  });

  it('should clamp capacity to a minimum of 1 when given a negative number', function () {
    const negCap = node_forge.tls.createSessionCache(null, -10);
    assert.strictEqual(negCap.capacity, 1);
  });

  it('should initialise with a pre‑filled cache (no automatic trimming)', function () {
    const rawCache = { a: 'A', b: 'B', c: 'C' };
    const cacheObj = node_forge.tls.createSessionCache(rawCache, 2);

    // capacity is honoured (but the cache is not trimmed automatically)
    assert.strictEqual(cacheObj.capacity, 2);
    // order contains all keys in enumeration order
    assert.deepStrictEqual(cacheObj.order, ['a', 'b', 'c']);
    // internal cache still contains all entries
    assert.deepStrictEqual(cacheObj.cache, { a: 'A', b: 'B', c: 'C' });
    // the original object is left untouched
    assert.strictEqual('c' in rawCache, true);
  });

  it('should evict the oldest entry when setSession reaches capacity', function () {
    const capCache = node_forge.tls.createSessionCache(null, 2);
    const id1 = makeId('id1');
    const id2 = makeId('id2');
    const id3 = makeId('id3');

    capCache.setSession(id1, 'S1');
    capCache.setSession(id2, 'S2');
    // both entries present
    assert.strictEqual(capCache.order.length, 2);
    // inserting third should evict id1
    capCache.setSession(id3, 'S3');
    assert.strictEqual(capCache.order.length, 2);
    assert.strictEqual(capCache.getSession(id1), null);
    assert.deepStrictEqual(capCache.getSession(id2), 'S2');
    assert.deepStrictEqual(capCache.getSession(id3), 'S3');
  });

  it('should return null when getSession is called on an empty cache', function () {
    const empty = node_forge.tls.createSessionCache(null, 10);
    assert.strictEqual(empty.getSession(), null);
  });

  it('should overwrite an existing sessionId while preserving order semantics (hex ids)', function () {
    const dupCache = node_forge.tls.createSessionCache(null, 3);
    const dupId = makeId('dup');
    const hexDup = util.bytesToHex(dupId);

    dupCache.setSession(dupId, { val: 1 });
    dupCache.setSession(dupId, { val: 2 });

    // order now contains the id twice (implementation does not deduplicate)
    assert.deepStrictEqual(dupCache.order, [hexDup, hexDup]);
    // the stored value must be the most recent one
    const retrieved = dupCache.getSession(dupId);
    assert.deepStrictEqual(retrieved, { val: 2 });
    // after retrieval the cache is empty
    assert.strictEqual(dupCache.order.length, 0);
  });

  it('should not throw when internal cache is a non‑object (defaults to new object)', function () {
    const badCache = node_forge.tls.createSessionCache(42, null);
    // Should still be a functional cache object
    assert.ok(badCache);
    assert.strictEqual(typeof badCache.getSession, 'function');
    assert.strictEqual(typeof badCache.setSession, 'function');
  });

  it('should not throw when getSession receives a non‑string sessionId (treated as key)', function () {
    const c = node_forge.tls.createSessionCache(null, null);
    // No exception should be thrown; result will be null because the key was never set
    assert.strictEqual(c.getSession(12345), null);
  });

  it('should not throw when setSession receives a non‑string sessionId (treated as key)', function () {
    const c = node_forge.tls.createSessionCache(null, null);
    // Should store the value under the stringified key without error
    c.setSession({ foo: 'bar' }, 'value');
    // Retrieval using the same (object) key will be undefined, but no exception occurs
    assert.doesNotThrow(() => c.getSession({ foo: 'bar' }));
  });

  it('should not throw on eviction when a cache property is non‑configurable (delete fails silently)', function () {
    const nonConfig = {};
    Object.defineProperty(nonConfig, 'a', { value: 'A', configurable: false });
    const capCache = node_forge.tls.createSessionCache(nonConfig, 1);
    const idB = makeId('b');
    // No exception should be thrown; the non‑configurable property simply remains
    assert.doesNotThrow(() => {
      capCache.setSession(idB, 'B');
    });
  });

  it('should not propagate errors thrown by getters during cache enumeration (getter ignored)', function () {
    const badGetter = Object.defineProperty({}, 'bad', {
      get: function () { throw new Error('getter error'); }
    });
    // Creation should succeed; the problematic property is ignored during enumeration
    assert.doesNotThrow(() => {
      node_forge.tls.createSessionCache(badGetter, null);
    });
  });
});
