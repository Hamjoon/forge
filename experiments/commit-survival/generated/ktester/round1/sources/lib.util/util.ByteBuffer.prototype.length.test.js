const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.length', function () {
  // The buffer instance used in each test
  let buf;

  // Runs once before the suite
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh buffer
  beforeEach(function () {
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buf = null;
  });

  // Runs once after the suite
  after(function () {
    // No global teardown required
  });

  it('should return 0 for a newly created empty buffer', function () {
    assert.strictEqual(buf.length(), 0);
  });

  it('should correctly report length after putting a binary string', function () {
    buf.putBytes('abc');
    assert.strictEqual(buf.length(), 3);
  });

  it('should decrease length after reading bytes', function () {
    buf.putBytes('abcd');
    assert.strictEqual(buf.length(), 4);
    // read one byte
    const b = buf.getByte();
    assert.strictEqual(b, 'a'.charCodeAt(0));
    assert.strictEqual(buf.length(), 3);
    // read another two bytes
    buf.getBytes(2);
    assert.strictEqual(buf.length(), 1);
  });

  it('should reflect the length of data passed to the constructor (string)', function () {
    const s = 'hello';
    const b = new node_forge.util.ByteBuffer(s);
    assert.strictEqual(b.length(), s.length);
  });

  it('should reflect the length of data passed to the constructor (ArrayBuffer/TypedArray)', function () {
    const arr = new Uint8Array([0x01, 0x02, 0x03, 0x04]);
    const b = new node_forge.util.ByteBuffer(arr);
    assert.strictEqual(b.length(), arr.length);
  });

  it('should return 0 after clear() is called', function () {
    buf.putBytes('some data');
    assert.strictEqual(buf.length(), 9);
    buf.clear();
    assert.strictEqual(buf.length(), 0);
  });

  it('should handle putByte correctly', function () {
    buf.putByte(0x41); // 'A'
    assert.strictEqual(buf.length(), 1);
    assert.strictEqual(buf.getByte(), 0x41);
    assert.strictEqual(buf.length(), 0);
  });

  it('should handle putString (UTF‑8) correctly', function () {
    const str = '✓'; // multi‑byte UTF‑8 character (0xE2 0x9C 0x93)
    buf.putString(str);
    // encodeUtf8 turns it into three bytes
    assert.strictEqual(buf.length(), 3);
    // consume all bytes and verify length goes to 0
    buf.getBytes(3);
    assert.strictEqual(buf.length(), 0);
  });

    it('should reset length to 0 after getBytes() with no count', function () {
        buf.putBytes('foobar'); // 6 bytes
        assert.strictEqual(buf.length(), 6);
        const all = buf.getBytes(); // read everything
        assert.strictEqual(all, 'foobar');
        assert.strictEqual(buf.length(), 0);
      });

    it('should maintain correct length across mixed operations', function () {
        buf.putBytes('12345'); // 5 bytes
        assert.strictEqual(buf.length(), 5);
    
        // read two bytes
        buf.getBytes(2);
        assert.strictEqual(buf.length(), 3);
    
        // add three more bytes
        buf.putBytes('abc');
        assert.strictEqual(buf.length(), 6);
    
        // read one byte
        buf.getByte();
        assert.strictEqual(buf.length(), 5);
      });
});
