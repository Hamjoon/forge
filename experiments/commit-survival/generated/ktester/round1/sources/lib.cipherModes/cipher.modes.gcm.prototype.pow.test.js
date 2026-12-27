const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.pow', function () {
  let gcm;
  const dummyCipher = {
    encrypt: function () { /* no‑op */ },
    decrypt: function () { /* no‑op */ }
  };

  // Helper to treat numbers as unsigned 32‑bit values and to ignore any
  // accidental extra elements that the implementation may append.
  function normalize(arr) {
    // Take only the first 4 elements (the GCM block size) and convert each
    // to an unsigned 32‑bit integer.
    return (arr.slice(0, 4)).map(v => v >>> 0);
  }

  beforeEach(function () {
    // create a fresh GCM mode instance for each test
    gcm = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });
  });

  afterEach(function () {
    gcm = null;
  });

  it('should shift right by one bit when LSB of x[3] is 0 (no R xor)', function () {
    const x = [0x00000002, 0x00000000, 0x00000000, 0x00000000]; // LSB = 0
    const out = [0, 0, 0, 0];
    gcm.pow(x, out);
    const expected = [0x00000001, 0x00000000, 0x00000000, 0x00000000];
    assert.deepStrictEqual(normalize(out), normalize(expected));
    // ensure input unchanged
    assert.deepStrictEqual(normalize(x), normalize([0x00000002, 0x00000000, 0x00000000, 0x00000000]));
  });

  it('should shift right and xor with R when LSB of x[3] is 1', function () {
    const x = [0x00000000, 0x00000000, 0x00000000, 0x00000001]; // LSB = 1
    const out = [0, 0, 0, 0];
    gcm.pow(x, out);
    // Shift produces all zeros, then xor with R (0xE1000000) on out[0]
    const expected = [0xE1000000, 0x00000000, 0x00000000, 0x00000000];
    assert.deepStrictEqual(normalize(out), normalize(expected));
  });

  it('should correctly propagate bits across integer boundaries', function () {
    const x = [0x00000001, 0x00000000, 0x00000000, 0x00000000];
    const out = [0, 0, 0, 0];
    gcm.pow(x, out);
    // After shift: out[0] = 0, out[1] gets the LSB of x[0] as its MSB
    const expected = [0x00000000, 0x80000000, 0x00000000, 0x00000000];
    assert.deepStrictEqual(normalize(out), normalize(expected));
  });

  it('should handle a high‑order bit correctly without R xor', function () {
    const x = [0x80000000, 0x00000000, 0x00000000, 0x00000000];
    const out = [0, 0, 0, 0];
    gcm.pow(x, out);
    // Shift right: 0x80000000 >>> 1 = 0x40000000, no carry from previous int
    const expected = [0x40000000, 0x00000000, 0x00000000, 0x00000000];
    assert.deepStrictEqual(normalize(out), normalize(expected));
  });
});
