let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.ByteBuffer.prototype.putInt32Le', function(done) {
    // Test a positive 32‑bit integer
    let bufPos = new node_forge.util.ByteBuffer();
    bufPos.putInt32Le(0x12345678);
    let bytesPos = bufPos.getBytes();
    assert.strictEqual(bytesPos.length, 4);
    const expectedPos = [0x78, 0x56, 0x34, 0x12]; // little‑endian order
    for (let i = 0; i < 4; ++i) {
      assert.strictEqual(bytesPos.charCodeAt(i), expectedPos[i],
        `Byte ${i} of positive test should be 0x${expectedPos[i].toString(16)}`);
    }

    // Test a negative 32‑bit integer (two's complement)
    let bufNeg = new node_forge.util.ByteBuffer();
    bufNeg.putInt32Le(-1);
    let bytesNeg = bufNeg.getBytes();
    assert.strictEqual(bytesNeg.length, 4);
    for (let i = 0; i < 4; ++i) {
      assert.strictEqual(bytesNeg.charCodeAt(i), 0xFF,
        `Byte ${i} of negative test should be 0xFF`);
    }

    done();
  });
});