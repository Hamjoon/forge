let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.md.algorithms.md5.create', function(done) {
        // Known MD5 hash for "abc"
        const expected = '900150983cd24fb0d6963f7d28e17f72';

        // Simple one‑shot usage
        const md = node_forge.md.algorithms.md5.create();
        md.update('abc');
        const digest = md.digest();
        const hex = node_forge.util.bytesToHex(digest.getBytes());
        assert.strictEqual(hex, expected, 'MD5 of "abc" should match known value');

        // Incremental update usage (should produce the same result)
        const mdInc = node_forge.md.algorithms.md5.create();
        mdInc.update('a');
        mdInc.update('bc');
        const hexInc = node_forge.util.bytesToHex(mdInc.digest().getBytes());
        assert.strictEqual(hexInc, expected, 'Incremental MD5 updates should match one‑shot result');

        done();
    });
});