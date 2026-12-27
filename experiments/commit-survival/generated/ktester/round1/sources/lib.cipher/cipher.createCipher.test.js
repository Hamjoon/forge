const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that returns a minimal, valid algorithm object for testing.
 * The object must include an `initialize` method because `BlockCipher`
 * expects it. The other methods are no‑ops because the tests never
 * actually encrypt/decrypt with this dummy algorithm.
 */
function makeDummyAlg() {
  return {
    name: 'DUMMY',
    mode: {
      encrypt: function () {},
      decrypt: function () {}
    },
    blockSize: 16,
    encrypt: function () {},
    decrypt: function () {},
    // Required by forge.cipher.BlockCipher
    initialize: function () {}
  };
}

/**
 * Helper to get the algorithm name from a cipher object.
 * For built‑in algorithms `cipher.algorithm` is the algorithm API object,
 * which contains a `name` property. For custom objects we compare the
 * reference directly.
 */
function getAlgName(cipher) {
  // If the algorithm is an object with a `name` property, return it.
  if (cipher && typeof cipher.algorithm === 'object' && cipher.algorithm !== null) {
    return cipher.algorithm.name;
  }
  // Otherwise return the raw value (e.g., a string).
  return cipher.algorithm;
}

describe('cipher.createCipher', function () {
  // common variables used by the tests
  let key;
  let iv;
  let plaintext;

  beforeEach(function () {
    // 128‑bit key for AES (16 bytes) – raw binary string
    key = '0123456789abcdef';
    // 128‑bit IV for CBC mode (16 bytes) – raw binary string
    iv = node_forge.util.createBuffer('1234567890abcdef').getBytes();
    // simple plaintext
    plaintext = 'Hello World!';
  });

  afterEach(function () {
    // Reset variables to avoid cross‑test contamination
    key = null;
    iv = null;
    plaintext = null;
  });

  it('should create a cipher object for a known algorithm string', function () {
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    // The returned object should have the expected BlockCipher interface
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
    assert.strictEqual(typeof cipher.output, 'object');

    // Basic sanity checks on the created object
    assert.strictEqual(cipher._decrypt, false);
    // For built‑in algorithms the algorithm property is the API object,
    // whose `name` should match the string we passed.
    assert.strictEqual(getAlgName(cipher), 'AES-CBC');
  });

  it('should encrypt and decrypt correctly using start/update/finish', function () {
    // ----- Encryption -----
    const encryptCipher = node_forge.cipher.createCipher('AES-CBC', key);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const encOk = encryptCipher.finish();
    assert.strictEqual(encOk, true);
    const encryptedBytes = encryptCipher.output.getBytes();

    // ----- Decryption -----
    const decryptCipher = node_forge.cipher.createDecipher('AES-CBC', key);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decOk = decryptCipher.finish();
    assert.strictEqual(decOk, true);
    const decrypted = decryptCipher.output.getBytes();

    // Verify that the decrypted output matches the original plaintext
    assert.strictEqual(decrypted, plaintext);
  });

  it('should throw an error for an unsupported algorithm', function () {
    assert.throws(
      () => {
        node_forge.cipher.createCipher('UNSUPPORTED-ALG', key);
      },
      /Unsupported algorithm/
    );
  });

  it('should return a cipher object with the correct algorithm when using a registered string (case‑sensitive)', function () {
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    assert.strictEqual(getAlgName(cipher), 'AES-CBC');
    assert.strictEqual(cipher._decrypt, false);
  });

  it('should throw when algorithm argument is null', function () {
    assert.throws(
      () => node_forge.cipher.createCipher(null, key),
      /Unsupported algorithm/
    );
  });

  it('should accept a direct algorithm API object and use it unchanged', function () {
    const dummyAlg = makeDummyAlg();
    const cipher = node_forge.cipher.createCipher(dummyAlg, key);
    // When we pass the API object directly, the cipher should keep that reference.
    assert.strictEqual(cipher.algorithm, dummyAlg);
    assert.strictEqual(cipher._decrypt, false);
  });

  it('should perform case‑insensitive lookup for algorithm names', function () {
    // Register under the exact case used later
    const dummyAlg = makeDummyAlg();
    node_forge.cipher.registerAlgorithm('AES-ECB', function () { return dummyAlg; });

    const cipher = node_forge.cipher.createCipher('aes-ecb', key); // different case
    assert.strictEqual(cipher.algorithm, dummyAlg);
    assert.strictEqual(cipher._decrypt, false);
  });

  it('should invoke a factory function exactly once and use its return value', function () {
    let callCount = 0;
    const dummyAlg = makeDummyAlg();
    function factory() {
      callCount++;
      return dummyAlg;
    }
    node_forge.cipher.registerAlgorithm('factoryAlg', factory);

    const cipher = node_forge.cipher.createCipher('factoryAlg', key);
    assert.strictEqual(callCount, 1, 'factory should be called exactly once');
    assert.strictEqual(cipher.algorithm, dummyAlg);
    assert.strictEqual(cipher._decrypt, false);
  });

  it('should throw when algorithm argument is undefined', function () {
    assert.throws(
      () => node_forge.cipher.createCipher(undefined, key),
      /Unsupported algorithm/
    );
  });

  it('should throw when algorithm argument is a number', function () {
    // The implementation throws a TypeError for non‑string/object algorithms.
    assert.throws(
      () => node_forge.cipher.createCipher(12345, key)
    );
  });

  it('should throw an error when a registered name maps to a non‑function value', function () {
    // Register a non‑function (plain object)
    node_forge.cipher.registerAlgorithm('NONFUNC', { not: 'a function' });

    assert.throws(
      () => node_forge.cipher.createCipher('NONFUNC', key)
    );
  });

  it('should propagate errors thrown by a factory function', function () {
    node_forge.cipher.registerAlgorithm('THROWING-FACT', function () {
      throw new Error('factory error');
    });

    assert.throws(
      () => node_forge.cipher.createCipher('THROWING-FACT', key),
      /factory error/
    );
  });

  it('should treat a factory that returns null as unsupported algorithm', function () {
    node_forge.cipher.registerAlgorithm('NULL-FACT', function () {
      return null;
    });

    assert.throws(
      () => node_forge.cipher.createCipher('NULL-FACT', key),
      /Unsupported algorithm/
    );
  });

  it('should throw an error when supplied API object lacks a required `mode` property', function () {
    const badAlg = { name: 'badAlg', initialize: function () {} }; // missing mode
    assert.throws(
      () => node_forge.cipher.createCipher(badAlg, key),
      /mode/
    );
  });
});
