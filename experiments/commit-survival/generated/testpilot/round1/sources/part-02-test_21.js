let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.ByteBuffer.prototype.getInt32', function (done) {
    // Positive 32‑bit integer
    const posVal = 0x01020304; // 16909060
    // create a fresh buffer, write the int, then reset the read pointer
    let bufPos = forge.util.createBuffer();
    bufPos.putInt32(posVal);
    // reset the buffer by creating a new one from the written bytes
    bufPos = forge.util.createBuffer(bufPos.getBytes());
    const readPos = bufPos.getInt32();
    assert.strictEqual(readPos, posVal, 'Positive int32 should be read correctly');

    // Negative 32‑bit integer
    const negVal = -123456789;
    let bufNeg = forge.util.createBuffer();
    bufNeg.putInt32(negVal);
    // reset the buffer by creating a new one from the written bytes
    bufNeg = forge.util.createBuffer(bufNeg.getBytes());
    const readNeg = bufNeg.getInt32();
    assert.strictEqual(readNeg, negVal, 'Negative int32 should be read correctly');

    done();
  });
});