let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.ByteBuffer.prototype.putInt24', function(done) {
    // Basic value
    const buf1 = node_forge.util.createBuffer();
    buf1.putInt24(0x010203);
    assert.strictEqual(buf1.toHex(), '010203');

    // Zero value
    const buf2 = node_forge.util.createBuffer();
    buf2.putInt24(0);
    assert.strictEqual(buf2.toHex(), '000000');

    // Maximum 24‑bit value
    const buf3 = node_forge.util.createBuffer();
    buf3.putInt24(0xFFFFFF);
    assert.strictEqual(buf3.toHex(), 'ffffff');

    done();
  });
});