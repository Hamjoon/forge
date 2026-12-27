let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.algorithms[\'DES-CFB\']', function(done) {
    // Retrieve the algorithm factory
    const algoFactory = node_forge.cipher.algorithms['DES-CFB'];
    assert.strictEqual(typeof algoFactory, 'function', 'Factory should be a function');

    // Create an instance of the algorithm and perform a basic sanity check
    const algoInstance = algoFactory();
    assert.ok(algoInstance, 'Algorithm instance should be created');

    // Use the algorithm via the high‑level cipher API to ensure it works
    const key = node_forge.util.createBuffer('12345678'); // 8‑byte DES key
    const iv  = node_forge.util.createBuffer('12345678'); // 8‑byte IV for CFB
    const plaintext = 'HelloWorld';

    // Encrypt
    const cipher = node_forge.cipher.createCipher('DES-CFB', key);
    cipher.start({iv: iv});
    cipher.update(node_forge.util.createBuffer(plaintext));
    const encryptSuccess = cipher.finish();
    assert.ok(encryptSuccess, 'Encryption should finish successfully');
    const encrypted = cipher.output.getBytes();

    // Decrypt
    const decipher = node_forge.cipher.createDecipher('DES-CFB', key);
    decipher.start({iv: iv});
    decipher.update(node_forge.util.createBuffer(encrypted));
    const decryptSuccess = decipher.finish();
    assert.ok(decryptSuccess, 'Decryption should finish successfully');
    const decrypted = decipher.output.getBytes();

    // Verify round‑trip
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

    done();
  });
});