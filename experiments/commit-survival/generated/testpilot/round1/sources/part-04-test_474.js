let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.getBytesSync', function(done) {
        // Verify that the function returns a string of the requested length
        const count = 16;
        const bytes = node_forge.random.getBytesSync(count);
        assert.strictEqual(typeof bytes, 'string', 'Result should be a string');
        assert.strictEqual(bytes.length, count, `Result length should be ${count}`);

        // Verify that requesting zero bytes returns an empty string
        const empty = node_forge.random.getBytesSync(0);
        assert.strictEqual(empty, '', 'Zero count should return empty string');

        // Verify that two successive calls produce different output (highly probable)
        const bytes2 = node_forge.random.getBytesSync(count);
        assert.notStrictEqual(bytes, bytes2, 'Two calls should not return the same random data');

        done();
    });
});