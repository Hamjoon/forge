let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.rc2.expandKey', function(done) {
        // Prepare a simple key as a string and as a forge buffer
        const keyString = 'testkey';
        const keyBuffer = node_forge.util.createBuffer(keyString);

        // Expand the key using the default effective key bits (128)
        const expandedFromString = node_forge.rc2.expandKey(keyString);
        const expandedFromBuffer = node_forge.rc2.expandKey(keyBuffer);

        // The expanded key should be 128 bytes long
        assert.strictEqual(expandedFromString.length(), 128);
        assert.strictEqual(expandedFromBuffer.length(), 128);

        // Expanding from a string and from a buffer should give identical results
        assert.strictEqual(expandedFromString.bytes(), expandedFromBuffer.bytes());

        // Expanding with a different effective key size should produce a different result
        const expandedWith64Bits = node_forge.rc2.expandKey(keyString, 64);
        assert.strictEqual(expandedWith64Bits.length(), 128);
        assert.notStrictEqual(expandedWith64Bits.bytes(), expandedFromString.bytes());

        done();
    });
});