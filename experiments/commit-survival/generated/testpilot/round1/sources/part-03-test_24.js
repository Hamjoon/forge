let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.ByteBuffer.prototype.clear', function(done) {
    // Create a new ByteBuffer and write some data into it.
    let bb = new node_forge.util.ByteBuffer();
    bb.putByte(0x41);          // 'A'
    bb.putInt16(0x4243);       // 'BC'

    // Verify initial state.
    assert.strictEqual(bb.length(), 3);
    assert.strictEqual(bb.read, 0);
    assert.strictEqual(bb.data, 'ABC');

    // Advance the read pointer by reading a byte.
    bb.getByte();              // reads 'A'
    assert.strictEqual(bb.read, 1);

    // Call clear() and verify its effects.
    let ret = bb.clear();

    // clear() should return the same ByteBuffer instance.
    assert.strictEqual(ret, bb);

    // After clear, internal data should be empty and read offset reset.
    assert.strictEqual(bb.data, '');
    assert.strictEqual(bb.read, 0);
    assert.strictEqual(bb.length(), 0);

    done();
  });
});