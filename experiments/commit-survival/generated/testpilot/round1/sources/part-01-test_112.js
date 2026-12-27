let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.algorithms[\'AES-GCM\']', function(done) {
    // Retrieve the AES-GCM algorithm factory
    const aesGcmFactory = node_forge.cipher.algorithms['AES-GCM'];
    // Ensure the factory exists and is a function
    assert.ok(typeof aesGcmFactory === 'function', 'Factory should be a function');

    // Create an instance of the algorithm
    const aesGcmInstance = aesGcmFactory();

    // Verify that the instance has the expected properties
    assert.ok(aesGcmInstance, 'Instance should be created');
    // The algorithm constructor sets a `name` property
    assert.strictEqual(aesGcmInstance.name, 'AES-GCM', 'Algorithm name should be AES-GCM');
    // The mode for this algorithm should be GCM (check the mode object's name)
    assert.strictEqual(aesGcmInstance.mode.name, 'GCM', 'Algorithm mode should be GCM');

    // Simple encrypt/decrypt round‑trip using the high‑level API to ensure the algorithm works
    const key = node_forge.random.getBytesSync(16); // 128‑bit key
    const iv = node_forge.random.getBytesSync(12);  // 96‑bit IV recommended for GCM
    const plaintext = 'Hello, AES‑GCM!';

    // Encrypt
    const cipher = node_forge.cipher.createCipher('AES-GCM', key);
    cipher.start({iv: iv, tagLength: 128});
    cipher.update(node_forge.util.createBuffer(plaintext));
    cipher.finish();
    const encrypted = cipher.output.getBytes();
    const tag = cipher.mode.tag.getBytes();

    // Decrypt
    const decipher = node_forge.cipher.createDecipher('AES-GCM', key);
    decipher.start({iv: iv, tag: tag, tagLength: 128});
    decipher.update(node_forge.util.createBuffer(encrypted));
    const result = decipher.finish();

    // Verify decryption succeeded and matches original plaintext
    assert.ok(result, 'Decryption should succeed');
    const decrypted = decipher.output.toString();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original');

    done();
  });
});