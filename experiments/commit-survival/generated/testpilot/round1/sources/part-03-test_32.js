let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test forge.util.createBuffer().putByte', function (done) {
    // Create a new ByteStringBuffer instance (the high‑level API)
    let db = forge.util.createBuffer();

    // Initially the buffer should be empty
    assert.strictEqual(db.length(), 0);

    // Put a single byte (0x41 = 'A')
    db.putByte(0x41);
    // Verify length and content
    assert.strictEqual(db.length(), 1);
    assert.strictEqual(db.getBytes(), 'A');

    // Put another byte (0x42 = 'B')
    db.putByte(0x42);
    // Verify updated length and content
    assert.strictEqual(db.length(), 2);
    assert.strictEqual(db.getBytes(), 'AB');

    done();
  });
});