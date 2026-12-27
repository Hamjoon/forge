let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.toHex', function(done) {
        // Simple ASCII string: "ABC" -> 41 42 43
        var buf = node_forge.util.createBuffer('ABC', 'utf8');
        assert.strictEqual(buf.toHex(), '414243');

        // Binary data with null, high‑byte, and arbitrary values
        var raw = String.fromCharCode(0x00, 0xFF, 0x10, 0xAB);
        var buf2 = node_forge.util.createBuffer(raw, 'binary');
        assert.strictEqual(buf2.toHex(), '00ff10ab');

        // Empty buffer should produce an empty string
        var empty = node_forge.util.createBuffer();
        assert.strictEqual(empty.toHex(), '');

        done();
    });
});