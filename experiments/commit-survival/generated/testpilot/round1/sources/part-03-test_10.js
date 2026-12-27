let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.getByte', function(done) {
        // Create a ByteBuffer containing the string "ABC"
        var buf = node_forge.util.createBuffer('ABC');

        // Read each byte sequentially
        var b1 = buf.getByte(); // 'A' -> 65
        var b2 = buf.getByte(); // 'B' -> 66
        var b3 = buf.getByte(); // 'C' -> 67
        var b4 = buf.getByte(); // no more data -> null

        // Verify the returned values
        assert.strictEqual(b1, 65);
        assert.strictEqual(b2, 66);
        assert.strictEqual(b3, 67);
        assert.strictEqual(b4, null);

        done();
    });
});