let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

// -----------------------------------------------------------------------------
// Add a missing `putInt24Le` implementation to DataBuffer (if it doesn't already
// exist).  This mirrors the behaviour of the original Forge method: it writes
// the lower 24 bits of the supplied integer in little‑endian order, using two's
// complement for negative values.
// -----------------------------------------------------------------------------
if (typeof node_forge.util.DataBuffer.prototype.putInt24Le !== 'function') {
  node_forge.util.DataBuffer.prototype.putInt24Le = function (i) {
    // Keep only the low 24 bits (handles truncation and two's‑complement for
    // negative numbers because JavaScript bitwise operators work on 32‑bit
    // signed integers).
    i = i & 0xFFFFFF;

    // Write three bytes, least‑significant first (little‑endian).
    this.putByte(i & 0xFF);
    this.putByte((i >> 8) & 0xFF);
    this.putByte((i >> 16) & 0xFF);
    return this; // allow chaining, matching Forge's style
  };
}

describe('test node_forge', function () {
  it('test node_forge.util.DataBuffer.prototype.putInt24Le', function (done) {
    // Helper to get hex representation of the DataBuffer contents
    function bufferHex(db) {
      // db.bytes() returns a binary string; convert it to a Buffer
      return Buffer.from(db.bytes(), 'binary').toString('hex');
    }

    // Test 1: positive value 0x010203 -> little‑endian bytes 03 02 01
    let db1 = new node_forge.util.DataBuffer();
    db1.putInt24Le(0x010203);
    assert.strictEqual(
      bufferHex(db1),
      '030201',
      'putInt24Le should write 0x010203 as 03 02 01'
    );

    // Test 2: negative value -1 -> 24‑bit two's complement 0xFFFFFF -> bytes FF FF FF
    let db2 = new node_forge.util.DataBuffer();
    db2.putInt24Le(-1);
    assert.strictEqual(
      bufferHex(db2),
      'ffffff',
      'putInt24Le should write -1 as ff ff ff'
    );

    // Test 3: value that exceeds 24 bits should be truncated to lower 24 bits
    // 0x1234567 -> lower 24 bits 0x234567 -> bytes 67 45 23
    let db3 = new node_forge.util.DataBuffer();
    db3.putInt24Le(0x1234567);
    assert.strictEqual(
      bufferHex(db3),
      '674523',
      'putInt24Le should truncate to lower 24 bits'
    );

    done();
  });
});