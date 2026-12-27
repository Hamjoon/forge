const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.bytes', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh buffer each time
  beforeEach(function () {
    // create a buffer containing the ASCII string "hello"
    // createBuffer treats the input as raw binary (one byte per char)
    buf = node_forge.util.createBuffer('hello');
  });

  // Runs after each test – reset the reference
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  // -----------------------------------------------------------------
  // Helper data for the “normal and edge cases” test
  // -----------------------------------------------------------------
  const normalCases = [
    {
      description: 'undefined count returns all remaining bytes',
      buffer: () => node_forge.util.createBuffer('hello'),
      count: undefined,
      expected: 'hello',
      expectReadUnchanged: true
    },
    {
      description: 'zero count returns empty string',
      buffer: () => node_forge.util.createBuffer('hello'),
      count: 0,
      expected: '',
      expectReadUnchanged: true
    },
    {
      description: 'count less than length returns that many bytes',
      buffer: () => node_forge.util.createBuffer('hello'),
      count: 3,
      expected: 'hel',
      expectReadUnchanged: true
    },
    {
      description: 'count greater than length returns all bytes',
      buffer: () => node_forge.util.createBuffer('hello'),
      count: 10,
      expected: 'hello',
      expectReadUnchanged: true
    },
    {
      description: 'undefined count after advancing read pointer returns remaining bytes',
      buffer: () => {
        const b = node_forge.util.createBuffer('hello');
        b.getByte(); // advance 1
        b.getByte(); // advance 2
        return b;
      },
      count: undefined,
      expected: 'llo',
      expectReadUnchanged: true
    }
  ];

  // -----------------------------------------------------------------
  // Individual test cases
  // -----------------------------------------------------------------
  it('should return all remaining bytes when count is undefined', function () {
    const all = buf.bytes(); // no count
    assert.strictEqual(all, 'hello');
    // read pointer must stay at 0
    assert.strictEqual(buf.read, 0);
  });

  it('should return an empty string when count is 0', function () {
    const empty = buf.bytes(0);
    assert.strictEqual(empty, '');
    assert.strictEqual(buf.read, 0);
  });

  it('should return the requested number of bytes without advancing read pointer', function () {
    const firstThree = buf.bytes(3);
    assert.strictEqual(firstThree, 'hel');
    // ensure read pointer unchanged
    assert.strictEqual(buf.read, 0);
    // subsequent call should still see the same data
    const again = buf.bytes(3);
    assert.strictEqual(again, 'hel');
  });

  it('should return fewer bytes if count exceeds available data', function () {
    const tooMany = buf.bytes(10); // only 5 bytes exist
    assert.strictEqual(tooMany, 'hello');
    assert.strictEqual(buf.read, 0);
  });

  it('should not affect the buffer after reading some bytes with getByte', function () {
    // consume two bytes using getByte (advances read pointer)
    const b1 = buf.getByte(); // 'h' -> 104
    const b2 = buf.getByte(); // 'e' -> 101
    assert.strictEqual(String.fromCharCode(b1), 'h');
    assert.strictEqual(String.fromCharCode(b2), 'e');
    // now read pointer is at position 2
    assert.strictEqual(buf.read, 2);

    // bytes() without count should return the remaining part only
    const remaining = buf.bytes();
    assert.strictEqual(remaining, 'llo');

    // bytes(2) should return exactly two bytes from current read position
    const two = buf.bytes(2);
    assert.strictEqual(two, 'll');
    // read pointer must still be 2
    assert.strictEqual(buf.read, 2);
  });

  it('should work on an empty buffer', function () {
    const emptyBuf = node_forge.util.createBuffer('');
    assert.strictEqual(emptyBuf.bytes(), '');
    assert.strictEqual(emptyBuf.bytes(5), '');
    assert.strictEqual(emptyBuf.read, 0);
  });

  it('should correctly handle binary data (non‑ASCII)', function () {
    // Create a buffer from a Uint8Array containing bytes > 127
    const raw = new Uint8Array([0x00, 0xff, 0x7f, 0x80]);
    const binBuf = node_forge.util.createBuffer(raw);
    // bytes() should give a binary string with same char codes
    const result = binBuf.bytes();
    assert.strictEqual(result.length, 4);
    assert.strictEqual(result.charCodeAt(0), 0x00);
    assert.strictEqual(result.charCodeAt(1), 0xff);
    assert.strictEqual(result.charCodeAt(2), 0x7f);
    assert.strictEqual(result.charCodeAt(3), 0x80);
  });

  it('should behave as documented for normal and edge cases', function () {
    normalCases.forEach((tc) => {
      const b = tc.buffer();               // fresh buffer for each case
      const originalRead = b.read;          // remember read pointer
      const result = b.bytes(tc.count);
      assert.strictEqual(
        result,
        tc.expected,
        `Failed case: ${tc.description}`
      );
      if (tc.expectReadUnchanged) {
        assert.strictEqual(
          b.read,
          originalRead,
          `Read pointer moved unexpectedly for case: ${tc.description}`
        );
      }
    });
  });

  it('should throw TypeError when count is a Symbol', function () {
    const b = node_forge.util.createBuffer('abcd');
    assert.throws(() => {
      b.bytes(Symbol('test'));
    }, TypeError);
  });

  it('should propagate custom errors from value conversion', function () {
    const b = node_forge.util.createBuffer('abcd');
    const badObj = {
      valueOf: () => { throw new Error('bad conversion'); }
    };
    assert.throws(() => {
      b.bytes(badObj);
    }, /bad conversion/);
  });

  it('should throw TypeError if internal data is overwritten with non‑string', function () {
    const b = node_forge.util.createBuffer('abcd');
    // corrupt the internal representation
    b.data = null;
    assert.throws(() => {
      b.bytes();
    }, TypeError);
  });
});
