let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.ByteBuffer.prototype.putInt32', function(done) {
    // Helper to build the expected string from byte values
    const makeString = (...bytes) => bytes.map(b => String.fromCharCode(b & 0xFF)).join('');

    const testCases = [
      { i: 0x01020304, expected: makeString(0x01, 0x02, 0x03, 0x04) },
      { i: 0xFFFFFFFF, expected: makeString(0xFF, 0xFF, 0xFF, 0xFF) },
      { i: -1,        expected: makeString(0xFF, 0xFF, 0xFF, 0xFF) },
      { i: 0,         expected: makeString(0x00, 0x00, 0x00, 0x00) },
      { i: 0x7FFFFFFF,expected: makeString(0x7F, 0xFF, 0xFF, 0xFF) },
      { i: -2147483648, expected: makeString(0x80, 0x00, 0x00, 0x00) }
    ];

    testCases.forEach(({i, expected}) => {
      const buf = node_forge.util.createBuffer();
      buf.putInt32(i);
      // The internal representation is a binary string; compare directly.
      assert.strictEqual(buf.bytes(), expected, `putInt32(${i}) produced incorrect bytes`);
    });

    done();
  });
});