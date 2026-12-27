let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putBuffer', function(done) {
        // Create a DataBuffer and add initial data
        const db = new node_forge.util.DataBuffer();
        db.putBytes('hello');

        // Create a Node.js Buffer with additional data
        const extra = Buffer.from(' world');

        // Append the Node.js Buffer to the DataBuffer
        db.putBuffer(extra);

        // Verify that the DataBuffer now contains the concatenated string
        const result = db.getBytes();
        assert.strictEqual(result, 'hello world');

        done();
    });
});