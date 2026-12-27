let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.algorithms[\'AES-OFB\']', function(done) {
    // Obtain the algorithm instance
    const alg = node_forge.cipher.algorithms['AES-OFB']();
    // Basic sanity checks
    assert.ok(alg, 'Algorithm instance should be truthy');
    assert.strictEqual(alg.name, 'AES-OFB', 'Algorithm name should be AES-OFB');

    // Prepare key and IV (16‑byte for AES‑128)
    const key = node_forge.random.getBytesSync(16);
    const iv = node_forge.random.getBytesSync(16);

    // Plaintext to encrypt
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // Encrypt using the AES‑OFB algorithm
    const cipher = node_forge.cipher.createCipher('AES-OFB', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext));
    const encryptSuccess = cipher.finish();
    assert.ok(encryptSuccess, 'Encryption should finish successfully');
    const encryptedBytes = cipher.output.getBytes();

    // Decrypt the ciphertext
    const decipher = node_forge.cipher.createDecipher('AES-OFB', key);
    decipher.start({ iv: iv });
    decipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decryptSuccess = decipher.finish();
    assert.ok(decryptSuccess, 'Decryption should finish successfully');

    // Verify that the decrypted text matches the original plaintext
    const decrypted = decipher.output.toString();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

    done();
  });
});