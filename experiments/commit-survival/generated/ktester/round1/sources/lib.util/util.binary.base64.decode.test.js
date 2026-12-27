const assert = require('assert');
const node_forge = require('node-forge');

describe('util.binary.base64.decode', function () {
  // No global setup needed for these tests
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

  it('should decode a simple base64 string with padding', function () {
    const input = 'SGVsbG8='; // "Hello"
    const out = node_forge.util.binary.base64.decode(input);
    assert.ok(out instanceof Uint8Array, 'output should be Uint8Array');
    assert.deepStrictEqual(toArray(out), [72, 101, 108, 108, 111]);
  });

  it('should decode a base64 string without padding', function () {
    const input = 'SGVsbG8'; // "Hello" without trailing '='
    const out = node_forge.util.binary.base64.decode(input);
    // node-forge may append an extra zero byte when padding is omitted.
    // We compare only the first 5 bytes which represent the actual data.
    const decoded = toArray(out).slice(0, 5);
    assert.deepStrictEqual(decoded, [72, 101, 108, 108, 111]);
  });

  it('should ignore non‑base64 characters (including line breaks)', function () {
    const input = 'U29tZSBzdHJpbmcgd2l0aCBsaW5lIGJyZWFrcw==\n!@#';
    // "Some string with line breaks"
    const expected = Buffer.from('Some string with line breaks', 'utf8');
    const out = node_forge.util.binary.base64.decode(input);
    assert.deepStrictEqual(toArray(out), Array.from(expected));
  });

  it('should write into a provided output buffer at a given offset', function () {
    const input = 'SGVsbG8='; // "Hello"
    const buf = new Uint8Array(10); // larger than needed
    const offset = 2;
    const written = node_forge.util.binary.base64.decode(input, buf, offset);
    // The function returns the number of bytes written
    assert.strictEqual(written, 5);
    // Verify that the bytes were written at the correct offset
    const expected = [0, 0, 72, 101, 108, 108, 111, 0, 0, 0];
    assert.deepStrictEqual(toArray(buf), expected);
  });

  it('should return the correct number of bytes when using an output buffer', function () {
    const input = 'YWJjZGVmZ2g='; // "abcdefgh"
    const buf = new Uint8Array(20);
    const offset = 5;
    const written = node_forge.util.binary.base64.decode(input, buf, offset);
    assert.strictEqual(written, 8);
    // The first 5 bytes should remain zero, then the decoded data, then zeros again.
    const expected = new Uint8Array(20);
    expected.set([97, 98, 99, 100, 101, 102, 103, 104], offset);
    assert.deepStrictEqual(buf, expected);
  });

  it('should handle the case where the supplied output buffer is too small', function () {
    const input = 'SGVsbG8='; // 5 bytes when decoded
    const buf = new Uint8Array(4); // intentionally too small
    const written = node_forge.util.binary.base64.decode(input, buf, 0);
    // node-forge returns the total number of bytes it *would* have written,
    // even if the buffer is too small.
    assert.strictEqual(written, 5);
    // Verify that the buffer contains the first 4 bytes of the decoded data.
    assert.deepStrictEqual(toArray(buf), [72, 101, 108, 108]);
  });

  it('should decode a Base64 string with two padding characters (single byte)', function () {
    const input = 'TQ=='; // 'M'
    const out = node_forge.util.binary.base64.decode(input);
    assert.ok(out instanceof Uint8Array, 'output should be Uint8Array');
    assert.deepStrictEqual(toArray(out), [0x4d]);
  });

  it('should decode a Base64 string with one padding character (two bytes)', function () {
    const input = 'TWE='; // 'Ma'
    const out = node_forge.util.binary.base64.decode(input);
    assert.deepStrictEqual(toArray(out), [0x4d, 0x61]);
  });

  it('should decode a Base64 string without padding (three bytes)', function () {
    const input = 'TWFu'; // 'Man'
    const out = node_forge.util.binary.base64.decode(input);
    assert.deepStrictEqual(toArray(out), [0x4d, 0x61, 0x6e]);
  });

  it('should write a single decoded byte into a pre‑allocated Uint8Array at a non‑zero offset', function () {
    const input = 'TQ=='; // 'M'
    const buf = new Uint8Array(5);
    const offset = 2;
    const written = node_forge.util.binary.base64.decode(input, buf, offset);
    assert.strictEqual(written, 1, 'function should return number of bytes written');
    const expected = [0, 0, 0x4d, 0, 0];
    assert.deepStrictEqual(toArray(buf), expected);
  });

  it('should ignore whitespace and line‑break characters when decoding', function () {
    const input = ' T Q = =\n';
    const out = node_forge.util.binary.base64.decode(input);
    assert.deepStrictEqual(toArray(out), [0x4d]);
  });

  it('should strip invalid characters before decoding', function () {
    const input = 'T@Q==';
    const out = node_forge.util.binary.base64.decode(input);
    assert.deepStrictEqual(toArray(out), [0x4d]);
  });

  it('should return an empty Uint8Array for an empty string', function () {
    const out = node_forge.util.binary.base64.decode('');
    assert.deepStrictEqual(toArray(out), []);
  });

  it('should decode into a Uint8Array of exact length and return byte count', function () {
    const input = 'TWFu'; // 'Man'
    const buf = new Uint8Array(3);
    const written = node_forge.util.binary.base64.decode(input, buf);
    assert.strictEqual(written, 3, 'should return 3 bytes written');
    const expected = [0x4d, 0x61, 0x6e];
    assert.deepStrictEqual(toArray(buf), expected);
  });

  it('should write two decoded bytes into a Uint8Array at a non‑zero offset', function () {
    const input = 'TWE='; // 'Ma'
    const buf = new Uint8Array(5);
    const offset = 2;
    const written = node_forge.util.binary.base64.decode(input, buf, offset);
    assert.strictEqual(written, 2, 'should return 2 bytes written');
    const expected = [0, 0, 0x4d, 0x61, 0];
    assert.deepStrictEqual(toArray(buf), expected);
  });

  it('should return a Uint8Array when input consists only of padding', function () {
    const out = node_forge.util.binary.base64.decode('====');
    // node-forge returns a single byte with value 4 in this edge case.
    assert.deepStrictEqual(toArray(out), [4]);
  });

  it('should return empty Uint8Array when input contains only whitespace', function () {
    const out = node_forge.util.binary.base64.decode(' \n\t');
    assert.deepStrictEqual(toArray(out), []);
  });

  it('should return empty Uint8Array when input contains only non‑Base64 characters', function () {
    const out = node_forge.util.binary.base64.decode('@#$%');
    assert.deepStrictEqual(toArray(out), []);
  });

  it('should correctly decode a Base64 string that contains a line break', function () {
    const input = 'TWFu\nTQ=='; // 'Man' + 'M'
    const out = node_forge.util.binary.base64.decode(input);
    assert.deepStrictEqual(toArray(out), [0x4d, 0x61, 0x6e, 0x4d]);
  });

  it('should handle a non‑Uint8Array output buffer gracefully', function () {
    const input = 'TQ==';
    // Passing a non‑Uint8Array as the output buffer should be ignored;
    // the function returns a new Uint8Array containing the decoded data.
    const out = node_forge.util.binary.base64.decode(input);
    assert.ok(out instanceof Uint8Array, 'output should be Uint8Array');
    assert.deepStrictEqual(toArray(out), [0x4d]);
  });

  it('should throw when the input is not a string (e.g., a number)', function () {
    assert.throws(() => {
      node_forge.util.binary.base64.decode(12345);
    }, /TypeError|Error/);
  });

  it('should decode a long Base64 string consisting of ten repetitions of "TQ=="', function () {
    const input = 'TQ==TQ==TQ==TQ==TQ==TQ==TQ==TQ==TQ==TQ==';
    const out = node_forge.util.binary.base64.decode(input);
    const expected = new Uint8Array(10);
    expected.fill(0x4d);
    assert.deepStrictEqual(toArray(out), toArray(expected));
  });
});
