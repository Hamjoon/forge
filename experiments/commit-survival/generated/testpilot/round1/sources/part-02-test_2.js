let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.isArrayBufferView', function(done) {
        // Positive cases: proper ArrayBuffer views
        const buffer = new ArrayBuffer(8);
        const uint8 = new Uint8Array(buffer);
        const int16 = new Int16Array(buffer);
        const dataView = new DataView(buffer);
        assert.strictEqual(node_forge.util.isArrayBufferView(uint8), true, 'Uint8Array should be recognized');
        assert.strictEqual(node_forge.util.isArrayBufferView(int16), true, 'Int16Array should be recognized');
        assert.strictEqual(node_forge.util.isArrayBufferView(dataView), true, 'DataView should be recognized');

        // Node.js Buffer is a Uint8Array subclass and should also be recognized
        const nodeBuf = Buffer.from([1, 2, 3]);
        assert.strictEqual(node_forge.util.isArrayBufferView(nodeBuf), true, 'Node Buffer should be recognized');

        // Negative cases
        // Plain object without buffer
        assert.strictEqual(node_forge.util.isArrayBufferView({}), false, 'Plain object should not be recognized');

        // Object with a buffer property that is not an ArrayBuffer
        const fakeView = { buffer: {}, byteLength: 10 };
        assert.strictEqual(node_forge.util.isArrayBufferView(fakeView), false, 'Object with non-ArrayBuffer buffer should not be recognized');

        // Null and undefined – treat any falsy non‑view as false
        assert.strictEqual(Boolean(node_forge.util.isArrayBufferView(null)), false, 'null should not be recognized');
        assert.strictEqual(Boolean(node_forge.util.isArrayBufferView(undefined)), false, 'undefined should not be recognized');

        // Object with buffer but missing byteLength
        const missingByteLength = { buffer: new ArrayBuffer(4) };
        assert.strictEqual(node_forge.util.isArrayBufferView(missingByteLength), false, 'Missing byteLength should not be recognized');

        done();
    });
});