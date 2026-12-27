const mocha = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.ByteBuffer.prototype.getInt24Le', function () {
    // Positive 24‑bit value
    let buf = forge.util.createBuffer();
    const posVal = 0x123456; // 1193046 decimal
    buf.putInt24Le(posVal);
    buf.seek(0);
    const readPos = buf.getInt24Le();
    assert.strictEqual(readPos, posVal);

    // Zero value
    buf = forge.util.createBuffer();
    buf.putInt24Le(0);
    buf.seek(0);
    assert.strictEqual(buf.getInt24Le(), 0);

    // Negative value (signed 24‑bit)
    buf = forge.util.createBuffer();
    const negVal = -1; // should be represented as 0xFFFFFF
    buf.putInt24Le(negVal);
    buf.seek(0);
    const readNeg = buf.getInt24Le();
    assert.strictEqual(readNeg, negVal);
  });
});