// cipher.createCipher.test.js
// Mocha test suite for node-forge's cipher.createCipher implementation.
// Only the node-forge package and Node's built‑in modules are used.

const assert = require('assert');
const forge = require('node-forge');

describe('forge.cipher.createCipher', function () {
  // 128‑bit AES key expressed as hex (16 bytes)
  const aesKeyHex = '00112233445566778899aabbccddeeff';
  // Convert the hex representation to a binary string that forge expects.
  const aesKey = forge.util.hexToBytes(aesKeyHex);

  it('creates a BlockCipher instance for a known algorithm string (AES‑CBC)', function () {
    const cipher = forge.cipher.createCipher('AES-CBC', aesKey);
    // The returned object should be a BlockCipher configured for encryption.
    assert(cipher instanceof forge.cipher.BlockCipher, 'Result is not a BlockCipher');
    assert.strictEqual(cipher._decrypt, false, 'Cipher should be in encrypt mode');
    // The mode name for AES‑CBC is "CBC".
    assert.strictEqual(cipher.mode.name, 'CBC');
  });

  it('creates a BlockCipher instance when an algorithm object is supplied', function () {
    // Obtain the algorithm factory for AES‑CBC and instantiate the API object.
    const algFactory = forge.cipher.getAlgorithm('AES-CBC');
    assert.strictEqual(typeof algFactory, 'function', 'Algorithm factory not found');
    const algObj = algFactory(); // algorithm API object
    const cipher = forge.cipher.createCipher(algObj, aesKey);
    assert(cipher instanceof forge.cipher.BlockCipher, 'Result is not a BlockCipher');
    assert.strictEqual(cipher._decrypt, false, 'Cipher should be in encrypt mode');
    assert.strictEqual(cipher.mode.name, 'CBC');
  });

  it('throws an error for an unsupported algorithm string', function () {
    assert.throws(
      () => forge.cipher.createCipher('NON-EXISTENT-ALG', aesKey),
      /Unsupported algorithm/,
      'Did not throw the expected error for an unknown algorithm'
    );
  });

  it('registers and resolves a custom algorithm case‑insensitively', function () {
    // Minimal dummy algorithm that satisfies forge's expectations.
    const dummyFactory = () => ({
      mode: { name: 'DUMMY', blockSize: 16 },
      initialize: function () {}
    });

    // Register under a mixed‑case name using the correct API.
    forge.cipher.registerAlgorithm('MiXeDCaseAlg', dummyFactory);

    // Lookup using a different case – should succeed.
    const retrieved = forge.cipher.getAlgorithm('mixedcasealg');
    assert.strictEqual(retrieved, dummyFactory, 'Case‑insensitive lookup failed');

    // Create a cipher using the registered name.
    const cipher = forge.cipher.createCipher('MiXeDCaseAlg', null);
    assert(cipher instanceof forge.cipher.BlockCipher, 'Result is not a BlockCipher');
    assert.strictEqual(cipher._decrypt, false, 'Cipher should be in encrypt mode');
    // Verify that the algorithm attached to the cipher matches the dummy implementation.
    assert.strictEqual(cipher.algorithm.mode.name, 'DUMMY', 'Algorithm object not attached correctly');
  });

  it('createDecipher mirrors createCipher with the decrypt flag set', function () {
    const decipher = forge.cipher.createDecipher('AES-CBC', aesKey);
    assert(decipher instanceof forge.cipher.BlockCipher, 'Result is not a BlockCipher');
    assert.strictEqual(decipher._decrypt, true, 'Decipher should be in decrypt mode');
    assert.strictEqual(decipher.mode.name, 'CBC');
  });

  it('throws for empty algorithm name when creating a decipher', function () {
    assert.throws(
      () => forge.cipher.createDecipher('', aesKey),
      /Unsupported algorithm/,
      'Did not throw for empty algorithm name'
    );
  });

  it('throws for undefined algorithm name when creating a decipher', function () {
    assert.throws(
      () => forge.cipher.createDecipher(undefined, aesKey),
      /Unsupported algorithm/,
      'Did not throw for undefined algorithm name'
    );
  });
});
