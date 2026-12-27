let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.ByteBuffer.prototype.putInt24Le', function (done) {
    const ByteBuffer = forge.util.ByteBuffer;

    // ---------- Positive value test ----------
    const posVal = 0x123456; // 1193046 decimal
    let bufPos = new ByteBuffer();
    bufPos.putInt24Le(posVal);

    // Reset the buffer by creating a fresh ByteBuffer from the current bytes
    bufPos = new ByteBuffer(bufPos.bytes());

    // Verify raw little‑endian bytes
    const rawPos = bufPos.getBytes(3);
    assert.strictEqual(rawPos.charCodeAt(0), 0x56);
    assert.strictEqual(rawPos.charCodeAt(1), 0x34);
    assert.strictEqual(rawPos.charCodeAt(2), 0x12);

    // Reset again for reading back the integer
    bufPos = new ByteBuffer(bufPos.bytes());
    const readPos = bufPos.getInt24Le();
    assert.strictEqual(readPos, posVal);

    // ---------- Negative value test (signed 24‑bit) ----------
    const negVal = -1; // should be encoded as 0xFF,0xFF,0xFF
    let bufNeg = new ByteBuffer();
    bufNeg.putInt24Le(negVal);

    // Reset the buffer
    bufNeg = new ByteBuffer(bufNeg.bytes());

    // Verify raw bytes for -1
    const rawNeg = bufNeg.getBytes(3);
    assert.strictEqual(rawNeg.charCodeAt(0), 0xFF);
    assert.strictEqual(rawNeg.charCodeAt(1), 0xFF);
    assert.strictEqual(rawNeg.charCodeAt(2), 0xFF);

    // Reset again for reading back the integer
    bufNeg = new ByteBuffer(bufNeg.bytes());
    const readNeg = bufNeg.getInt24Le();
    assert.strictEqual(readNeg, negVal);

    done();
  });
});