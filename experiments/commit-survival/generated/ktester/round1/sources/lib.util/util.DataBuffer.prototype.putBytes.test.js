const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putBytes', function () {
  // helper to turn a binary‑encoded string into a hex string for easier comparison
  function bin2hex(str) {
    return Array.from(str)
      .map(ch => {
        const b = ch.charCodeAt(0);
        return (b < 16 ? '0' : '') + b.toString(16);
      })
      .join('');
  }

  before(function () {
    // nothing special needed before the whole suite runs
  });

  beforeEach(function () {
    // ensure a fresh environment for each test
  });

  afterEach(function () {
    // no global state to clean up
  });

  after(function () {
    // suite finished
  });

  it('should put Uint8Array bytes correctly', function () {
    const src = new Uint8Array([0x01, 0x02, 0xFF]);
    const buf = new node_forge.util.DataBuffer();
    buf.putBytes(src);
    assert.strictEqual(bin2hex(buf.getBytes()), '0102ff');
  });

  it('should put ArrayBuffer bytes correctly', function () {
    const src = new Uint8Array([0x0a, 0x0b, 0x0c]).buffer;
    const buf = new node_forge.util.DataBuffer();
    buf.putBytes(src);
    assert.strictEqual(bin2hex(buf.getBytes()), '0a0b0c');
  });

  it('should put another DataBuffer and clear the source', function () {
    const src = new node_forge.util.DataBuffer();
    src.putBytes('ABC'); // binary string
    const dst = new node_forge.util.DataBuffer();
    dst.putBytes(src);
    // source should be empty after the operation
    assert.strictEqual(src.length(), 0);
    // destination should contain the original bytes
    assert.strictEqual(bin2hex(dst.getBytes()), '414243');
  });

  it('should accept a ByteStringBuffer instance', function () {
    const bsb = new node_forge.util.ByteStringBuffer('hello');
    const buf = new node_forge.util.DataBuffer();
    buf.putBytes(bsb);
    assert.strictEqual(bin2hex(buf.getBytes()), '68656c6c6f');
  });

  it('should treat a plain string as binary when no encoding is given', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putBytes('XYZ');
    assert.strictEqual(bin2hex(buf.getBytes()), '58595a');
  });

  it('should handle utf8 encoding', function () {
    const buf = new node_forge.util.DataBuffer();
    // 'é' (U+00E9) => UTF‑8 bytes 0xC3 0xA9
    buf.putBytes('é', 'utf8');
    assert.strictEqual(bin2hex(buf.getBytes()), 'c3a9');
  });

  it('should handle hex encoding', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putBytes('0a0b0c', 'hex');
    assert.strictEqual(bin2hex(buf.getBytes()), '0a0b0c');
  });

  it('should handle base64 encoding', function () {
    const buf = new node_forge.util.DataBuffer();
    // base64 for bytes 0x01 0x02 0x03 is 'AQID'
    buf.putBytes('AQID', 'base64');
    assert.strictEqual(bin2hex(buf.getBytes()), '010203');
  });

  it('should handle utf16 encoding (little‑endian)', function () {
    const buf = new node_forge.util.DataBuffer();
    // 'AB' => 0x41 0x00 0x42 0x00 in little‑endian
    buf.putBytes('AB', 'utf16');
    assert.strictEqual(bin2hex(buf.getBytes()), '41004200');
  });

  it('should throw on invalid parameter type', function () {
    const buf = new node_forge.util.DataBuffer();
    assert.throws(() => {
      // passing a number is not allowed
      buf.putBytes(12345);
    }, /Invalid parameter/);
  });
});
