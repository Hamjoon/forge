let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.createDecipher', function() {
    // Use a deterministic 128‑bit key (16 bytes) for the test
    const key = forge.util.hexToBytes('00112233445566778899aabbccddeeff');
    const mode = 'CBC';

    // Call the function under test – the correct API is `forge.cipher.createDecipher`
    const cipher = forge.cipher.createDecipher('AES-' + mode, key);

    // Verify that the returned object has the expected internal state
    assert(cipher, 'Cipher object should be returned');

    // For a decryption cipher the `encrypt` flag is false (there is no `decrypt` flag)
    assert.strictEqual(cipher.encrypt, false, 'Cipher should be marked for decryption');

    // The algorithm string includes the mode we asked for
    assert.strictEqual(cipher.algorithm, 'AES-' + mode, 'Cipher algorithm should match the supplied mode');

    // The key stored on the cipher should be the same bytes we passed in
    assert.strictEqual(cipher.key, key, 'Cipher key should match the supplied key');
  });
});