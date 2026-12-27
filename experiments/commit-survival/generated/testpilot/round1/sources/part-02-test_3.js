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

        // Negative cases: node-forge returns `null` for non‑views,
        // so we assert against `null` instead of `false`
        assert.strictEqual(node_forge.util.isArrayBufferView(buffer), null); // raw ArrayBuffer
        assert.strictEqual(node_forge.util.isArrayBufferView([]), null);
        assert.strictEqual(node_forge.util.isArrayBufferView({}), null);
        assert.strictEqual(node_forge.util.isArrayBufferView('string'), null);
        assert.strictEqual(node_forge.util.isArrayBufferView(null), null);
        assert.strictEqual(node_forge.util.isArrayBufferView(undefined), null);
        assert.strictEqual(node_forge.util.isArrayBufferView(123), null);

        done();
    });
});