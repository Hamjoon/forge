let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.aes.startDecrypting', function(done) {
    // Generate a random 128‑bit key and IV.
    const key = node_forge.random.getBytesSync(16);
    const iv = node_forge.random.getBytesSync(16);

    // Plain‑text to encrypt/decrypt.
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption (using the high‑level API) ----------
    const encryptCipher = node_forge.cipher.createCipher('AES-CBC', key);
    encryptCipher.start(iv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
    encryptCipher.finish();
    const encryptedBytes = encryptCipher.output.getBytes();

    // ---------- Decryption (using aes.startDecrypting) ----------
    // The low‑level startDecrypting expects the IV to be a ByteStringBuffer,
    // so we wrap the raw IV string in a buffer before passing it.
    const decryptCipher = node_forge.aes.startDecrypting(
      key,
      node_forge.util.createBuffer(iv),   // <-- IV wrapped in a buffer
      node_forge.util.createBuffer(),     // output buffer
      'CBC'                               // mode
    );

    // Feed the encrypted data and finish decryption.
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    decryptCipher.finish();

    // Retrieve the decrypted output.
    const decrypted = decryptCipher.output.getBytes();

    // Verify that decryption yields the original plaintext.
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});