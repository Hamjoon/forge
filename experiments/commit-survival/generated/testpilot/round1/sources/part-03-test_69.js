let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.hexToBytes', function (done) {
    // Helper to compare round‑trip hex ↔ bytes, taking into account that
    // node‑forge pads odd‑length hex strings with a leading zero.
    function roundTrip(hex) {
      const bytes = node_forge.util.hexToBytes(hex);
      const backHex = node_forge.util.bytesToHex(bytes);
      // Normalise the original hex string the same way node‑forge does:
      //   - lower‑case
      //   - prepend a '0' when the length is odd
      const normHex = (hex.length % 2 ? '0' : '') + hex.toLowerCase();
      return backHex === normHex;
    }

    // Even length hex string
    assert.strictEqual(roundTrip('00'), true, 'hex "00" should round‑trip');
    assert.strictEqual(roundTrip('0a1b2c'), true, 'hex "0a1b2c" should round‑trip');

    // Odd length hex string (first char handled specially)
    // "abc" -> first char 'a' => 0x0a, then "bc" => 0xbc
    const oddHex = 'abc';
    const oddBytes = node_forge.util.hexToBytes(oddHex);
    // Expected bytes: 0x0a, 0xbc
    const expectedOddBytes = String.fromCharCode(0x0a) + String.fromCharCode(0xbc);
    assert.strictEqual(oddBytes, expectedOddBytes, 'odd length hex "abc" conversion');
    // Also ensure round‑trip works (odd length is normalised to even by the function)
    assert.strictEqual(roundTrip(oddHex), true, 'odd hex "abc" should round‑trip');

    // Empty string
    const emptyBytes = node_forge.util.hexToBytes('');
    assert.strictEqual(emptyBytes, '', 'empty string should return empty bytes');
    assert.strictEqual(roundTrip(''), true, 'empty hex should round‑trip');

    done();
  });
});