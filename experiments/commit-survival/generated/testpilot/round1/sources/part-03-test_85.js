let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.text.utf8.encode', function(done) {
        // Simple UTF‑8 encoding: the check‑mark character (U+2713) should become e2 9c 93
        let buf1 = node_forge.util.createBuffer();
        node_forge.util.text.utf8.encode('✓', buf1);
        assert.strictEqual(buf1.toHex(), 'e29c93');

        // Encoding with an explicit offset: write "AB" starting at position 2 of a pre‑filled buffer
        let buf2 = node_forge.util.createBuffer('AAAA'); // 0x41 0x41 0x41 0x41
        node_forge.util.text.utf8.encode('AB', buf2, 2); // overwrite bytes 2 and 3
        // Expected result: "AAAB" (0x41 0x41 0x41 0x42)
        assert.strictEqual(buf2.getBytes(), 'AAAB');

        done();
    });
});