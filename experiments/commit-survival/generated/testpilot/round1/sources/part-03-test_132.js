let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.cbc.prototype.start', function(done) {
        // Create a CBC mode instance
        let cbc = new node_forge.cipher.modes.cbc();

        // Mock cipher object with a known block size
        let mockCipher = { blockSize: 16 };

        // 16‑byte IV (node‑forge works with binary strings)
        let iv = '1234567890abcdef';

        // Call the start method with the mock options
        cbc.start({ cipher: mockCipher, iv: iv, decrypt: false });

        // Verify that internal state was set correctly
        assert.strictEqual(cbc._cipher, mockCipher, 'cipher should be stored');
        assert.strictEqual(cbc._blockSize, 16, 'blockSize should be stored');
        assert.strictEqual(cbc._iv, iv, 'iv should be stored');
        assert.strictEqual(cbc._prev, iv, 'prev should be initialized to iv');
        assert.strictEqual(cbc._decrypt, false, 'decrypt flag should be stored');

        done();
    });
});