let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.cfb.prototype.start', function(done) {
    // Prepare key, IV and plaintext
    const key = node_forge.random.getBytesSync(16); // 128‑bit AES key
    const iv = node_forge.random.getBytesSync(16); // 128‑bit IV for CFB
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption using AES‑CFB ----------
    const encryptCipher = node_forge.cipher.createCipher('AES-CFB', key);
    // start() should correctly initialise the cipher with the IV
    encryptCipher.start({ iv: iv });
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const encryptOk = encryptCipher.finish();
    assert.strictEqual(encryptOk, true, 'Encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // ---------- Decryption using AES‑CFB ----------
    const decryptCipher = node_forge.cipher.createDecipher('AES-CFB', key);
    // start() should correctly initialise the decipher with the same IV
    decryptCipher.start({ iv: iv });
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decryptOk = decryptCipher.finish();
    assert.strictEqual(decryptOk, true, 'Decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});