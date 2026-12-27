let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.ctr.prototype.encrypt', function(done) {
    // Fixed key and counter (IV) for deterministic testing
    const keyBytes = forge.util.hexToBytes('00112233445566778899aabbccddeeff'); // 16‑byte AES‑128 key
    const counterBytes = forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f10'); // 16‑byte counter

    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    const cipher = forge.cipher.createCipher('AES-CTR', keyBytes);
    // For CTR mode the parameter name is `iv`, not `counter`
    cipher.start({ iv: counterBytes });
    cipher.update(forge.util.createBuffer(plaintext));
    const encryptOk = cipher.finish();
    assert.strictEqual(encryptOk, true, 'Encryption should finish successfully');

    const encrypted = cipher.output.getBytes();

    // ---------- Decryption ----------
    const decipher = forge.cipher.createDecipher('AES-CTR', keyBytes);
    // Use the same IV (counter) for decryption
    decipher.start({ iv: counterBytes });
    decipher.update(forge.util.createBuffer(encrypted));
    const decryptOk = decipher.finish();
    assert.strictEqual(decryptOk, true, 'Decryption should finish successfully');

    const decrypted = decipher.output.getBytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

    done();
  });
});