let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[28].update', function(done) {
        const pool = node_forge.random.pools[28];
        // Reset the internal MD state to a known baseline.
        const md = pool.md;
        md.messageLength = 0;
        // fullMessageLength is typically an array of two 32‑bit words.
        md.fullMessageLength = [0, 0];

        // 1. Simple ASCII update (no encoding argument).
        const ret1 = pool.update('abc');
        assert.strictEqual(ret1, md, 'update should return the md object');
        assert.strictEqual(md.messageLength, 3, 'messageLength should be 3 after updating with "abc"');

        // 2. UTF‑8 encoded update with a non‑ASCII character.
        const beforeLen = md.messageLength;
        const ret2 = pool.update('é', 'utf8'); // 'é' is two bytes in UTF‑8.
        assert.strictEqual(ret2, md, 'update should still return the md object');
        assert.strictEqual(md.messageLength, beforeLen + 2, 'messageLength should increase by 2 for the UTF‑8 character "é"');

        done();
    });
});