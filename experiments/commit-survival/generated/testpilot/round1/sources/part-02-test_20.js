let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.ByteBuffer.prototype.getInt32', function(done) {
    // Positive value test: 0x01 0x02 0x03 0x04 => 0x01020304
    const data = String.fromCharCode(0x01, 0x02, 0x03, 0x04);
    const bb = new node_forge.util.ByteBuffer(data);
    const val = bb.getInt32();
    assert.strictEqual(val, 0x01020304);
    assert.strictEqual(bb.read, 4);

    // Negative value test: 0xFF 0xFF 0xFF 0xFF => -1 (signed 32‑bit)
    const dataNeg = String.fromCharCode(0xFF, 0xFF, 0xFF, 0xFF);
    const bbNeg = new node_forge.util.ByteBuffer(dataNeg);
    const valNeg = bbNeg.getInt32();
    assert.strictEqual(valNeg, -1);
    assert.strictEqual(bbNeg.read, 4);

    done();
  });
});