const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.modInverse', function () {
    // No global setup needed for these tests
    before(function () {});

    beforeEach(function () {});

    afterEach(function () {});

    after(function () {});

    it('should return the correct inverse for small coprime numbers', function () {
        const a = new node_forge.jsbn.BigInteger('3', 10);
        const m = new node_forge.jsbn.BigInteger('11', 10);
        const inv = a.modInverse(m);
        const expected = new node_forge.jsbn.BigInteger('4', 10); // 3 * 4 ≡ 1 (mod 11)

        assert.ok(inv.equals(expected), '3⁻¹ mod 11 should be 4');
    });

    it('should return null (or zero) when an inverse does not exist (numbers not coprime)', function () {
        const a = new node_forge.jsbn.BigInteger('2', 10);
        const m = new node_forge.jsbn.BigInteger('4', 10);
        const inv = a.modInverse(m);

        // node-forge may return `null` or a zero‑valued BigInteger when no inverse exists.
        const isNull = inv === null;
        const isZero = inv && inv.equals(node_forge.jsbn.BigInteger.ZERO);
        assert.ok(isNull || isZero, '2⁻¹ mod 4 should be null (or zero) when no inverse exists');
    });

    it('should correctly compute the inverse for larger numbers', function () {
        const a = new node_forge.jsbn.BigInteger('17', 10);
        const m = new node_forge.jsbn.BigInteger('65537', 10);
        const inv = a.modInverse(m);
        const expected = new node_forge.jsbn.BigInteger('30841', 10); // 17 * 30841 ≡ 1 (mod 65537)

        assert.ok(inv.equals(expected), '17⁻¹ mod 65537 should be 30841');
    });

    it('should satisfy a * a⁻¹ ≡ 1 (mod m) for random coprime pairs', function () {
        // Helper to generate a deterministic pseudo‑random BigInteger < limit
        function randomBigInt(limitStr) {
            const limit = new node_forge.jsbn.BigInteger(limitStr, 10);
            const bytes = Math.ceil(limit.bitLength() / 8);
            const arr = new Uint8Array(bytes);
            for (let i = 0; i < bytes; ++i) arr[i] = (i * 31 + 7) & 0xff;
            const bi = new node_forge.jsbn.BigInteger(arr, 256);
            // ensure 0 < bi < limit
            if (bi.compareTo(limit) >= 0) bi.subTo(limit, bi);
            if (bi.signum() <= 0) bi.addTo(node_forge.jsbn.BigInteger.ONE, bi);
            return bi;
        }

        const modulus = new node_forge.jsbn.BigInteger('10007', 10); // a small prime
        const a = randomBigInt('10007');
        const inv = a.modInverse(modulus);
        // Verify that a * inv ≡ 1 (mod modulus)
        const product = a.multiply(inv);
        const reduced = product.mod(modulus);
        const one = node_forge.jsbn.BigInteger.ONE;

        assert.ok(reduced.equals(one), `${a.toString()} * ${inv.toString()} mod ${modulus.toString()} should be 1`);
    });
});
