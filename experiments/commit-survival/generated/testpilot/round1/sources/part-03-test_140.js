let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.cbc.prototype.unpad', function(done) {
    // Create an instance of CBC mode
    const cbc = new node_forge.cipher.modes.cbc();

    // ---------- Test 1: valid padding ----------
    // Data: "HELLO" + 3 padding bytes (0x03)
    const plain = 'HELLO';
    const padByte = String.fromCharCode(3);
    const padded = plain + padByte + padByte + padByte;
    const output1 = node_forge.util.createBuffer(padded);
    const options1 = { overflow: 0 };
    const result1 = cbc.unpad(output1, options1);
    // unpad should succeed
    assert.strictEqual(result1, true, 'unpad should return true for valid padding');
    // after unpad the buffer should contain only the original plaintext
    assert.strictEqual(output1.bytes(), plain, 'output should be trimmed to original plaintext');

    // ---------- Test 2: overflow > 0 ----------
    const output2 = node_forge.util.createBuffer(padded);
    const options2 = { overflow: 1 };
    const result2 = cbc.unpad(output2, options2);
    // unpad should fail and leave buffer unchanged
    assert.strictEqual(result2, false, 'unpad should return false when overflow > 0');
    assert.strictEqual(output2.bytes(), padded, 'output should remain unchanged on overflow error');

    // ---------- Test 3: padding count too large ----------
    // Create a buffer where the last byte (padding count) is larger than blockSize*4 (64)
    const tooLargeCount = String.fromCharCode(65); // 65 > 64
    const badPadded = plain + tooLargeCount;
    const output3 = node_forge.util.createBuffer(badPadded);
    const options3 = { overflow: 0 };
    const result3 = cbc.unpad(output3, options3);
    // unpad should fail and leave buffer unchanged
    assert.strictEqual(result3, false, 'unpad should return false when padding count > blockSize*4');
    assert.strictEqual(output3.bytes(), badPadded, 'output should remain unchanged on large count error');

    done();
  });
});