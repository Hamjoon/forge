/* eslint-env mocha */
const forge = require('node-forge');
const assert = require('assert');

describe('node‑forge PBE cipher', function () {
  it('should encrypt and decrypt with pbeWithSHAAnd3‑KeyTripleDES‑CBC', function () {
    // OID for pbeWithSHAAnd3‑KeyTripleDES‑CBC (PKCS#12)
    const oid = '1.2.840.113549.1.12.1.3';

    // Salt must be a raw‑bytes string (8 bytes for this algorithm)
    const salt = '12345678';

    // PKCS#12 iteration count – keep it low for the test
    const params = { salt, count: 1 };

    const password = 'testPassword';
    const plaintext = 'Hello, world!';

    // ---------- encryption ----------
    const encryptCipher = forge.pki.pbe.getCipher(oid, params, password);
    encryptCipher.start();                                   // initialise the cipher
    encryptCipher.update(forge.util.createBuffer(plaintext)); // feed the data
    const encryptOk = encryptCipher.finish();                // finalize
    assert.ok(encryptOk, 'encryption should finish successfully');

    const encrypted = encryptCipher.output.getBytes();       // ciphertext

    // ---------- decryption ----------
    const decryptCipher = forge.pki.pbe.getCipher(oid, params, password);
    decryptCipher.start();
    decryptCipher.update(forge.util.createBuffer(encrypted));
    const decryptOk = decryptCipher.finish();
    assert.ok(decryptOk, 'decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();       // recovered plaintext

    // ---------- verification ----------
    assert.strictEqual(decrypted, plaintext,
      'decrypted text should equal the original plaintext');
  });
});