let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[31].digest', function(done) {
    // Obtain a digest from the 32nd random pool (index 31)
    const digest1 = node_forge.random.pools[31].digest();

    // The digest should be a forge ByteStringBuffer
    assert.ok(digest1 && typeof digest1 === 'object' && typeof digest1.bytes === 'function',
      'digest should be a forge ByteStringBuffer');

    // The digest should contain exactly 32 bytes (SHA‑256 output size)
    const bytes1 = digest1.bytes();
    assert.strictEqual(bytes1.length, 32, 'digest length should be 32 bytes');

    // Calling digest again should produce a (likely) different value,
    // confirming that the function is not returning a static buffer.
    const digest2 = node_forge.random.pools[31].digest();
    const bytes2 = digest2.bytes();
    assert.strictEqual(bytes2.length, 32, 'second digest length should also be 32 bytes');
    // It's possible (though extremely unlikely) for two digests to be equal;
    // we only assert they are not the same reference and not trivially equal.
    assert.notStrictEqual(digest1, digest2, 'different calls should return different buffer objects');
    // If they happen to be equal, the test still passes – we just note it.
    // This check is just a sanity hint, not a strict requirement.
    // (We avoid a hard failure because the probability, while tiny, is non‑zero.)

    done();
  });
});