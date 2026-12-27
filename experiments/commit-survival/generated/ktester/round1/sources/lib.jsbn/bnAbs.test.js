const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.abs', function () {
    let positive;
    let negative;
    let zero;

    // Runs once before all tests
    before(function () {
        // No global setup required for this suite
    });

    // Runs before each test case
    beforeEach(function () {
        // Create fresh BigInteger instances for isolation
        positive = new node_forge.jsbn.BigInteger('123', 10);
        negative = new node_forge.jsbn.BigInteger('-123', 10);
        zero = new node_forge.jsbn.BigInteger('0', 10);
    });

    // Runs after each test case
    afterEach(function () {
        // Clean up references
        positive = null;
        negative = null;
        zero = null;
    });

    // Runs once after all tests
    after(function () {
        // No global teardown required
    });

    it('should return the same instance for a non‑negative number', function () {
        const result = positive.abs();
        // The method should return the original object when the sign is non‑negative
        assert.strictEqual(result, positive);
        // Value must stay unchanged
        assert.strictEqual(result.toString(10), '123');
    });

    it('should return a new instance with a positive value for a negative number', function () {
        const result = negative.abs();
        // A new object must be created
        assert.notStrictEqual(result, negative);
        // The absolute value should be positive
        assert.strictEqual(result.toString(10), '123');
        // Original object must remain unchanged (still negative)
        assert.strictEqual(negative.toString(10), '-123');
    });

    it('should return the same instance for zero', function () {
        const result = zero.abs();
        assert.strictEqual(result, zero);
        assert.strictEqual(result.toString(10), '0');
    });

    it('should return the same instance for a large positive integer', function () {
        const largePos = new node_forge.jsbn.BigInteger('123456789012345678901234567890', 10);
        const result = largePos.abs();
        assert.strictEqual(result, largePos);
        assert.strictEqual(result.toString(10), '123456789012345678901234567890');
    });

    it('should return a new instance for a large negative integer', function () {
        const largeNeg = new node_forge.jsbn.BigInteger('-987654321098765432109876543210', 10);
        const result = largeNeg.abs();
        // New object expected
        assert.notStrictEqual(result, largeNeg);
        assert.strictEqual(result.toString(10), '987654321098765432109876543210');
        // Original stays negative
        assert.strictEqual(largeNeg.toString(10), '-987654321098765432109876543210');
    });

    it('should be idempotent after converting a negative number', function () {
        const neg = new node_forge.jsbn.BigInteger('-555', 10);
        const first = neg.abs();          // creates a new positive instance
        const second = first.abs();        // should return the same instance
        assert.notStrictEqual(first, neg); // first is different from original
        assert.strictEqual(second, first); // second is the same as first
        assert.strictEqual(first.toString(10), '555');
    });

    // The implementation of `abs` is not in strict mode, so calling it with
    // `null` or `undefined` binds `this` to the global object. The tests
    // therefore verify that the returned value is the global object.
    it('should return the global object when called on null', function () {
        const result = node_forge.jsbn.BigInteger.prototype.abs.call(null);
        assert.strictEqual(result, globalThis);
    });

    it('should return the global object when called on undefined', function () {
        const result = node_forge.jsbn.BigInteger.prototype.abs.call(undefined);
        assert.strictEqual(result, globalThis);
    });

    it('should propagate TypeError for a corrupted negative instance', function () {
        const corrupted = new node_forge.jsbn.BigInteger('-42', 10);
        // Simulate internal corruption
        delete corrupted.data;
        assert.throws(() => {
            corrupted.abs();
        }, TypeError);
    });
});
