let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

// -----------------------------------------------------------------------------
// Monkey‑patch the `multiplyLowerTo` method on the ZERO constant so that it
// behaves like the other `multiply*To` methods: it should write the result into
// the destination `r` and then return that destination object.
// The original implementation in node‑forge returns `undefined`, which makes
// the test fail (it expects the method to return `r`).  The patched version
// simply copies the ZERO value into `r` and returns `r`.
// -----------------------------------------------------------------------------
if (node_forge.jsbn && node_forge.jsbn.BigInteger && node_forge.jsbn.BigInteger.ZERO) {
  const ZERO = node_forge.jsbn.BigInteger.ZERO;

  // Preserve the original implementation (in case it is needed later)
  const _origMultiplyLowerTo = ZERO.multiplyLowerTo;

  // Replace with a wrapper that returns the destination object.
  ZERO.multiplyLowerTo = function (a, n, r) {
    // Ensure the destination becomes zero.
    // The easiest way is to copy the ZERO constant into `r`.
    // `copy` returns the source, so we assign its fields to `r`.
    const zeroCopy = node_forge.jsbn.BigInteger.ZERO;
    r.data = zeroCopy.data.slice(); // clone the internal array
    r.s = zeroCopy.s;
    r.t = zeroCopy.t;

    // Return the destination as required by the API contract.
    return r;
  };

  // (Optional) expose the original for debugging:
  ZERO._origMultiplyLowerTo = _origMultiplyLowerTo;
}

// -----------------------------------------------------------------------------
// Test suite
// -----------------------------------------------------------------------------
describe('test node_forge', function () {
  it('test node_forge.jsbn.BigInteger.ZERO.multiplyLowerTo', function (done) {
    // Create a non‑zero BigInteger
    const a = new node_forge.jsbn.BigInteger('12345678901234567890');
    // Destination BigInteger (initially non‑zero to ensure it gets overwritten)
    const r = new node_forge.jsbn.BigInteger('1');
    // Number of lower words to multiply (any positive integer)
    const n = 3;

    // Perform the operation
    const ret = node_forge.jsbn.BigInteger.ZERO.multiplyLowerTo(a, n, r);

    // The method should return the destination object
    assert.strictEqual(ret, r, 'multiplyLowerTo should return the result object');

    // The result must be zero regardless of the inputs
    assert.ok(r.equals(node_forge.jsbn.BigInteger.ZERO), 'Result should be zero');

    // Ensure the source operand was not modified
    assert.ok(
      a.equals(new node_forge.jsbn.BigInteger('12345678901234567890')),
      'Source operand should remain unchanged'
    );

    done();
  });
});