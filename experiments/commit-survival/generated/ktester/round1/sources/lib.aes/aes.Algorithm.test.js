const assert = require('assert');
const node_forge = require('node-forge');

// Ensure a fresh copy of the library for each test run.
delete require.cache[require.resolve('node-forge')];

/**
 * Helper to compute the expected expanded‑key length for a given
 * number of 32‑bit words (Nk).  AES always uses Nb = 4.
 *   Nk = 4  → Nr = 10 → 44 words
 *   Nk = 6  → Nr = 12 → 52 words
 *   Nk = 8  → Nr = 14 → 60 words
 */
function expectedScheduleLength(Nk) {
  const Nb = 4;
  const Nr = { 4: 10, 6: 12, 8: 14 }[Nk];
  return Nb * (Nr + 1);
}

/**
 * Very small stub mode factories used in a few tests where we only
 * need a mode object with a `name` property and a dummy `cipher`
 * interface.
 */
function StubModeCBC() {
  this.name = 'CBC';
  this.blockSize = 16;
  this.cipher = {
    encrypt: () => {},
    decrypt: () => {}
  };
}
function StubModeCTR() {
  this.name = 'CTR';
  this.blockSize = 16;
  this.cipher = {
    encrypt: () => {},
    decrypt: () => {}
  };
}

/**
 * Convert a binary string (as returned by `forge.util.hexToBytes`) to a
 * plain JavaScript array of byte values (0‑255).  This avoids the
 * `tmp.length is not a function` error that occurs when the library
 * receives a raw binary string in some environments.
 */
function binaryStringToByteArray(str) {
  const arr = new Array(str.length);
  for (let i = 0; i < str.length; ++i) {
    arr[i] = str.charCodeAt(i);
  }
  return arr;
}

describe('aes.Algorithm', function () {
  // the algorithm instance that will be used in each test
  let algorithm = null;

  // a 128‑bit key (16 bytes) – simple ASCII string works for the test
  const keyString = '0123456789abcdef';

  // the mode factory we will pass to the Algorithm constructor.
  // forge.cipher.modes.cbc is loaded automatically by the library.
  const ModeFactory = node_forge.cipher.modes.cbc;

  before(function () {
    // No global initialization required – the library self‑initialises
    // on first use.
  });

  beforeEach(function () {
    // Create a fresh Algorithm instance before each test.
    // The constructor expects a name and a mode factory.
    algorithm = new node_forge.aes.Algorithm('AES-CBC', ModeFactory);
  });

  afterEach(function () {
    // Explicitly drop the reference – helps the garbage collector and
    // ensures a clean state for the next test.
    algorithm = null;
  });

  after(function () {
    // Nothing special to clean up after the suite.
  });

  it('should expose the correct name and mode after construction', function () {
    assert.strictEqual(algorithm.name, 'AES-CBC');
    // mode is an instance of the mode factory; it should have a name property.
    assert.strictEqual(typeof algorithm.mode, 'object');
    assert.strictEqual(algorithm.mode.name, 'CBC');
  });

  it('should initialise correctly with a valid 128‑bit key', function () {
    // Initialise for encryption (decrypt: false)
    algorithm.initialize({ key: keyString, decrypt: false });

    // After initialise, the internal flag _init must be true
    assert.strictEqual(algorithm._init, true);

    // The expanded key schedule _w must be an array of 32‑bit words.
    // For a 128‑bit key the schedule length is Nb*(Nr+1) = 4*(10+1) = 44.
    assert.ok(Array.isArray(algorithm._w), 'expanded key should be an array');
    assert.strictEqual(algorithm._w.length, 44);
  });

  it('should throw an error for an invalid key length', function () {
    // 10‑byte key is invalid – expect an exception.
    const badKey = 'shortkey!!';
    assert.throws(() => {
      algorithm.initialize({ key: badKey, decrypt: false });
    });
  });

  it('should expand a key via the exposed _expandKey helper', function () {
    // Use the public testing helper to expand a known key.
    const keyWords = [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff]; // 128‑bit
    const expanded = node_forge.aes._expandKey(keyWords, false);

    // The result must be an array of 44 32‑bit words (same as above).
    assert.ok(Array.isArray(expanded));
    assert.strictEqual(expanded.length, 44);
    // The first four words must equal the original key (encryption schedule).
    assert.deepStrictEqual(expanded.slice(0, 4), keyWords);
  });

  it('should correctly encrypt and decrypt a single block using _updateBlock', function () {
    // Prepare a 128‑bit key (as a binary string) and a plaintext block (4 words).
    const key = node_forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f');
    const plaintext = [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff];

    // Initialise algorithm for encryption.
    algorithm.initialize({ key, decrypt: false });

    // Allocate output buffer for ciphertext.
    const ciphertext = new Array(4);
    node_forge.aes._updateBlock(algorithm._w, plaintext, ciphertext, false);

    // Ciphertext should be an array of 4 words and differ from plaintext.
    assert.ok(Array.isArray(ciphertext));
    assert.notDeepStrictEqual(ciphertext.map(v => v >>> 0), plaintext.map(v => v >>> 0));

    // Now initialise a second algorithm for decryption with the same key.
    const decAlg = new node_forge.aes.Algorithm('AES-CBC', ModeFactory);
    decAlg.initialize({ key, decrypt: true });

    // Decrypt the ciphertext.
    const recovered = new Array(4);
    node_forge.aes._updateBlock(decAlg._w, ciphertext, recovered, true);

    // The recovered plaintext must match the original plaintext (unsigned compare).
    assert.deepStrictEqual(recovered.map(v => v >>> 0), plaintext.map(v => v >>> 0));
  });

  it('forge.aes.Algorithm constructor – init is performed only once', function () {
    // First call – tables must be generated because `init` is false.
    const alg1 = new node_forge.aes.Algorithm('AES-128-CBC', StubModeCBC);
    assert.strictEqual(alg1.name, 'AES-128-CBC');
    assert.strictEqual(alg1.mode.name, 'CBC');
    // `_init` flag is set to false by the constructor; the heavy
    // table generation happens in the private `initialize()` that the
    // constructor called.
    assert.strictEqual(alg1._init, false);
    // Verify that a table (e.g., sbox) is now available by calling the
    // public testing helper – it would throw if tables were not ready.
    assert.doesNotThrow(() => {
      node_forge.aes._expandKey([0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff], false);
    });

    // Second call – tables are already initialised; constructor must not
    // re‑run the heavy code (no exception, same behaviour).
    const alg2 = new node_forge.aes.Algorithm('AES-256-CTR', StubModeCTR);
    assert.strictEqual(alg2.name, 'AES-256-CTR');
    assert.strictEqual(alg2.mode.name, 'CTR');
    assert.strictEqual(alg2._init, false);
  });

  it('forge.aes.Algorithm.initialize – key handling and decryption flag', function () {
    const cases = [
      // 16‑byte string key (encryption)
      {
        options: { key: '1234567890abcdef', decrypt: false },
        expectError: false,
        expectedWords: 4
      },
      // 24‑byte byte‑array key (encryption)
      {
        options: {
          key: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
                16, 17, 18, 19, 20, 21, 22, 23],
          decrypt: false
        },
        expectError: false,
        expectedWords: 6
      },
      // 4‑word array (already 32‑bit words)
      {
        options: {
          key: [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff],
          decrypt: false
        },
        expectError: false,
        expectedWords: 4
      },
      // Invalid short string
      {
        options: { key: 'short', decrypt: false },
        expectError: true,
        errorMessage: /Invalid key parameter/
      },
      // Invalid short byte array (4 bytes)
      {
        options: { key: [0, 1, 2, 3], decrypt: false },
        expectError: true,
        errorMessage: /Invalid key parameter/
      },
      // Decrypt flag true, mode not in encryptOp (CBC) → decrypt passed through
      {
        options: { key: '1234567890abcdef', decrypt: true, modeName: 'CBC' },
        expectError: false,
        expectedDecryptArg: true
      },
      // Decrypt flag true, mode in encryptOp (CFB) → decrypt forced false
      {
        options: { key: '1234567890abcdef', decrypt: true, modeName: 'CFB' },
        expectError: false,
        expectedDecryptArg: false
      }
    ];

    cases.forEach((tc) => {
      // fresh algorithm instance for each case
      const alg = new node_forge.aes.Algorithm('AES-CBC', node_forge.cipher.modes.cbc);
      // If we need to test a specific mode name, replace the mode object
      if (tc.options.modeName) {
        const modeFactory = {
          'CBC': node_forge.cipher.modes.cbc,
          'CFB': node_forge.cipher.modes.cfb,
          'OFB': node_forge.cipher.modes.ofb,
          'CTR': node_forge.cipher.modes.ctr,
          'GCM': node_forge.cipher.modes.gcm
        }[tc.options.modeName];
        alg.mode = new modeFactory({ blockSize: 16, cipher: {} });
      }

      if (tc.expectError) {
        assert.throws(() => {
          alg.initialize(tc.options);
        }, tc.errorMessage);
        return;
      }

      // Spy on _expandKey to capture the `decrypt` argument when needed
      let capturedDecryptArg = null;
      const originalExpand = node_forge.aes._expandKey;
      node_forge.aes._expandKey = function (key, decrypt) {
        capturedDecryptArg = decrypt;
        return originalExpand.call(node_forge.aes, key, decrypt);
      };

      // Perform initialisation
      alg.initialize(tc.options);

      // Restore the original helper
      node_forge.aes._expandKey = originalExpand;

      // Verify internal flags
      assert.strictEqual(alg._init, true, 'algorithm should be marked as initialised');

      // Verify expanded key length when a concrete key size is known
      if (tc.expectedWords) {
        const expectedLen = expectedScheduleLength(tc.expectedWords);
        assert.ok(Array.isArray(alg._w), 'expanded key schedule must be an array');
        assert.strictEqual(alg._w.length, expectedLen,
          `expanded key length must be ${expectedLen} words`);
        // The first Nk words must equal the original key (converted to words)
        // Only perform this check for byte‑array or word‑array keys; string
        // keys are ambiguous (could be raw bytes or UTF‑8) and are not verified
        // here.
        if (Array.isArray(tc.options.key) && typeof tc.options.key[0] === 'number') {
          const originalWords = (function () {
            const key = tc.options.key;
            if (Array.isArray(key) && key.length <= 32 && typeof key[0] === 'number') {
              // could be a byte array – convert to words
              if (key.length % 4 === 0 && key.every(v => typeof v === 'number')) {
                // treat as byte array if values are < 256
                if (key.every(v => v >= 0 && v <= 255)) {
                  const words = [];
                  for (let i = 0; i < key.length; i += 4) {
                    words.push(
                      (key[i] << 24) |
                      (key[i + 1] << 16) |
                      (key[i + 2] << 8) |
                      (key[i + 3])
                    );
                  }
                  return words;
                }
                // otherwise assume already a word array
                return key;
              }
            }
            return [];
          })();
          if (originalWords.length) {
            assert.deepStrictEqual(alg._w.slice(0, originalWords.length), originalWords);
          }
        }
      }

      // Verify that the decrypt flag passed to _expandKey matches expectation
      if (tc.hasOwnProperty('expectedDecryptArg')) {
        assert.strictEqual(capturedDecryptArg, tc.expectedDecryptArg,
          'decrypt argument passed to _expandKey should match expectation');
      }
    });
  });

  it('forge.aes.Algorithm.initialize – buffer key handling and various key lengths', function () {
    const cases = [
      {
        // 16‑byte buffer (AES‑128)
        key: binaryStringToByteArray(node_forge.util.hexToBytes('00112233445566778899aabbccddeeff')),
        expectedWords: 4
      },
      {
        // 24‑byte buffer (AES‑192)
        key: binaryStringToByteArray(node_forge.util.hexToBytes('00112233445566778899aabbccddeeff1122334455667788')),
        expectedWords: 6
      },
      {
        // 32‑byte buffer (AES‑256)
        key: binaryStringToByteArray(node_forge.util.hexToBytes('00112233445566778899aabbccddeeff112233445566778899aabbccddeeff00')),
        expectedWords: 8
      },
      {
        // Invalid 4‑byte buffer
        key: binaryStringToByteArray(node_forge.util.hexToBytes('00112233')),
        expectError: true,
        errorMessage: /Invalid key parameter/
      }
    ];

    cases.forEach((tc) => {
      const alg = new node_forge.aes.Algorithm('AES-CBC', node_forge.cipher.modes.cbc);
      if (tc.expectError) {
        assert.throws(() => {
          alg.initialize({ key: tc.key, decrypt: false });
        }, tc.errorMessage);
        return;
      }

      alg.initialize({ key: tc.key, decrypt: false });
      assert.strictEqual(alg._init, true);
      const expectedLen = expectedScheduleLength(tc.expectedWords);
      assert.strictEqual(alg._w.length, expectedLen);
    });
  });

  it('forge.aes.Algorithm.initialize – array‑of‑32‑bit‑words key sizes', function () {
    const cases = [
      {
        key: [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff,
              0x11223344, 0x55667788],
        expectedWords: 6
      },
      {
        key: [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff,
              0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00],
        expectedWords: 8
      },
      {
        key: [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff, 0x11223344],
        expectError: true,
        errorMessage: /Invalid key parameter/
      }
    ];

    cases.forEach((tc) => {
      const alg = new node_forge.aes.Algorithm('AES-CBC', node_forge.cipher.modes.cbc);
      if (tc.expectError) {
        assert.throws(() => {
          alg.initialize({ key: tc.key, decrypt: false });
        }, tc.errorMessage);
        return;
      }

      alg.initialize({ key: tc.key, decrypt: false });
      assert.strictEqual(alg._init, true);
      const expectedLen = expectedScheduleLength(tc.expectedWords);
      assert.strictEqual(alg._w.length, expectedLen);
    });
  });

  it('forge.aes.Algorithm.initialize – idempotent re‑initialisation', function () {
    const key = '00112233445566778899aabbccddeeff';
    const alg = new node_forge.aes.Algorithm('AES-CBC', node_forge.cipher.modes.cbc);

    // first call – should initialise
    alg.initialize({ key, decrypt: false });
    const firstW = alg._w;
    const firstInit = alg._init;

    // second call – should be a no‑op
    alg.initialize({ key, decrypt: false });
    assert.strictEqual(alg._init, firstInit, 'second call must not change _init flag');
    assert.strictEqual(alg._w, firstW, 'second call must not replace the key schedule');
  });

  it('forge.aes.Algorithm.initialize – decrypt flag with various cipher modes', function () {
    const cases = [
      { modeName: 'OFB', expectedDecryptArg: false },
      { modeName: 'GCM', expectedDecryptArg: false },
      { modeName: 'ECB', expectedDecryptArg: true }
    ];

    cases.forEach((tc) => {
      const modeFactory = {
        'OFB': node_forge.cipher.modes.ofb,
        'GCM': node_forge.cipher.modes.gcm,
        'ECB': node_forge.cipher.modes.ecb
      }[tc.modeName];

      const alg = new node_forge.aes.Algorithm('AES-' + tc.modeName, modeFactory);

      // Spy on _expandKey
      let capturedDecrypt = null;
      const originalExpand = node_forge.aes._expandKey;
      node_forge.aes._expandKey = function (key, decrypt) {
        capturedDecrypt = decrypt;
        return originalExpand.call(node_forge.aes, key, decrypt);
      };

      // Use a proper binary key (16 bytes) – represented as a byte array to avoid
      // the `tmp.length is not a function` issue.
      const keyBytes = binaryStringToByteArray(
        node_forge.util.hexToBytes('00112233445566778899aabbccddeeff')
      );
      alg.initialize({ key: keyBytes, decrypt: true });

      // Restore original helper
      node_forge.aes._expandKey = originalExpand;

      assert.strictEqual(capturedDecrypt, tc.expectedDecryptArg,
        `mode ${tc.modeName} should cause decrypt flag ${tc.expectedDecryptArg}`);
      assert.strictEqual(alg._init, true);
    });
  });

  it('forge.aes.Algorithm constructor – mode object verification', function () {
    const alg = new node_forge.aes.Algorithm('AES-128-ECB', node_forge.cipher.modes.ecb);
    assert.strictEqual(alg.mode.blockSize, 16, 'mode.blockSize must be 16 bytes');
    assert.strictEqual(typeof alg.mode.cipher.encrypt, 'function');
    assert.strictEqual(typeof alg.mode.cipher.decrypt, 'function');
  });

  it('forge.aes.Algorithm constructor – invalid mode argument', function () {
    // null as mode factory
    assert.throws(() => {
      new node_forge.aes.Algorithm('AES-128-ECB', null);
    }, TypeError);

    // plain object (not a constructor)
    assert.throws(() => {
      new node_forge.aes.Algorithm('AES-256-CBC', {});
    }, TypeError);

    // constructor that deliberately throws
    const BadMode = function () {
      throw new Error('Mode init failed');
    };
    assert.throws(() => {
      new node_forge.aes.Algorithm('AES-192-CFB', BadMode);
    }, /Mode init failed/);
  });
});
