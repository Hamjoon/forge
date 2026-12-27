let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.ecb.prototype.start', function(done) {
    // Fixed 128‑bit key (16 bytes) in hex
    const key = node_forge.util.hexToBytes('00112233445566778899aabbccddeeff');

    // Plaintext (any length – padding will be applied automatically)
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption (AES‑ECB) ----------
    const cipher = node_forge.cipher.createCipher('AES-ECB', key);
    // ECB mode does not use an IV, so we start with an empty options object
    cipher.start({});
    cipher.update(node_forge.util.createBuffer(plaintext));
    const encOk = cipher.finish();
    assert.ok(encOk, 'encryption should finish successfully');

    // Get the encrypted bytes
    const encryptedBytes = cipher.output.getBytes();

    // ---------- Decryption (AES‑ECB) ----------
    const decipher = node_forge.cipher.createDecipher('AES-ECB', key);
    decipher.start({});
    decipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decOk = decipher.finish();
    assert.ok(decOk, 'decryption should finish successfully');

    // Retrieve the decrypted plaintext
    const decrypted = decipher.output.getBytes();

    // Verify that decryption yields the original plaintext
    assert.strictEqual(decrypted, plaintext, 'decrypted text should match the original plaintext');

    done();
  });
});