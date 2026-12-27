let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.rc2.startEncrypting', function(done) {
    // Prepare key, IV and plaintext
    const key = forge.random.getBytesSync(16); // 128‑bit key
    const iv = forge.random.getBytesSync(8);   // RC2 block size is 8 bytes
    const plaintext = 'Hello, RC2!';

    // Create a buffer that will receive the ciphertext
    const ciphertextBuf = forge.util.createBuffer();

    // Create the encryption cipher using the function under test.
    // The third argument must be a ByteBuffer (not a callback) that the
    // cipher writes its output into.
    const cipher = forge.rc2.startEncrypting(key, iv, ciphertextBuf);

    // Feed the plaintext into the cipher
    cipher.update(forge.util.createBuffer(plaintext));

    // Finalize encryption
    cipher.finish();

    // Extract the ciphertext from the buffer
    const ciphertext = ciphertextBuf.getBytes();

    // Decrypt the ciphertext to verify correctness
    const decipher = forge.rc2.createDecryptionCipher(key, 128);
    decipher.start(iv);
    decipher.update(forge.util.createBuffer(ciphertext));
    const ok = decipher.finish();

    // Ensure decryption succeeded and matches the original plaintext
    assert.ok(ok, 'Decryption should finish successfully');
    const decrypted = decipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});