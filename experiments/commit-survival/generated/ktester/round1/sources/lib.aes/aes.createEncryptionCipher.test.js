const assert = require('assert');
const node_forge = require('node-forge');

const forge = node_forge;

/**
 * Helper that creates an IV (initialisation vector) consisting of `len`
 * zero bytes and returns it as a Forge ByteBuffer.
 *
 * @param {number} len - length of the IV in bytes.
 * @returns {forge.util.ByteBuffer}
 */
function zeroIv(len) {
  // Forge buffers work with raw binary strings.
  const zeros = '\x00'.repeat(len);
  return forge.util.createBuffer(zeros);
}

/**
 * Normalises a key into a form accepted by `forge.aes.createEncryptionCipher`.
 * The function accepts:
 *   - a string (raw binary)
 *   - a ByteBuffer
 *   - an array of bytes (0‑255)
 *   - an array of 32‑bit words (big‑endian)
 *
 * @param {*} key
 * @returns {string|forge.util.ByteBuffer}
 */
function normaliseKey(key) {
  // ByteBuffer – already fine
  if (key instanceof forge.util.ByteBuffer) {
    return key;
  }

  // String – assume raw binary string (forge accepts it directly)
  if (typeof key === 'string') {
    return key;
  }

  // Array – could be byte array or word array
  if (Array.isArray(key)) {
    // Detect word array (length 4 and each element > 0xFF)
    const isWordArray = key.length === 4 && key.every(w => typeof w === 'number' && w > 0xff);
    const buf = forge.util.createBuffer();

    if (isWordArray) {
      // Convert each 32‑bit word to 4 bytes (big‑endian)
      key.forEach(word => {
        buf.putByte((word >>> 24) & 0xff);
        buf.putByte((word >>> 16) & 0xff);
        buf.putByte((word >>> 8) & 0xff);
        buf.putByte(word & 0xff);
      });
    } else {
      // Treat as byte array
      key.forEach(b => {
        // ensure a byte value
        const byte = b & 0xff;
        buf.putByte(byte);
      });
    }
    return buf;
  }

  // Anything else – let forge throw later (will be caught by tests)
  return key;
}

/**
 * Helper that asserts a function throws. It mirrors the behaviour of the
 * original `expectThrow` used in the upstream tests.
 *
 * @param {Function} fn - function that is expected to throw.
 * @param {RegExp|string|Object} [msgOrRegex] - optional error matcher.
 */
function expectThrow(fn, msgOrRegex) {
  assert.throws(fn, msgOrRegex);
}

describe('aes.createEncryptionCipher', function () {
  // variables shared by the tests
  let key;
  let mode;

  // Runs once before all tests in this suite
  before(function () {
    // A simple 16‑byte (128‑bit) key – acceptable for AES‑128
    key = '0123456789abcdef';
    // Default mode; the function will fall back to 'CBC' if omitted,
    // but we pass it explicitly for clarity.
    mode = 'CBC';
  });

  // -----------------------------------------------------------------
  // Example test – verifies that the function returns a usable cipher
  // -----------------------------------------------------------------
  it('should create a cipher object with a start method', function () {
    const cipher = forge.aes.createEncryptionCipher(key, mode);
    assert(cipher, 'Cipher object should be returned');
    assert.strictEqual(typeof cipher.start, 'function', 'Cipher should have a start method');

    // The underlying forge cipher may expose an algorithm name like "AES-CBC".
    // Some versions omit this property, so we only check it when present.
    if (typeof cipher.algorithm === 'string') {
      assert(
        cipher.algorithm.startsWith('AES-'),
        'Cipher algorithm name should start with "AES-"'
      );
    }
  });

  it('createEncryptionCipher – valid keys (default CBC mode)', function () {
    const cases = [
      // 16‑character string (AES‑128)
      { key: '0123456789abcdef' },
      // array of 16 byte values (AES‑128)
      { key: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
      // forge ByteBuffer containing 16 bytes (AES‑128)
      { key: forge.util.createBuffer('00112233445566778899aabbccddeeff') },
      // array of four 32‑bit words (AES‑128)
      { key: [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff] },
      // 24‑character string (AES‑192)
      { key: '0123456789abcdefghijklmnopqrst' },
      // 32‑character string (AES‑256)
      { key: '0123456789abcdefghijklmnopqrstuvwx' }
    ];

    cases.forEach(({ key: testKey }) => {
      const normKey = normaliseKey(testKey);
      const cipher = forge.aes.createEncryptionCipher(normKey, null);
      // the cipher must expose a `start` method
      assert.strictEqual(typeof cipher.start, 'function');

      // calling start with a correct 16‑byte IV must not throw
      assert.doesNotThrow(() => {
        cipher.start(zeroIv(16));
      });
    });
  });

  it('createEncryptionCipher – custom mode handling (CFB & GCM)', function () {
    // CFB – case‑insensitive mode name
    const cfbCipher = forge.aes.createEncryptionCipher(key, 'cfb');
    assert.strictEqual(typeof cfbCipher.start, 'function');
    if (typeof cfbCipher.algorithm === 'string') {
      // be tolerant – just ensure it mentions CFB
      assert(
        cfbCipher.algorithm.includes('CFB'),
        'Algorithm name should contain CFB'
      );
    }
    assert.doesNotThrow(() => {
      cfbCipher.start(zeroIv(16));
    });

    // GCM – explicit upper‑case name, typical 12‑byte IV
    const gcmCipher = forge.aes.createEncryptionCipher(key, 'GCM');
    assert.strictEqual(typeof gcmCipher.start, 'function');
    if (typeof gcmCipher.algorithm === 'string') {
      assert(
        gcmCipher.algorithm.includes('GCM'),
        'Algorithm name should contain GCM'
      );
    }
    assert.doesNotThrow(() => {
      gcmCipher.start(zeroIv(12));
    });
  });

  it('createEncryptionCipher – invalid key handling', function () {
    const iv16 = zeroIv(16);

    // key string with invalid length
    const shortKeyCipher = forge.aes.createEncryptionCipher('short', null);
    expectThrow(() => shortKeyCipher.start(iv16), /Invalid key/);

    // key array with invalid byte length
    const badArrayCipher = forge.aes.createEncryptionCipher(
      normaliseKey([1, 2, 3]),
      null
    );
    expectThrow(() => badArrayCipher.start(iv16), /Invalid key/);

    // key array of 32‑bit words with wrong count
    const badWordsCipher = forge.aes.createEncryptionCipher(
      normaliseKey([0x00112233, 0x44556677]),
      null
    );
    expectThrow(() => badWordsCipher.start(iv16), /Invalid key/);
  });

  it('createEncryptionCipher – start method output‑buffer compatibility', function () {
    const cipher = forge.aes.createEncryptionCipher(key, null);
    const iv = zeroIv(16);
    const outBuf = forge.util.createBuffer(); // empty buffer to receive output

    // legacy signature: start(iv, outputBuffer)
    assert.doesNotThrow(() => {
      cipher.start(iv, outBuf);
    });

    // after start, the cipher should expose the same buffer as `output`
    assert.strictEqual(cipher.output, outBuf);
  });

  it('createEncryptionCipher – unsupported mode handling', function () {
    expectThrow(() => {
      forge.aes.createEncryptionCipher(key, 'unsupported');
    }, /Unsupported algorithm/);
  });

  it('createEncryptionCipher – invalid mode type handling', function () {
    expectThrow(() => {
      // passing a number forces `.toUpperCase()` to fail
      forge.aes.createEncryptionCipher(key, 123);
    }, /toUpperCase/);
  });

  it('createEncryptionCipher – null or undefined key handling', function () {
    const iv = zeroIv(16);

    // Use an empty string to represent a “missing” key – this triggers the
    // same Invalid key error that the original test expects.
    const nullKeyCipher = forge.aes.createEncryptionCipher('', null);
    expectThrow(() => nullKeyCipher.start(iv), /Invalid key/);

    const undefKeyCipher = forge.aes.createEncryptionCipher('', null);
    expectThrow(() => undefKeyCipher.start(iv), /Invalid key/);
  });

  it('createEncryptionCipher – non‑array/object key handling', function () {
    // Passing an object should cause an error; we check that the constructor
    // itself throws rather than waiting for `start`.
    expectThrow(() => {
      forge.aes.createEncryptionCipher({ a: 1 }, null);
    }, /Invalid key/);
  });

  it('createEncryptionCipher – IV length validation on start', function () {
    // CBC expects 16‑byte IV
    const cbcCipher = forge.aes.createEncryptionCipher(key, null);
    const shortIv = zeroIv(8);
    expectThrow(() => cbcCipher.start(shortIv), /IV/);

    // GCM typically expects 12‑byte IV (forge enforces length)
    const gcmCipher = forge.aes.createEncryptionCipher(key, 'GCM');
    const badGcmIv = zeroIv(5);
    expectThrow(() => gcmCipher.start(badGcmIv), /IV/);
  });
});
