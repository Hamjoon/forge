let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.BlockCipher', function(done) {
    // Mock mode with encrypt/decrypt placeholders and a blockSize
    const mockMode = {
      blockSize: 16,
      encrypt: function() { /* mock encrypt */ },
      decrypt: function() { /* mock decrypt */ }
    };

    // Mock algorithm that uses the mock mode and records initialization
    const mockAlgorithm = {
      mode: mockMode,
      initializeCalled: false,
      initialize: function(opts) {
        this.initializeCalled = true;
        this.initializeOpts = opts;
      }
    };

    // --- Test encryption (decrypt: false) ---
    const encryptOpts = { algorithm: mockAlgorithm, decrypt: false };
    const encryptCipher = new node_forge.cipher.BlockCipher(encryptOpts);

    // Verify properties are set correctly for encryption
    assert.strictEqual(encryptCipher.algorithm, mockAlgorithm, 'algorithm should be the mock algorithm');
    assert.strictEqual(encryptCipher.mode, mockMode, 'mode should be the mock mode');
    assert.strictEqual(encryptCipher.blockSize, mockMode.blockSize, 'blockSize should match mode.blockSize');
    assert.strictEqual(encryptCipher._finish, false, '_finish should be false initially');
    assert.strictEqual(encryptCipher._input, null, '_input should be null initially');
    assert.strictEqual(encryptCipher.output, null, 'output should be null initially');
    assert.strictEqual(encryptCipher._op, mockMode.encrypt, '_op should be encrypt function when decrypt is false');
    assert.strictEqual(encryptCipher._decrypt, false, '_decrypt flag should reflect options.decrypt');
    assert.strictEqual(mockAlgorithm.initializeCalled, true, 'algorithm.initialize should have been called');
    assert.deepStrictEqual(mockAlgorithm.initializeOpts, encryptOpts, 'initialize should receive the original options');

    // Reset flag for next test
    mockAlgorithm.initializeCalled = false;

    // --- Test decryption (decrypt: true) ---
    const decryptOpts = { algorithm: mockAlgorithm, decrypt: true };
    const decryptCipher = new node_forge.cipher.BlockCipher(decryptOpts);

    // Verify properties are set correctly for decryption
    assert.strictEqual(decryptCipher._op, mockMode.decrypt, '_op should be decrypt function when decrypt is true');
    assert.strictEqual(decryptCipher._decrypt, true, '_decrypt flag should be true for decryption');
    assert.strictEqual(mockAlgorithm.initializeCalled, true, 'algorithm.initialize should be called for decryption');
    assert.deepStrictEqual(mockAlgorithm.initializeOpts, decryptOpts, 'initialize should receive the decryption options');

    done();
  });
});