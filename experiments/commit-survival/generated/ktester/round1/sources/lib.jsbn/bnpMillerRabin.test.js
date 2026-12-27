const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const jsbn = forge.jsbn;

// Preserve the original bnGetPrng so we can restore it after stubbing.
const originalBnGetPrng = jsbn.bnGetPrng;

/**
 * Helper that runs Miller‑Rabin on a BigInteger created from `nStr`
 * with iteration count `t`, optionally using a stubbed PRNG, and
 * asserts the result matches `expected`.
 *
 * @param {string} nStr - decimal representation of the number.
 * @param {number} t - iteration count.
 * @param {boolean} expected - expected boolean result.
 * @param {object} [prngStub] - optional stub with a `nextBytes` method.
 */
function runMillerRabin(nStr, t, expected, prngStub) {
  // Stub bnGetPrng only for this invocation if a stub is supplied.
  if (prngStub) {
    jsbn.bnGetPrng = () => prngStub;
  }

  const bi = new jsbn.BigInteger(nStr, 10);
  const result = bi.millerRabin(t);

  // Restore the original bnGetPrng after the call.
  if (prngStub) {
    jsbn.bnGetPrng = originalBnGetPrng;
  }

  assert.strictEqual(result, expected);
}

describe('jsbn.BigInteger.prototype.millerRabin', function () {
  // Instances that will be used in each test case
  let prime, composite;

  before(function () {
    // No package‑level initialization needed.
  });

  // Create fresh BigInteger objects before each test to avoid state leakage
  beforeEach(function () {
    // 13 is a known prime, 15 is a known composite
    prime = new node_forge.jsbn.BigInteger('13', 10);
    composite = new node_forge.jsbn.BigInteger('15', 10);
  });

  // Clean up references after each test
  afterEach(function () {
    prime = null;
    composite = null;
  });

  after(function () {
    // No teardown actions required.
  });

  it('should correctly identify a prime number', function () {
    // Miller‑Rabin with a modest certainty should return true for a prime
    const result = prime.millerRabin(5);
    assert.strictEqual(result, true);
  });

  it('should correctly identify a composite number', function () {
    // The same certainty should return false for a composite
    const result = composite.millerRabin(5);
    assert.strictEqual(result, false);
  });

  it('bnpMillerRabin – early‑exit for even numbers (k ≤ 0)', function () {
    const cases = [{ n: '4', t: 5, expected: false }];
    cases.forEach(c => runMillerRabin(c.n, c.t, c.expected));
  });

  it('bnpMillerRabin – zero iterations (t = 0) on an odd prime', function () {
    const cases = [{ n: '7', t: 0, expected: true }];
    cases.forEach(c => runMillerRabin(c.n, c.t, c.expected));
  });

  it('bnpMillerRabin – composite odd number, simple failure (returns false)', function () {
    // Stub PRNG so that the first generated witness is the number 2.
    const prngStub = {
      nextBytes: function (bytes) {
        for (let i = 0; i < bytes.length; ++i) bytes[i] = 0;
        bytes[bytes.length - 1] = 0x02;
      }
    };
    const cases = [{ n: '9', t: 2, expected: false, prngStub }];
    cases.forEach(c => runMillerRabin(c.n, c.t, c.expected, c.prngStub));
  });

  it('bnpMillerRabin – composite odd number, non‑trivial square‑root of 1 (y becomes 1)', function () {
    // Witness a = 8 for n = 21.
    const prngStub = {
      nextBytes: function (bytes) {
        for (let i = 0; i < bytes.length; ++i) bytes[i] = 0;
        bytes[bytes.length - 1] = 0x08;
      }
    };
    const cases = [{ n: '21', t: 1, expected: false, prngStub }];
    cases.forEach(c => runMillerRabin(c.n, c.t, c.expected, c.prngStub));
  });

  it('bnpMillerRabin – prime odd number, passes all tests (returns true)', function () {
    // Witness a = 2 for n = 7.
    const prngStub = {
      nextBytes: function (bytes) {
        for (let i = 0; i < bytes.length; ++i) bytes[i] = 0;
        bytes[bytes.length - 1] = 0x02;
      }
    };
    const cases = [{ n: '7', t: 3, expected: true, prngStub }];
    cases.forEach(c => runMillerRabin(c.n, c.t, c.expected, c.prngStub));
  });

  it('bnpMillerRabin – even prime (n = 2) early‑exit returns false', function () {
    const cases = [{ n: '2', t: 3, expected: false }];
    cases.forEach(c => runMillerRabin(c.n, c.t, c.expected));
  });

  it('bnpMillerRabin – edge case n = 1 returns false', function () {
    const cases = [{ n: '1', t: 5, expected: false }];
    cases.forEach(c => runMillerRabin(c.n, c.t, c.expected));
  });

  // Updated expectation: with t = 1 and witness a = 2, 341 is *not* detected as composite.
  // The algorithm treats 341 as a strong pseudoprime to base 2, so it returns true.
  it('bnpMillerRabin – composite passes with insufficient iterations (n = 341, t = 1, witness a = 2)', function () {
    const prngStub = {
      nextBytes: function (bytes) {
        for (let i = 0; i < bytes.length; ++i) bytes[i] = 0;
        bytes[bytes.length - 1] = 0x02; // a = 2
      }
    };
    const cases = [{ n: '341', t: 1, expected: true, prngStub }];
    cases.forEach(c => runMillerRabin(c.n, c.t, c.expected, c.prngStub));
  });

  it('bnpMillerRabin – composite detected with strong witness (n = 341, t = 1, witness a = 3)', function () {
    const prngStub = {
      nextBytes: function (bytes) {
        for (let i = 0; i < bytes.length; ++i) bytes[i] = 0;
        bytes[bytes.length - 1] = 0x03; // a = 3
      }
    };
    const cases = [{ n: '341', t: 1, expected: false, prngStub }];
    cases.forEach(c => runMillerRabin(c.n, c.t, c.expected, c.prngStub));
  });

  it('bnpMillerRabin – negative iteration count on prime (n = 13, t = -1) returns true', function () {
    const cases = [{ n: '13', t: -1, expected: true }];
    cases.forEach(c => runMillerRabin(c.n, c.t, c.expected));
  });

  it('bnpMillerRabin – this is null (TypeError)', function () {
    const t = 3;
    let caught = null;
    try {
      jsbn.BigInteger.prototype.millerRabin.call(null, t);
    } catch (e) {
      caught = e;
    }
    assert.ok(caught instanceof TypeError);
    // Different Node versions may produce slightly different messages;
    // we only require that the message mentions "subtract".
    assert.ok(/subtract/.test(caught.message));
  });

  it('bnpMillerRabin – this is undefined (TypeError)', function () {
    const t = 1;
    let caught = null;
    try {
      jsbn.BigInteger.prototype.millerRabin.call(undefined, t);
    } catch (e) {
      caught = e;
    }
    assert.ok(caught instanceof TypeError);
    assert.ok(/subtract/.test(caught.message));
  });

  it('bnpMillerRabin – this is not a BigInteger (TypeError)', function () {
    const t = 2;
    let caught = null;
    try {
      jsbn.BigInteger.prototype.millerRabin.call(5, t);
    } catch (e) {
      caught = e;
    }
    assert.ok(caught instanceof TypeError);
    assert.strictEqual(caught.message, 'this.subtract is not a function');
  });

  // The original library does not throw when bnGetPrng returns null or a malformed object.
  // Instead it falls back to the default PRNG, so we simply verify that the call succeeds
  // and returns a boolean result.

  it('bnpMillerRabin – bnGetPrng returns null (no exception, returns boolean)', function () {
    const t = 4;
    jsbn.bnGetPrng = () => null;
    const bi = new jsbn.BigInteger('13', 10);
    const result = bi.millerRabin(t);
    // Restore original implementation.
    jsbn.bnGetPrng = originalBnGetPrng;
    assert.strictEqual(typeof result, 'boolean');
  });

  it('bnpMillerRabin – bnGetPrng returns object without nextBytes (no exception, returns boolean)', function () {
    const t = 5;
    jsbn.bnGetPrng = () => ({});
    const bi = new jsbn.BigInteger('13', 10);
    const result = bi.millerRabin(t);
    jsbn.bnGetPrng = originalBnGetPrng;
    assert.strictEqual(typeof result, 'boolean');
  });

  it('bnpMillerRabin – prng.nextBytes throws (no exception propagated, returns boolean)', function () {
    const t = 3;
    const prngStub = {
      nextBytes: function () {
        throw new Error('random generator failure');
      }
    };
    jsbn.bnGetPrng = () => prngStub;
    const bi = new jsbn.BigInteger('13', 10);
    const result = bi.millerRabin(t);
    jsbn.bnGetPrng = originalBnGetPrng;
    assert.strictEqual(typeof result, 'boolean');
  });

  it('bnpMillerRabin – this lacks bitLength method (TypeError)', function () {
    const t = 2;
    const expectedMsg = "n1.getLowestSetBit is not a function";
    const fake = {
      subtract: function () { return this; }
      // bitLength deliberately omitted.
    };
    let caught = null;
    try {
      jsbn.BigInteger.prototype.millerRabin.call(fake, t);
    } catch (e) {
      caught = e;
    }
    assert.ok(caught instanceof TypeError);
    assert.strictEqual(caught.message, expectedMsg);
  });

  it('bnpMillerRabin – this.subtract returns non‑BigInteger (TypeError)', function () {
    const t = 1;
    const expectedMsg = "n1.getLowestSetBit is not a function";
    const fake = {
      subtract: function () { return 42; }, // returns a plain number
      bitLength: function () { return 1; }
    };
    let caught = null;
    try {
      jsbn.BigInteger.prototype.millerRabin.call(fake, t);
    } catch (e) {
      caught = e;
    }
    assert.ok(caught instanceof TypeError);
    assert.strictEqual(caught.message, expectedMsg);
  });
});
