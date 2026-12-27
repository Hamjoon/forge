let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.bytes', function(done) {
    // Prepare a known string and create a forge buffer from it
    const input = 'HelloWorld';
    const buffer = node_forge.util.createBuffer(input, 'utf8');

    // Ensure the read pointer starts at 0
    assert.strictEqual(buffer.read, 0, 'initial read offset should be 0');

    // 1. Call bytes() with no argument – should return the whole contents
    const all = buffer.bytes();
    assert.strictEqual(all, input, 'bytes() without count should return all data');
    // The read pointer must not have moved
    assert.strictEqual(buffer.read, 0, 'bytes() should not advance the read offset');

    // 2. Call bytes(count) – should return exactly `count` bytes from the current read offset
    const first5 = buffer.bytes(5);
    assert.strictEqual(first5, input.slice(0, 5), 'bytes(5) should return the first 5 characters');
    // Read offset still unchanged
    assert.strictEqual(buffer.read, 0, 'bytes(count) should not advance the read offset');

    // 3. Manually move the read pointer and test slicing from a non‑zero offset
    buffer.read = 3; // skip "Hel"
    const sliceFrom3 = buffer.bytes(4);
    assert.strictEqual(sliceFrom3, input.slice(3, 7), 'bytes(4) after moving read should slice correctly');

    // 4. Request more bytes than remain – should return up to the end without error
    const tooMany = buffer.bytes(100);
    assert.strictEqual(tooMany, input.slice(3), 'bytes(count) larger than remaining should return the rest of the data');

    done();
  });
});