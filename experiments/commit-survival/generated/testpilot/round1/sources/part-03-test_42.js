let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.putSignedInt', function(done) {
    // Helper to create a fresh DataBuffer
    function newBuffer() {
      return new node_forge.util.DataBuffer();
    }

    // 8‑bit signed integer tests
    (function() {
      const buf = newBuffer();
      // Test a negative value (-1) -> should be stored as 0xFF
      buf.putSignedInt(-1, 8);
      // Reset read offset to start
      buf.read = 0;
      const unsigned = buf.getInt(8);
      const signed = node_forge.util.createBuffer(buf.getBytes()).getSignedInt(8);
      assert.strictEqual(unsigned, 0xFF, 'Unsigned representation of -1 should be 0xFF');
      assert.strictEqual(signed, -1, 'Signed read back should be -1');

      // Test the minimum 8‑bit signed value (-128)
      const buf2 = newBuffer();
      buf2.putSignedInt(-128, 8);
      buf2.read = 0;
      const signedMin = node_forge.util.createBuffer(buf2.getBytes()).getSignedInt(8);
      assert.strictEqual(signedMin, -128, 'Signed minimum 8‑bit value should be -128');

      // Test a positive value (127)
      const buf3 = newBuffer();
      buf3.putSignedInt(127, 8);
      buf3.read = 0;
      const signedPos = node_forge.util.createBuffer(buf3.getBytes()).getSignedInt(8);
      assert.strictEqual(signedPos, 127, 'Signed positive 8‑bit value should be 127');
    })();

    // 16‑bit signed integer tests
    (function() {
      const buf = newBuffer();
      // Test a negative 16‑bit value (-32768) -> should be stored as 0x8000
      buf.putSignedInt(-32768, 16);
      buf.read = 0;
      const unsigned = buf.getInt(16);
      const signed = node_forge.util.createBuffer(buf.getBytes()).getSignedInt(16);
      assert.strictEqual(unsigned, 0x8000, 'Unsigned representation of -32768 should be 0x8000');
      assert.strictEqual(signed, -32768, 'Signed read back should be -32768');

      // Test a positive 16‑bit value (32767)
      const buf2 = newBuffer();
      buf2.putSignedInt(32767, 16);
      buf2.read = 0;
      const signedPos = node_forge.util.createBuffer(buf2.getBytes()).getSignedInt(16);
      assert.strictEqual(signedPos, 32767, 'Signed positive 16‑bit value should be 32767');
    })();

    done();
  });
});