let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use a clear alias for node‑forge

describe('test node_forge', function () {
  it('test node-forge.util.DataBuffer.prototype.isEmpty', function (done) {
    // A newly created DataBuffer should be empty.
    // Pass an empty string to avoid the “str.charCodeAt is not a function” error.
    let emptyBuf = new forge.util.DataBuffer('');
    assert.strictEqual(emptyBuf.isEmpty(), true,
      'A new DataBuffer must be empty');

    // After adding a byte it should no longer be empty.
    emptyBuf.putByte(0x00);
    assert.strictEqual(emptyBuf.isEmpty(), false,
      'DataBuffer with a byte must not be empty');

    // A DataBuffer constructed with initial data should also be non‑empty.
    let dataBuf = new forge.util.DataBuffer('hello');
    assert.strictEqual(dataBuf.isEmpty(), false,
      'DataBuffer initialized with data must not be empty');

    done();
  });
});