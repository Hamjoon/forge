let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.isEmpty', function(done) {
        // Create an empty DataBuffer
        let emptyBuf = node_forge.util.createBuffer();
        // isEmpty should return true for a newly created empty buffer
        assert.strictEqual(emptyBuf.isEmpty(), true, 'Empty buffer should be reported as empty');

        // Add a byte to the buffer
        emptyBuf.putByte(0x01);
        // Now isEmpty should return false
        assert.strictEqual(emptyBuf.isEmpty(), false, 'Buffer with data should not be reported as empty');

        // Create a buffer initialized with data
        let dataBuf = node_forge.util.createBuffer('test');
        // isEmpty should be false for a buffer that starts with data
        assert.strictEqual(dataBuf.isEmpty(), false, 'Buffer initialized with data should not be reported as empty');

        done();
    });
});