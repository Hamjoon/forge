let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.md.algorithms.md5.create', function(done) {
        // Simple one‑shot MD5 hash
        const md = node_forge.md.md5.create();
        md.update('The quick brown fox jumps over the lazy dog');
        const digest = md.digest().toHex();
        assert.strictEqual(digest, '9e107d9d372bb6826bd81d3542a419d6');

        // Incremental updates should produce the same result
        const mdInc = node_forge.md.md5.create();
        mdInc.update('The quick brown fox ');
        mdInc.update('jumps over the lazy dog');
        const digestInc = mdInc.digest().toHex();
        assert.strictEqual(digestInc, '9e107d9d372bb6826bd81d3542a419d6');

        done();
    });
});