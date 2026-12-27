const assert = require('assert');
const node_forge = require('node-forge');

const util = node_forge.util;

describe('util.ByteBuffer.prototype.putBuffer', function () {
  // Buffers that will be used in the tests
  let srcBuffer;
  let dstBuffer;

  // Runs once before all tests in this suite
  before(function () {
    // No global initialization needed for this module
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a source buffer containing the string "123"
    srcBuffer = new node_forge.util.ByteBuffer('123');
    // Create a destination buffer containing the string "abc"
    dstBuffer = new node_forge.util.ByteBuffer('abc');
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly release references (helps garbage collection in long test runs)
    srcBuffer = null;
    dstBuffer = null;
  });

  // Runs once after all tests in this suite have finished
  after(function () {
    // No cleanup required
  });

  it('should copy all bytes from source to destination and clear source', function () {
    // Call the method under test
    const ret = dstBuffer.putBuffer(srcBuffer);

    // The method should be chainable and return the destination buffer
    assert.strictEqual(ret, dstBuffer, 'putBuffer should return the destination buffer');

    // Destination buffer should now contain the original bytes followed by the source bytes
    const expectedDst = 'abc123'; // concatenated binary string
    assert.strictEqual(dstBuffer.getBytes(), expectedDst, 'Destination buffer should contain concatenated data');

    // Source buffer should be emptied after the operation
    assert.strictEqual(srcBuffer.getBytes(), '', 'Source buffer should be empty after putBuffer');
  });

  it('should handle an empty source buffer without altering destination', function () {
    // Empty the source buffer explicitly
    srcBuffer.clear();

    // Perform the operation
    const ret = dstBuffer.putBuffer(srcBuffer);

    // Verify chainability
    assert.strictEqual(ret, dstBuffer, 'putBuffer should return the destination buffer');

    // Destination should remain unchanged
    assert.strictEqual(dstBuffer.getBytes(), 'abc', 'Destination buffer should be unchanged when source is empty');

    // Source should still be empty
    assert.strictEqual(srcBuffer.getBytes(), '', 'Source buffer should remain empty');
  });

  it('should work when both buffers are newly created (no initial data)', function () {
    // Create fresh empty buffers
    const emptySrc = new node_forge.util.ByteBuffer();
    const emptyDst = new node_forge.util.ByteBuffer();

    // Put empty source into empty destination
    emptyDst.putBuffer(emptySrc);

    // Both should still be empty
    assert.strictEqual(emptyDst.getBytes(), '', 'Destination should stay empty');
    assert.strictEqual(emptySrc.getBytes(), '', 'Source should stay empty');
  });

    it('copies all bytes from source to destination and clears source', function () {
          const ret = dstBuffer.putBuffer(srcBuffer);
          assert.strictEqual(ret, dstBuffer, 'should be chainable');
          // destination now contains "abc123"
          assert.strictEqual(dstBuffer.getBytes(), 'abc123', 'destination data');
          // source cleared
          assert.strictEqual(srcBuffer.getBytes(), '', 'source cleared');
        });

    it('appends to an already‑populated target buffer', function () {
          const target = new util.ByteBuffer('123');
          const src = new util.ByteBuffer('XYZ');
          const ret = target.putBuffer(src);
          assert.strictEqual(ret, target);
          assert.strictEqual(target.getBytes(), '123XYZ');
          assert.strictEqual(src.getBytes(), '');
        });

    it('handles empty source without altering destination', function () {
          srcBuffer.clear(); // make source empty
          const ret = dstBuffer.putBuffer(srcBuffer);
          assert.strictEqual(ret, dstBuffer);
          assert.strictEqual(dstBuffer.getBytes(), 'abc');
          assert.strictEqual(srcBuffer.getBytes(), '');
        });

    it('handles both buffers empty (no‑op)', function () {
          const emptySrc = new util.ByteBuffer();
          const emptyDst = new util.ByteBuffer();
          const ret = emptyDst.putBuffer(emptySrc);
          assert.strictEqual(ret, emptyDst);
          assert.strictEqual(emptyDst.getBytes(), '');
          assert.strictEqual(emptySrc.getBytes(), '');
        });

    it('copies from a source with a non‑zero read pointer (unread bytes only)', function () {
          const src = new util.ByteBuffer('hello');
          src.read = 2; // unread part = "llo"
          const target = new util.ByteBuffer('ABC');
          target.putBuffer(src);
          // target should now be "ABCllo"
          assert.strictEqual(target.getBytes(), 'ABCllo');
          // source cleared
          assert.strictEqual(src.getBytes(), '');
        });

    it('source fully consumed (read === length) results in no data appended but source cleared', function () {
          const src = new util.ByteBuffer('SRC');
          src.read = src.length(); // read pointer at end
          const target = new util.ByteBuffer('TARGET');
          target.putBuffer(src);
          assert.strictEqual(target.getBytes(), 'TARGET');
          assert.strictEqual(src.getBytes(), '');
        });

    it('target with non‑zero read pointer remains unchanged after putBuffer', function () {
          const target = new util.ByteBuffer('abc');
          target.read = 1; // unread part "bc"
          const src = new util.ByteBuffer('XYZ');
          target.putBuffer(src);
          // underlying data should be "abcXYZ"
          assert.strictEqual(target.bytes(), 'abcXYZ');
          // read pointer stays at 1
          assert.strictEqual(target.read, 1);
          // source cleared
          assert.strictEqual(src.getBytes(), '');
        });

    it('mock source object with getBytes() works (no state to clear)', function () {
          const mock = { getBytes: function () { return 'BBB'; } };
          const target = new util.ByteBuffer('AAA');
          const ret = target.putBuffer(mock);
          assert.strictEqual(ret, target);
          assert.strictEqual(target.getBytes(), 'AAABBB');
          // mock has no clear method – nothing to verify
        });

    it('source getBytes throws – error propagates and target unchanged', function () {
          const src = { getBytes: function () { throw new Error('boom'); } };
          const target = new util.ByteBuffer('orig');
          assert.throws(() => target.putBuffer(src), /boom/);
          // target unchanged
          assert.strictEqual(target.bytes(), 'orig');
        });

    it('source getBytes returns a non‑string (number) – value coerced to string', function () {
          const src = { getBytes: function () { return 12345; } };
          const target = new util.ByteBuffer('orig');
          const ret = target.putBuffer(src);
          assert.strictEqual(ret, target);
          assert.strictEqual(target.getBytes(), 'orig12345');
        });

    it('self‑copy (putBuffer on the same instance) preserves data', function () {
          const buf = new util.ByteBuffer('self');
          // putBuffer on itself
          const ret = buf.putBuffer(buf);
          assert.strictEqual(ret, buf);
          // data should still be "self"
          assert.strictEqual(buf.getBytes(), 'self');
          // read pointer should be reset to 0 after clear()
          assert.strictEqual(buf.read, 0);
        });

    it('source read pointer beyond data length yields empty slice, source cleared', function () {
          const src = new util.ByteBuffer('B');
          src.read = 5; // beyond length
          const target = new util.ByteBuffer('A');
          target.putBuffer(src);
          assert.strictEqual(target.getBytes(), 'A'); // unchanged
          assert.strictEqual(src.getBytes(), '');
        });

    it('throws when buffer is null', function () {
          const target = new util.ByteBuffer();
          assert.throws(() => target.putBuffer(null), TypeError);
        });

    it('throws when buffer is undefined', function () {
          const target = new util.ByteBuffer();
          assert.throws(() => target.putBuffer(undefined), TypeError);
        });

    it('throws when buffer is a primitive (number)', function () {
          const target = new util.ByteBuffer();
          assert.throws(() => target.putBuffer(42), TypeError);
        });

    it('throws when buffer.getBytes is not a function (property is number)', function () {
          const target = new util.ByteBuffer();
          const bad = { getBytes: 123 };
          assert.throws(() => target.putBuffer(bad), TypeError);
        });

    it('throws when buffer lacks getBytes method', function () {
          const target = new util.ByteBuffer();
          const bad = {};
          assert.throws(() => target.putBuffer(bad), TypeError);
        });
});
