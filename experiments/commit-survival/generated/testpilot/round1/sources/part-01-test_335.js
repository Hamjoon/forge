let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.random.pools[7].start', function(done) {
    // invoke the start method on the 8th random pool (index 7)
    const md = node_forge.random.pools[7].start();

    // The digest object should have its message length reset to zero
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // fullMessageLength and messageLength64 should reference the same array
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.ok(Array.isArray(md.messageLength64), 'messageLength64 should be an array');
    assert.strictEqual(md.fullMessageLength, md.messageLength64,
      'fullMessageLength and messageLength64 should be the same reference');

    // The array should be filled with zeros; its length is determined by md.messageLengthSize / 4
    // (messageLengthSize is defined elsewhere in forge; we just verify the contents)
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
    });

    // Ensure the array is not empty (the pool should have allocated at least one 32‑bit word)
    assert.ok(md.fullMessageLength.length > 0, 'fullMessageLength should contain at least one element');

    done();
  });
});