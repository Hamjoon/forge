let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.rc2.startDecrypting', function (done) {
    // Prepare key, IV and plaintext
    const forge = node_forge;

    // RC2 expects raw binary strings for key and IV.
    // Use `getBytes()` to obtain the binary string from a Forge buffer.
    const key = forge.util.createBuffer('mysecretkey').getBytes(); // 11‑byte key (≤ 16 bytes)
    const iv = forge.util.createBuffer('12345678').getBytes();    // 8‑byte IV

    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    // Create an output buffer for the ciphertext
    const encOutput = forge.util.createBuffer();

    // Start the RC2 encryption stream (CBC mode with PKCS#7 padding is default)
    const encryptor = forge.rc2.startEncrypting(key, iv, encOutput);

    // Feed the plaintext (as a binary string) into the encryptor
    encryptor.update(plaintext);
    // Finalize encryption
    encryptor.finish();

    // Retrieve the ciphertext bytes (binary string)
    const ciphertext = encOutput.getBytes();

    // ---------- Decryption ----------
    // Create an output buffer for the decrypted data
    const decOutput = forge.util.createBuffer();

    // Start the RC2 decryption stream
    const decryptor = forge.rc2.startDecrypting(key, iv, decOutput);

    // Feed the ciphertext into the decryptor
    decryptor.update(ciphertext);
    // Finalize decryption
    decryptor.finish();

    // Retrieve the decrypted plaintext (binary string)
    const decrypted = decOutput.getBytes();

    // Verify that decryption yields the original plaintext
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});