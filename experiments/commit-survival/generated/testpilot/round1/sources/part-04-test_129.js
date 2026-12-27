let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.BlockCipher', function(done) {
        // Simple XOR block cipher (1‑byte block) for testing
        const xorKey = 0xAA;
        const BlockCipher = node_forge.cipher.BlockCipher;

        // Create a BlockCipher instance with encrypt/decrypt callbacks
        const cipher = new BlockCipher({
            blockSize: 1, // 1‑byte blocks
            encrypt: function(input, output) {
                // input and output are forge.util.ByteBuffer objects
                const b = input.getByte();
                output.putByte(b ^ xorKey);
            },
            decrypt: function(input, output) {
                const b = input.getByte();
                output.putByte(b ^ xorKey);
            }
        });

        // Plaintext to encrypt
        const plaintext = node_forge.util.createBuffer('A'); // 0x41

        // ---------- Encryption ----------
        cipher.start({encrypt: true});          // set mode to encrypt
        cipher.update(plaintext);
        cipher.finish();

        // Expected ciphertext: 0x41 ^ 0xAA = 0xEB
        const expectedCipherByte = String.fromCharCode(0x41 ^ xorKey);
        const ciphertext = cipher.output.getBytes();
        assert.strictEqual(ciphertext, expectedCipherByte, 'Ciphertext does not match expected XOR result');

        // ---------- Decryption ----------
        // Need a fresh BlockCipher instance for decryption (same callbacks)
        const decipher = new BlockCipher({
            blockSize: 1,
            encrypt: function(input, output) {
                const b = input.getByte();
                output.putByte(b ^ xorKey);
            },
            decrypt: function(input, output) {
                const b = input.getByte();
                output.putByte(b ^ xorKey);
            }
        });

        decipher.start({encrypt: false});      // set mode to decrypt
        decipher.update(node_forge.util.createBuffer(ciphertext));
        decipher.finish();

        const decrypted = decipher.output.getBytes();
        assert.strictEqual(decrypted, 'A', 'Decrypted text should equal original plaintext');

        done();
    });
});