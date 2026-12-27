let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.cbc.prototype.encrypt', function(done) {
    // Known test vector: AES‑128‑CBC with zero key, zero IV, zero plaintext
    const keyBytes = '\x00'.repeat(16);
    const ivBytes  = '\x00'.repeat(16);
    const plainBytes = '\x00'.repeat(16);
    const expectedHex = '66e94bd4ef8a2c3b884cfa59ca342b2e';

    // Create buffers for key, iv and plaintext
    const key = node_forge.util.createBuffer(keyBytes);
    const iv  = node_forge.util.createBuffer(ivBytes);
    const plaintext = node_forge.util.createBuffer(plainBytes);

    // Initialise the cipher (CBC mode is used internally)
    // Disable padding so we get exactly one block of ciphertext
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv, padding: false });

    // Encrypt the plaintext – this will invoke CBC.encrypt internally
    cipher.update(plaintext);
    const success = cipher.finish();

    // Verify encryption succeeded and output matches the known ciphertext
    assert.strictEqual(success, true, 'cipher.finish() should return true');
    const ciphertextHex = node_forge.util.bytesToHex(cipher.output.getBytes());
    assert.strictEqual(ciphertextHex, expectedHex, 'ciphertext should match known vector');

    done();
  });
});