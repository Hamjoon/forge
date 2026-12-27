let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.plugin.increment', function(done) {
        // Capture some random bytes before adding entropy
        const before = node_forge.random.getBytesSync(16);
        // Add entropy using the increment plugin
        node_forge.random.plugin.increment('testseed');
        // Capture random bytes after adding entropy
        const after = node_forge.random.getBytesSync(16);
        // The two outputs should differ; if they are identical the increment likely had no effect
        assert.notStrictEqual(before, after, 'Random output should change after increment');
        done();
    });
});