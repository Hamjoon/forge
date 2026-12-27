const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.getInt16', function () {
  /** The buffer instance used in each test */
  let buf;

  /** Create a fresh DataBuffer before each test */
  beforeEach(function () {
    // DataBuffer is exported via node_forge.util.DataBuffer
    buf = new node_forge.util.DataBuffer();
  });

  /** No global teardown needed */
  afterEach(function () {});

  /** No suite‑level setup/teardown needed */
  before(function () {});
  after(function () {});

  it('should read a positive 16‑bit integer in big‑endian order', function () {
    // 0x1234 = 4660 decimal
    buf.putInt16(0x1234);
    // read pointer starts at 0, so getInt16 should return the value we just wrote
    const val = buf.getInt16();
    assert.strictEqual(val, 0x1234);
  });

  it('should read a negative 16‑bit integer (signed) correctly', function () {
    // -1 is represented as 0xFFFF in two’s complement
    buf.putInt16(-1);
    const val = buf.getInt16();
    // DataView.getInt16 returns a signed 16‑bit value, so we expect -1
    assert.strictEqual(val, -1);
  });

  it('should advance the read pointer after each call', function () {
    // Write two distinct 16‑bit values
    buf.putInt16(0x1111);
    buf.putInt16(0x2222);

    const first = buf.getInt16(); // should read 0x1111
    const second = buf.getInt16(); // should read 0x2222

    assert.strictEqual(first, 0x1111);
    assert.strictEqual(second, 0x2222);
  });

  it('should correctly handle mixed positive and negative values', function () {
    buf.putInt16(0x7FFF); // max positive signed 16‑bit (32767)
    buf.putInt16(-32768); // min signed 16‑bit (0x8000)

    const pos = buf.getInt16();
    const neg = buf.getInt16();

    assert.strictEqual(pos, 32767);
    assert.strictEqual(neg, -32768);
  });

    it('should throw RangeError when reading from an empty DataBuffer', function () {
        // The buffer is freshly created and contains no bytes.
        // Attempting to read a 16‑bit integer should raise a RangeError.
        assert.throws(() => {
          buf.getInt16();
        }, RangeError);
      });
});
