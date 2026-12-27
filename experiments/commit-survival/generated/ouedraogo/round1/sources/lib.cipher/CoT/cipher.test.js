/**
 * Mocha test suite for the `node-forge/lib/cipher` module.
 *
 * The tests cover:
 *   1. Exported functions and their signatures.
 *   2. Basic functionality of each exported function.
 *   3. Edge‑case handling (unsupported algorithms, case‑insensitivity,
 *      registration overwrites, padding failures, etc.).
 *
 * The module is imported as:
 *   const cipher = require('node-forge/lib/cipher');
 *
 * Only Node's built‑in `assert` module and the `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const cipher = require('node-forge/lib/cipher'); // the module under test
const util = forge.util; // convenience alias

/**
 * ---------------------------------------------------------------------------
 * 1. Exported functions (including signatures)
 * ---------------------------------------------------------------------------
 *
 * The `cipher` object (i.e. `forge.cipher`) currently exports the following
 * members:
 *
 *   - createCipher(algorithm, key) → BlockCipher
 *   - createDecipher(algorithm, key) → BlockCipher
 *   - registerAlgorithm(name, algorithm) → undefined
 *   - getAlgorithm(name) → algorithm | null
 *
 * In addition, the constructor `BlockCipher` is exposed as
 * `cipher.BlockCipher`.
 *
 * The tests below reference these members directly.
 */

/**
 * ---------------------------------------------------------------------------
 * Helper: a very small dummy algorithm
 * ---------------------------------------------------------------------------
 *
 * The dummy algorithm implements the minimal API required by `BlockCipher`:
 *   - `mode` object with `name`, `blockSize`, `start`, `encrypt`, `decrypt`.
 *   - `initialize` method (a no‑op for the test).
 *
 * The encrypt/decrypt functions simply copy the input to the output buffer,
 * making the cipher act as an identity transformation. This keeps the tests
 * deterministic without having to deal with real cryptographic primitives.
 */
const DUMMY_ALGO_NAME = 'dummy';
const dummyAlgorithm = {
  mode: {
    name: 'DUMMY',
    blockSize: 16,
    /**
     * No‑op start – the real implementations would store IV, etc.
     */
    start: function (options) {
      // nothing to do for the identity mode
    },
    /**
     * Identity encrypt – copies all available bytes from `input` to `output`.
     */
    encrypt: function (input, output, finish) {
      while (input.length() > 0) {
        output.putByte(input.getByte());
      }
      // Return true to indicate that the operation consumed all input.
      return true;
    },
    /**
     * Identity decrypt – identical to encrypt for this dummy mode.
     */
    decrypt: function (input, output, finish) {
      while (input.length() > 0) {
        output.putByte(input.getByte());
      }
      return true;
    }
  },
  /**
   * No‑op initializer – real algorithms would expand the key, pre‑compute tables, etc.
   */
  initialize: function (options) {
    // nothing needed for the dummy algorithm
  }
};

/**
 * Register the dummy algorithm before any tests run.
 */
before(function () {
  // Ensure a clean state for the algorithm registry.
  cipher.registerAlgorithm(DUMMY_ALGO_NAME, dummyAlgorithm);
});

/**
 * ---------------------------------------------------------------------------
 * 2. Basic functionality tests
 * ---------------------------------------------------------------------------
 */
describe('cipher module – basic API', function () {
  it('should expose the expected exported functions', function () {
    // Verify that the exported members exist and are functions.
    assert.strictEqual(typeof cipher.createCipher, 'function');
    assert.strictEqual(typeof cipher.createDecipher, 'function');
    assert.strictEqual(typeof cipher.registerAlgorithm, 'function');
    assert.strictEqual(typeof cipher.getAlgorithm, 'function');

    // BlockCipher should be a constructor function.
    assert.strictEqual(typeof cipher.BlockCipher, 'function');
  });

  it('createCipher should return a BlockCipher instance (using a string name)', function () {
    const key = util.createBuffer('00112233445566778899aabbccddeeff', 'raw'); // 16‑byte key
    const c = cipher.createCipher('dummy', key);
    assert.ok(c instanceof cipher.BlockCipher);
    assert.strictEqual(c._decrypt, false);
    assert.strictEqual(c.algorithm, dummyAlgorithm);
  });

  it('createCipher should accept an algorithm object directly', function () {
    const key = util.createBuffer('deadbeef', 'raw');
    const c = cipher.createCipher(dummyAlgorithm, key);
    assert.ok(c instanceof cipher.BlockCipher);
    assert.strictEqual(c.algorithm, dummyAlgorithm);
  });

  it('createDecipher should return a BlockCipher instance (decrypt mode)', function () {
    const key = util.createBuffer('00112233445566778899aabbccddeeff', 'raw');
    const d = cipher.createDecipher('dummy', key);
    assert.ok(d instanceof cipher.BlockCipher);
    assert.strictEqual(d._decrypt, true);
    assert.strictEqual(d.algorithm, dummyAlgorithm);
  });

  it('registerAlgorithm should store and overwrite algorithms (case‑insensitive)', function () {
    const altAlgorithm = {
      mode: {
        name: 'ALT',
        blockSize: 16,
        start: function () { },
        encrypt: function (i, o, f) { while (i.length() > 0) o.putByte(i.getByte()); return true; },
        decrypt: function (i, o, f) { while (i.length() > 0) o.putByte(i.getByte()); return true; }
      },
      initialize: function () { }
    };

    // Register under lowercase name – should be stored uppercase internally.
    cipher.registerAlgorithm('DuMmY', altAlgorithm);
    const retrieved = cipher.getAlgorithm('dummy');
    assert.strictEqual(retrieved, altAlgorithm, 'Algorithm should be overwritten');

    // Restore original dummy for subsequent tests.
    cipher.registerAlgorithm('dummy', dummyAlgorithm);
  });

  it('getAlgorithm should return null for unknown names', function () {
    const alg = cipher.getAlgorithm('nonexistent');
    assert.strictEqual(alg, null);
  });

  it('createCipher should throw on unsupported algorithm', function () {
    const key = util.createBuffer('00112233', 'raw');
    assert.throws(
      () => cipher.createCipher('unknown-algo', key),
      /Unsupported algorithm/
    );
  });
});

/**
 * ---------------------------------------------------------------------------
 * 3. BlockCipher workflow tests (start → update → finish)
 * ---------------------------------------------------------------------------
 */
describe('BlockCipher workflow (dummy algorithm)', function () {
  const key = util.createBuffer('00112233445566778899aabbccddeeff', 'raw');
  let blockCipher;

  beforeEach(function () {
    blockCipher = cipher.createCipher('dummy', key);
  });

  it('start should initialize internal buffers and honor custom IV (even though dummy ignores it)', function () {
    const iv = util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw'); // 16 bytes
    blockCipher.start({ iv });
    // After start, internal buffers should exist.
    assert.ok(blockCipher._input);
    assert.ok(blockCipher.output);
    // For dummy mode, the IV does not affect output, just ensure no error.
  });

  it('update should process input data and produce identical output (identity cipher)', function () {
    blockCipher.start(); // no IV needed for dummy mode
    const plaintext = util.createBuffer('Hello, world!', 'utf8');
    blockCipher.update(plaintext);
    // No finish yet – some data may already be in output (dummy encrypt works per block)
    // After finishing, output should equal input.
    blockCipher.finish();
    const result = blockCipher.output.getBytes();
    assert.strictEqual(result, 'Hello, world!');
  });

  it('finish should return true when no custom padding is needed', function () {
    blockCipher.start();
    const data = util.createBuffer('abcd', 'utf8'); // length < blockSize
    blockCipher.update(data);
    const ok = blockCipher.finish();
    assert.strictEqual(ok, true);
  });

  it('finish should respect a padding function that returns false (error case)', function () {
    blockCipher.start();
    const data = util.createBuffer('test', 'utf8');
    blockCipher.update(data);

    // Padding function that deliberately fails.
    const badPad = function (blockSize, buffer, decrypt) {
      return false; // indicate failure
    };

    const ok = blockCipher.finish(badPad);
    assert.strictEqual(ok, false, 'finish should report failure when padding returns false');
  });
});

/**
 * ---------------------------------------------------------------------------
 * 4. Edge‑case tests for start options
 * ---------------------------------------------------------------------------
 */
describe('BlockCipher.start edge cases', function () {
  const key = util.createBuffer('00112233445566778899aabbccddeeff', 'raw');

  it('should work when called without any options (defaults)', function () {
    const bc = cipher.createCipher('dummy', key);
    assert.doesNotThrow(() => bc.start());
  });

  it('should accept IV as an array of bytes', function () {
    const bc = cipher.createCipher('dummy', key);
    const ivArray = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
    // The dummy mode ignores the IV, but the code path must not throw.
    assert.doesNotThrow(() => bc.start({ iv: ivArray }));
  });

  it('should accept IV as an array of 32‑bit integers (length 4)', function () {
    const bc = cipher.createCipher('dummy', key);
    const ivInts = [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff];
    assert.doesNotThrow(() => bc.start({ iv: ivInts }));
  });
});

/**
 * ---------------------------------------------------------------------------
 * 5. Decipher workflow (identity decryption)
 * ---------------------------------------------------------------------------
 */
describe('BlockCipher decipher (dummy algorithm)', function () {
  const key = util.createBuffer('00112233445566778899aabbccddeeff', 'raw');
  let decipher;

  beforeEach(function () {
    decipher = cipher.createDecipher('dummy', key);
    decipher.start(); // dummy mode does not need IV
  });

  it('decrypts data that was "encrypted" by the dummy cipher (identity)', function () {
    const plaintext = util.createBuffer('Forge test', 'utf8');
    // encrypt using the same dummy algorithm (identity)
    const encryptor = cipher.createCipher('dummy', key);
    encryptor.start();
    encryptor.update(plaintext);
    encryptor.finish();

    // feed the ciphertext (identical to plaintext) into the decipher
    const cipherText = encryptor.output;
    decipher.update(cipherText);
    const ok = decipher.finish();
    assert.strictEqual(ok, true);
    const recovered = decipher.output.getBytes();
    assert.strictEqual(recovered, 'Forge test');
  });
});
