let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.getBytesSync', function(done) {
        const count = 16; // number of random bytes to request

        // First call – verify type and length
        const bytes = node_forge.random.getBytesSync(count);
        assert.strictEqual(typeof bytes, 'string', 'Result should be a string');
        assert.strictEqual(bytes.length, count, `String length should be ${count}`);

        // Verify each character is a valid byte (0‑255)
        for (let i = 0; i < bytes.length; i++) {
            const code = bytes.charCodeAt(i);
            assert.ok(code >= 0 && code <= 255, `Byte at index ${i} is out of range`);
        }

        // Second call – ensure two consecutive calls are not identical
        const bytes2 = node_forge.random.getBytesSync(count);
        assert.notStrictEqual(bytes, bytes2, 'Two consecutive calls should not return identical byte strings');

        done();
    });
});