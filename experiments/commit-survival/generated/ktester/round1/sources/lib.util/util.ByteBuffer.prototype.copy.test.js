const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.copy', function () {
  let original;

  // Create a fresh ByteBuffer before each test
  beforeEach(function () {
    // initialise with a known binary string (ASCII chars for simplicity)
    original = node_forge.util.createBuffer('forge-test');
  });

  afterEach(function () {
    // nothing special to clean up
  });

  it('should return a new buffer instance (not the same object)', function () {
    const copy = original.copy();
    assert.notStrictEqual(copy, original, 'copy should be a different object');
  });

  it('should preserve the underlying data', function () {
    const copy = original.copy();

    // .bytes() returns the remaining bytes from the current read offset
    // both buffers start with read offset 0, so the full content should match
    assert.strictEqual(copy.bytes(), original.bytes(),
      'copied buffer should contain the same data');
  });

  it('should preserve the read pointer', function () {
    // advance the read pointer of the original by reading two bytes
    const firstByte = original.getByte();   // 'f'
    const secondByte = original.getByte();  // 'o'

    const copy = original.copy();

    // The copy should have the same read offset (2), so its next byte should be the same as original's next byte
    const nextOriginal = original.getByte(); // 'r'
    const nextCopy = copy.getByte();        // should also be 'r'

    assert.strictEqual(nextOriginal, nextCopy,
      'copy should have the same read offset as the original');
    // also verify the values we read earlier are identical
    assert.strictEqual(firstByte, 0x66); // 'f' charCode
    assert.strictEqual(secondByte, 0x6f); // 'o' charCode
  });

  it('modifying the original after copy does not affect the copy', function () {
    const copy = original.copy();

    // mutate original: append a byte and truncate one byte from the end
    original.putByte(0x41); // 'A'
    original.truncate(1);  // remove the appended 'A'

    // copy should remain unchanged
    assert.strictEqual(copy.bytes(), 'forge-test',
      'copy should retain original data after original is mutated');
  });

  it('modifying the copy after creation does not affect the original', function () {
    const copy = original.copy();

    // mutate copy: read a byte and then put a new byte at the end
    copy.getByte(); // advance read pointer by 1
    copy.putByte(0x42); // 'B'

    // original should be untouched
    assert.strictEqual(original.bytes(), 'forge-test',
      'original should retain its data after copy is mutated');
    // original read pointer should still be 0
    assert.strictEqual(original.read, 0, 'original read pointer should be unchanged');
    // copy read pointer should be 1 (since we consumed one byte)
    assert.strictEqual(copy.read, 1, 'copy read pointer should reflect the read operation');
  });

  it('copy of an empty buffer should also be empty and independent', function () {
    const empty = node_forge.util.createBuffer('');
    const copyEmpty = empty.copy();

    assert.strictEqual(empty.isEmpty(), true, 'original empty buffer should be empty');
    assert.strictEqual(copyEmpty.isEmpty(), true, 'copied empty buffer should be empty');
    // mutate copy
    copyEmpty.putByte(0x01);
    assert.strictEqual(empty.isEmpty(), true, 'original should stay empty after copy is mutated');
    assert.strictEqual(copyEmpty.isEmpty(), false, 'copy should reflect the mutation');
  });

    it('ByteStringBuffer.copy – empty buffer', function () {
        const buf = node_forge.util.createBuffer('');
        const copy = buf.copy();
    
        // instance checks
        assert.notStrictEqual(copy, buf, 'copy must be a different object');
        assert.ok(copy instanceof node_forge.util.ByteStringBuffer,
          'copy should be an instance of ByteStringBuffer');
    
        // state checks
        assert.strictEqual(copy.data, '', 'data should be empty string');
        assert.strictEqual(copy.read, 0, 'read pointer should be 0');
      });

    it('ByteStringBuffer.copy – non‑empty buffer', function () {
        const buf = node_forge.util.createBuffer('ABC');
        const copy = buf.copy();
    
        assert.notStrictEqual(copy, buf, 'copy must be a different object');
        assert.ok(copy instanceof node_forge.util.ByteStringBuffer,
          'copy should be an instance of ByteStringBuffer');
    
        assert.strictEqual(copy.data, 'ABC', 'data should equal "ABC"');
        assert.strictEqual(copy.read, 0, 'read pointer should be 0');
      });

    it('ByteStringBuffer.copy – after partial read', function () {
        const buf = node_forge.util.createBuffer('XYZ');
        // consume one byte, advancing read to 1
        buf.getByte();
    
        const copy = buf.copy();
    
        assert.notStrictEqual(copy, buf, 'copy must be a different object');
        assert.ok(copy instanceof node_forge.util.ByteStringBuffer,
          'copy should be an instance of ByteStringBuffer');
    
        assert.strictEqual(copy.data, 'XYZ', 'data should remain "XYZ"');
        assert.strictEqual(copy.read, 1, 'read pointer should be preserved (1)');
      });

    it('ByteStringBuffer.copy – independence of original after copy', function () {
        const buf = node_forge.util.createBuffer('ABC');
        const copy = buf.copy();
    
        // mutate original after copy
        buf.putByte(0xFF); // append 0xFF
    
        // expected values
        const expectedOriginalData = 'ABC' + String.fromCharCode(0xFF);
        const expectedCopyData = 'ABC';
    
        assert.strictEqual(buf.data, expectedOriginalData,
          'original data should reflect the mutation');
        assert.strictEqual(copy.data, expectedCopyData,
          'copy must retain the original data without the mutation');
      });

    it('ByteStringBuffer.copy – buffer constructed from Uint8Array', function () {
        // Uint8Array with bytes [1,2,3]
        const arr = new Uint8Array([1, 2, 3]);
        const buf = node_forge.util.createBuffer(arr);
        const copy = buf.copy();
    
        assert.notStrictEqual(copy, buf, 'copy must be a different object');
        assert.ok(copy instanceof node_forge.util.ByteStringBuffer,
          'copy should be an instance of ByteStringBuffer');
    
        // The internal binary string should contain the three characters with codes 1,2,3
        const expectedBinary = String.fromCharCode(1, 2, 3);
        assert.strictEqual(copy.data, expectedBinary,
          'data should match the binary representation of the Uint8Array');
        assert.strictEqual(copy.read, 0, 'read pointer should be 0');
      });

    it('ByteStringBuffer.copy – read pointer at end of buffer', function () {
        const buf = node_forge.util.createBuffer('HI');
        // consume both bytes
        buf.getByte();
        buf.getByte();
    
        const copy = buf.copy();
    
        assert.notStrictEqual(copy, buf, 'copy must be a different object');
        assert.ok(copy instanceof node_forge.util.ByteStringBuffer,
          'copy should be an instance of ByteStringBuffer');
    
        assert.strictEqual(copy.data, 'HI', 'data should remain "HI"');
        assert.strictEqual(copy.read, 2, 'read pointer should be preserved at end (2)');
      });
});
