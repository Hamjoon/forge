let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[13].start', function(done) {
    // invoke the start method
    const md = node_forge.random.pools[13].start();

    // 1. messageLength should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // 2. fullMessageLength should be an array of zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    const len = md.fullMessageLength.length;
    // Expect at least one element (SHA‑256 uses 16 32‑bit words, but we just verify non‑empty)
    assert.ok(len > 0, 'fullMessageLength should contain elements');

    for (let i = 0; i < len; ++i) {
      assert.strictEqual(md.fullMessageLength[i], 0, `fullMessageLength[${i}] should be 0`);
    }

    // 3. messageLength64 should be the same reference as fullMessageLength (backwards‑compatibility)
    assert.strictEqual(md.messageLength64, md.fullMessageLength,
      'messageLength64 should reference the same array as fullMessageLength');

    done();
  });
});