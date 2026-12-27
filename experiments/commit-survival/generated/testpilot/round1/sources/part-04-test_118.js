let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.cipher.algorithms[\'DES-CFB\']', function (done) {
    // Retrieve the algorithm factory
    const algoFactory = forge.cipher.algorithms['DES-CFB'];
    assert.strictEqual(typeof algoFactory, 'function', 'Factory should be a function');

    // Create an instance of the algorithm and perform a basic sanity check
    const algoInstance = algoFactory();
    assert.ok(algoInstance, 'Algorithm instance should be created');

    // Use explicit UTF‑8 encoding when creating the key/IV buffers so they have the
    // correct length (8 bytes for DES).  Without the encoding Forge treats the
    // string as a binary string and the buffer ends up empty, causing the IV‑length
    // error.
    const key = forge.util.createBuffer('12345678', 'utf8'); // 8‑byte DES key
    const iv  = forge.util.createBuffer('12345678', 'utf8'); // 8‑byte IV for CFB

    const plaintext = 'HelloWorld';

    // ---------- Encryption ----------
    const cipher = forge.cipher.createCipher('DES-CFB', key);
    cipher.start({ iv: iv });
    cipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    const encryptSuccess = cipher.finish();
    assert.ok(encryptSuccess, 'Encryption should finish successfully');
    const encrypted = cipher.output.getBytes();

    // ---------- Decryption ----------
    const decipher = forge.cipher.createDecipher('DES-CFB', key);
    decipher.start({ iv: iv });
    // The encrypted data is a raw binary string, so we use the 'raw' encoding.
    decipher.update(forge.util.createBuffer(encrypted, 'raw'));
    const decryptSuccess = decipher.finish();
    assert.ok(decryptSuccess, 'Decryption should finish successfully');
    const decrypted = decipher.output.getBytes();

    // Verify round‑trip
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

    done();
  });
});