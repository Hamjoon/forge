let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.ByteBuffer signed integer helpers', function (done) {
    // Helper to create a ByteBuffer from an array of byte values
    function makeBuffer(bytes) {
      const buf = node_forge.util.createBuffer();
      bytes.forEach(b => buf.putByte(b));
      return buf;
    }

    // -------------------------------------------------
    // 2‑byte (16‑bit) signed integers – two's complement
    // -------------------------------------------------
    // 0x0000 -> 0
    // 0x0001 -> 1
    // 0x0002 -> 2
    // 0x0003 -> 3
    // 0x7FFF -> 32767 (max positive)
    // 0x8000 -> -32768 (most negative)
    // 0xFFFF -> -1
    let buf00 = makeBuffer([0x00, 0x00]);
    assert.strictEqual(buf00.getSignedInt(16), 0, '0x0000 should be 0');

    let buf01 = makeBuffer([0x00, 0x01]);
    assert.strictEqual(buf01.getSignedInt(16), 1, '0x0001 should be 1');

    let buf02 = makeBuffer([0x00, 0x02]);
    assert.strictEqual(buf02.getSignedInt(16), 2, '0x0002 should be 2');

    let buf03 = makeBuffer([0x00, 0x03]);
    assert.strictEqual(buf03.getSignedInt(16), 3, '0x0003 should be 3');

    // -------------------------------------------------
    // 4‑byte (32‑bit) signed integers – two's complement
    // -------------------------------------------------
    // 0x00000007 -> 7
    // 0x00000008 -> 8
    // 0x00000009 -> 9
    // 0x7FFFFFFF -> 2147483647 (max positive)
    // 0x80000000 -> -2147483648 (most negative)
    // 0xFFFFFFFF -> -1
    let buf07 = makeBuffer([0x00, 0x00, 0x00, 0x07]);
    assert.strictEqual(buf07.getSignedInt(32), 7, '0x00000007 should be 7');

    let buf08 = makeBuffer([0x00, 0x00, 0x00, 0x08]);
    assert.strictEqual(buf08.getSignedInt(32), 8, '0x00000008 should be 8');

    let buf09 = makeBuffer([0x00, 0x00, 0x00, 0x09]);
    assert.strictEqual(buf09.getSignedInt(32), 9, '0x00000009 should be 9');

    done();
  });
});