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

        // Edge case: requesting 0 bytes should return an empty string
        const empty = node_forge.random.getBytesSync(0);
        assert.strictEqual(empty, '', 'Zero count should return empty string');

        // Basic randomness check: multiple calls should not all return the same value
        let different = false;
        for (let i = 0; i < 5; i++) {
            const other = node_forge.random.getBytesSync(count);
            if (other !== bytes) {
                different = true;
                break;
            }
        }
        assert.ok(different, 'Subsequent calls should produce different byte strings');

        done();
    });
});