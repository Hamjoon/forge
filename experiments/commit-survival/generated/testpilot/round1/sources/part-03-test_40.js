let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test forge.util.ByteBuffer.prototype.putInt16Le', function (done) {
    // Positive integer test (0x1234 => little‑endian 0x34 0x12)
    let bb = new forge.util.ByteBuffer();
    bb.putInt16Le(0x1234);
    let bytes = bb.getBytes();               // returns a string
    assert.strictEqual(bytes.length, 2);
    assert.strictEqual(bytes.charCodeAt(0), 0x34);
    assert.strictEqual(bytes.charCodeAt(1), 0x12);

    // Negative integer test (-1 => 0xFF 0xFF)
    let bbNeg = new forge.util.ByteBuffer();
    bbNeg.putInt16Le(-1);
    let bytesNeg = bbNeg.getBytes();
    assert.strictEqual(bytesNeg.length, 2);
    assert.strictEqual(bytesNeg.charCodeAt(0), 0xFF);
    assert.strictEqual(bytesNeg.charCodeAt(1), 0xFF);

    done();
  });
});