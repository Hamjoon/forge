let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.getByte', function(done) {
        // Create a DataBuffer containing the ASCII string "ABC"
        const buffer = node_forge.util.createBuffer('ABC', 'utf8');

        // getByte should return the numeric byte values in order
        assert.strictEqual(buffer.getByte(), 65); // 'A'
        assert.strictEqual(buffer.getByte(), 66); // 'B'
        assert.strictEqual(buffer.getByte(), 67); // 'C'

        // Once all bytes are consumed, getByte should return undefined
        assert.strictEqual(buffer.getByte(), undefined);

        done();
    });
});