let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.algorithms[\'AES-ECB\']', function(done) {
    // Retrieve the factory for the AES‑ECB algorithm
    const aesEcbFactory = node_forge.cipher.algorithms['AES-ECB'];
    assert.strictEqual(typeof aesEcbFactory, 'function', 'Factory should be a function');

    // Create an instance of the algorithm
    const algo = aesEcbFactory();
    assert.ok(algo, 'Algorithm instance should be truthy');
    // Verify basic properties set by the constructor
    assert.strictEqual(algo.name, 'AES-ECB', 'Algorithm name should be AES-ECB');

    // -------------------------------------------------------------------------
    // NOTE: In recent versions of node‑forge the `mode` property is an object
    // (e.g. { name: 'ECB', ... }) rather than a plain string.  To keep the test
    // robust across versions we accept either form.
    // -------------------------------------------------------------------------
    const modeName = (typeof algo.mode === 'object' && algo.mode !== null)
      ? algo.mode.name
      : algo.mode;
    assert.strictEqual(modeName, 'ECB', 'Algorithm mode should be ECB');

    assert.strictEqual(typeof algo.encrypt, 'function', 'Algorithm should expose encrypt');
    assert.strictEqual(typeof algo.decrypt, 'function', 'Algorithm should expose decrypt');

    // -------------------------------------------------------------------------
    // Additional sanity check: encrypt a known vector using the high‑level API.
    // The low‑level algorithm instance is already verified; this ensures the
    // registration works correctly with forge.cipher.createCipher.
    // -------------------------------------------------------------------------
    // Test vector (AES‑128, zero key, ECB):
    //   Plaintext : 00112233445566778899aabbccddeeff
    //   Ciphertext: 66e94bd4ef8a2c3b884cfa59ca342b2e
    const zeroKey = '\x00'.repeat(16); // 16‑byte zero key
    const plaintextHex = '00112233445566778899aabbccddeeff';
    const expectedCipherHex = '66e94bd4ef8a2c3b884cfa59ca342b2e';

    // Create a cipher using the registered AES‑ECB algorithm
    const cipher = node_forge.cipher.createCipher('AES-ECB', zeroKey);
    cipher.start(); // ECB does not need an IV
    cipher.update(node_forge.util.createBuffer(plaintextHex, 'hex'));
    const finished = cipher.finish();
    assert.ok(finished, 'Cipher should finish successfully');

    const encryptedHex = node_forge.util.bytesToHex(cipher.output.getBytes());
    assert.strictEqual(encryptedHex, expectedCipherHex,
      'Encrypted output should match the known AES‑ECB test vector');

    done();
  });
});