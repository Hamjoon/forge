let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer', function(done) {
        // 1. Pass a raw ArrayBuffer
        const rawBuf = new ArrayBuffer(4);
        const rawView = new Uint8Array(rawBuf);
        rawView[0] = 1;
        rawView[1] = 2;
        rawView[2] = 3;
        rawView[3] = 4;
        const db1 = new node_forge.util.DataBuffer(rawBuf);
        assert.strictEqual(db1.read, 0, 'default read offset should be 0');
        assert.strictEqual(db1.write, 4, 'write offset should default to byteLength of the buffer');
        assert.strictEqual(db1.data.getUint8(0), 1);
        assert.strictEqual(db1.data.getUint8(1), 2);
        assert.strictEqual(db1.data.getUint8(2), 3);
        assert.strictEqual(db1.data.getUint8(3), 4);

        // 2. Pass an ArrayBufferView (Uint8Array)
        const view = new Uint8Array([10, 20, 30]);
        const db2 = new node_forge.util.DataBuffer(view);
        assert.strictEqual(db2.read, 0, 'default read offset should be 0 for views as well');
        assert.strictEqual(db2.write, view.byteLength, 'write offset should default to view length');
        assert.strictEqual(db2.data.getUint8(0), 10);
        assert.strictEqual(db2.data.getUint8(1), 20);
        assert.strictEqual(db2.data.getUint8(2), 30);

        // 3. Use custom options (readOffset, writeOffset, growSize)
        const db3 = new node_forge.util.DataBuffer(null, {
            readOffset: 5,
            writeOffset: 7,
            growSize: 2048
        });
        assert.strictEqual(db3.read, 5, 'read offset should be set from options');
        assert.strictEqual(db3.write, 7, 'write offset should be set from options');
        assert.strictEqual(db3.growSize, 2048, 'growSize should be set from options');

        // 4. Pass a binary string (non‑ArrayBuffer) – DataBuffer should call putBytes internally
        // Use a Node Buffer so we can safely read byte values without relying on String.charCodeAt
        const str = Buffer.from('ABC', 'binary'); // bytes: 65, 66, 67
        const db4 = new node_forge.util.DataBuffer(str);
        assert.strictEqual(db4.write, str.length, 'write offset should equal length of the string after putBytes');
        assert.strictEqual(db4.data.getUint8(0), str[0]);
        assert.strictEqual(db4.data.getUint8(1), str[1]);
        assert.strictEqual(db4.data.getUint8(2), str[2]);

        done();
    });
});