let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.mgf.mgf1.create', function(done) {
    // MGF1 uses a message digest; we will use SHA-1 for the test.
    const md = node_forge.md.sha1.create();
    const mgf = node_forge.mgf.mgf1.create(md);

    // Helper to get a binary string from Node's crypto for comparison.
    const crypto = require('crypto');
    function hashCounter(counter) {
      // 4‑byte big‑endian counter
      const buf = Buffer.alloc(4);
      buf.writeUInt32BE(counter, 0);
      // Return binary string (forge works with binary strings)
      return crypto.createHash('sha1').update(buf).digest('binary');
    }

    // Test 1: mask length equal to hash length (20 bytes for SHA‑1)
    const seedEmpty = ''; // empty seed
    const maskLen1 = 20;
    const mask1 = mgf.generate(seedEmpty, maskLen1);
    const expected1 = hashCounter(0);
    assert.strictEqual(mask1, expected1, 'MGF1 output for 20‑byte mask does not match expected');

    // Test 2: mask length larger than one hash block (e.g., 40 bytes)
    const maskLen2 = 40;
    const mask2 = mgf.generate(seedEmpty, maskLen2);
    const expected2 = hashCounter(0) + hashCounter(1);
    assert.strictEqual(mask2, expected2, 'MGF1 output for 40‑byte mask does not match expected');

    // Test 3: non‑empty seed – verify that the seed is correctly incorporated.
    const seed = 'test-seed';
    const maskLen3 = 20;
    // Compute expected manually: Hash(seed || C0)
    const seedBuf = Buffer.from(seed, 'binary');
    const counterBuf = Buffer.alloc(4);
    counterBuf.writeUInt32BE(0, 0);
    const expected3 = crypto.createHash('sha1')
      .update(Buffer.concat([seedBuf, counterBuf]))
      .digest('binary');
    const mask3 = mgf.generate(seed, maskLen3);
    assert.strictEqual(mask3, expected3, 'MGF1 output with non‑empty seed does not match expected');

    done();
  });
});