let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.isEmpty', function(done) {
        // A newly created DataBuffer should be empty
        let emptyBuf = new node_forge.util.DataBuffer();
        assert.strictEqual(emptyBuf.isEmpty(), true, 'A new DataBuffer must be empty');

        // After adding a byte it should no longer be empty
        emptyBuf.putByte(0x00);
        assert.strictEqual(emptyBuf.isEmpty(), false, 'DataBuffer with a byte must not be empty');

        // A DataBuffer constructed with initial data should also be non‑empty
        let dataBuf = new node_forge.util.DataBuffer('hello');
        assert.strictEqual(dataBuf.isEmpty(), false, 'DataBuffer initialized with data must not be empty');

        done();
    });
});