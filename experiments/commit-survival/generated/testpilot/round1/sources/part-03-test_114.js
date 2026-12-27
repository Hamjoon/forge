let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.algorithms[\'3DES-CTR\']', function(done) {
        // Retrieve the algorithm definition and verify its shape
        const algo = node_forge.cipher.algorithms['3DES-CTR']();
        assert.ok(algo, 'Algorithm object should be defined');
        assert.equal(typeof algo.encrypt, 'function', 'Algorithm should expose an encrypt function');
        assert.equal(typeof algo.decrypt, 'function', 'Algorithm should expose a decrypt function');

        // Prepare key (24 bytes for 3DES) and IV (8 bytes block size)
        const key = node_forge.random.getBytesSync(24);
        const iv = node_forge.random.getBytesSync(8);

        // Sample plaintext
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // Encrypt using the high‑level API (which internally uses the algorithm above)
        const cipher = node_forge.cipher.createCipher('3DES-CTR', key);
        cipher.start({iv: iv});
        cipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
        cipher.finish();
        const encrypted = cipher.output.getBytes();

        // Decrypt the ciphertext
        const decipher = node_forge.cipher.createDecipher('3DES-CTR', key);
        decipher.start({iv: iv});
        decipher.update(node_forge.util.createBuffer(encrypted, 'binary'));
        const result = decipher.finish();

        // Convert decrypted bytes back to a string
        const decrypted = decipher.output.toString('utf8');

        // Verify that decryption yields the original plaintext
        assert.strictEqual(result, true, 'Decipher should finish successfully');
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});