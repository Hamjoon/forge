let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.aes.createDecryptionCipher', function(done) {
    // Use a deterministic 128‑bit key (16 bytes) for the test
    const key = node_forge.util.hexToBytes('00112233445566778899aabbccddeeff');
    const mode = 'CBC';

    // Call the function under test
    const cipher = node_forge.aes.createDecryptionCipher(key, mode);

    // Verify that the returned object has the expected internal state
    assert(cipher, 'Cipher object should be returned');
    assert.strictEqual(cipher.decrypt, true, 'Cipher should be marked for decryption');
    assert.strictEqual(cipher.mode, mode, 'Cipher mode should match the supplied mode');
    assert.strictEqual(cipher.key, key, 'Cipher key should match the supplied key');

    done();
  });
});