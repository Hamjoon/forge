const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt16Le', function () {
  /** The buffer instance used in each test case */
  let buf;

  /** Create a fresh ByteBuffer before each test */
  beforeEach(function () {
    // util.createBuffer returns a ByteBuffer (which is a ByteStringBuffer)
    buf = node_forge.util.createBuffer();
  });

  /** No special global setup needed */
  before(function () {});

  /** No special per‑test teardown needed */
  afterEach(function () {});

  /** No special global teardown needed */
  after(function () {});

  it('should write a 16‑bit integer in little‑endian order', function () {
    // 0x1234 => low byte 0x34, high byte 0x12
    buf.putInt16Le(0x1234);
    const expected = String.fromCharCode(0x34) + String.fromCharCode(0x12);
    assert.strictEqual(buf.getBytes(), expected);
  });

  it('should return the same buffer instance (chainable)', function () {
    const ret = buf.putInt16Le(0xABCD);
    assert.strictEqual(ret, buf, 'Method should be chainable');
  });

  it('should correctly append when called multiple times', function () {
    buf.putInt16Le(0x1111).putInt16Le(0x2222);
    const expected =
      String.fromCharCode(0x11) + String.fromCharCode(0x11) + // first value
      String.fromCharCode(0x22) + String.fromCharCode(0x22);  // second value
    assert.strictEqual(buf.getBytes(), expected);
  });

  it('should handle negative numbers using two‑s complement', function () {
    // -1 => 0xFFFF, little‑endian => 0xFF 0xFF
    buf.putInt16Le(-1);
    const expected = String.fromCharCode(0xFF) + String.fromCharCode(0xFF);
    assert.strictEqual(buf.getBytes(), expected);
  });

  it('should mask to the lower 16 bits when a larger number is supplied', function () {
    // 0x123456 => lower 16 bits = 0x3456 => bytes 0x56 0x34
    buf.putInt16Le(0x123456);
    const expected = String.fromCharCode(0x56) + String.fromCharCode(0x34);
    assert.strictEqual(buf.getBytes(), expected);
  });

    it('should encode various inputs correctly (little‑endian, 16‑bit)', function () {
        const cases = [
          {
            input: 4660,               // 0x1234
            expected: '3412',
            description: 'Encode a normal positive 16‑bit integer (0x1234).'
          },
          {
            input: 0,
            expected: '0000',
            description: 'Encode zero.'
          },
          {
            input: 65535,              // 0xFFFF
            expected: 'ffff',
            description: 'Encode the maximum unsigned 16‑bit value.'
          },
          {
            input: -1,
            expected: 'ffff',
            description: 'Encode a negative number (-1) – bitwise truncation yields 0xFFFF.'
          },
          {
            input: 1193046,            // 0x123456 → low 16 bits 0x3456
            expected: '5634',
            description: 'Encode a number larger than 16 bits; only low 16 bits are used.'
          },
          {
            input: 123.9,
            expected: '7b00',
            description: 'Encode a floating‑point value; fraction is discarded.'
          },
          {
            input: '255',               // numeric string
            expected: 'ff00',
            description: 'Encode a numeric string; JavaScript coerces to number 255.'
          }
        ];
    
        cases.forEach(({input, expected, description}) => {
          // Create a fresh buffer for each case to avoid cross‑contamination
          const b = node_forge.util.createBuffer();
          b.putInt16Le(input);
          // toHex() returns a lower‑case hex string of the buffer contents
          const actual = b.toHex();
          assert.strictEqual(actual, expected, description);
        });
      });

    it('should be chainable (return the same buffer instance)', function () {
        const ret = buf.putInt16Le(0xABCD);
        assert.strictEqual(ret, buf, 'Method should return the original buffer for chaining');
      });
});
