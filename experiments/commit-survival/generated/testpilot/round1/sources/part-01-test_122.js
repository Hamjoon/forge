let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.cipher.createDecipher', function () {
    // Use a known supported algorithm and a 16‑byte key (AES‑128)
    const key = '0123456789abcdef'; // 16 bytes

    // Create the decipher
    const decipher = forge.cipher.createDecipher('AES-CBC', key);

    // Basic sanity checks on the returned object
    assert(decipher, 'Decipher should be created');
    // The algorithm property is set on the decipher object
    assert.strictEqual(decipher.algorithm, 'AES-CBC', 'Algorithm should be set correctly');
    // Verify that the essential methods exist
    assert(typeof decipher.start === 'function', 'Decipher should have a start method');
    assert(typeof decipher.update === 'function', 'Decipher should have an update method');
    assert(typeof decipher.finish === 'function', 'Decipher should have a finish method');

    // Ensure that an unsupported algorithm throws the expected error
    assert.throws(() => {
      forge.cipher.createDecipher('UNSUPPORTED-ALG', key);
    }, /Unsupported algorithm/);
  });
});