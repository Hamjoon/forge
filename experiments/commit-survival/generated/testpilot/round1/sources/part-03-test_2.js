let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.ByteBuffer', function (done) {
    // ----- Test construction from a string -----
    const testString = 'Hello, World!';
    // Use createBuffer (alias for ByteBuffer) and specify the encoding.
    const bufFromString = node_forge.util.createBuffer(testString, 'utf8');
    // Length should match the string length
    assert.strictEqual(bufFromString.length(), testString.length);
    // toString should return the original string
    assert.strictEqual(bufFromString.toString(), testString);

    // ----- Test construction from a byte array -----
    const byteArray = [72, 101, 108, 108, 111]; // corresponds to "Hello"
    // Convert the byte array to a binary string and create a buffer from it.
    const binaryString = String.fromCharCode.apply(null, byteArray);
    const bufFromArray = node_forge.util.createBuffer(binaryString, 'binary');
    // Length should match the array length
    assert.strictEqual(bufFromArray.length(), byteArray.length);
    // getBytes should return the string representation
    assert.strictEqual(bufFromArray.getBytes(), 'Hello');

    // ----- Test writing a single byte -----
    const bufWriteByte = node_forge.util.createBuffer();
    bufWriteByte.putByte(0x41); // ASCII 'A'
    assert.strictEqual(bufWriteByte.length(), 1);
    assert.strictEqual(bufWriteByte.getBytes(), 'A');

    done();
  });
});