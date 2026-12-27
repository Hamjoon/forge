// test_node_forge.js
const mocha = require('mocha');
const { describe, it } = mocha;
const assert = require('assert');
const node_forge = require('node-forge');

describe('test node_forge', function () {
  it(0);

    // Verify that the result is still ZERO.
    // BigInteger.compareTo returns 0 when the numbers are equal.
    assert.strictEqual(cleared.compareTo(node_forge.jsbn.BigInteger.ZERO), 0,
      'ZERO.clearBit should still be ZERO');

    // Alternatively you could compare the string representation:
    // assert.strictEqual(cleared.toString(), '0');
  });
});