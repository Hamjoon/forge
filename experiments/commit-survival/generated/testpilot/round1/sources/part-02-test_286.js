let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.asn1.integerToDer', function(done) {
        // 8‑bit range
        let buf8Pos = node_forge.asn1.integerToDer(0x7F); // 127
        assert.strictEqual(buf8Pos.length(), 1);
        assert.strictEqual(buf8Pos.toHex(), '7f');

        let buf8Neg = node_forge.asn1.integerToDer(-0x80); // -128
        assert.strictEqual(buf8Neg.length(), 1);
        assert.strictEqual(buf8Neg.toHex(), '80');

        // 16‑bit range
        let buf16Pos = node_forge.asn1.integerToDer(0x7FFF); // 32767
        assert.strictEqual(buf16Pos.length(), 2);
        assert.strictEqual(buf16Pos.toHex(), '7fff');

        let buf16Neg = node_forge.asn1.integerToDer(-0x8000); // -32768
        assert.strictEqual(buf16Neg.length(), 2);
        assert.strictEqual(buf16Neg.toHex(), '8000');

        // 24‑bit range
        let buf24Pos = node_forge.asn1.integerToDer(0x7FFFFF); // 8388607
        assert.strictEqual(buf24Pos.length(), 3);
        assert.strictEqual(buf24Pos.toHex(), '7fffff');

        let buf24Neg = node_forge.asn1.integerToDer(-0x800000); // -8388608
        assert.strictEqual(buf24Neg.length(), 3);
        assert.strictEqual(buf24Neg.toHex(), '800000');

        // 32‑bit range
        let buf32Pos = node_forge.asn1.integerToDer(0x7FFFFFFF); // 2147483647
        assert.strictEqual(buf32Pos.length(), 4);
        assert.strictEqual(buf32Pos.toHex(), '7fffffff');

        let buf32Neg = node_forge.asn1.integerToDer(-0x80000000); // -2147483648
        assert.strictEqual(buf32Neg.length(), 4);
        assert.strictEqual(buf32Neg.toHex(), '80000000');

        // Out‑of‑range should throw
        try {
            node_forge.asn1.integerToDer(0x80000000); // 2147483648, too large
            // If we get here, the test should fail
            assert.fail('Expected error was not thrown');
        } catch (err) {
            assert.strictEqual(err.message, 'Integer too large; max is 32-bits.');
            assert.strictEqual(err.integer, 0x80000000);
        }

        done();
    });
});