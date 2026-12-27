let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.getInt', function(done) {
    // ----- Simple 16‑bit read -----
    // Create a DataBuffer and write two bytes: 0x01, 0x02
    let db = new node_forge.util.DataBuffer();
    db.putByte(0x01);
    db.putByte(0x02);

    // Read 16 bits (2 bytes) and verify the integer value is 0x0102 (258)
    let val16 = db.getInt(16);
    assert.strictEqual(val16, 0x0102, '16‑bit integer should be 0x0102');

    // ----- 24‑bit read -----
    // New buffer with three bytes: 0xFF, 0x00, 0x01
    let db24 = new node_forge.util.DataBuffer();
    db24.putByte(0xFF);
    db24.putByte(0x00);
    db24.putByte(0x01);

    // Read 24 bits (3 bytes) as **unsigned** and verify the integer value is 0xFF0001.
    // Pass `signed = false` to getInt to obtain an unsigned value.
    let val24 = db24.getInt(24, false);
    assert.strictEqual(val24, 0xFF0001, '24‑bit integer should be 0xFF0001');

    // ----- Invalid bits parameter -----
    // The internal _checkBitsParam should reject non‑multiple‑of‑8 values.
    // We expect an error to be thrown when calling getInt with 7 bits.
    let dbInvalid = new node_forge.util.DataBuffer();
    dbInvalid.putByte(0x00);
    assert.throws(() => {
      dbInvalid.getInt(7);
    }, /bits|invalid|parameter/i, 'Calling getInt with non‑multiple‑of‑8 bits should throw');

    done();
  });
});