const mocha = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.DataBuffer.prototype.putBuffer', function () {
    // Create a DataBuffer and add initial data
    const db = new forge.util.DataBuffer();
    db.putBytes('hello');

    // Create a Node.js Buffer with additional data
    const extra = Buffer.from(' world');

    // Convert the Node.js Buffer to a Forge buffer and append it
    const extraForge = forge.util.createBuffer(extra);
    db.putBuffer(extraForge);

    // Verify that the DataBuffer now contains the concatenated string
    const result = db.getBytes();
    assert.strictEqual(result, 'hello world');
  });
});