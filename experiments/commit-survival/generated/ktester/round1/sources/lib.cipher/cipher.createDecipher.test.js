const assert = require('assert');
const node_forge = require('node-forge');

const cipher = node_forge.cipher;

/**
 * Helper that creates a minimal dummy mode object suitable for the
 * forge.cipher.createDecipher logic. The mode only needs a `blockSize`
 * property and placeholder `encrypt`/`decrypt` methods – the tests never
 * invoke the actual encryption/decryption on these dummy objects.
 *
 * @param {string} modeName - Name of the mode (e.g. 'CBC', 'ECB')
 * @returns {{ blockSize: number, encrypt: Function, decrypt: Function }}
 */
function makeDummyMode(modeName) {
  // forge expects a mode object with a `blockSize` and `encrypt`/`decrypt`
  // functions. The functions are never called in the tests, so they can be
  // simple no‑ops.
  return {
    name: modeName,
    blockSize: 16, // any positive integer works for the constructor checks
    encrypt: function () { /* no‑op */ },
    decrypt: function () { /* no‑op */ }
  };
}

/**
 * Helper that creates a minimal dummy algorithm object. Besides a `mode`
 * property the algorithm must expose an `initialize` method (even if it does
 * nothing) because `forge.cipher.BlockCipher` calls it during construction.
 *
 * @param {string} algoName - Name of the algorithm (e.g. 'Dummy')
 * @param {string} modeName - Mode name to pass to makeDummyMode
 * @returns {{ name: string, mode: object, initialize: Function }}
 */
function makeDummyAlgorithm(algoName, modeName) {
  return {
    name: algoName,
    mode: makeDummyMode(modeName),
    // The real algorithms set up key schedules here; a no‑op is sufficient.
    initialize: function () { /* no‑op */ }
  };
}

// -------------------------------------------------------------------------
// Test suite for cipher.createDecipher
// -------------------------------------------------------------------------
describe('cipher.createDecipher', function () {
  // Shared fixtures
  let key;        // 16‑byte key for AES‑CBC
  let iv;         // 16‑byte IV
  let plaintext; // data we will encrypt then decrypt
  let encrypted; // ciphertext produced in beforeEach

  // -------------------------------------------------------------------------
  // Global setup – runs once before all tests
  // -------------------------------------------------------------------------
  before(function () {
    // Use deterministic values so the test is repeatable
    key = '0123456789abcdef';      // 16‑byte key (AES‑128)
    iv = 'abcdef9876543210';       // 16‑byte IV
    plaintext = 'The quick brown fox jumps over the lazy dog';
  });

  // -------------------------------------------------------------------------
  // Per‑test setup – encrypt the plaintext so we have something to decrypt
  // -------------------------------------------------------------------------
  beforeEach(function () {
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext));
    cipher.finish();
    encrypted = cipher.output.getBytes();
  });

  // -------------------------------------------------------------------------
  // Per‑test teardown – clear mutable state
  // -------------------------------------------------------------------------
  afterEach(function () {
    encrypted = null;
  });

  // -------------------------------------------------------------------------
  // Global teardown – nothing special needed for this module
  // -------------------------------------------------------------------------
  after(function () {
    // No resources to release
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------
  it('should return a BlockCipher configured for decryption and correctly decrypt data', function () {
    const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
    // Verify that the returned object behaves like a BlockCipher by performing a decrypt
    decipher.start({ iv: iv });
    decipher.update(node_forge.util.createBuffer(encrypted));
    const ok = decipher.finish();
    assert.strictEqual(ok, true, 'Decipher finish should succeed');
    const result = decipher.output.getBytes();
    assert.strictEqual(result, plaintext, 'Decrypted output must match original plaintext');
  });

  it('should throw an error when an unknown algorithm is supplied', function () {
    assert.throws(() => {
      node_forge.cipher.createDecipher('NON-EXISTENT-ALG', key);
    }, /Unsupported algorithm/);
  });

  it('creates a BlockCipher when the algorithm is supplied directly as an object', function () {
    const dummyAlgo = makeDummyAlgorithm('Dummy', 'CBC');
    const keyBytes = new Uint8Array([1, 2, 3, 4]);
    const decipher = cipher.createDecipher(dummyAlgo, keyBytes);
    assert.strictEqual(decipher._decrypt, true, 'Decrypt flag must be true');
    assert.strictEqual(decipher.algorithm, dummyAlgo, 'Algorithm property must be the supplied object');
  });

  it('looks up a registered algorithm string and returns a proper BlockCipher', function () {
    const dummyAlgo = makeDummyAlgorithm('Dummy', 'CBC');
    // Register under upper‑case name (registerAlgorithm does this internally)
    cipher.registerAlgorithm('DUMMY', function () { return dummyAlgo; });

    const keyBytes = new Uint8Array([5, 6, 7, 8]);
    const decipher = cipher.createDecipher('DUMMY', keyBytes);
    assert.strictEqual(decipher._decrypt, true);
    assert.strictEqual(decipher.algorithm, dummyAlgo);
  });

  it('throws when a string algorithm is not registered', function () {
    const keyBytes = null;
    assert.throws(() => {
      cipher.createDecipher('UNKNOWN', keyBytes);
    }, /Unsupported algorithm: UNKNOWN/);
  });

  it('throws when a registered factory returns null', function () {
    cipher.registerAlgorithm('BAD', function () { return null; });
    const keyBytes = new Uint8Array([9, 9, 9, 9]);
    assert.throws(() => {
      cipher.createDecipher('BAD', keyBytes);
    }, /Unsupported algorithm: BAD/);
  });

  it('throws when algorithm is a number', function () {
    const keyBytes = 'any';
    assert.throws(() => {
      cipher.createDecipher(12345, keyBytes);
    }, TypeError);
  });

  // Updated expectations: the implementation throws a generic Error for
  // null, undefined, and empty‑string algorithm identifiers, not a TypeError.
  it('throws for null algorithm', function () {
    assert.throws(() => {
      cipher.createDecipher(null, null);
    }, /Unsupported algorithm: null/);
  });

  it('throws for undefined algorithm', function () {
    assert.throws(() => {
      cipher.createDecipher(undefined, 'any');
    }, /Unsupported algorithm: undefined/);
  });

  it('throws for empty string algorithm', function () {
    assert.throws(() => {
      cipher.createDecipher('', new Uint8Array([]));
    }, /Unsupported algorithm: /);
  });

  it('performs a case‑insensitive lookup for algorithm names', function () {
    const dummyAlgo = makeDummyAlgorithm('Mixed', 'CBC');
    cipher.registerAlgorithm('MIXED', function () { return dummyAlgo; });

    const decipher = cipher.createDecipher('MiXeD', new Uint8Array([9, 9, 9, 9]));
    assert.strictEqual(decipher._decrypt, true);
    assert.strictEqual(decipher.algorithm, dummyAlgo);
  });

  it('throws TypeError when a registered factory is not a function', function () {
    // Register a non‑function value (object)
    cipher.registerAlgorithm('NONFUNC', { notAFunction: true });
    assert.throws(() => {
      cipher.createDecipher('NONFUNC', 'key');
    }, TypeError);
  });

  it('propagates errors thrown by a factory', function () {
    cipher.registerAlgorithm('THROW', function () {
      throw new Error('factory error');
    });
    assert.throws(() => {
      cipher.createDecipher('THROW', new Uint8Array([1]));
    }, /factory error/);
  });

  it('accepts an empty Uint8Array as the key', function () {
    const dummyAlgo = makeDummyAlgorithm('Dummy', 'CBC');
    const decipher = cipher.createDecipher(dummyAlgo, new Uint8Array([]));
    assert.strictEqual(decipher._decrypt, true);
    assert.strictEqual(decipher.algorithm, dummyAlgo);
  });

  it('accepts undefined as the key (no validation performed)', function () {
    const dummyAlgo = makeDummyAlgorithm('Dummy', 'ECB');
    const decipher = cipher.createDecipher(dummyAlgo, undefined);
    assert.strictEqual(decipher._decrypt, true);
    assert.strictEqual(decipher.algorithm, dummyAlgo);
  });

  it('accepts a function object that already carries a proper mode property', function () {
    // Create a function and attach a valid mode and initialize to it
    function factoryAlgo() { /* empty */ }
    factoryAlgo.mode = makeDummyMode('CBC');
    factoryAlgo.initialize = function () { /* no‑op */ };

    const decipher = cipher.createDecipher(factoryAlgo, 'any');
    assert.strictEqual(decipher._decrypt, true);
    assert.strictEqual(decipher.algorithm, factoryAlgo);
  });

  it('throws TypeError when algorithm object lacks a mode (empty object)', function () {
    assert.throws(() => {
      cipher.createDecipher({}, new Uint8Array([1, 2, 3]));
    }, TypeError);
  });

  it('throws TypeError when algorithm is a boolean true', function () {
    assert.throws(() => {
      cipher.createDecipher(true, 'any');
    }, TypeError);
  });

  it('throws TypeError when algorithm is an empty array', function () {
    assert.throws(() => {
      cipher.createDecipher([], null);
    }, TypeError);
  });

  it('throws TypeError when a factory returns an object that lacks a mode', function () {
    cipher.registerAlgorithm('NO_MODE', function () {
      return { name: 'noMode' }; // no `mode` property
    });
    assert.throws(() => {
      cipher.createDecipher('NO_MODE', new Uint8Array([0]));
    }, TypeError);
  });

  it('throws TypeError when a Symbol is used as the algorithm identifier', function () {
    const sym = Symbol('sym');
    assert.throws(() => {
      cipher.createDecipher(sym, null);
    }, TypeError);
  });
});
