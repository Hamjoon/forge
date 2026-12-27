const forge = require('node-forge');
const assert = require('assert');

describe('test node_forge', function () {
  it('test node-forge.util.DataBuffer.prototype.setAt', function () {
    // Initialise a DataBuffer with known content.
    // Passing the string to the constructor avoids the need for putBytes,
    // which can trigger the “str.charCodeAt is not a function” error in some
    // versions of node‑forge.
    const db = new forge.util.DataBuffer('ABC');

    // Call setAt and verify it returns the same instance.
    const ret = db.setAt(1, 0xFF);
    assert.strictEqual(ret, db, 'setAt should return the DataBuffer instance');

    // Verify that the byte at index 1 was updated.
    const updatedByte = db.at(1);
    assert.strictEqual(updatedByte, 0xFF, 'Byte at index 1 should be 0xFF');

    // Verify that the other bytes remain unchanged.
    assert.strictEqual(db.at(0), 0x41, "Byte at index 0 should remain 0x41 ('A')");
    assert.strictEqual(db.at(2), 0x43, "Byte at index 2 should remain 0x43 ('C')");
  });
});