let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.plugin.cipher', function(done) {
    // 16‑byte key and seed (AES‑128 block size)
    const key = '0123456789abcdef';
    const seed = 'fedcba9876543210';

    // Compute the expected ciphertext using the public AES‑ECB API
    const cipher = node_forge.cipher.createCipher('AES-ECB', key);
    cipher.start();
    cipher.update(node_forge.util.createBuffer(seed));
    cipher.finish();
    const expected = cipher.output.getBytes();

    // Call the internal plugin function
    const result = node_forge.random.plugin.cipher(key, seed);

    // Verify that the plugin output matches the AES‑ECB encryption
    assert.strictEqual(result, expected);
    done();
  });
});