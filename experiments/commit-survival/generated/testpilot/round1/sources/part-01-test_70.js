let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.DataBuffer (via createBuffer) prototype.truncate', function (done) {
    // ---- First scenario: truncate less than the buffer length ----
    const db = forge.util.createBuffer();          // use createBuffer (ByteBuffer) which is fully supported
    db.putBytes('hello');                          // write 5 bytes into the buffer

    // Verify initial state
    assert.strictEqual(db.length(), 5, 'Initial length should be 5');
    // ByteBuffer exposes the write pointer as `write` and the read pointer as `read`
    assert.strictEqual(db.write, 5, 'Initial write pointer should be 5');
    assert.strictEqual(db.read, 0, 'Initial read pointer should be 0');

    // Truncate 2 bytes (should keep first 3 bytes)
    db.truncate(2);
    // After truncation, write pointer should be 3 and read pointer unchanged
    assert.strictEqual(db.write, 3, 'Write pointer after truncate(2) should be 3');
    assert.strictEqual(db.read, 0, 'Read pointer after truncate(2) should remain 0');

    // Read the remaining bytes and verify they are the first three characters
    const remaining = db.getBytes();
    assert.strictEqual(remaining, 'hel', 'Remaining bytes should be "hel"');

    // ---- Second scenario: truncate more than the buffer length ----
    const db2 = forge.util.createBuffer();
    db2.putBytes('world');
    // Truncate with a count larger than the buffer size
    db2.truncate(10);
    // Buffer should be emptied: write and read pointers at 0
    assert.strictEqual(db2.write, 0, 'Write pointer after over‑truncate should be 0');
    assert.strictEqual(db2.read, 0, 'Read pointer after over‑truncate should be 0');
    assert.strictEqual(db2.length(), 0, 'Length after over‑truncate should be 0');

    done();
  });
});