let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.isArrayBuffer', function(done) {
        // Should return true for a genuine ArrayBuffer
        const ab = new ArrayBuffer(16);
        assert.strictEqual(node_forge.util.isArrayBuffer(ab), true);

        // Should return false for Node.js Buffer
        const nodeBuf = Buffer.from('hello');
        assert.strictEqual(node_forge.util.isArrayBuffer(nodeBuf), false);

        // Should return false for a TypedArray view
        const view = new Uint8Array(ab);
        assert.strictEqual(node_forge.util.isArrayBuffer(view), false);

        // Should return false for other non‑ArrayBuffer values
        assert.strictEqual(node_forge.util.isArrayBuffer(null), false);
        assert.strictEqual(node_forge.util.isArrayBuffer(undefined), false);
        assert.strictEqual(node_forge.util.isArrayBuffer({}), false);
        assert.strictEqual(node_forge.util.isArrayBuffer('string'), false);
        assert.strictEqual(node_forge.util.isArrayBuffer(12345), false);

        done();
    });
});