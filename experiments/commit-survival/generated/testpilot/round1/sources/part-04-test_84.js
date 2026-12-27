let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.binary.hex.decode', function(done) {
        // Simple decode returning a binary string
        const resultString = node_forge.util.binary.hex.decode('616263');
        assert.strictEqual(resultString, 'abc', 'Hex "616263" should decode to "abc"');

        // Decode into a Uint8Array with explicit offset
        const outArray = new Uint8Array(5);
        // Fill with a known pattern to ensure offset works correctly
        outArray.set([0, 0, 0, 0, 0]);
        node_forge.util.binary.hex.decode('646566', outArray, 2); // "def" -> [100,101,102]
        // Expected array: [0,0,100,101,102]
        const expected = new Uint8Array([0, 0, 100, 101, 102]);
        assert.deepStrictEqual(outArray, expected, 'Decoded bytes should be placed at the correct offset');

        done();
    });
});