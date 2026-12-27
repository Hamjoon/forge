const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.pow', function () {
  let gcm;

  // a minimal dummy cipher – only needed to construct the GCM mode object
  const dummyCipher = {
    encrypt: function (inBlock, outBlock) {
      // simple copy (not used by pow)
      outBlock[0] = inBlock[0];
      outBlock[1] = inBlock[1];
      outBlock[2] = inBlock[2];
      outBlock[3] = inBlock[3];
    },
    decrypt: function () {}
  };

  // Helper to compare 32‑bit words as unsigned values
  const asUint32 = (arr) => arr.map(v => v >>> 0);

  before(function () {
    // create a GCM mode instance; the constructor sets this._R
    gcm = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });
  });

  it('should shift right by one bit when LSB is 0 (no R xor)', function () {
    const x = [0x80000000, 0x00000000, 0x00000000, 0x00000000];
    const out = [0, 0, 0, 0];

    gcm.pow(x, out);

    const expected = [0x40000000, 0x00000000, 0x00000000, 0x00000000];
    assert.deepStrictEqual(asUint32(out), asUint32(expected), 'output does not match expected shift');
    // ensure the input was not mutated
    assert.deepStrictEqual(asUint32(x), asUint32([0x80000000, 0, 0, 0]), 'input array was modified');
  });

  it('should shift right and xor with R when LSB is 1', function () {
    const x = [0x00000000, 0x00000000, 0x00000000, 0x00000001];
    const out = [0, 0, 0, 0];

    gcm.pow(x, out);

    const expected = [
      gcm._R, // R xor 0 (since shifted value is 0)
      0x00000000,
      0x00000000,
      0x00000000
    ];
    assert.deepStrictEqual(asUint32(out), asUint32(expected), 'output does not match expected shift+R');
  });

  it('should correctly shift across 32‑bit boundaries and xor R when needed', function () {
    const x = [0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF];
    const out = [0, 0, 0, 0];

    gcm.pow(x, out);

    // manual calculation:
    // shifted values before XOR:
    // out[3] = (0xFFFFFFFF>>>1) | ((0xFFFFFFFF & 1) << 31) = 0xFFFFFFFF
    // out[2] = 0xFFFFFFFF
    // out[1] = 0xFFFFFFFF
    // out[0] = 0x7FFFFFFF
    // then XOR R into out[0]
    const shifted = [0x7FFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF];
    const expected = [
      shifted[0] ^ gcm._R,
      shifted[1],
      shifted[2],
      shifted[3]
    ];

    assert.deepStrictEqual(asUint32(out), asUint32(expected), 'output does not match expected complex shift+R');
  });
});
