let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.ByteBuffer.prototype.getSignedInt', function(done) {
    // Helper to create a ByteBuffer from an array of byte values
    function makeBuffer(bytes) {
      const buf = node_forge.util.createBuffer();
      bytes.forEach(b => buf.putByte(b));
      return buf;
    }

    // n = 2 (2‑byte values)
    // max = 2 << (2‑2) = 2, max<<1 = 4
    // Expected mapping:
    // 0x0000 -> 0
    // 0x0001 -> 1
    // 0x0002 -> -2  (2 - 4)
    // 0x0003 -> -1  (3 - 4)
    let buf00 = makeBuffer([0x00, 0x00]);
    assert.strictEqual(buf00.getSignedInt(2), 0, '0x0000 should be 0');

    let buf01 = makeBuffer([0x00, 0x01]);
    assert.strictEqual(buf01.getSignedInt(2), 1, '0x0001 should be 1');

    let buf02 = makeBuffer([0x00, 0x02]);
    assert.strictEqual(buf02.getSignedInt(2), -2, '0x0002 should be -2');

    let buf03 = makeBuffer([0x00, 0x03]);
    assert.strictEqual(buf03.getSignedInt(2), -1, '0x0003 should be -1');

    // n = 4 (4‑byte values)
    // max = 2 << (4‑2) = 8, max<<1 = 16
    // Expected mapping:
    // 0x00000007 -> 7
    // 0x00000008 -> -8  (8 - 16)
    // 0x00000009 -> -7  (9 - 16)
    let buf07 = makeBuffer([0x00, 0x00, 0x00, 0x07]);
    assert.strictEqual(buf07.getSignedInt(4), 7, '0x00000007 should be 7');

    let buf08 = makeBuffer([0x00, 0x00, 0x00, 0x08]);
    assert.strictEqual(buf08.getSignedInt(4), -8, '0x00000008 should be -8');

    let buf09 = makeBuffer([0x00, 0x00, 0x00, 0x09]);
    assert.strictEqual(buf09.getSignedInt(4), -7, '0x00000009 should be -7');

    done();
  });
});