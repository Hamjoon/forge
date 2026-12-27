let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[16].start', function(done) {
    // Grab the pool at index 16 and invoke its start method
    const pool = node_forge.random.pools[16];
    const md = pool.start();

    // The start method should initialise a fresh message‑digest object
    // 1. messageLength must be zero
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // 2. fullMessageLength must be an array of zeros
    assert(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // 3. If the digest exposes messageLengthSize, the array length must match size/4
    if (typeof md.messageLengthSize === 'number') {
      const expectedLen = md.messageLengthSize / 4;
      assert.strictEqual(
        md.fullMessageLength.length,
        expectedLen,
        `fullMessageLength length should be messageLengthSize/4 (${expectedLen})`
      );
    }

    // 4. Subsequent calls should return a new, independent object
    const md2 = pool.start();
    assert.notStrictEqual(md, md2, 'start should return a new object each call');

    done();
  });
});