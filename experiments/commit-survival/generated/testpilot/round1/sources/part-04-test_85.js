let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.binary.hex.decode', function(done) {
    // 1. Even length hex string without providing output buffer
    const evenHex = '0a1b2c';
    const evenResult = node_forge.util.binary.hex.decode(evenHex);
    assert(evenResult instanceof Uint8Array, 'Result should be Uint8Array');
    assert.deepStrictEqual(Array.from(evenResult), [0x0a, 0x1b, 0x2c]);

    // 2. Odd length hex string without providing output buffer
    const oddHex = 'abc';
    const oddResult = node_forge.util.binary.hex.decode(oddHex);
    assert.deepStrictEqual(Array.from(oddResult), [0x0a, 0xbc]);

    // 3. Provide an output buffer with an offset
    const outBuffer = new Uint8Array(5);
    outBuffer.fill(0xff); // pre‑fill with a known pattern
    const written = node_forge.util.binary.hex.decode('1234', outBuffer, 1);
    // Verify the function reports the correct number of bytes written
    assert.strictEqual(written, 2, 'Should report 2 bytes written');
    // Verify that the bytes were written at the correct offset
    assert.strictEqual(outBuffer[0], 0xff, 'Byte before offset should be unchanged');
    assert.strictEqual(outBuffer[1], 0x12, 'First decoded byte at offset');
    assert.strictEqual(outBuffer[2], 0x34, 'Second decoded byte after first');
    // Bytes after the written region should remain unchanged
    assert.strictEqual(outBuffer[3], 0xff);
    assert.strictEqual(outBuffer[4], 0xff);

    // 4. Provide an output buffer without offset and check return value is the buffer itself
    const exactBuf = new Uint8Array(1);
    const ret = node_forge.util.binary.hex.decode('ff', exactBuf);
    // When an output buffer is supplied, the function returns the number of bytes written
    assert.strictEqual(ret, 1, 'Should return number of bytes written');
    assert.strictEqual(exactBuf[0], 0xff, 'Decoded value should be written to buffer');

    // 5. Empty string should yield an empty Uint8Array when no output is given
    const emptyResult = node_forge.util.binary.hex.decode('');
    assert(emptyResult instanceof Uint8Array, 'Empty result should be Uint8Array');
    assert.strictEqual(emptyResult.length, 0, 'Empty result should have length 0');

    done();
  });
});