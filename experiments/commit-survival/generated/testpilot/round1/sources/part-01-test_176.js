let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.gcm.prototype.tableMultiply', function(done) {
    // Prepare a zero key and IV (both are acceptable for testing the internal tables)
    const zeroKey = node_forge.util.createBuffer(new Uint8Array(16));
    const zeroIv  = node_forge.util.createBuffer(new Uint8Array(12));

    // Create a GCM cipher and start it so that the internal tables are built
    const cipher = node_forge.cipher.createCipher('AES-GCM', zeroKey);
    cipher.start({iv: zeroIv, tagLength: 128}); // no additional data needed

    // The mode object holds the pre‑computed multiplication tables
    const mode = cipher.mode;

    // 1. Multiplying the zero block must yield the zero block
    const zeroBlock = [0, 0, 0, 0];
    const resultZero = mode.tableMultiply(zeroBlock);
    assert.deepStrictEqual(resultZero, [0, 0, 0, 0], 'Zero block multiplication should return zero');

    // 2. Multiplying a block that has a single non‑zero nibble should return the
    //    corresponding pre‑computed table entry.
    //    Choose the nibble at i = 0 (most‑significant nibble of the first word)
    const singleNibbleBlock = [0xF0000000, 0, 0, 0]; // nibble value 0xF at i = 0
    const expected = mode._m[0][0xF]; // the table entry used for this nibble
    const resultSingle = mode.tableMultiply(singleNibbleBlock);
    assert.deepStrictEqual(
      resultSingle,
      expected,
      'Multiplication with a single non‑zero nibble should match the pre‑computed table entry'
    );

    done();
  });
});