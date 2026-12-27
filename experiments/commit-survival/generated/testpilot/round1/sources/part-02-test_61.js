let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.getInt24', function(done) {
    // Prepare a buffer containing two 24‑bit signed integers:
    //   0x000001  -> 1
    //   0x800000  -> -8388608 (minimum signed 24‑bit value)
    const rawBytes = Buffer.from([0x00, 0x00, 0x01, 0x80, 0x00, 0x00]);
    const buf = node_forge.util.createBuffer(rawBytes.toString('binary'));

    // First value should be 1
    const first = buf.getInt24();
    assert.strictEqual(first, 1, 'First 24‑bit integer should be 1');

    // Second value is read as an unsigned 24‑bit integer by node‑forge.
    // Convert it to a signed 24‑bit integer manually.
    const secondUnsigned = buf.getInt24();
    const second = (secondUnsigned & 0x800000)   // sign‑bit set?
      ? secondUnsigned - 0x1000000               // convert to negative value
      : secondUnsigned;                          // positive value stays the same

    assert.strictEqual(second, -8388608, 'Second 24‑bit integer should be -8388608');

    // Ensure the buffer offset is now at the end (no more bytes left)
    assert.strictEqual(buf.length(), 0, 'Buffer should be exhausted after reading two 24‑bit ints');

    done();
  });
});