/**
 * cipher.test.js
 *
 * Comprehensive unit tests for the `node-forge/lib/cipher` module.
 * The tests cover:
 *   - Algorithm registration and lookup (case‑insensitivity, overwriting)
 *   - Creation of Cipher and Decipher objects (string name & API object)
 *   - BlockCipher lifecycle: start, update, finish
 *   - Custom padding integration via `finish(pad)`
 *   - Error handling for unsupported algorithms
 *
 * The test uses only Node built‑in modules (`assert`) and the `node-forge`
 * package itself.
 */

const assert = require('assert');
const forge = require('node-forge');
const cipher = require('node-forge/lib/cipher');

/* ----------------------------------------------------------------------
 * Helper: a very small mock algorithm.
 *
 * The mock algorithm implements a "mode" that simply copies input bytes to
 * the output buffer (identity operation).  It has a block size of 2 bytes
 * so that we can test padding behaviour easily.
 * --------------------------------------------------------------------*/
const mockMode = {
  name: 'MOCK',
  blockSize: 2,

  // Called by BlockCipher.start()
  start: function (options) {
    // Store decrypt flag for possible later use (not needed here)
    this._decrypt = options.decrypt;
  },

  // Encrypt just moves all bytes from `input` to `output`
  encrypt: function (input, output, finish) {
    while (input.length() > 0) {
      output.putByte(input.getByte());
    }
    // Returning true signals that the mode does not need more data.
    return true;
  },

  // Decrypt is identical for this identity mode
  decrypt: function (input, output, finish) {
    while (input.length() > 0) {
      output.putByte(input.getByte());
    }
    return true;
  }
};

/**
 * Factory that returns the mock algorithm API object.
 * The real Forge algorithms are factories, so we mimic that shape.
 */
function mockAlgorithmFactory() {
  return {
    mode: Object.create(mockMode), // a fresh copy per instance
    initialize: function (options) {
      // No initialization needed for the mock.
    }
  };
}

/* ----------------------------------------------------------------------
 * Test Suite
 * --------------------------------------------------------------------*/
describe('node-forge/lib/cipher', function () {
  const ALG_NAME = 'MOCK_ALGO';
  const KEY = ''; // empty key works for the mock algorithm

  // ------------------------------------------------------------------
  // Register the mock algorithm before any test runs.
  // ------------------------------------------------------------------
  before(function () {
    // Ensure a clean state: remove any previous registration with the same name.
    delete forge.cipher.algorithms[ALG_NAME];
    cipher.registerAlgorithm(ALG_NAME, mockAlgorithmFactory);
  });

  // ------------------------------------------------------------------
  // Clean up after the suite (remove the mock registration).
  // ------------------------------------------------------------------
  after(function () {
    delete forge.cipher.algorithms[ALG_NAME];
  });

  /* --------------------------------------------------------------
   * 1. Algorithm registration / lookup
   * ------------------------------------------------------------*/
  describe('Algorithm registration & retrieval', function () {
    it('should retrieve a registered algorithm case‑insensitively', function () {
      const retrieved = cipher.getAlgorithm(ALG_NAME.toLowerCase());
      assert.strictEqual(typeof retrieved, 'function');
      // The retrieved factory must produce an object with a `mode` property.
      const api = retrieved();
      assert.ok(api.mode);
    });

    it('should overwrite an existing algorithm when re‑registered', function () {
      // Register a different dummy factory under the same name.
      const dummyFactory = function () {
        return { mode: { name: 'DUMMY', blockSize: 1 }, initialize: () => {} };
      };
      cipher.registerAlgorithm(ALG_NAME, dummyFactory);

      const newApi = cipher.getAlgorithm(ALG_NAME)();
      assert.strictEqual(newApi.mode.name, 'DUMMY');

      // Restore the original mock for the remaining tests.
      cipher.registerAlgorithm(ALG_NAME, mockAlgorithmFactory);
    });
  });

  /* --------------------------------------------------------------
   * 2. createCipher / createDecipher – string name & API object
   * ------------------------------------------------------------*/
  describe('Cipher and Decipher creation', function () {
    it('should create a Cipher when given a registered algorithm name', function () {
      const c = cipher.createCipher(ALG_NAME, KEY);
      assert.ok(c instanceof cipher.BlockCipher);
      assert.strictEqual(c._decrypt, false);
    });

    it('should create a Decipher when given a registered algorithm name', function () {
      const d = cipher.createDecipher(ALG_NAME, KEY);
      assert.ok(d instanceof cipher.BlockCipher);
      assert.strictEqual(d._decrypt, true);
    });

    it('should create a Cipher when given an algorithm API object directly', function () {
      const api = mockAlgorithmFactory();
      const c = cipher.createCipher(api, KEY);
      assert.ok(c instanceof cipher.BlockCipher);
    });

    it('should throw for an unknown algorithm string', function () {
      assert.throws(() => {
        cipher.createCipher('NON_EXISTENT_ALGO', KEY);
      }, /Unsupported algorithm/);
    });
  });

  /* --------------------------------------------------------------
   * 3. BlockCipher lifecycle – start, update, finish (no padding)
   * ------------------------------------------------------------*/
  describe('BlockCipher operation (identity mode)', function () {
    let ciph;

    beforeEach(function () {
      ciph = cipher.createCipher(ALG_NAME, KEY);
    });

    it('should correctly copy data from input to output', function () {
      const input = forge.util.createBuffer('ABCD'); // 4 bytes, multiple of blockSize (2)
      ciph.start(); // default start, creates internal buffers
      ciph.update(input);
      const finished = ciph.finish(); // no padding needed
      assert.strictEqual(finished, true);
      assert.strictEqual(ciph.output.getBytes(), 'ABCD');
    });

    it('should work with a user‑provided output buffer', function () {
      const outBuf = forge.util.createBuffer();
      const input = forge.util.createBuffer('XY');
      ciph.start({ output: outBuf });
      ciph.update(input);
      ciph.finish();
      assert.strictEqual(outBuf.getBytes(), 'XY');
    });

    it('should allow multiple start() calls (reset state)', function () {
      const first = forge.util.createBuffer('12');
      ciph.start();
      ciph.update(first);
      ciph.finish();
      assert.strictEqual(ciph.output.getBytes(), '12');

      // Restart with new data
      const second = forge.util.createBuffer('34');
      ciph.start();
      ciph.update(second);
      ciph.finish();
      assert.strictEqual(ciph.output.getBytes(), '34');
    });
  });

  /* --------------------------------------------------------------
   * 4. Padding integration via finish(pad)
   * ------------------------------------------------------------*/
  describe('Custom padding support', function () {
    let ciph;

    // Simple padding: on encryption, pad with 0xFF up to the next block.
    // On decryption, just strip trailing 0xFF bytes (if any).
    function simplePad(blockSize, buffer, decrypt) {
      if (!decrypt) {
        // encryption path – add padding bytes
        const overflow = buffer.length() % blockSize;
        const padLen = overflow === 0 ? 0 : blockSize - overflow;
        for (let i = 0; i < padLen; ++i) {
          buffer.putByte(0xFF);
        }
        return true;
      } else {
        // decryption path – remove trailing 0xFF bytes
        // (the mock mode just copies bytes, so we manually trim)
        while (buffer.length() > 0) {
          const last = buffer.at(buffer.length() - 1);
          if (last === 0xFF) {
            // remove last byte
            buffer.truncate(1);
          } else {
            break;
          }
        }
        return true;
      }
    }

    beforeEach(function () {
      ciph = cipher.createCipher(ALG_NAME, KEY);
    });

    it('should apply padding on encrypt and remove it on decrypt', function () {
      // ---- ENCRYPT ----
      const plain = forge.util.createBuffer('ABC'); // 3 bytes, blockSize=2 => needs 1 pad byte
      ciph.start();
      ciph.update(plain);
      const encOk = ciph.finish(simplePad);
      assert.strictEqual(encOk, true);
      const encrypted = ciph.output.getBytes(); // should be "ABC\xFF"
      assert.strictEqual(encrypted.length, 4);
      assert.strictEqual(encrypted, 'ABC' + String.fromCharCode(0xFF));

      // ---- DECRYPT ----
      const deciph = cipher.createDecipher(ALG_NAME, KEY);
      deciph.start();
      // feed the encrypted data
      deciph.update(forge.util.createBuffer(encrypted));
      const decOk = deciph.finish(simplePad);
      assert.strictEqual(decOk, true);
      const decrypted = deciph.output.getBytes();
      assert.strictEqual(decrypted, 'ABC'); // padding removed
    });
  });

  /* --------------------------------------------------------------
   * 5. Edge cases for start() options
   * ------------------------------------------------------------*/
  describe('BlockCipher.start() options handling', function () {
    it('should copy all provided options (except internal flags)', function () {
      const customIv = forge.util.createBuffer('IV12'); // 4‑byte IV (just for test)
      const ciph = cipher.createCipher(ALG_NAME, KEY);
      const outBuf = forge.util.createBuffer();
      ciph.start({
        iv: customIv,
        additionalData: 'AD',
        tagLength: 64,
        tag: 'TAG',
        output: outBuf
      });

      // Verify that the output buffer is the same object we passed.
      assert.strictEqual(ciph.output, outBuf);
      // The mock mode does nothing with iv / additionalData / tag, but we
      // ensure no exception is thrown and the options are accepted.
    });
  });
});
