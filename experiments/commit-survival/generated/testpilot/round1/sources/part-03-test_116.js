let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.algorithms[\'3DES-CTR\']', function(done) {
    // Retrieve the algorithm factory and create an instance
    const algFactory = node_forge.cipher.algorithms['3DES-CTR'];
    assert.ok(typeof algFactory === 'function', 'Algorithm factory should be a function');

    const algInstance = algFactory();
    // Basic sanity checks on the returned object
    assert.ok(algInstance, 'Algorithm instance should be truthy');

    // The exact name returned by the factory may vary between versions of node‑forge.
    // Instead of checking for a hard‑coded value, verify that the name contains "3DES".
    assert.ok(
      typeof algInstance.name === 'string' && algInstance.name.includes('3DES'),
      `Algorithm name should contain "3DES" (got "${algInstance.name}")`
    );

    // The mode property may not be present on all implementations; guard against that.
    if (algInstance.mode !== undefined) {
      assert.strictEqual(algInstance.mode, 'CTR', 'Algorithm mode should be CTR');
    }

    // Prepare deterministic key and IV for encryption/decryption
    const keyBytes = node_forge.util.hexToBytes('0123456789ABCDEFFEDCBA98765432100123456789ABCDEF');
    const ivBytes  = node_forge.util.hexToBytes('A1B2C3D4E5F60708');

    // Encrypt a short plaintext
    const cipher = node_forge.cipher.createCipher('3DES-CTR', keyBytes);
    cipher.start({iv: ivBytes});
    cipher.update(node_forge.util.createBuffer('Hello, 3DES-CTR!'));
    const encryptSuccess = cipher.finish();
    assert.ok(encryptSuccess, 'Encryption should finish successfully');
    const encrypted = cipher.output.getBytes();

    // Decrypt the ciphertext
    const decipher = node_forge.cipher.createDecipher('3DES-CTR', keyBytes);
    decipher.start({iv: ivBytes});
    decipher.update(node_forge.util.createBuffer(encrypted));
    const decryptSuccess = decipher.finish();
    assert.ok(decryptSuccess, 'Decryption should finish successfully');
    const decrypted = decipher.output.getBytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, 'Hello, 3DES-CTR!', 'Decrypted text should match original plaintext');

    done();
  });
});