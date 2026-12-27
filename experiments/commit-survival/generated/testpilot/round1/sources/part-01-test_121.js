let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.createDecipher', function(done) {
        // Use a known supported algorithm and a 16‑byte key (AES‑128)
        const key = '0123456789abcdef'; // 16 bytes
        const decipher = node_forge.cipher.createDecipher('AES-CBC', key);

        // Basic sanity checks on the returned object
        assert(decipher, 'Decipher should be created');
        assert.strictEqual(decipher.decrypt, true, 'Decipher should be in decrypt mode');
        assert(decipher.algorithm, 'Algorithm should be set on the decipher');

        // Ensure that an unsupported algorithm throws the expected error
        assert.throws(() => {
            node_forge.cipher.createDecipher('UNSUPPORTED-ALG', key);
        }, /Unsupported algorithm/);

        done();
    });
});