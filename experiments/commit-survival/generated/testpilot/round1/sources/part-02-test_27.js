let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the top‑level export

describe('test node_forge', function () {
  it('test node-forge.util.ByteBuffer.prototype.getInt', function (done) {
    // Bytes we want in the buffer: 00 01 FF FF FF 80 00 00 00
    const rawBytes = [
      0x00, 0x01, // 0‑1
      0xFF,       // 2
      0xFF, 0xFF, // 3‑4
      0x80, 0x00, 0x00, 0x00 // 5‑8
    ];

    // Build a ByteBuffer the way node‑forge expects it.
    const bb = new forge.util.ByteBuffer();
    rawBytes.forEach(b => bb.putByte(b));   // fill the buffer
    // (the internal pointer is now at the end, so we will seek before each read)

    // 1. Read a 2‑byte unsigned integer (00 01) => 1
    bb.seek(0);
    assert.strictEqual(bb.getInt(2), 1, 'getInt(2) should return 1');

    // 2. Read a 1‑byte signed integer (FF) => -1
    bb.seek(2);
    assert.strictEqual(bb.getInt(1), -1, 'getInt(1) should return -1');

    // 3. Read a 3‑byte signed integer (FF FF FF) => -1 (two’s complement)
    bb.seek(3);
    assert.strictEqual(bb.getInt(3), -1, 'getInt(3) should return -1');

    // 4. Read a 4‑byte signed integer (80 00 00 00) => -2147483648
    bb.seek(5);
    assert.strictEqual(
      bb.getInt(4),
      -2147483648,
      'getInt(4) should return -2147483648'
    );

    done();
  });
});