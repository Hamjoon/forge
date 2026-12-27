let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'3DES-CBC\']', function(done) {
        // Retrieve the algorithm implementation (use CBC which is supported)
        const alg = node_forge.cipher.algorithms['3DES-CBC']();
        // Basic sanity checks
        assert.ok(alg, 'Algorithm object should be defined');
        assert.equal(typeof alg.encrypt, 'function', 'Algorithm should have an encrypt function');
        assert.equal(typeof alg.decrypt, 'function', 'Algorithm should have a decrypt function');

        // Prepare key (24 bytes for 3DES) and IV (8 bytes block size)
        const key = node_forge.random.getBytesSync(24);
        const iv = node_forge.random.getBytesSync(8);

        // Plaintext to encrypt
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // --- Encryption ---
        const cipher = node_forge.cipher.createCipher('3DES-CBC', key);
        cipher.start({iv: iv});
        cipher.update(node_forge.util.createBuffer(plaintext));
        const finishedEnc = cipher.finish();
        assert.ok(finishedEnc, 'Encryption should finish successfully');
        const encrypted = cipher.output.getBytes();

        // --- Decryption ---
        const decipher = node_forge.cipher.createDecipher('3DES-CBC', key);
        decipher.start({iv: iv});
        decipher.update(node_forge.util.createBuffer(encrypted));
        const finishedDec = decipher.finish();
        assert.ok(finishedDec, 'Decryption should finish successfully');
        const decrypted = decipher.output.getBytes();

        // Verify that decrypted text matches original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});