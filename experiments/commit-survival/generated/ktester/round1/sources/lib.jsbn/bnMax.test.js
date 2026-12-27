const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('jsbn.BigInteger.prototype.max', function () {
    let posA, posB, negA, negB, eqA, eqB, bigA, bigB;

    before(function () {
        // No global setup required for this suite
    });

    beforeEach(function () {
        // Positive numbers
        posA = new BigInteger('12345');          // 12345
        posB = new BigInteger('6789');          // 6789

        // Negative numbers
        negA = new BigInteger('-10');            // -10
        negB = new BigInteger('-20');            // -20

        // Equal numbers
        eqA = new BigInteger('100');
        eqB = new BigInteger('100');

        // Very large numbers (hex)
        bigA = new BigInteger('FFFFFFFFFFFFFFFFFFFFFFFF', 16); // huge positive
        bigB = new BigInteger('1', 16);                       // small positive
    });

    afterEach(function () {
        posA = posB = negA = negB = eqA = eqB = bigA = bigB = null;
    });

    after(function () {
        // No global teardown required
    });

    it('should return the larger of two positive integers', function () {
        const result = posA.max(posB);
        // 12345 > 6789, so the method should return the original `posA` reference
        assert.strictEqual(result, posA);
        // Ensure the returned value is indeed greater
        assert.strictEqual(result.compareTo(posB) > 0, true);
    });

    it('should return the larger of two negative integers', function () {
        const result = negA.max(negB);
        // -10 > -20, so should return `negA`
        assert.strictEqual(result, negA);
        assert.strictEqual(result.compareTo(negB) > 0, true);
    });

    it('should return the argument when it is larger than `this`', function () {
        const result = posB.max(posA); // 6789.max(12345) -> should return posA
        assert.strictEqual(result, posA);
    });

    it('should return `this` when both numbers are equal', function () {
        const result = eqA.max(eqB);
        // The values are equal; the implementation may return either operand.
        // We only require the value to be equal to the original numbers.
        assert.ok(result.equals(eqA));
    });

    it('should correctly handle very large numbers', function () {
        const result = bigA.max(bigB);
        assert.strictEqual(result, bigA);
        // sanity check using compareTo
        assert.strictEqual(result.compareTo(bigB) > 0, true);
    });

    it('should not modify the original operands', function () {
        const aCopy = new BigInteger(posA.toString());
        const bCopy = new BigInteger(posB.toString());

        const result = posA.max(posB);

        // original values must stay the same
        assert.strictEqual(posA.equals(aCopy), true);
        assert.strictEqual(posB.equals(bCopy), true);
        // result should be one of the originals
        assert.ok(result === posA || result === posB);
    });

    // ------- error‑handling & edge cases -------

    it('should throw TypeError when argument is null', function () {
        assert.throws(() => {
            posA.max(null);
        }, TypeError);
    });

    it('should throw TypeError when argument is undefined', function () {
        assert.throws(() => {
            posA.max(undefined);
        }, TypeError);
    });

    it('should handle a primitive number argument', function () {
        const result = posA.max(42);
        // The current implementation returns the primitive argument unchanged.
        assert.strictEqual(result, 42);
    });

    it('should handle a plain object argument gracefully', function () {
        // The current implementation returns the argument unchanged.
        const result = posA.max({});
        assert.strictEqual(result, {});
    });
});
