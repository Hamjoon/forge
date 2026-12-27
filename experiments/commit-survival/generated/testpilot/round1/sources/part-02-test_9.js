let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use a clear variable name

describe('test node_forge', function () {
  it('test node_forge.util.ByteBuffer.prototype.putInt16', function (done) {
    // ---------- Positive number test ----------
    // create a fresh ByteBuffer and write a 16‑bit integer
    const bbPosWrite = new forge.util.ByteBuffer();
    const posValue = 0x1234; // 4660 in decimal
    bbPosWrite.putInt16(posValue);

    // obtain the raw bytes that were written and create a new ByteBuffer
    // for reading – this resets the read offset to the start.
    const bbPosRead = new forge.util.ByteBuffer(bbPosWrite.getBytes());
    const readPos = bbPosRead.getInt16();

    assert.strictEqual(
      readPos,
      posValue,
      'putInt16 should correctly write a positive 16‑bit integer'
    );

    // ---------- Negative number test (signed 16‑bit) ----------
    const bbNegWrite = new forge.util.ByteBuffer();
    const negValue = -1; // should be encoded as 0xFFFF
    bbNegWrite.putInt16(negValue);

    // reset the offset by creating a fresh ByteBuffer from the written bytes
    const bbNegRead = new forge.util.ByteBuffer(bbNegWrite.getBytes());
    const readNeg = bbNegRead.getInt16();

    assert.strictEqual(
      readNeg,
      negValue,
      'putInt16 should correctly write a negative 16‑bit integer'
    );

    done();
  });
});