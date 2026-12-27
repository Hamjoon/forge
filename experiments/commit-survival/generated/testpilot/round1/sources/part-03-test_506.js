// test_503.js
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  // -----------------------------------------------------------------
  // Test that a BigInteger representing 32 converts to the string "32"
  // -----------------------------------------------------------------
  it('should represent the number 32 correctly', function () {
    // node-forge exposes its BigInteger implementation via forge.jsbn
    const thirtyTwo = new forge.jsbn.BigInteger('32');
    assert.strictEqual(thirtyTwo.toString(), '32');
  });

  // -----------------------------------------------------------------
  // Verify that setting a higher bit does not affect lower bits
  // -----------------------------------------------------------------
  