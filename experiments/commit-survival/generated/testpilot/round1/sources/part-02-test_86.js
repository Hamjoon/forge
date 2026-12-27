let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.binary.raw.encode', function(done) {
        // Basic ASCII test
        const asciiInput = [72, 101, 108, 108, 111]; // "Hello"
        const asciiExpected = 'Hello';
        const asciiResult = node_forge.util.binary.raw.encode(asciiInput);
        assert.strictEqual(asciiResult, asciiExpected, 'ASCII encoding failed');

        // Empty array test
        const emptyResult = node_forge.util.binary.raw.encode([]);
        assert.strictEqual(emptyResult, '', 'Empty array should encode to empty string');

        // Non‑ASCII / extended byte values test
        const extendedInput = [0, 255, 128, 65]; // includes null, 0xFF, 0x80, 'A'
        const extendedExpected = String.fromCharCode(0, 255, 128, 65);
        const extendedResult = node_forge.util.binary.raw.encode(extendedInput);
        assert.strictEqual(extendedResult, extendedExpected, 'Extended byte values encoding failed');

        done();
    });
});