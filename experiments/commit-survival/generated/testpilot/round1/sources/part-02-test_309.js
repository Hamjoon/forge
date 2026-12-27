let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.plugin.cipher', function(done) {
        // Create a cipher plugin with a known key and seed
        const key = 'test-key-123456';
        const seed = 'initial-seed';
        const plugin = node_forge.random.plugin.cipher(key, seed);

        // Verify that the plugin object has a seed function
        assert.ok(plugin, 'plugin should be defined');
        assert.strictEqual(typeof plugin.seed, 'function', 'plugin.seed should be a function');

        // Request 16 bytes of random data
        const bytes1 = plugin.seed(16);
        // The result should be a string of length 16 (binary string)
        assert.strictEqual(typeof bytes1, 'string', 'seed should return a string');
        assert.strictEqual(bytes1.length, 16, 'seed should return 16 bytes');

        // Request another 16 bytes and ensure they differ from the first call
        const bytes2 = plugin.seed(16);
        assert.strictEqual(bytes2.length, 16, 'second seed call should also return 16 bytes');
        // It's possible (though extremely unlikely) for the two outputs to be identical;
        // we guard against that by checking that at least one byte differs.
        let allEqual = true;
        for (let i = 0; i < 16; i++) {
            if (bytes1.charCodeAt(i) !== bytes2.charCodeAt(i)) {
                allEqual = false;
                break;
            }
        }
        assert.ok(!allEqual, 'Two consecutive seed calls should not produce identical output');

        // Verify that invalid arguments throw an error
        assert.throws(() => {
            node_forge.random.plugin.cipher(null, seed);
        }, /TypeError|invalid/, 'Passing a non‑string key should throw');

        assert.throws(() => {
            node_forge.random.plugin.cipher(key, null);
        }, /TypeError|invalid/, 'Passing a non‑string seed should throw');

        done();
    });
});