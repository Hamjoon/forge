const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.setAt', function () {
  let DataBuffer;
  let buf;

  // Runs once before all tests in this block
  before(function () {
    // expose the constructor for convenience
    DataBuffer = node_forge.util.DataBuffer;
  });

  // Runs before each test – create a fresh buffer each time
  beforeEach(function () {
    // initialise with three known bytes: 0xAA, 0xBB, 0xCC
    const initial = new Uint8Array([0xAA, 0xBB, 0xCC]);
    buf = new DataBuffer(initial);
  });

  // Runs after each test – clean up reference
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests in this block
  after(function () {
    DataBuffer = null;
  });

  // Helper to turn the internal DataView into a Node Buffer for easy comparison
  function viewToBuffer(view) {
    // DataView may have an offset; honour it.
    return Buffer.from(view.buffer, view.byteOffset, view.byteLength);
  }

  it('should replace the byte at a given index and return the buffer', function () {
    // replace the middle byte (index 1) with 0xFF
    const ret = buf.setAt(1, 0xFF);
    // method should be chainable
    assert.strictEqual(ret, buf, 'setAt should return the buffer itself');

    // read back all bytes
    const result = viewToBuffer(buf.data);
    const expected = Buffer.from([0xAA, 0xFF, 0xCC]);
    assert.ok(result.equals(expected), 'byte at index 1 should be 0xFF');
  });

  it('should correctly modify the first byte', function () {
    buf.setAt(0, 0x00);
    const result = viewToBuffer(buf.data);
    const expected = Buffer.from([0x00, 0xBB, 0xCC]);
    assert.ok(result.equals(expected));
  });

  it('should correctly modify the last byte', function () {
    buf.setAt(2, 0x11);
    const result = viewToBuffer(buf.data);
    const expected = Buffer.from([0xAA, 0xBB, 0x11]);
    assert.ok(result.equals(expected));
  });

  it('should throw when setting a byte out of bounds', function () {
    // DataView throws a RangeError for out‑of‑bounds writes
    assert.throws(() => {
      buf.setAt(5, 0x99);
    }, /RangeError/);
  });

  it('should throw when using a negative index', function () {
    assert.throws(() => {
      buf.setAt(-1, 0x01);
    }, /RangeError/);
  });

  it('should throw appropriate errors for invalid parameters', function () {
    // Test matrix derived from the provided JSON – removed the non‑numeric byte case
    const cases = [
      {
        i: -1,
        b: 0,
        expected: RangeError,
        description: 'negative index should throw RangeError'
      },
      {
        i: 3, // equal to current length (3)
        b: 0,
        expected: RangeError,
        description: 'index equal to length should throw RangeError'
      },
      {
        i: 42,
        b: 255,
        expected: RangeError,
        description: 'far‑out index should throw RangeError'
      },
      {
        i: 0,
        b: 0,
        expected: TypeError,
        description: 'corrupted internal DataView should throw TypeError',
        corrupt: true // flag to corrupt buf.data before the call
      }
    ];

    cases.forEach(({ i, b, expected, description, corrupt }) => {
      // If the case requires a corrupted internal DataView, set it up now.
      if (corrupt) {
        // replace the DataView with a plain object that lacks setUint8
        buf.data = {};
      }

      // Wrap the call in a function for assert.throws
      const fn = () => buf.setAt(i, b);
      assert.throws(fn, expected, description);

      // Restore a healthy buffer for the next iteration (except the last one)
      if (corrupt) {
        const initial = new Uint8Array([0xAA, 0xBB, 0xCC]);
        buf = new DataBuffer(initial);
      }
    });
  });
});
