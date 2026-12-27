let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.des.createEncryptionCipher', function(done) {
    // A simple 8‑byte DES key (DES uses 8‑byte keys)
    const key = '12345678';

    // Use ECB mode (no IV required)
    const mode = node_forge.cipher.modes.ecb;

    // Create the encryption cipher
    const cipher = node_forge.des.createEncryptionCipher(key, mode);

    // Basic sanity checks on the returned object
    assert(cipher, 'Cipher should be created');
    // The internal flag for decryption should be false (encryption mode)
    assert.strictEqual(cipher.decrypt, false, 'Cipher should be in encryption mode');

    // Prepare an 8‑byte plaintext block (DES block size)
    const plaintext = node_forge.util.createBuffer('ABCDEFGH', 'raw');

    // Start the cipher (ECB does not need an IV)
    cipher.start();

    // Feed the plaintext into the cipher
    cipher.update(plaintext);

    // Finish encryption
    const finished = cipher.finish();
    assert.strictEqual(finished, true, 'Cipher.finish() should return true');

    // The output should be an 8‑byte buffer
    const output = cipher.output;
    assert(output, 'Cipher should have an output buffer');
    assert.strictEqual(output.length(), 8, 'Output should be exactly one DES block (8 bytes)');

    // Ensure the ciphertext is not the same as the plaintext (basic sanity)
    const ciphertext = output.getBytes();
    assert.notStrictEqual(ciphertext, plaintext.getBytes(), 'Ciphertext should differ from plaintext');

    done();
  });
});