let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge DES‑CBC', function () {
  it('encrypt/decrypt round‑trip', function (done) {
    // 8‑byte key and IV (required for DES‑CBC)
    const key = forge.util.createBuffer('01234567', 'utf8');
    const iv  = forge.util.createBuffer('12345678', 'utf8');

    // Plaintext (exactly one block)
    const plaintext = forge.util.createBuffer('ABCDEFGH', 'utf8');

    // ----- Encryption -----
    const cipher = forge.cipher.createCipher('DES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(plaintext);
    cipher.finish();
    const encrypted = cipher.output.getBytes();

    // ----- Decryption -----
    const decipher = forge.cipher.createDecipher('DES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(forge.util.createBuffer(encrypted));
    decipher.finish();
    const decrypted = decipher.output.getBytes();

    // Verify that decryption yields the original plaintext
    assert.strictEqual(decrypted, 'ABCDEFGH');

    done();
  });
});