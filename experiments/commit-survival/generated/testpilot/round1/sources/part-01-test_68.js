let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.truncate', function(done) {
        // Create a DataBuffer and add some data
        var db = new node_forge.util.DataBuffer();
        db.putBytes('HelloWorld');

        // Truncate to a smaller size and verify the content
        db.truncate(5);
        assert.strictEqual(db.getBytes(), 'Hello');

        // Truncate to zero length and verify the buffer is empty
        db.truncate(0);
        assert.strictEqual(db.getBytes(), '');

        // Add new data and truncate with a count larger than the buffer length
        db.putBytes('ABC');
        db.truncate(10); // should have no effect because 10 > current length
        assert.strictEqual(db.getBytes(), 'ABC');

        done();
    });
});