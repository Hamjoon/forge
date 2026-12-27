let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.toString', function(done) {
        // ASCII string test
        const ascii = 'Hello, World!';
        const asciiBinary = Buffer.from(ascii, 'utf8').toString('binary');
        const asciiBuf = node_forge.util.createBuffer(asciiBinary);
        assert.strictEqual(asciiBuf.toString(), ascii, 'ASCII conversion failed');

        // Unicode (multibyte) string test
        const unicode = 'Привет, 世界 🌍';
        const unicodeBinary = Buffer.from(unicode, 'utf8').toString('binary');
        const unicodeBuf = node_forge.util.createBuffer(unicodeBinary);
        assert.strictEqual(unicodeBuf.toString(), unicode, 'Unicode conversion failed');

        // Empty buffer test
        const emptyBuf = node_forge.util.createBuffer('');
        assert.strictEqual(emptyBuf.toString(), '', 'Empty buffer conversion failed');

        done();
    });
});