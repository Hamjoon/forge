let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

// Load the AES cipher implementation so that `AES-CBC` is registered
require('node-forge/lib/aes');

describe('test node_forge', function () {
  it('test node-forge.cipher.getAlgorithm', function () {
    // Verify that a known algorithm returns a valid object
    const alg = forge.cipher.getAlgorithm('AES-CBC');
    assert.ok(alg, 'Algorithm object should be returned');
    assert.equal(typeof alg.encrypt, 'function', 'Algorithm should have an encrypt function');
    assert.equal(typeof alg.decrypt, 'function', 'Algorithm should have a decrypt function');

    // Verify that an unknown algorithm throws an error
    assert.throws(() => {
      forge.cipher.getAlgorithm('NON-EXISTENT-ALG');
    }, /unknown cipher algorithm/i, 'Should throw for unknown algorithm');
  });
});