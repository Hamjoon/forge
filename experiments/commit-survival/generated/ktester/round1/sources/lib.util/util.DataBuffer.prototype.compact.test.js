const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.compact', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh DataBuffer instance
  beforeEach(function () {
    // DataBuffer can be instantiated without arguments
    buffer = new node_forge.util.DataBuffer();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should not modify the buffer when read pointer is zero', function () {
    // Fill the buffer with three bytes
    buffer.putByte(0xAA).putByte(0xBB).putByte(0xCC);

    // No reads have been performed, so read === 0
    assert.strictEqual(buffer.read, 0);
    const beforeData = buffer.getBytes(); // consumes all bytes
    // Reset buffer to original state for compact test
    buffer = new node_forge.util.DataBuffer();
    buffer.putByte(0xAA).putByte(0xBB).putByte(0xCC);

    // Call compact – should be a no‑op
    const ret = buffer.compact();

    // Verify that the method returns the same buffer (chainable)
    assert.strictEqual(ret, buffer);
    // Verify that read pointer is still zero
    assert.strictEqual(buffer.read, 0);
    // Verify that the underlying bytes are unchanged
    const afterData = buffer.getBytes();
    assert.deepStrictEqual(afterData, beforeData);
  });

  it('should shift remaining bytes to the start when read > 0', function () {
    // Write three distinct bytes
    buffer.putByte(0x01).putByte(0x02).putByte(0x03);
    // Read one byte – this moves the read pointer forward
    const first = buffer.getByte();
    assert.strictEqual(first, 0x01);
    assert.strictEqual(buffer.read, 1);
    assert.strictEqual(buffer.write, 3);
    assert.strictEqual(buffer.length(), 2); // two bytes left to read

    // Compact the buffer
    const ret = buffer.compact();

    // Method should be chainable
    assert.strictEqual(ret, buffer);
    // After compact, read should be reset to 0
    assert.strictEqual(buffer.read, 0);
    // Write pointer should now reflect the remaining length
    assert.strictEqual(buffer.write, 2);
    // Length should still be 2
    assert.strictEqual(buffer.length(), 2);

    // The remaining bytes should be 0x02, 0x03
    const remaining = buffer.getBytes(); // returns Uint8Array
    assert.ok(remaining instanceof Uint8Array);
    assert.deepStrictEqual(Array.from(remaining), [0x02, 0x03]);
  });

  it('should handle compact on an empty buffer gracefully', function () {
    // Buffer is empty; read and write are both 0
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.write, 0);
    assert.strictEqual(buffer.isEmpty(), true);

    // Compact should be a no‑op but still return the buffer
    const ret = buffer.compact();
    assert.strictEqual(ret, buffer);
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.write, 0);
    assert.strictEqual(buffer.isEmpty(), true);
  });

    it('should behave according to the JSON test matrix', function () {
        cases.forEach(test => {
          // Reset buffer for each case
          buffer = new node_forge.util.DataBuffer();
    
          // No input bytes – the buffer stays empty
          const beforeUnderlying = buffer.data.buffer; // underlying ArrayBuffer
          const beforeRead = buffer.read;
          const beforeWrite = buffer.write;
    
          // Perform the operation under test
          const ret = buffer.compact();
    
          // ---- Assertions ---------------------------------------------------------
          // Method should be chainable (return the same instance)
          assert.strictEqual(ret, buffer, test.description);
    
          // Verify read/write pointers match expectations
          assert.strictEqual(buffer.read, test.expected.read, test.description);
          assert.strictEqual(buffer.write, test.expected.write, test.description);
    
          // Verify the logical content of the buffer (as a binary string)
          const out = buffer.getBytes(); // Uint8Array
          const outStr = Buffer.from(out).toString('binary');
          assert.strictEqual(outStr, test.expected.bytes, test.description);
    
          // Verify we indeed have the same instance (redundant but explicit)
          assert.strictEqual(test.expected.sameInstance, true, test.description);
    
          // Verify whether the underlying ArrayBuffer was replaced
          const afterUnderlying = buffer.data.buffer;
          if (test.expected.bufferChanged) {
            assert.notStrictEqual(afterUnderlying, beforeUnderlying, test.description);
          } else {
            assert.strictEqual(afterUnderlying, beforeUnderlying, test.description);
          }
        });
      });
});
