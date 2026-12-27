const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putBuffer', function () {
  // No special global setup needed for these tests
  before(function () {
    // Ensure the ByteBuffer alias points to ByteStringBuffer (as in the library)
    assert.strictEqual(typeof node_forge.util.ByteBuffer, 'function');
  });

  beforeEach(function () {
    // Nothing to initialise before each test
  });

  afterEach(function () {
    // Nothing to clean up after each test
  });

  after(function () {
    // No global teardown required
  });

  it('should copy bytes from source buffer to target buffer and clear source', function () {
    // Create two ByteBuffer instances
    const target = new node_forge.util.ByteBuffer(); // empty buffer
    const source = new node_forge.util.ByteBuffer();

    // Populate source with known data
    const data = 'Hello, Forge!';
    source.putBytes(data);

    // Verify source contains the data before the operation
    assert.strictEqual(source.bytes(), data);
    assert.strictEqual(source.isEmpty(), false);
    assert.strictEqual(target.isEmpty(), true);

    // Perform the putBuffer operation
    const ret = target.putBuffer(source);

    // The method should return the target buffer (this)
    assert.strictEqual(ret, target, 'putBuffer should return the target buffer for chaining');

    // After copying, target should contain the data
    assert.strictEqual(target.bytes(), data, 'target buffer should contain the copied bytes');

    // Source buffer should be cleared (empty) because getBytes() clears it
    assert.strictEqual(source.isEmpty(), true, 'source buffer should be empty after putBuffer');
    assert.strictEqual(source.bytes(), '', 'source buffer bytes should be empty string');
  });

  it('should work correctly when source buffer is empty', function () {
    const target = new node_forge.util.ByteBuffer();
    const source = new node_forge.util.ByteBuffer(); // empty

    // Ensure both are empty initially
    assert.strictEqual(target.isEmpty(), true);
    assert.strictEqual(source.isEmpty(), true);

    // Call putBuffer with an empty source
    const ret = target.putBuffer(source);

    // Return value should still be the target
    assert.strictEqual(ret, target);

    // Both buffers should remain empty
    assert.strictEqual(target.isEmpty(), true);
    assert.strictEqual(source.isEmpty(), true);
    assert.strictEqual(target.bytes(), '');
    assert.strictEqual(source.bytes(), '');
  });

  it('should allow chaining of multiple putBuffer calls', function () {
    const bufA = new node_forge.util.ByteBuffer();
    const bufB = new node_forge.util.ByteBuffer();
    const bufC = new node_forge.util.ByteBuffer();

    bufB.putBytes('ABC');
    bufC.putBytes('123');

    // Chain putBuffer calls
    bufA.putBuffer(bufB).putBuffer(bufC);

    // After chaining, bufA should contain concatenated data
    assert.strictEqual(bufA.bytes(), 'ABC123');

    // Both source buffers should be cleared
    assert.strictEqual(bufB.isEmpty(), true);
    assert.strictEqual(bufC.isEmpty(), true);
  });

  it('copies bytes from a non‑empty source buffer to an empty destination', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = new node_forge.util.ByteBuffer();

    src.putBytes('ABC');

    // sanity checks before the operation
    assert.strictEqual(src.bytes(), 'ABC');
    assert.strictEqual(src.isEmpty(), false);
    assert.strictEqual(dst.isEmpty(), true);

    const ret = dst.putBuffer(src);

    // `putBuffer` should be chainable
    assert.strictEqual(ret, dst);
    // destination now contains the copied bytes
    assert.strictEqual(dst.bytes(), 'ABC');
    // source has been cleared by getBytes()
    assert.strictEqual(src.isEmpty(), true);
    assert.strictEqual(src.bytes(), '');
  });

  it('copies only the unread portion of a partially‑read source buffer', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = new node_forge.util.ByteBuffer();

    src.putBytes('12345');
    // advance read pointer by two bytes
    src.getByte();
    src.getByte(); // read = 2, remaining = '345'

    const ret = dst.putBuffer(src);
    assert.strictEqual(ret, dst);
    assert.strictEqual(dst.bytes(), '345');
    // source cleared
    assert.strictEqual(src.isEmpty(), true);
  });

  it('leaves destination unchanged when source buffer is empty', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = new node_forge.util.ByteBuffer(); // empty

    const ret = dst.putBuffer(src);
    assert.strictEqual(ret, dst);
    assert.strictEqual(dst.isEmpty(), true);
    assert.strictEqual(src.isEmpty(), true);
  });

  it('appends source bytes to an already populated destination buffer', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = new node_forge.util.ByteBuffer();

    dst.putBytes('XYZ');
    src.putBytes('AB');

    dst.putBuffer(src);
    assert.strictEqual(dst.bytes(), 'XYZAB');
    assert.strictEqual(src.isEmpty(), true);
  });

  it('accepts a plain object with a getBytes() method (no clear called)', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = { getBytes: () => 'hello' };

    dst.putBuffer(src);
    assert.strictEqual(dst.bytes(), 'hello');
    // source object is untouched – we cannot check a "cleared" state,
    // but it should still be the same reference.
    assert.strictEqual(typeof src.getBytes, 'function');
  });

  it('throws when the argument does not provide a getBytes() method', function () {
    const dst = new node_forge.util.ByteBuffer();
    const bad = { foo: 'bar' };

    assert.throws(() => {
      dst.putBuffer(bad);
    }, TypeError);
  });

  it('preserves destination read pointer when destination has been partially read', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = new node_forge.util.ByteBuffer();

    dst.putBytes('XYZ');
    dst.getByte(); // read = 1, data still "XYZ"
    src.putBytes('ABC');

    dst.putBuffer(src);
    // After appending, the unread portion should be "YZABC"
    // (the already‑read byte is not part of the result of bytes())
    assert.strictEqual(dst.bytes(), 'YZABC');
    assert.strictEqual(dst.read, 1);
    assert.strictEqual(src.isEmpty(), true);
  });

  it('self‑put (buffer.putBuffer(buffer)) is a no‑op and leaves data unchanged', function () {
    const buf = new node_forge.util.ByteBuffer();
    buf.putBytes('hello');

    // capture initial state
    const beforeData = buf.bytes();
    const beforeRead = buf.read;

    buf.putBuffer(buf);
    // after self‑put the data should be identical and read reset to 0
    assert.strictEqual(buf.bytes(), beforeData);
    assert.strictEqual(buf.read, 0);
  });

  it('propagates an Error thrown by the source getBytes() method', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = {
      getBytes: () => { throw new Error('boom'); }
    };

    assert.throws(() => {
      dst.putBuffer(src);
    }, /boom/);
  });

  it('coerces non‑string return values from getBytes() to strings', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = {
      getBytes: () => 12345 // number, not a string
    };

    dst.putBuffer(src);
    assert.strictEqual(dst.bytes(), '12345');
  });

  it('copies only unread bytes after the source has been compacted', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = new node_forge.util.ByteBuffer();

    src.putBytes('123456');
    src.getBytes(2); // read pointer = 2, remaining = '3456'
    src.compact();   // moves remaining bytes to start, read = 0

    dst.putBuffer(src);
    assert.strictEqual(dst.bytes(), '3456');
    assert.strictEqual(src.isEmpty(), true);
  });

  it('handles a source that is empty but has a non‑zero read pointer', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = new node_forge.util.ByteBuffer();

    src.putBytes('XYZ');
    src.getBytes(3); // now read = 3, length = 0 (empty)

    const ret = dst.putBuffer(src);
    assert.strictEqual(ret, dst);
    // destination unchanged (still empty)
    assert.strictEqual(dst.isEmpty(), true);
    // source cleared by getBytes() (read reset to 0)
    assert.strictEqual(src.isEmpty(), true);
    assert.strictEqual(src.read, 0);
  });

  // -----------------------------------------------------------------
  // Test invalid arguments – previously used an undefined `name` variable.
  // We now iterate over a set of values that should all cause a TypeError.
  // -----------------------------------------------------------------
  const invalidValues = [
    null,
    undefined,
    42,
    'string',
    {},
    [],
    true,
    Symbol('sym')
  ];

  invalidValues.forEach((val) => {
    it(`throws TypeError when called with ${JSON.stringify(val)}`, function () {
      const dst = new node_forge.util.ByteBuffer();
      assert.throws(() => {
        dst.putBuffer(val);
      }, TypeError);
    });
  });

  it('propagates a non‑Error value thrown by source getBytes()', function () {
    const dst = new node_forge.util.ByteBuffer();
    const src = {
      getBytes: () => { throw 'boom'; } // throwing a string
    };

    try {
      dst.putBuffer(src);
      // If we get here, the test failed
      assert.fail('Expected a non‑Error value to be thrown');
    } catch (e) {
      // The thrown value should be exactly the string we threw
      assert.strictEqual(e, 'boom');
    }
  });

  it('supports chaining multiple putBuffer calls', function () {
    const a = new node_forge.util.ByteBuffer();
    const b = new node_forge.util.ByteBuffer();
    const c = new node_forge.util.ByteBuffer();

    b.putBytes('ABC');
    c.putBytes('123');

    a.putBuffer(b).putBuffer(c);
    assert.strictEqual(a.bytes(), 'ABC123');
    assert.strictEqual(b.isEmpty(), true);
    assert.strictEqual(c.isEmpty(), true);
  });
});
