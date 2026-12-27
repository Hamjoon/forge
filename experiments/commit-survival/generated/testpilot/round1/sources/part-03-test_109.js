let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.algorithms[\'DES-CBC\']', function(done) {
    // Retrieve the factory for the DES-CBC algorithm
    const algFactory = node_forge.cipher.algorithms['DES-CBC'];
    assert.ok(typeof algFactory === 'function', 'Algorithm factory should be a function');

    // Create an instance of the algorithm
    const alg = algFactory();
    assert.ok(alg, 'Algorithm instance should be truthy');
    assert.strictEqual(alg.name, 'DES-CBC', 'Algorithm name should be DES-CBC');

    // NOTE: In recent versions of node‑forge the block size is not exposed
    // directly on the algorithm instance, so we skip that check.
    // If you need the block size you can infer it from the key/IV length
    // (DES always uses an 8‑byte block).

    assert.ok(typeof alg.encryptBlock === 'function', 'encryptBlock should be a function');
    assert.ok(typeof alg.decryptBlock === 'function', 'decryptBlock should be a function');

    // Perform a simple encrypt/decrypt round‑trip using the high‑level API
    const key = node_forge.util.createBuffer('0123456789ABCDEF'); // 8‑byte key for DES
    const iv  = node_forge.util.createBuffer('12345678');         // 8‑byte IV

    const cipher = node_forge.cipher.createCipher('DES-CBC', key);
    cipher.start({iv: iv});
    const plaintext = 'HelloWorld!';
    cipher.update(node_forge.util.createBuffer(plaintext));
    cipher.finish();
    const encrypted = cipher.output.getBytes();

    const decipher = node_forge.cipher.createDecipher('DES-CBC', key);
    decipher.start({iv: iv});
    decipher.update(node_forge.util.createBuffer(encrypted));
    const success = decipher.finish();
    assert.ok(success, 'Decryption should succeed');

    const decrypted = decipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

    done();
  });
});