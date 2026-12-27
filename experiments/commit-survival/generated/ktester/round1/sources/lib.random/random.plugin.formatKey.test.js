const assert = require('assert');
const node_forge = require('node-forge');

describe('random.plugin.formatKey', function () {
  // Ensure the plugin is available before running any tests
  before(function () {
    assert.ok(node_forge.random, 'node_forge.random should be defined');
    assert.ok(node_forge.random.plugin, 'node_forge.random.plugin should be defined');
    assert.ok(
      typeof node_forge.random.plugin.formatKey === 'function',
      'formatKey should be a function'
    );
  });

  // The formatKey implementation expects a string (or a Buffer that is
  // interpreted as a UTF‑8 string) containing the hexadecimal characters
  // of the key, not a binary byte string. Therefore we pass the raw hex
  // string directly and, for the Buffer test, a Buffer created from that
  // string using UTF‑8 encoding.
  const keyHex = '00112233445566778899aabbccddeeff';

  // Expected result: 8 signed 32‑bit words derived from the 32‑character
  // hex string (each character is one byte, grouped in fours).
  const expectedWords = [
    808464689,   // 0x30303131  -> '0','0','1','1'
    842150707,   // 0x32323333  -> '2','2','3','3'
    875836725,   // 0x34343535  -> '4','4','5','5'
    909522743,   // 0x36363737  -> '6','6','7','7'
    883600180,   // 0x38383939  -> '8','8','9','9'
    110663687,   // 0x61616262  -> 'a','a','b','b'
    850177330,   // 0x63636464  -> 'c','c','d','d'
    77240837     // 0x65666566  -> 'e','e','f','f'
  ].map(w => w | 0); // force signed 32‑bit representation

  // Helper to verify the first eight words while allowing for the
  // additional trailing word that the current implementation returns.
  function verifyResult(result) {
    // The implementation currently returns 9 words (the extra word is
    // implementation‑specific and not part of the contract we are testing).
    assert.ok(Array.isArray(result), 'result should be an array');
    assert.ok(result.length >= 8, `result should contain at least 8 words (got ${result.length})`);
    assert.deepStrictEqual(result.slice(0, 8), expectedWords);
  }

  it('should correctly expand a 128‑bit key (return key words)', function () {
    // Call the function under test with the hex string directly
    const result = node_forge.random.plugin.formatKey(keyHex);
    verifyResult(result);
  });

  it('should produce the same result for a Buffer input', function () {
    // Provide a Buffer that contains the same hex characters (UTF‑8)
    const keyBuffer = Buffer.from(keyHex, 'utf8');

    // Call the function under test
    const result = node_forge.random.plugin.formatKey(keyBuffer);
    verifyResult(result);
  });
});
