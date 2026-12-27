const assert = require('assert');
const node_forge = require('node-forge');

describe('des.Algorithm.prototype.initialize', function () {
  let Algorithm; // constructor reference
  let alg;      // instance used in each test

  // Runs once before all tests
  before(function () {
    // Grab the constructor that the package exposes
    Algorithm = node_forge.des.Algorithm;
    // sanity check – the constructor must exist
    assert.ok(typeof Algorithm === 'function', 'Algorithm constructor should be available');
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh DES algorithm object (mode is irrelevant for initialize)
    // Use ECB mode just to keep it simple.
    alg = new Algorithm('DES-ECB', node_forge.cipher.modes.ecb);
    // Ensure a clean state
    assert.strictEqual(alg._init, false);
    assert.strictEqual(alg._keys, undefined);
  });

  // Runs after each test
  afterEach(function () {
    // Drop references – helps the GC and guarantees no cross‑test leakage
    alg = null;
  });

  // Runs once after all tests
  after(function () {
    Algorithm = null;
  });

  it('should expand a valid 8‑byte DES key and set internal state', function () {
    // 8‑byte key (64‑bit). Use a simple ASCII string – node-forge treats it as binary.
    const key = '12345678';
    alg.initialize({key: key, decrypt: false});

    // After initialization, the flag must be true and keys must be an array.
    assert.strictEqual(alg._init, true);
    assert.ok(Array.isArray(alg._keys), 'Keys should be stored in an array');

    // For single DES we expect 32 sub‑keys (16 rounds × 2 entries per round)
    assert.strictEqual(alg._keys.length, 32);
  });

  it('should expand a valid 24‑byte 3DES key and set internal state', function () {
    // 24‑byte key (192‑bit) for Triple‑DES
    const key = '12345678ABCDEFGH12345678'; // 24 characters
    // Use the 3DES algorithm name so the code path that checks key length runs
    const tripleAlg = new Algorithm('3DES-CBC', node_forge.cipher.modes.cbc);
    tripleAlg.initialize({key: key, decrypt: true});

    assert.strictEqual(tripleAlg._init, true);
    assert.ok(Array.isArray(tripleAlg._keys));
    // Triple‑DES expands to 96 sub‑keys (3 × 32)
    assert.strictEqual(tripleAlg._keys.length, 96);
  });

  it('should throw when a 3DES key is not exactly 24 bytes', function () {
    // 16‑byte key – invalid for 3DES
    const badKey = '12345678ABCDEFGH';
    const tripleAlg = new Algorithm('3DES-ECB', node_forge.cipher.modes.ecb);
    assert.throws(() => {
      tripleAlg.initialize({key: badKey, decrypt: false});
    }, /Invalid Triple-DES key size/);
    // State must remain uninitialized
    assert.strictEqual(tripleAlg._init, false);
    assert.strictEqual(tripleAlg._keys, undefined);
  });

  it('should be a no‑op when called multiple times on the same instance', function () {
    const key = '12345678';
    alg.initialize({key: key});
    const firstKeys = alg._keys.slice(); // copy reference data
    const firstInit = alg._init;

    // Call again with a different key – should be ignored
    const otherKey = 'ABCDEFGH';
    alg.initialize({key: otherKey});

    // Internal state must be unchanged
    assert.strictEqual(alg._init, firstInit);
    assert.deepStrictEqual(alg._keys, firstKeys);
  });

    it('initialize – already initialized (early return)', function () {
        // Manually mark the instance as initialized.
        alg._init = true;
        alg._keys = [0xdeadbeef]; // dummy key schedule
    
        // Calling initialize again must not touch the internal state.
        alg.initialize({key: 'deadbeefdeadbeef'});
        assert.strictEqual(alg._init, true);
        assert.deepStrictEqual(alg._keys, [0xdeadbeef]);
      });

    it('initialize – non‑3DES algorithm with oversized key (no validation)', function () {
        // 16‑byte key (128‑bit) for a regular DES algorithm.
        const hexKey = '00112233445566778899aabbccddeeff';
        const binaryKey = node_forge.util.hexToBytes(hexKey);
        alg.initialize({key: binaryKey});
    
        // Since the algorithm name does NOT start with "3DES", the size check is skipped.
        // The key length > 8 forces three iterations → 96 sub‑keys.
        assert.strictEqual(alg._init, true);
        assert.ok(Array.isArray(alg._keys));
        assert.strictEqual(alg._keys.length, 96);
      });

    it('initialize – missing key option (error path)', function () {
        // No `key` property supplied – should raise an exception.
        assert.throws(() => {
          alg.initialize({});
        });
        // The instance must stay uninitialized.
        assert.strictEqual(alg._init, false);
        assert.strictEqual(alg._keys, undefined);
      });

    it('initialize – key provided as ByteBuffer object', function () {
        // Create a ByteBuffer containing 8 bytes.
        const hexKey = '0011223344556677';
        const bb = node_forge.util.createBuffer(node_forge.util.hexToBytes(hexKey));
    
        alg.initialize({key: bb});
        assert.strictEqual(alg._init, true);
        assert.ok(Array.isArray(alg._keys));
        assert.strictEqual(alg._keys.length, 32);
      });

    it('initialize – algorithm name contains "3DES" but does not start with it', function () {
        const weirdAlg = new Algorithm('X3DES-ECB', node_forge.cipher.modes.ecb);
        const key = '12345678'; // 8‑byte ASCII key
        weirdAlg.initialize({key: key});
    
        // The check `indexOf('3DES') === 0` fails, so this is treated as normal DES.
        assert.strictEqual(weirdAlg._init, true);
        assert.ok(Array.isArray(weirdAlg._keys));
        assert.strictEqual(weirdAlg._keys.length, 32);
      });

    it('initialize – 3DES with Uint8Array key (successful expansion)', function () {
        // Build a Uint8Array with values 0x00 … 0x17 (24 bytes).
        const uint8 = new Uint8Array(24);
        for (let i = 0; i < 24; ++i) {
          uint8[i] = i;
        }
    
        const tripleAlg = new Algorithm('3DES-CTR', node_forge.cipher.modes.ctr);
        tripleAlg.initialize({key: uint8});
    
        assert.strictEqual(tripleAlg._init, true);
        assert.ok(Array.isArray(tripleAlg._keys));
        // 3DES → 96 sub‑keys.
        assert.strictEqual(tripleAlg._keys.length, 96);
      });

    it('initialize – single‑DES with empty key string (error path)', function () {
        // Empty string yields a zero‑length buffer; key expansion should fail.
        assert.throws(() => {
          alg.initialize({key: ''});
        });
        assert.strictEqual(alg._init, false);
        assert.strictEqual(alg._keys, undefined);
      });
});
