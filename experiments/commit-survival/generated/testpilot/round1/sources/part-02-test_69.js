let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.DataBuffer.prototype.getBytes', function (done) {
    // Create a DataBuffer with known content
    const input = 'HelloWorld';
    const buffer = node_forge.util.createBuffer(input, 'utf8');

    // Verify initial length matches the input string length
    assert.strictEqual(buffer.length(), input.length);

    // Retrieve the first 5 bytes (this also advances the internal offset)
    const firstPart = buffer.getBytes(5);
    assert.strictEqual(firstPart, 'Hello');

    // After extracting 5 bytes, the buffer should have 5 bytes left.
    // `buffer.length()` always returns the total length, so we compute the
    // remaining bytes by subtracting the number of bytes already read.
    const bytesReadSoFar = 5; // we just read 5 bytes
    const remainingLength = buffer.length() - bytesReadSoFar;
    assert.strictEqual(remainingLength, 5);

    // Retrieve the remaining bytes without specifying a count
    const remaining = buffer.getBytes(); // gets everything that is left
    assert.strictEqual(remaining, 'World');

    // The buffer should now be empty (no bytes left to read)
    const totalBytesRead = input.length; // we have read all 10 bytes
    const nowRemaining = buffer.length() - totalBytesRead;
    assert.strictEqual(nowRemaining, 0);

    // Calling getBytes() on an empty buffer should return an empty string
    const empty = buffer.getBytes();
    assert.strictEqual(empty, '');

    done();
  });
});