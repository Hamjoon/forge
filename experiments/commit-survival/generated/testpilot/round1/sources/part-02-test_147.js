let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.modes.cfb.prototype.encrypt', function(done) {
        // Prepare key, IV and plaintext
        const keyHex = '00112233445566778899aabbccddeeff';
        const ivHex  = '0102030405060708090a0b0c0d0e0f10';
        const key = node_forge.util.hexToBytes(keyHex);
        const iv  = node_forge.util.hexToBytes(ivHex);
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // Create input and output buffers for encryption
        const inputEnc = node_forge.util.createBuffer(plaintext);
        const outputEnc = node_forge.util.createBuffer();

        // Instantiate CFB mode and encrypt
        const cfbEnc = new node_forge.cipher.modes.cfb(key, iv);
        cfbEnc.encrypt(inputEnc, outputEnc, true);
        const ciphertext = outputEnc.getBytes();

        // Decrypt using a fresh CFB instance (CFB encrypt/decrypt are symmetric)
        const inputDec = node_forge.util.createBuffer(ciphertext);
        const outputDec = node_forge.util.createBuffer();
        const cfbDec = new node_forge.cipher.modes.cfb(key, iv);
        cfbDec.decrypt(inputDec, outputDec, true);
        const decrypted = outputDec.getBytes();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});