let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the public API (forge.util)

describe('test node_forge', function () {
  it('test forge.util.ByteBuffer.prototype.putInt16', function (done) {
    // Positive value test
    let bufPos = forge.util.createBuffer();          // creates a ByteBuffer
    bufPos.putInt16(0x1234);                         // 0x12 0x34 in big‑endian
    let hexPos = forge.util.bytesToHex(bufPos.bytes());
    assert.strictEqual(
      hexPos,
      '1234',
      'putInt16 should encode 0x1234 as 0x12 0x34'
    );

    // Negative value test (two’s complement)
    let bufNeg = forge.util.createBuffer();
    bufNeg.putInt16(-1);                             // should be 0xFF 0xFF
    let hexNeg = forge.util.bytesToHex(bufNeg.bytes());
    assert.strictEqual(
      hexNeg,
      'ffff',
      'putInt16 should encode -1 as 0xFF 0xFF'
    );

    done();
  });
});