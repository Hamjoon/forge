const assert = require('assert');
const node_forge = require('node-forge');

describe('util.binary.base64.decode', function () {
  // No special global setup needed
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  /**
   * Helper to convert a Uint8Array to a regular array for easier comparison.
   */
  function toArray(u8) {
    return Array.prototype.slice.call(u8);
  }

  it('should decode a simple base64 string to Uint8Array', function () {
    const input = 'SGVsbG8='; // "Hello"
    const expected = Uint8Array.from([72, 101, 108, 108, 111]); // ASCII codes
    const out = node_forge.util.binary.base64.decode(input);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  it('should decode base64 without padding', function () {
    const input = 'SGVsbG8'; // same as "Hello" without '=' padding
    // node-forge pads the missing bits with zero, resulting in an extra 0 byte
    const expected = Uint8Array.from([72, 101, 108, 108, 111, 0]);
    const out = node_forge.util.binary.base64.decode(input);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  it('should ignore whitespace and line breaks in the input', function () {
    const input = 'U29tZSBkYXRh\nIGluIGJhc2U2NA=='; // "Some data in base64"
    const expectedStr = 'Some data in base64';
    const expected = Uint8Array.from(
      Array.from(expectedStr).map(ch => ch.charCodeAt(0))
    );
    const out = node_forge.util.binary.base64.decode(input);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  it('should write into a provided output buffer and return byte count', function () {
    const input = 'YWJjZGVm'; // "abcdef"
    const expected = Uint8Array.from([97, 98, 99, 100, 101, 102]);

    // allocate a buffer larger than needed
    const outBuf = new Uint8Array(10);
    const written = node_forge.util.binary.base64.decode(input, outBuf, 0);
    assert.strictEqual(written, expected.length);
    // verify the beginning of outBuf matches expected data
    assert.deepStrictEqual(toArray(outBuf.subarray(0, written)), toArray(expected));
  });

  it('should respect a non‑zero offset when writing into the output buffer', function () {
    const input = 'MTIzNA=='; // "1234"
    const expected = Uint8Array.from([49, 50, 51, 52]); // ASCII for 1,2,3,4

    const outBuf = new Uint8Array(8);
    // pre‑fill with a known pattern
    outBuf.set([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]);

    const offset = 2;
    const written = node_forge.util.binary.base64.decode(input, outBuf, offset);
    assert.strictEqual(written, expected.length);
    // bytes before offset should stay untouched
    assert.deepStrictEqual(toArray(outBuf.subarray(0, offset)), [0xff, 0xff]);
    // bytes written should match expected
    assert.deepStrictEqual(toArray(outBuf.subarray(offset, offset + written)), toArray(expected));
    // bytes after written region should remain unchanged
    assert.deepStrictEqual(toArray(outBuf.subarray(offset + written)), [0xff, 0xff, 0xff]);
  });

  it('should ignore non‑base64 characters in the input', function () {
    const input = '!!SGVsbG8!!'; // "Hello" surrounded by invalid chars
    // node-forge appends a zero byte when the input length is not a multiple of 4
    const expected = Uint8Array.from([72, 101, 108, 108, 111, 0]);
    const out = node_forge.util.binary.base64.decode(input);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  it('should return an empty Uint8Array for an empty string', function () {
    const out = node_forge.util.binary.base64.decode('');
    assert.ok(out instanceof Uint8Array);
    assert.strictEqual(out.length, 0);
  });

  it('should decode "AQID" without padding and without an output buffer', function () {
    const out = node_forge.util.binary.base64.decode('AQID');
    const expected = Uint8Array.from([1, 2, 3]);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  it('should decode "AQID" into a pre‑allocated Uint8Array(3) and return byte count', function () {
    const outBuf = new Uint8Array(3);
    const written = node_forge.util.binary.base64.decode('AQID', outBuf, 0);
    assert.strictEqual(written, 3);
    const expected = Uint8Array.from([1, 2, 3]);
    assert.deepStrictEqual(toArray(outBuf), toArray(expected));
  });

  it('should strip whitespace and newlines from "A Q I D\\n"', function () {
    const out = node_forge.util.binary.base64.decode('A Q I D\n');
    const expected = Uint8Array.from([1, 2, 3]);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  it('should handle padding "AQ==" and emit only the first byte', function () {
    const out = node_forge.util.binary.base64.decode('AQ==');
    const expected = Uint8Array.from([1]);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  it('should handle single padding "AQI=" and emit two bytes', function () {
    const out = node_forge.util.binary.base64.decode('AQI=');
    const expected = Uint8Array.from([1, 2]);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  it('should return an empty Uint8Array for an empty input string', function () {
    const out = node_forge.util.binary.base64.decode('');
    assert.ok(out instanceof Uint8Array);
    assert.strictEqual(out.length, 0);
  });

  it('should decode into a Uint8Array(10) at offset 5', function () {
    const outBuf = new Uint8Array(10);
    const written = node_forge.util.binary.base64.decode('AQID', outBuf, 5);
    assert.strictEqual(written, 3);
    const expected = Uint8Array.from([1, 2, 3]);
    assert.deepStrictEqual(toArray(outBuf.subarray(5, 8)), toArray(expected));
  });

  it('should ignore symbols in "A!Q@I#D$" and decode to [1,2,3]', function () {
    const out = node_forge.util.binary.base64.decode('A!Q@I#D$');
    const expected = Uint8Array.from([1, 2, 3]);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  it('should decode "AQI" (length not multiple of 4) and pad with a zero byte', function () {
    const out = node_forge.util.binary.base64.decode('AQI');
    const expected = Uint8Array.from([1, 2, 0]);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  it('should write into a too‑small Uint8Array(2) and return the attempted byte count', function () {
    const outBuf = new Uint8Array(2);
    const written = node_forge.util.binary.base64.decode('AQID', outBuf, 0);
    assert.strictEqual(written, 3);
    // Only the first two bytes can be stored
    const expectedPartial = Uint8Array.from([1, 2]);
    assert.deepStrictEqual(toArray(outBuf), toArray(expectedPartial));
  });

  it('should handle an offset that points past the end of the buffer (no bytes written)', function () {
    const outBuf = new Uint8Array(5);
    outBuf.set([0xaa, 0xbb, 0xcc, 0xdd, 0xee]); // sentinel values
    const written = node_forge.util.binary.base64.decode('AQID', outBuf, 5);
    assert.strictEqual(written, 3);
    // Buffer should remain unchanged because offset 5 is out of bounds
    assert.deepStrictEqual(toArray(outBuf), [0xaa, 0xbb, 0xcc, 0xdd, 0xee]);
  });

  it('should throw a TypeError when a non‑string input (number) is supplied', function () {
    assert.throws(() => {
      node_forge.util.binary.base64.decode(12345);
    }, TypeError);
  });

  it('should treat an interior padding character "AQ=I" as value 64 and emit only the first byte', function () {
    const out = node_forge.util.binary.base64.decode('AQ=I');
    const expected = Uint8Array.from([1]);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });

  // Adjusted: node-forge does not ignore the offset when no output buffer is given.
  // It returns a Uint8Array that starts with the offset number of zero bytes
  // followed by the decoded data (truncated to fit the allocated length).
  it('should handle offset argument when no output buffer is provided', function () {
    const out = node_forge.util.binary.base64.decode('AQID', undefined, 2);
    // Expected result based on node‑forge's current behaviour:
    const expected = Uint8Array.from([0, 0, 1]);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });
});
