const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putBytes', function () {
  let buffer;

  // runs once before the suite
  before(function () {
    // nothing special to initialise at suite level
  });

  // runs before each test case
  beforeEach(function () {
    // create a fresh DataBuffer for every test
    buffer = new node_forge.util.DataBuffer();
  });

  // runs after each test case
  afterEach(function () {
    // ensure the buffer is cleared so later tests are not affected
    if (buffer) {
      buffer.clear();
    }
  });

  // runs once after the suite
  after(function () {
    // no global cleanup required
  });

  it('should accept a Uint8Array', function () {
    const arr = new Uint8Array([0x01, 0x02, 0xAB]);
    buffer.putBytes(arr);
    assert.strictEqual(buffer.toHex(), '0102ab');
  });

  it('should accept an ArrayBuffer', function () {
    const arr = new Uint8Array([0x0A, 0x0B]);
    const ab = arr.buffer; // ArrayBuffer
    buffer.putBytes(ab);
    assert.strictEqual(buffer.toHex(), '0a0b');
  });

  it('should accept another DataBuffer', function () {
    const other = new node_forge.util.DataBuffer();
    other.putBytes(new Uint8Array([0x55, 0x66]));
    buffer.putBytes(other);
    // other buffer should be cleared after the operation
    assert.strictEqual(other.length(), 0);
    assert.strictEqual(buffer.toHex(), '5566');
  });

  it('should accept a ByteStringBuffer', function () {
    const bsb = new node_forge.util.ByteStringBuffer('\x01\x02\x03');
    buffer.putBytes(bsb);
    assert.strictEqual(buffer.toHex(), '010203');
  });

  it('should handle UTF‑8 string encoding', function () {
    // character é -> UTF‑8 bytes C3 A9
    buffer.putBytes('é', 'utf8');
    assert.strictEqual(buffer.toHex(), 'c3a9');
  });

  it('should handle hex string encoding', function () {
    buffer.putBytes('deadbeef', 'hex');
    assert.strictEqual(buffer.toHex(), 'deadbeef');
  });

  it('should handle base64 string encoding', function () {
    // "AQID" is base64 for 0x01 0x02 0x03
    buffer.putBytes('AQID', 'base64');
    assert.strictEqual(buffer.toHex(), '010203');
  });

  it('should default to binary encoding for plain strings', function () {
    // binary string where each char is a byte
    const binStr = String.fromCharCode(0x11, 0x22, 0x33);
    buffer.putBytes(binStr);
    assert.strictEqual(buffer.toHex(), '112233');
  });

  it('should throw an error for an unsupported encoding', function () {
    assert.throws(() => {
      buffer.putBytes('test', 'unsupported-encoding');
    }, /Invalid encoding/);
  });
});
