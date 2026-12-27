let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.generateSync', function(done) {
        // Small request – verify length and type
        const small = node_forge.random.generateSync(16);
        assert.strictEqual(typeof small, 'string');
        assert.strictEqual(small.length, 16);

        // Zero‑length request – should return an empty string
        const zero = node_forge.random.generateSync(0);
        assert.strictEqual(zero, '');

        // Large request (> 1 MiB) – ensure it still returns the correct length
        const largeCount = 1024 * 1024 + 10; // 1 MiB + 10 bytes
        const large = node_forge.random.generateSync(largeCount);
        assert.strictEqual(large.length, largeCount);

        // Two successive calls should produce different output
        const a = node_forge.random.generateSync(32);
        const b = node_forge.random.generateSync(32);
        assert.notStrictEqual(a, b, 'Two successive calls should not return identical bytes');

        done();
    });
});