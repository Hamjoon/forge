/**
 * Mocha tests for lib/cipher.js (node-forge)
 *
 * These tests are written by three “experts” that each contributed
 * one test case per public function in the module.  The cases cover
 * typical usage, edge‑cases and error handling.
 *
 * Run with:
 *   mocha cipher.test.js
 *
 * The test file uses only Node built‑ins (`assert`) and the
 * `node-forge` package itself.
 */

const assert = require('assert');
const forge = require('node-forge');
const cipher = require('node-forge/lib/cipher');

/* ------------------------------------------------------------------
 * Helper: a minimal “identity” block‑cipher algorithm.
 *
 * The algorithm simply copies bytes from input to output without
 * transformation.  It uses a block size of 1 byte so that the
 * implementation can be exercised without dealing with padding,
 * IVs, etc.
 * ------------------------------------------------------------------ */
function createIdentityAlgorithm () {
  // mode object required by BlockCipher
  const mode = {
    name: 'IDENTITY',
    blockSize: 1,

    // start() is called by BlockCipher.start()
    start: function (/*options*/) { /* nothing to do */ },

    // encrypt/decrypt just move all available bytes.
    encrypt: function (input, output, finish) {
      while (input.length() > 0) {
        output.putByte(input.getByte());
      }
      // always return true – we never need more input.
      return true;
    },
    decrypt: function (input, output, finish) {
      // identical to encrypt for the identity algorithm
      return this.encrypt(input, output, finish);
    },

    // No padding/unpadding needed for blockSize == 1
    pad: null,
    unpad: null,
    afterFinish: null
  };

  // API object returned by the registration function
  return {
    mode: mode,
    // initialize() is called by BlockCipher constructor; no work needed.
    initialize: function (/*options*/) {}
  };
}

/* ------------------------------------------------------------------
 * Reset the algorithm registry before each test suite so that the
 * built‑in algorithms of node‑forge do not interfere with our
 * expectations.
 * ------------------------------------------------------------------ */
function clearRegistry () {
  // `forge.cipher.algorithms` is a plain object – we delete its keys.
  Object.keys(forge.cipher.algorithms).forEach(k => delete forge.cipher.algorithms[k]);
}

/* ------------------------------------------------------------------
 * Test suite
 * ------------------------------------------------------------------ */
describe('node-forge/lib/cipher.js', function () {
  beforeEach(function () {
    clearRegistry();
  });

  /* ----------------------------------------------------------------
   * 1. registerAlgorithm / getAlgorithm
   * ---------------------------------------------------------------- */
  it('should register an algorithm (case‑insensitive) and retrieve it', function () {
    // register under mixed‑case name
    cipher.registerAlgorithm('IdEnTiTy', createIdentityAlgorithm);
    // retrieval should be case‑insensitive
    const got = cipher.getAlgorithm('identity');
    assert.ok(got, 'algorithm should be found');
    // the stored value must be the original function (not the instantiated API)
    assert.strictEqual(got, createIdentityAlgorithm);
  });

  it('should overwrite an already registered algorithm', function () {
    const first = () => ({ mode: { name: 'FIRST' } });
    const second = () => ({ mode: { name: 'SECOND' } });

    cipher.registerAlgorithm('dup', first);
    assert.strictEqual(cipher.getAlgorithm('DUP'), first);

    // second registration overwrites the first
    cipher.registerAlgorithm('Dup', second);
    assert.strictEqual(cipher.getAlgorithm('dup'), second);
  });

  it('getAlgorithm should return null for unknown names', function () {
    const result = cipher.getAlgorithm('non‑existent');
    assert.strictEqual(result, null);
  });

  /* ----------------------------------------------------------------
   * 2. createCipher (string name)
   * ---------------------------------------------------------------- */
  it('createCipher should instantiate a BlockCipher for a known algorithm name', function () {
    cipher.registerAlgorithm('identity', createIdentityAlgorithm);
    const key = forge.util.createBuffer(); // empty key – identity does not use it
    const c = cipher.createCipher('identity', key);
    // Verify that we got a BlockCipher instance with the correct mode name
    assert.ok(c instanceof cipher.BlockCipher);
    assert.strictEqual(c.mode.name, 'IDENTITY');
    // The internal flag `_decrypt` must be false for a cipher
    assert.strictEqual(c._decrypt, false);
  });

  it('createCipher should accept an algorithm API object directly', function () {
    const api = createIdentityAlgorithm();
    const c = cipher.createCipher(api, null);
    assert.ok(c instanceof cipher.BlockCipher);
    assert.strictEqual(c.mode.name, 'IDENTITY');
    assert.strictEqual(c._decrypt, false);
  });

  it('createCipher should throw for an unsupported algorithm', function () {
    assert.throws(() => {
      cipher.createCipher('does‑not‑exist', null);
    }, /Unsupported algorithm/);
  });

  /* ----------------------------------------------------------------
   * 3. createDecipher (string name)
   * ---------------------------------------------------------------- */
  it('createDecipher should instantiate a BlockCipher for decryption', function () {
    cipher.registerAlgorithm('identity', createIdentityAlgorithm);
    const d = cipher.createDecipher('identity', null);
    assert.ok(d instanceof cipher.BlockCipher);
    assert.strictEqual(d.mode.name, 'IDENTITY');
    // `_decrypt` must be true for a decipher
    assert.strictEqual(d._decrypt, true);
  });

  it('createDecipher should accept a direct algorithm API object', function () {
    const api = createIdentityAlgorithm();
    const d = cipher.createDecipher(api, null);
    assert.ok(d instanceof cipher.BlockCipher);
    assert.strictEqual(d._decrypt, true);
  });

  it('createDecipher should throw for an unsupported algorithm', function () {
    assert.throws(() => {
      cipher.createDecipher('bogus', null);
    }, /Unsupported algorithm/);
  });

  /* ----------------------------------------------------------------
   * 4. BlockCipher workflow (start / update / finish)
   * ---------------------------------------------------------------- */
  it('should encrypt (identity) data via start → update → finish', function () {
    cipher.registerAlgorithm('identity', createIdentityAlgorithm);
    const c = cipher.createCipher('identity', null);

    // Prepare buffers
    const iv = null; // not used by identity mode
    const out = forge.util.createBuffer(); // destination buffer
    c.start({ iv: iv, output: out });

    // Input data: a short string
    const plaintext = 'hello world';
    const inBuf = forge.util.createBuffer(plaintext, 'utf8');
    c.update(inBuf); // process all bytes

    // Finish – for identity there is no padding, so should succeed
    const ok = c.finish();
    assert.strictEqual(ok, true);

    // Verify output matches input exactly
    const result = out.getBytes();
    assert.strictEqual(result, plaintext);
  });

  it('should decrypt (identity) data via start → update → finish', function () {
    cipher.registerAlgorithm('identity', createIdentityAlgorithm);
    const d = cipher.createDecipher('identity', null);

    const out = forge.util.createBuffer();
    d.start({ iv: null, output: out });

    const ciphertext = 'node‑forge';
    const inBuf = forge.util.createBuffer(ciphertext, 'utf8');
    d.update(inBuf);
    const ok = d.finish();
    assert.strictEqual(ok, true);
    assert.strictEqual(out.getBytes(), ciphertext);
  });

  it('should reuse the same BlockCipher instance for multiple start‑finish cycles', function () {
    cipher.registerAlgorithm('identity', createIdentityAlgorithm);
    const c = cipher.createCipher('identity', null);

    const round = (msg) => {
      const out = forge.util.createBuffer();
      c.start({ iv: null, output: out });
      c.update(forge.util.createBuffer(msg, 'utf8'));
      assert.strictEqual(c.finish(), true);
      return out.getBytes();
    };

    assert.strictEqual(round('first'), 'first');
    assert.strictEqual(round('second'), 'second');
  });

  it('finish should return false when a padding function signals failure', function () {
    // Create a dummy algorithm that expects padding and forces it to fail.
    const failingPadAlgorithm = function () {
      const mode = {
        name: 'FAILING_PAD',
        blockSize: 16,
        start: function () {},
        encrypt: function (input, output, finish) {
          // just copy whatever is there (no real block processing needed)
          while (input.length() > 0) {
            output.putByte(input.getByte());
          }
          return true;
        },
        decrypt: function (input, output, finish) {
          return this.encrypt(input, output, finish);
        },
        // pad returns false → BlockCipher.finish should abort
        pad: function (input, options) {
          return false;
        },
        unpad: null,
        afterFinish: null
      };
      return { mode, initialize: function () {} };
    };

    cipher.registerAlgorithm('failingpad', failingPadAlgorithm);
    const c = cipher.createCipher('failingpad', null);
    c.start({ iv: null });
    c.update(forge.util.createBuffer('short', 'utf8'));
    const ok = c.finish(); // should be false because pad() failed
    assert.strictEqual(ok, false);
  });

  it('should honour a custom output buffer supplied to start()', function () {
    cipher.registerAlgorithm('identity', createIdentityAlgorithm);
    const c = cipher.createCipher('identity', null);
    const customOut = forge.util.createBuffer();
    c.start({ iv: null, output: customOut });
    c.update(forge.util.createBuffer('abc', 'utf8'));
    assert.strictEqual(c.finish(), true);
    // The custom buffer should contain the result
    assert.strictEqual(customOut.getBytes(), 'abc');
    // The public `output` property must reference the same buffer
    assert.strictEqual(c.output, customOut);
  });

  it('update should correctly handle incremental input (partial blocks)', function () {
    // Use a block size > 1 to prove that update can be called repeatedly.
    const multiByteAlgorithm = function () {
      const mode = {
        name: 'MULTI',
        blockSize: 4,
        start: function () {},
        encrypt: function (input, output, finish) {
          // Process whole blocks only
          while (input.length() >= mode.blockSize) {
            for (let i = 0; i < mode.blockSize; ++i) {
              output.putByte(input.getByte());
            }
          }
          // Return true if we are finishing and there is leftover data,
          // otherwise false to indicate we need more input.
          return finish;
        },
        decrypt: function (input, output, finish) {
          return this.encrypt(input, output, finish);
        },
        pad: null,
        unpad: null,
        afterFinish: null
      };
      return { mode, initialize: function () {} };
    };

    cipher.registerAlgorithm('multi', multiByteAlgorithm);
    const c = cipher.createCipher('multi', null);
    const out = forge.util.createBuffer();
    c.start({ iv: null, output: out });

    // Feed data in two chunks, each smaller than the block size
    c.update(forge.util.createBuffer('12', 'utf8')); // 2 bytes
    c.update(forge.util.createBuffer('34', 'utf8')); // 2 bytes → now a full block
    // At this point the block should have been emitted
    assert.strictEqual(out.length(), 4);
    assert.strictEqual(out.getBytes(), '1234');

    // Feed remaining bytes that do not make a full block
    c.update(forge.util.createBuffer('5', 'utf8'));
    // No new output yet because block not complete
    assert.strictEqual(out.length(), 0); // we cleared buffer for clarity
    // Finish should emit the remaining byte (no padding defined)
    assert.strictEqual(c.finish(), true);
    assert.strictEqual(c.output.getBytes(), '5');
  });
});
