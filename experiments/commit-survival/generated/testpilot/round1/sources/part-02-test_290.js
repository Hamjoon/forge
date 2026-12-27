let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.md.algorithms.md5.create', function(done) {
        // Helper to get hex string from a digest buffer
        function digestHex(md) {
            return md.digest().toHex();
        }

        // 1. Known vector: empty string
        let mdEmpty = node_forge.md.md5.create();
        mdEmpty.update('');
        let emptyHex = digestHex(mdEmpty);
        assert.strictEqual(emptyHex, 'd41d8cd98f00b204e9800998ecf8427e',
            'MD5 of empty string should match known value');

        // 2. Known vector: "The quick brown fox jumps over the lazy dog"
        let mdFull = node_forge.md.md5.create();
        mdFull.update('The quick brown fox jumps over the lazy dog');
        let fullHex = digestHex(mdFull);
        assert.strictEqual(fullHex, '9e107d9d372bb6826bd81d3542a419d6',
            'MD5 of full sentence should match known value');

        // 3. Incremental update should produce same result as single update
        let mdInc = node_forge.md.md5.create();
        mdInc.update('The quick brown fox ');
        mdInc.update('jumps over the lazy dog');
        let incHex = digestHex(mdInc);
        assert.strictEqual(incHex, fullHex,
            'Incremental MD5 updates should match single update result');

        // 4. Verify that calling digest does not alter the original digest result
        // (i.e., repeated calls give the same value)
        let mdRepeat = node_forge.md.md5.create();
        mdRepeat.update('repeat test');
        let first = mdRepeat.digest().toHex();
        // Reset by starting a new digest
        mdRepeat.start();
        mdRepeat.update('repeat test');
        let second = mdRepeat.digest().toHex();
        assert.strictEqual(first, second,
            'Digest after restart should be identical to first digest');

        done();
    });
});