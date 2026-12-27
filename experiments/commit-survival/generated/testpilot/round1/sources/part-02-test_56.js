let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test forge.util.ByteBuffer integer writes', function (done) {
    // -----------------------------------------------------------------
    // 32‑bit integer (big‑endian) using putInt32
    // -----------------------------------------------------------------
    const buf32 = forge.util.createBuffer();               // new ByteBuffer
    const ret32 = buf32.putInt32(0x12345678);              // write 4 bytes
    assert.strictEqual(ret32, buf32, 'putInt32 should return the buffer');

    // Convert the binary string to a Node Buffer for easy comparison
    let bytes = Buffer.from(buf32.getBytes(), 'binary');
    assert.deepStrictEqual(
      Array.from(bytes),
      [0x12, 0x34, 0x56, 0x78],
      '32‑bit integer should be written as 0x12 0x34 0x56 0x78'
    );

    // -----------------------------------------------------------------
    // 8‑bit integer using putByte
    // -----------------------------------------------------------------
    const buf8 = forge.util.createBuffer();
    const ret8 = buf8.putByte(0xFF);
    assert.strictEqual(ret8, buf8, 'putByte should return the buffer');

    bytes = Buffer.from(buf8.getBytes(), 'binary');
    assert.deepStrictEqual(
      Array.from(bytes),
      [0xFF],
      '8‑bit integer should be written as 0xFF'
    );

    // -----------------------------------------------------------------
    // 16‑bit integer (big‑endian) using putInt16
    // -----------------------------------------------------------------
    const buf16 = forge.util.createBuffer();
    const ret16 = buf16.putInt16(0x01);   // value fits in one byte, leading zero expected
    assert.strictEqual(ret16, buf16, 'putInt16 should return the buffer');

    bytes = Buffer.from(buf16.getBytes(), 'binary');
    assert.deepStrictEqual(
      Array.from(bytes),
      [0x00, 0x01],
      '16‑bit integer 0x01 should be written as 0x00 0x01 (big‑endian)'
    );

    done();
  });
});