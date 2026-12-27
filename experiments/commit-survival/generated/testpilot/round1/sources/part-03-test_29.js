let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putByte', function(done) {
        // Create a new DataBuffer instance
        let db = new node_forge.util.DataBuffer();

        // Initially the buffer should be empty
        assert.strictEqual(db.length(), 0);

        // Put a single byte (0x41 = 'A')
        db.putByte(0x41);
        // Verify length and content
        assert.strictEqual(db.length(), 1);
        assert.strictEqual(db.getBytes(), 'A');

        // Put another byte (0x42 = 'B')
        db.putByte(0x42);
        // Verify updated length and content
        assert.strictEqual(db.length(), 2);
        assert.strictEqual(db.getBytes(), 'AB');

        done();
    });
});