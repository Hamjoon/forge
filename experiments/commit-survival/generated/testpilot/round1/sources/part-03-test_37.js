let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putInt16Le', function(done) {
        // Positive integer test (0x1234 => little-endian 0x34 0x12)
        let db = new node_forge.util.DataBuffer();
        db.putInt16Le(0x1234);
        let bytes = db.getBytes();
        assert.strictEqual(bytes.length, 2);
        assert.strictEqual(bytes.charCodeAt(0), 0x34);
        assert.strictEqual(bytes.charCodeAt(1), 0x12);

        // Negative integer test (-1 => 0xFF 0xFF)
        let dbNeg = new node_forge.util.DataBuffer();
        dbNeg.putInt16Le(-1);
        let bytesNeg = dbNeg.getBytes();
        assert.strictEqual(bytesNeg.length, 2);
        assert.strictEqual(bytesNeg.charCodeAt(0), 0xFF);
        assert.strictEqual(bytesNeg.charCodeAt(1), 0xFF);

        done();
    });
});