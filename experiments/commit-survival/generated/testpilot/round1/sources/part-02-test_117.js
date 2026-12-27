let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.cipher.algorithms[\'DES-CTR\']', function (done) {
    // -----------------------------------------------------------------
    // 1. Create cipher / decipher instances for DES‑CTR
    // -----------------------------------------------------------------
    const enc = forge.cipher.createCipher('DES-CTR');
    const dec = forge.cipher.createDecipher('DES-CTR');

    // -----------------------------------------------------------------
    // 2. Prepare key and IV (both must be 8‑byte buffers for DES)
    // -----------------------------------------------------------------
    const keyBytes = '01234567'; // 8‑byte key
    const ivBytes  = '12345678'; // 8‑byte IV

    const key = forge.util.createBuffer(keyBytes, 'raw');
    const iv  = forge.util.createBuffer(ivBytes, 'raw');

    // -----------------------------------------------------------------
    // 3. Encrypt the plaintext
    // -----------------------------------------------------------------
    enc.start({ key: key, iv: iv });
    const plaintext = 'Hello, World! DES-CTR test';
    const ptBuffer = forge.util.createBuffer(plaintext, 'utf8');
    enc.update(ptBuffer);
    enc.finish();

    // The encrypted data as a binary string
    const encrypted = enc.output.getBytes();

    // -----------------------------------------------------------------
    // 4. Decrypt the ciphertext using the same key/IV
    // -----------------------------------------------------------------
    dec.start({ key: key, iv: iv });
    const ctBuffer = forge.util.createBuffer(encrypted, 'raw');
    dec.update(ctBuffer);
    dec.finish();

    // Decrypted data as a binary string
    const decrypted = dec.output.getBytes();

    // -----------------------------------------------------------------
    // 5. Verify that decryption yields the original plaintext
    // -----------------------------------------------------------------
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});