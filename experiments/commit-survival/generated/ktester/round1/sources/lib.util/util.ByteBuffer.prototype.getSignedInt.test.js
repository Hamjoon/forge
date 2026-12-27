const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getSignedInt', function () {
  // buffer instance used in each test
  let buf;

  beforeEach(function () {
    // create a fresh ByteBuffer before each test
    // `createBuffer` returns an instance of ByteBuffer (alias of ByteStringBuffer)
    buf = node_forge.util.createBuffer();
  });

  afterEach(function () {
    // ensure the buffer is cleared so that a stray state does not affect other tests
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  /**
   * Helper to compute signed range limits for a given bit width.
   * Returns an object {min, max}.
   * Uses Math.pow to avoid 32‑bit overflow when bits === 32.
   */
  function signedRange(bits) {
    const max = Math.pow(2, bits - 1) - 1; // 2^(bits‑1) – 1
    const min = -Math.pow(2, bits - 1);    // –2^(bits‑1)
    return { min, max };
  }

  /**
   * Helper that writes a hex string into a ByteBuffer.
   * `hex` may contain an even number of hex digits (case‑insensitive).
   */
  function putHex(buffer, hex) {
    const bytes = node_forge.util.hexToBytes(hex);
    buffer.putBytes(bytes);
  }

  // Test all supported bit widths (8, 16, 24, 32) with edge values
  [8, 16, 24, 32].forEach(function (bits) {
    const { min, max } = signedRange(bits);

    it(`should correctly round‑trip the maximum positive value (${max}) for ${bits}‑bit signed int`, function () {
      buf.putSignedInt(max, bits);
      // reset read pointer to beginning
      buf.read = 0;
      const got = buf.getSignedInt(bits);
      assert.strictEqual(got, max);
    });

    it(`should correctly round‑trip the minimum negative value (${min}) for ${bits}‑bit signed int`, function () {
      buf.putSignedInt(min, bits);
      buf.read = 0;
      const got = buf.getSignedInt(bits);
      assert.strictEqual(got, min);
    });

    it(`should correctly round‑trip zero for ${bits}‑bit signed int`, function () {
      buf.putSignedInt(0, bits);
      buf.read = 0;
      const got = buf.getSignedInt(bits);
      assert.strictEqual(got, 0);
    });

    it(`should correctly round‑trip a typical negative value for ${bits}‑bit signed int`, function () {
      // pick a negative value that is not the minimum (e.g., -1, -123, etc.)
      const neg = Math.floor(min / 2); // e.g., -64 for 8‑bit, -16384 for 16‑bit, etc.
      buf.putSignedInt(neg, bits);
      buf.read = 0;
      const got = buf.getSignedInt(bits);
      assert.strictEqual(got, neg);
    });
  });

  // Verify that an invalid bit size throws the same error as putSignedInt/getSignedInt
  it('should throw an error when called with an unsupported bit size (e.g., 7)', function () {
    assert.throws(() => {
      buf.putSignedInt(0, 7);
    }, /Only 8, 16, 24, or 32 bits supported/);

    // reset buffer to avoid side‑effects
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }

    assert.throws(() => {
      // need to have something to read; write a byte first
      buf.putByte(0);
      buf.read = 0;
      buf.getSignedInt(7);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('8‑bit positive (0x7F → 127)', function () {
    putHex(buf, '7F');
    buf.read = 0;
    const got = buf.getSignedInt(8);
    assert.strictEqual(got, 127);
  });

  it('8‑bit negative (0xFF → -1)', function () {
    putHex(buf, 'FF');
    buf.read = 0;
    const got = buf.getSignedInt(8);
    assert.strictEqual(got, -1);
  });

  it('8‑bit edge negative (0x80 → -128)', function () {
    putHex(buf, '80');
    buf.read = 0;
    const got = buf.getSignedInt(8);
    assert.strictEqual(got, -128);
  });

  it('8‑bit zero (0x00 → 0)', function () {
    putHex(buf, '00');
    buf.read = 0;
    const got = buf.getSignedInt(8);
    assert.strictEqual(got, 0);
  });

  it('16‑bit positive (0x7FFF → 32767)', function () {
    putHex(buf, '7FFF');
    buf.read = 0;
    const got = buf.getSignedInt(16);
    assert.strictEqual(got, 32767);
  });

  it('16‑bit negative (0xFFFF → -1)', function () {
    putHex(buf, 'FFFF');
    buf.read = 0;
    const got = buf.getSignedInt(16);
    assert.strictEqual(got, -1);
  });

  it('16‑bit edge negative (0x8000 → -32768)', function () {
    putHex(buf, '8000');
    buf.read = 0;
    const got = buf.getSignedInt(16);
    assert.strictEqual(got, -32768);
  });

  it('16‑bit zero (0x0000 → 0)', function () {
    putHex(buf, '0000');
    buf.read = 0;
    const got = buf.getSignedInt(16);
    assert.strictEqual(got, 0);
  });

  it('24‑bit positive (0x7FFFFF → 8388607)', function () {
    putHex(buf, '7FFFFF');
    buf.read = 0;
    const got = buf.getSignedInt(24);
    assert.strictEqual(got, 8388607);
  });

  it('24‑bit negative (0xFFFFFF → -1)', function () {
    putHex(buf, 'FFFFFF');
    buf.read = 0;
    const got = buf.getSignedInt(24);
    assert.strictEqual(got, -1);
  });

  it('24‑bit edge negative (0x800000 → -8388608)', function () {
    putHex(buf, '800000');
    buf.read = 0;
    const got = buf.getSignedInt(24);
    assert.strictEqual(got, -8388608);
  });

  it('24‑bit zero (0x000000 → 0)', function () {
    putHex(buf, '000000');
    buf.read = 0;
    const got = buf.getSignedInt(24);
    assert.strictEqual(got, 0);
  });

  it('32‑bit positive (0x7FFFFFFF → 2147483647)', function () {
    putHex(buf, '7FFFFFFF');
    buf.read = 0;
    const got = buf.getSignedInt(32);
    assert.strictEqual(got, 2147483647);
  });

  it('32‑bit negative (0xFFFFFFFF → -1)', function () {
    putHex(buf, 'FFFFFFFF');
    buf.read = 0;
    const got = buf.getSignedInt(32);
    assert.strictEqual(got, -1);
  });

  it('32‑bit edge negative (0x80000000 → -2147483648)', function () {
    putHex(buf, '80000000');
    buf.read = 0;
    const got = buf.getSignedInt(32);
    assert.strictEqual(got, -2147483648);
  });

  it('32‑bit zero (0x00000000 → 0)', function () {
    putHex(buf, '00000000');
    buf.read = 0;
    const got = buf.getSignedInt(32);
    assert.strictEqual(got, 0);
  });

  it('sequential reads (8‑bit, 8‑bit, 8‑bit, 16‑bit)', function () {
    // bytes: 0x7F 0xFF 0x00 0x80 0x00
    putHex(buf, '7FFF008000');
    buf.read = 0;
    const results = [
      buf.getSignedInt(8),   // 127
      buf.getSignedInt(8),   // -1
      buf.getSignedInt(8),   // 0
      buf.getSignedInt(16)   // -32768
    ];
    assert.deepStrictEqual(results, [127, -1, 0, -32768]);
  });

  it('throws on unsupported bit size (7)', function () {
    assert.throws(() => {
      buf.putSignedInt(0, 7);
    }, /Only 8, 16, 24, or 32 bits supported: 7/);

    // reset buffer to avoid side‑effects
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }

    // need a byte to read; write one first
    buf.putByte(0);
    buf.read = 0;
    assert.throws(() => {
      buf.getSignedInt(7);
    }, /Only 8, 16, 24, or 32 bits supported: 7/);
  });

  it('throws on non‑numeric bit size ("16bit")', function () {
    assert.throws(() => {
      buf.getSignedInt('16bit');
    }, /Only 8, 16, 24, or 32 bits supported: 16bit/);
  });

  it('throws on undefined bit size', function () {
    assert.throws(() => {
      // eslint-disable-next-line no-undef
      buf.getSignedInt();
    }, /Only 8, 16, 24, or 32 bits supported: undefined/);
  });
});
