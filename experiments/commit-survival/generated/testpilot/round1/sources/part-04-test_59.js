let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.DataBuffer.prototype.getSignedInt', function (done) {
    // 1‑byte signed integers (8 bits)
    let buf1 = node_forge.util.createBuffer(Buffer.from([0x7F])); // 127
    assert.strictEqual(buf1.getSignedInt(8), 127);
    let buf2 = node_forge.util.createBuffer(Buffer.from([0x80])); // -128
    assert.strictEqual(buf2.getSignedInt(8), -128);
    let buf3 = node_forge.util.createBuffer(Buffer.from([0xFF])); // -1
    assert.strictEqual(buf3.getSignedInt(8), -1);

    // 2‑byte signed integers (16 bits)
    let buf4 = node_forge.util.createBuffer(Buffer.from([0x7F, 0xFF])); // 0x7FFF => 32767
    assert.strictEqual(buf4.getSignedInt(16), 32767);
    let buf5 = node_forge.util.createBuffer(Buffer.from([0x80, 0x00])); // 0x8000 => -32768
    assert.strictEqual(buf5.getSignedInt(16), -32768);
    let buf6 = node_forge.util.createBuffer(Buffer.from([0xFF, 0xFF])); // 0xFFFF => -1
    assert.strictEqual(buf6.getSignedInt(16), -1);

    done();
  });
});