let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test AES‑CBC encryption/decryption using the high‑level API', function(done) {
    // Generate key and IV
    const key = node_forge.random.getBytesSync(16);
    const iv = node_forge.random.getBytesSync(16);
    const plaintext = 'Hello, world! This is a test.';

    // ---------- Encryption (high‑level) ----------
    const encryptCipher = node_forge.cipher.createCipher('AES-CBC', key);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    encryptCipher.finish();
    const encrypted = encryptCipher.output.getBytes();

    // ---------- Decryption (high‑level) ----------
    const decryptCipher = node_forge.cipher.createDecipher('AES-CBC', key);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(node_forge.util.createBuffer(encrypted));
    decryptCipher.finish();
    const decrypted = decryptCipher.output.getBytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});