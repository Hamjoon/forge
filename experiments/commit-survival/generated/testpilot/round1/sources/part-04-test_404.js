let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[20].start', function(done) {
    // Grab the entropy pool at index 20
    const pool = node_forge.random.pools[20];
    assert(pool, 'Expected a pool at index 20');

    // Call start() – it should return a fresh message‑digest like object
    const md = pool.start();
    assert(md && typeof md === 'object', 'start() should return an object');

    // The message length must be reset to zero
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0 after start');

    // fullMessageLength should be an array of zeros
    assert(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert(md.fullMessageLength.length > 0, 'fullMessageLength should contain entries');
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // Call start() again – the same object may be returned, but it must be reset
    const md2 = pool.start();
    // If a new object is returned, the test still passes
    // If the same object is returned, we verify that its state has been cleared again
    assert(md2 && typeof md2 === 'object', 'Second start() should return an object');
    assert.strictEqual(md2.messageLength, 0, 'messageLength should be 0 after second start');
    assert(Array.isArray(md2.fullMessageLength), 'fullMessageLength should still be an array');
    md2.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0 after second start`);
    });

    // Optional: if you still want to know whether a new reference was created, log it
    // console.log('Same reference?', md === md2);

    done();
  });
});