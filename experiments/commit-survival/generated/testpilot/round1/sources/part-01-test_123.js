let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.createDecipher', function(done) {
    // Prepare key, iv and plaintext
    const key = node_forge.random.getBytesSync(16); // 128‑bit key for AES
    const iv = node_forge.random.getBytesSync(16);  // 128‑bit IV
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encrypt ----------
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext));
    const encryptSuccess = cipher.finish();
    assert.strictEqual(encryptSuccess, true, 'Encryption should succeed');
    const encryptedBytes = cipher.output.getBytes();

    // ---------- Decrypt ----------
    const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decryptSuccess = decipher.finish();
    assert.strictEqual(decryptSuccess, true, 'Decryption should succeed');
    const decrypted = decipher.output.getBytes();

    // Verify that decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    // ---------- Error handling ----------
    // Attempt to create a decipher with an unsupported algorithm and expect an error
    assert.throws(() => {
      node_forge.cipher.createDecipher('UNSUPPORTED-ALG', key);
    }, /Unsupported algorithm/);

    done();
  });
});