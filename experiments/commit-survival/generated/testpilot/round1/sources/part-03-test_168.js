let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test AES-CBC encrypt/decrypt with low‑level API', function (done) {
    // 128‑bit key and IV (hex strings → byte buffers)
    const key = forge.util.createBuffer(
      forge.util.hexToBytes('00112233445566778899aabbccddeeff')
    );
    const iv = forge.util.createBuffer(
      forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f10')
    );

    // 16‑byte plaintext (block‑aligned)
    const plaintext = forge.util.createBuffer('0123456789abcdef'); // 16 bytes

    // ---------- Encryption ----------
    // Create a cipher for AES‑CBC, feed it the key and IV, then encrypt.
    const encryptCipher = forge.cipher.createCipher('AES-CBC', key);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(plaintext);
    encryptCipher.finish();               // finishes the block
    const encrypted = encryptCipher.output; // encrypted data (forge buffer)

    // ---------- Decryption ----------
    // Create a decipher, initialise with same key/IV, then decrypt.
    const decryptCipher = forge.cipher.createDecipher('AES-CBC', key);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(encrypted);
    decryptCipher.finish();                // finishes the block
    const decrypted = decryptCipher.output; // decrypted data (forge buffer)

    // Verify that decryption yields the original plaintext.
    assert.strictEqual(decrypted.getBytes(), plaintext.getBytes());
    done();
  });
});