let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.aes.Algorithm.prototype.initialize', function(done) {
    // Helper to create a fresh AES algorithm instance
    function newAesAlg() {
      // use CBC mode (any mode works for the test)
      const mode = node_forge.cipher.modes.cbc;
      return new node_forge.cipher.algorithms.AES(mode);
    }

    // 1. Initialize with a 16‑byte string key
    const keyStr = '1234567890abcdef'; // 16 chars
    const alg1 = newAesAlg();
    alg1.initialize({key: keyStr});
    assert.strictEqual(alg1._init, true, 'algorithm should be marked as initialized');
    assert.ok(Array.isArray(alg1._w), 'expanded key schedule should be an array');
    // after conversion the internal key array length must be 4 (16 bytes / 4)
    assert.strictEqual(alg1._w.length % 4, 0, 'expanded key length should be a multiple of 4');

    // 2. Initialize with a 16‑byte array (byte values)
    const keyArrayBytes = [
      0x00,0x01,0x02,0x03,0x04,0x05,0x06,0x07,
      0x08,0x09,0x0a,0x0b,0x0c,0x0d,0x0e,0x0f
    ];
    const alg2 = newAesAlg();
    alg2.initialize({key: keyArrayBytes});
    assert.strictEqual(alg2._init, true);
    assert.ok(Array.isArray(alg2._w));

    // 3. Initialize with a 4‑element 32‑bit integer array (already in the final form)
    const keyIntArray = [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff];
    const alg3 = newAesAlg();
    alg3.initialize({key: keyIntArray});
    assert.strictEqual(alg3._init, true);
    assert.ok(Array.isArray(alg3._w));

    // 4. Invalid key should throw
    const badKey = 'short'; // length 5, not allowed
    const algBad = newAesAlg();
    assert.throws(() => {
      algBad.initialize({key: badKey});
    }, /Invalid key parameter/);

    // 5. Calling initialize twice should be a no‑op (no exception)
    const algRepeat = newAesAlg();
    algRepeat.initialize({key: keyStr});
    // second call should simply return without throwing
    assert.doesNotThrow(() => {
      algRepeat.initialize({key: keyStr});
    });

    done();
  });
});