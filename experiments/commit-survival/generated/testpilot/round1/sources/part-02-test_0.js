let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.isArrayBufferView', function(done) {
        // Create an ArrayBuffer and several views
        const buffer = new ArrayBuffer(8);
        const uint8 = new Uint8Array(buffer);
        const int16 = new Int16Array(buffer);
        const dataView = new DataView(buffer);

        // Positive cases: should be true for any ArrayBuffer view
        assert.strictEqual(node_forge.util.isArrayBufferView(uint8), true);
        assert.strictEqual(node_forge.util.isArrayBufferView(int16), true);
        assert.strictEqual(node_forge.util.isArrayBufferView(dataView), true);

        // Negative cases: should be false for non‑views
        assert.strictEqual(node_forge.util.isArrayBufferView(buffer), false); // raw ArrayBuffer
        assert.strictEqual(node_forge.util.isArrayBufferView([]), false);
        assert.strictEqual(node_forge.util.isArrayBufferView({}), false);
        assert.strictEqual(node_forge.util.isArrayBufferView('string'), false);
        assert.strictEqual(node_forge.util.isArrayBufferView(null), false);
        assert.strictEqual(node_forge.util.isArrayBufferView(undefined), false);
        assert.strictEqual(node_forge.util.isArrayBufferView(123), false);

        done();
    });
});