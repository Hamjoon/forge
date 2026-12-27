let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.DataBuffer.prototype.putByte', function (done) {
    // Create a new DataBuffer (empty)
    const buffer = forge.util.createBuffer();

    // Ensure initial state – the buffer should be empty
    assert.strictEqual(buffer.length(), 0, 'Initial length should be 0');

    // Put a byte and verify return value (chaining)
    const ret = buffer.putByte(0xAB);
    assert.strictEqual(ret, buffer, 'putByte should return the same DataBuffer instance');

    // Verify that the length advanced and the byte was written correctly
    assert.strictEqual(buffer.length(), 1, 'Length should be incremented to 1');

    // Put another byte to test automatic accommodation (buffer growth)
    buffer.putByte(0xCD);
    assert.strictEqual(buffer.length(), 2, 'Length should be incremented to 2 after second byte');

    // Verify that reading back the bytes yields the same values
    // Reset read offset to 0 for reading
    buffer.read = 0;
    const first = buffer.getByte();
    const second = buffer.getByte();

    assert.strictEqual(first, 0xAB, 'First read byte should be 0xAB');
    assert.strictEqual(second, 0xCD, 'Second read byte should be 0xCD');

    done();
  });
});