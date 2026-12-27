let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.DataBuffer.prototype.getByte', function(done) {
    // Create a DataBuffer containing the ASCII string "ABC"
    const buffer = forge.util.createBuffer('ABC', 'utf8');

    // getByte should return the numeric byte values in order
    assert.strictEqual(buffer.getByte(), 65); // 'A'
    assert.strictEqual(buffer.getByte(), 66); // 'B'
    assert.strictEqual(buffer.getByte(), 67); // 'C'

    // Once all bytes are consumed, getByte returns NaN (not undefined)
    const exhausted = buffer.getByte();
    assert.ok(Number.isNaN(exhausted), 'Expected NaN when buffer is exhausted');

    done();
  });
});