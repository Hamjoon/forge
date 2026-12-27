let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[10].start', function(done) {
        // invoke the start method on the 11th random pool (index 10)
        const md = node_forge.random.pools[10].start();

        // The returned object should have a messageLength of 0
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // It should expose the fullMessageLength array (used for 64‑bit length)
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');

        // The length of the fullMessageLength array should be messageLengthSize/4
        // (SHA‑256 uses a 64‑bit length, i.e. 8 bytes → 2 32‑bit words)
        const expectedInt32s = md.messageLengthSize / 4;
        assert.strictEqual(md.fullMessageLength.length, expectedInt32s,
            `fullMessageLength should have ${expectedInt32s} elements`);

        // All entries in fullMessageLength should be initialised to 0
        md.fullMessageLength.forEach((val, idx) => {
            assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
        });

        // For backwards‑compatibility the same array should be exposed as messageLength64
        assert.strictEqual(md.messageLength64, md.fullMessageLength,
            'messageLength64 should reference the same array as fullMessageLength');

        done();
    });
});