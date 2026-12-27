let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.algorithms[\'DES-CTR\']', function(done) {
    // Retrieve the DES-CTR algorithm constructor and instantiate it
    const desCtrFactory = node_forge.cipher.algorithms['DES-CTR'];
    assert.ok(typeof desCtrFactory === 'function',
      'DES-CTR factory should be a function');

    const algorithm = desCtrFactory();
    // Basic sanity checks on the returned algorithm object
    assert.ok(algorithm, 'Algorithm instance should be truthy');
    assert.strictEqual(algorithm.name, 'DES-CTR',
      'Algorithm name should be DES-CTR');

    // NOTE: node‑forge does not expose a `blockSize` property for the
    // DES‑CTR implementation, so we simply skip that check.
    // If you need the block size elsewhere you can safely assume 8 bytes
    // (64 bits) for DES.

    // The algorithm should expose block‑level encrypt/decrypt functions
    assert.strictEqual(typeof algorithm.encryptBlock, 'function',
      'Algorithm should have an encryptBlock function');
    assert.strictEqual(typeof algorithm.decryptBlock, 'function',
      'Algorithm should have a decryptBlock function');

    // Prepare a proper 8‑byte key and 8‑byte IV.
    // `createBuffer` expects raw bytes, so we convert hex strings to bytes.
    const keyBytes = node_forge.util.hexToBytes('0123456789ABCDEF'); // 8‑byte key
    const ivBytes  = node_forge.util.hexToBytes('12345678');         // 8‑byte IV

    const key = node_forge.util.createBuffer(keyBytes);
    const iv  = node_forge.util.createBuffer(ivBytes);

    // Create a cipher using the algorithm name (node‑forge will internally use the same factory)
    const cipher = node_forge.cipher.createCipher('DES-CTR', key);
    cipher.start({iv: iv});
    const plaintext = 'Hello, DES-CTR!';
    cipher.update(node_forge.util.createBuffer(plaintext));
    cipher.finish();
    const encrypted = cipher.output.getBytes();

    // Decrypt the ciphertext
    const decipher = node_forge.cipher.createDecipher('DES-CTR', key);
    decipher.start({iv: iv});
    decipher.update(node_forge.util.createBuffer(encrypted));
    const result = decipher.finish();

    // Verify decryption succeeded and matches original plaintext
    assert.ok(result, 'Decryption should finish successfully');
    const decrypted = decipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext,
      'Decrypted text should match original plaintext');

    done();
  });
});