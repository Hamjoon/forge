let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putBytes', function(done) {
        // Shortcut to the DataBuffer constructor
        const DataBuffer = node_forge.util.DataBuffer;

        // 1. Basic usage without encoding – should treat the string as binary data
        const db1 = new DataBuffer();
        db1.putBytes('abc');
        assert.strictEqual(db1.length(), 3, 'Length should be 3 after putting "abc"');
        assert.strictEqual(db1.getBytes(), 'abc', 'Buffer content should be "abc"');

        // 2. Using hex encoding – the same bytes should be produced
        const db2 = new DataBuffer();
        db2.putBytes('616263', 'hex'); // hex for "abc"
        assert.strictEqual(db2.length(), 3, 'Length should be 3 after putting hex "616263"');
        assert.strictEqual(db2.getBytes(), 'abc', 'Hex input should result in "abc"');

        // 3. Chaining calls – putBytes should return the DataBuffer instance
        const db3 = new DataBuffer();
        const ret = db3.putBytes('a').putBytes('b', 'utf8');
        assert.strictEqual(ret, db3, 'putBytes should be chainable and return the same instance');
        assert.strictEqual(db3.length(), 2, 'Length should be 2 after chaining two puts');
        assert.strictEqual(db3.getBytes(), 'ab', 'Chained puts should result in "ab"');

        // 4. Mixing encodings in a single buffer
        const db4 = new DataBuffer();
        db4.putBytes('78', 'hex'); // 'x'
        db4.putBytes('y');         // binary string
        db4.putBytes('7A', 'hex'); // 'z'
        assert.strictEqual(db4.getBytes(), 'xyz', 'Mixed encodings should produce "xyz"');
        assert.strictEqual(db4.length(), 3, 'Length should be 3 for "xyz"');

        done();
    });
});