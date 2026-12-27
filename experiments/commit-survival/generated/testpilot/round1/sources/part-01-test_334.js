let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[7].start', function(done) {
        // Grab the specific random pool
        const pool = node_forge.random.pools[7];

        // Ensure the start method exists
        assert.strictEqual(typeof pool.start, 'function');

        // Call start and capture the returned message-digest object
        const md = pool.start();

        // The returned object should be truthy and an object
        assert.ok(md && typeof md === 'object');

        // messageLength must be reset to 0
        assert.strictEqual(md.messageLength, 0);

        // fullMessageLength must be an array whose length equals messageLengthSize/4
        assert.ok(Array.isArray(md.fullMessageLength));
        const expectedLen = md.messageLengthSize / 4;
        assert.strictEqual(md.fullMessageLength.length, expectedLen);

        // All entries in fullMessageLength should be initialized to 0
        md.fullMessageLength.forEach(v => assert.strictEqual(v, 0));

        // Modifying the object and calling start again should reset it
        md.messageLength = 12345;
        const md2 = pool.start();
        assert.strictEqual(md2.messageLength, 0);
        // fullMessageLength should be freshly re‑initialized
        assert.strictEqual(md2.fullMessageLength.length, expectedLen);
        md2.fullMessageLength.forEach(v => assert.strictEqual(v, 0));

        done();
    });
});