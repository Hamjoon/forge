let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.cbc.prototype.encrypt', function(done) {
        const forge = node_forge;
        // ----- Test 1: insufficient input (should return true and produce no output) -----
        const key1 = forge.util.createBuffer('\x00'.repeat(16));
        const iv1  = forge.util.createBuffer('\x00'.repeat(16));
        const cipher1 = forge.cipher.createCipher('AES-CBC', key1);
        cipher1.start({ iv: iv1.getBytes() });
        const mode1 = cipher1.mode; // CBC mode instance

        const emptyInput = forge.util.createBuffer(); // length 0
        const emptyOutput = forge.util.createBuffer();
        const ret = mode1.encrypt(emptyInput, emptyOutput, false); // finish = false
        // encrypt should return true and not write anything
        assert.strictEqual(ret, true);
        assert.strictEqual(emptyOutput.length(), 0);

        // ----- Test 2: full block encryption (zero key, zero IV, zero plaintext) -----
        const key2 = forge.util.createBuffer('\x00'.repeat(16));
        const iv2  = forge.util.createBuffer('\x00'.repeat(16));
        const plaintext = forge.util.createBuffer('\x00'.repeat(16)); // one block of zeros

        const cipher2 = forge.cipher.createCipher('AES-CBC', key2);
        cipher2.start({ iv: iv2.getBytes() });
        const mode2 = cipher2.mode; // CBC mode instance

        // Prepare fresh input/output buffers
        const input = forge.util.createBuffer(plaintext.getBytes());
        const output = forge.util.createBuffer();

        // Encrypt the single block, marking it as the final block
        mode2.encrypt(input, output, true);

        const ciphertext = output.getBytes();
        const actualHex = forge.util.bytesToHex(ciphertext);
        // Expected ciphertext for AES-128 with zero key/IV/plaintext (ECB result)
        const expectedHex = '66e94bd4ef8a2c3b884cfa59ca342b2e';
        assert.strictEqual(actualHex, expectedHex);

        done();
    });
});