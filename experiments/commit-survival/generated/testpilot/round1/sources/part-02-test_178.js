let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  // Helper to create a fresh AES algorithm instance via the high‑level API.
  // This works across all supported versions of node‑forge.
  function newAesAlg(key) {
    // `createCipher` will internally instantiate the AES algorithm and
    // initialise it with the supplied key. The returned object has an
    // `algorithm` property that holds the low‑level AES instance.
    const cipher = forge.cipher.createCipher('AES-CBC', key);
    return cipher.algorithm;
  }

  it('test node-forge.cipher.algorithms.AES initialization', function (done) {
    // 1. Initialise with a 16‑byte string key
    const keyStr = '1234567890abcdef'; // 16 chars → 128‑bit key
    const alg1 = newAesAlg(keyStr);
    assert.strictEqual(alg1._init, true, 'algorithm should be marked as initialized');
    assert.ok(Array.isArray(alg1._w), 'expanded key schedule should be an array');
    // after conversion the internal key array length must be a multiple of 4
    assert.strictEqual(alg1._w.length % 4, 0, 'expanded key length should be a multiple of 4');

    // 2. Initialise with a 16‑byte array (byte values)
    const keyArrayBytes = [
      0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07,
      0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f
    ];
    const alg2 = newAesAlg(keyArrayBytes);
    assert.strictEqual(alg2._init, true);
    assert.ok(Array.isArray(alg2._w));

    // 3. Initialise with a 4‑element 32‑bit integer array (already in the final form)
    const keyIntArray = [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff];
    const alg3 = newAesAlg(keyIntArray);
    assert.strictEqual(alg3._init, true);
    assert.ok(Array.isArray(alg3._w));

    // 4. Invalid key should throw
    const badKey = 'short'; // length 5, not allowed
    assert.throws(() => {
      newAesAlg(badKey);
    }, /Invalid key length|Invalid key parameter/);

    // 5. Calling initialise twice (i.e. creating two ciphers with the same key) should be a no‑op
    //    – the second creation must not throw.
    assert.doesNotThrow(() => {
      const first = newAesAlg(keyStr);
      const second = newAesAlg(keyStr); // just another instance, no exception expected
    });

    done();
  });
});