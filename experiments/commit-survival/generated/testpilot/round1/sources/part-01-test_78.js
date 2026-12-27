let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.decodeUtf8', function(done) {
        // ASCII string should be unchanged
        const ascii = 'Hello World!';
        assert.strictEqual(node_forge.util.decodeUtf8(ascii), ascii);

        // Unicode string with multibyte characters
        const original = '✓ é 漢字';
        // Encode to a UTF‑8 binary string, then decode back
        const encoded = node_forge.util.encodeUtf8(original);
        const decoded = node_forge.util.decodeUtf8(encoded);
        assert.strictEqual(decoded, original);

        done();
    });
});