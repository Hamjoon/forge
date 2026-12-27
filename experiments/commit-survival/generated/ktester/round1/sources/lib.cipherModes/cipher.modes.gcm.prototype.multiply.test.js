const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.multiply', function () {
  let gcm;

  // a minimal dummy block cipher – only encrypt is required for GCM construction
  const dummyCipher = {
    encrypt: function (inBlock, outBlock) {
      // simple copy (no real encryption needed for multiply tests)
      outBlock[0] = inBlock[0];
      outBlock[1] = inBlock[1];
      outBlock[2] = inBlock[2];
      outBlock[3] = inBlock[3];
    },
    decrypt: function () { /* not used */ }
  };

  before(function () {
    // create a GCM mode instance that will expose the multiply method
    gcm = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });
  });

  beforeEach(function () {
    // nothing special needed before each test
  });

  afterEach(function () {
    // nothing special needed after each test
  });

  after(function () {
    // cleanup if necessary (none here)
  });

  it('should return the same block when multiplied by the identity element', function () {
    const identity = [0, 0, 0, 1]; // 128‑bit value = …0001
    const x = [0x12345678, 0x9abcdef0, 0x0fedcba9, 0x87654321];
    const result = gcm.multiply(x, identity);
    assert.deepStrictEqual(result, x);
  });

  it('should return zero when multiplied by the zero element', function () {
    const zero = [0, 0, 0, 0];
    const x = [0xdeadbeef, 0xcafebabe, 0xfeedface, 0x0badc0de];
    const result = gcm.multiply(x, zero);
    assert.deepStrictEqual(result, zero);
  });

  it('should be commutative (a * b === b * a)', function () {
    const a = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    const b = [0x55555555, 0x66666666, 0x77777777, 0x88888888];
    const r1 = gcm.multiply(a, b);
    const r2 = gcm.multiply(b, a);
    assert.deepStrictEqual(r1, r2);
  });

    it('should produce the same result as tableMultiply when the hash subkey is set to y', function () {
        // random 128‑bit values for x and y
        const x = [0x0f0e0d0c, 0x0b0a0908, 0x07060504, 0x03020100];
        const y = [0xa1b2c3d4, 0xe5f60708, 0x0910a1b2, 0xc3d4e5f6];
    
        // set the hash subkey to y and (re)generate the pre‑computed table
        gcm._hashSubkey = y.slice(0);
        gcm.componentBits = 4; // default used by GCM
        gcm._m = gcm.generateHashTable(gcm._hashSubkey, gcm.componentBits);
    
        // tableMultiply multiplies its argument with the hash subkey (y)
        const expected = gcm.tableMultiply(x);
        const actual = gcm.multiply(x, y);
        assert.deepStrictEqual(actual, expected);
      });

    it('pow should correctly shift right and conditionally XOR with R', function () {
        // a value where the least‑significant bit is 1 (so R must be XORed)
        const v = [0x01234567, 0x89abcdef, 0xfedcba98, 0x76543211]; // LSB = 1
        // expected result: logical right shift by one bit, then XOR R on first int
        const expected = (function (src) {
          const out = [0, 0, 0, 0];
          // shift each 32‑bit word right, pulling in bits from the more‑significant word
          out[3] = (src[3] >>> 1) | ((src[2] & 1) << 31);
          out[2] = (src[2] >>> 1) | ((src[1] & 1) << 31);
          out[1] = (src[1] >>> 1) | ((src[0] & 1) << 31);
          out[0] = src[0] >>> 1;
          // LSB was 1 → XOR with R (0xE1000000)
          out[0] ^= 0xE1000000;
          return out;
        })(v);
    
        const out = [0, 0, 0, 0];
        gcm.pow(v, out);
        assert.deepStrictEqual(out, expected);
      });

    it('pow should correctly shift right without XOR when LSB is 0', function () {
        // a value where the least‑significant bit is 0 (no R XOR)
        const v = [0x89abcdef, 0xfedcba98, 0x76543210, 0x12345678]; // LSB = 0
        const expected = (function (src) {
          const out = [0, 0, 0, 0];
          out[3] = (src[3] >>> 1) | ((src[2] & 1) << 31);
          out[2] = (src[2] >>> 1) | ((src[1] & 1) << 31);
          out[1] = (src[1] >>> 1) | ((src[0] & 1) << 31);
          out[0] = src[0] >>> 1;
          // LSB was 0 → no XOR with R
          return out;
        })(v);
    
        const out = [0, 0, 0, 0];
        gcm.pow(v, out);
        assert.deepStrictEqual(out, expected);
      });
});
