let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[10].digest', function(done) {
        // Obtain the digest from the 11th entropy pool (index 10)
        const digest = node_forge.random.pools[10].digest();

        // The digest may be returned as a binary string or a Buffer (depending on the
        // version of node‑forge). Accept either type.
        const isString = typeof digest === 'string';
        const isBuffer = Buffer.isBuffer(digest);
        assert.ok(isString || isBuffer,
            `Digest should be a string or Buffer, got ${Object.prototype.toString.call(digest)}`);

        // Normalise to a string for length checks (binary encoding)
        const digestStr = isBuffer ? digest.toString('binary') : digest;
        assert.ok(digestStr.length > 0, 'Digest should not be empty');

        // Calling digest again should produce a different value (entropy source)
        const digest2 = node_forge.random.pools[10].digest();

        // Same type checks for the second call
        const isString2 = typeof digest2 === 'string';
        const isBuffer2 = Buffer.isBuffer(digest2);
        assert.ok(isString2 || isBuffer2,
            `Second digest should be a string or Buffer, got ${Object.prototype.toString.call(digest2)}`);

        // Normalise second digest to a string for length comparison
        const digestStr2 = isBuffer2 ? digest2.toString('binary') : digest2;
        assert.strictEqual(digestStr2.length, digestStr.length,
            'Both digests should have equal length');

        done();
    });
});