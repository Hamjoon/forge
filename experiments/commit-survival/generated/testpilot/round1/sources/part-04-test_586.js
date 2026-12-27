// test/node_forge.test.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge', function () {
  // Simple sanity‑check: generate a random 16‑byte key
  it('should encrypt and decrypt a message using AES‑CBC', function () {
    const key = forge.random.getBytesSync(16); // 128‑bit key
    const iv  = forge.random.getBytesSync(16); // 128‑bit IV
    const plaintext = 'Hello, node‑forge!';

    // ---- encryption ----
    const cipher = forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv });
    cipher.update(forge.util.createBuffer(plaintext));
    cipher.finish();
    const encrypted = cipher.output.getBytes();

    // ---- decryption ----
    const decipher = forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv });
    decipher.update(forge.util.createBuffer(encrypted));
    const success = decipher.finish();
    const decrypted = decipher.output.toString();

    // Verify that decryption succeeded and matches the original text
    assert.ok(success, 'Decryption should succeed');
    assert.strictEqual(decrypted, plaintext);
  });
});