let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.generateSync', function(done) {
        const count = 32;
        const random1 = node_forge.random.generateSync(count);
        const random2 = node_forge.random.generateSync(count);

        // Verify the return type is a string and length matches the requested count
        assert.strictEqual(typeof random1, 'string');
        assert.strictEqual(random1.length, count);
        assert.strictEqual(typeof random2, 'string');
        assert.strictEqual(random2.length, count);

        // The two generated values should differ (extremely unlikely to be identical)
        assert.notStrictEqual(random1, random2);

        done();
    });
});