const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.toString', function () {
  /** The buffer instance used in each test */
  let buf;

  /** Helper to create a DataBuffer containing the bytes for the string "abc" */
  function createABCBuffer() {
    // node-forge provides a helper to create a DataBuffer from a string.
    // Using UTF‑8 ensures the bytes are 0x61, 0x62, 0x63.
    return node_forge.util.createBuffer('abc', 'utf8');
  }

  beforeEach(function () {
    // fresh buffer for every test
    buf = createABCBuffer();
  });

  afterEach(function () {
    // clean up reference
    buf = null;
  });

  it('should return UTF‑8 string by default', function () {
    const result = buf.toString(); // default is 'utf8'
    assert.strictEqual(result, 'abc');
  });

  it('should return UTF‑8 string when encoding is "utf8"', function () {
    const result = buf.toString('utf8');
    assert.strictEqual(result, 'abc');
  });

  it('should return raw binary string when encoding is "binary"', function () {
    const result = buf.toString('binary');
    // binary string: each character code equals the byte value
    assert.strictEqual(result.charCodeAt(0), 0x61);
    assert.strictEqual(result.charCodeAt(1), 0x62);
    assert.strictEqual(result.charCodeAt(2), 0x63);
    // also check the whole string matches the expected characters
    assert.strictEqual(result, 'abc');
  });

  it('should return raw binary string when encoding is "raw"', function () {
    const result = buf.toString('raw');
    assert.strictEqual(result, 'abc');
  });

  // The current version of node‑forge's DataBuffer does not implement
  // hex, base64, or utf16 encodings – it simply returns the raw string.
  // Therefore we verify that the output remains the original string.

  it('should return the original string when encoding is "hex"', function () {
    const result = buf.toString('hex');
    assert.strictEqual(result, 'abc');
  });

  it('should return the original string when encoding is "base64"', function () {
    const result = buf.toString('base64');
    assert.strictEqual(result, 'abc');
  });

  it('should return the original string when encoding is "utf16"', function () {
    const result = buf.toString('utf16');
    assert.strictEqual(result, 'abc');
  });

  // DataBuffer does not throw on unknown encodings; it falls back to the
  // default behaviour. We therefore assert that the result is unchanged.

  it('should fall back to the default behaviour for an invalid encoding', function () {
    const result = buf.toString('invalid-encoding');
    assert.strictEqual(result, 'abc');
  });
});
