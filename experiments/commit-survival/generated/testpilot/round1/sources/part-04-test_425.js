let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[24].start', function(done) {
        // Invoke the start method and capture the returned message-digest object
        const md = node_forge.random.pools[24].start();

        // The message length should be reset to zero
        assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

        // fullMessageLength should be an array (used for 64‑bit length tracking)
        assert(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');

        // The array should contain only zeros
        md.fullMessageLength.forEach((value, index) => {
            assert.strictEqual(value, 0, `md.fullMessageLength[${index}] should be 0`);
        });

        // There should be at least one element (the exact length depends on internal constants)
        assert(md.fullMessageLength.length > 0, 'md.fullMessageLength should contain at least one element');

        done();
    });
});