let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.putBytes', function(done) {
    const util = node_forge.util;

    // 1. ArrayBufferView (Uint8Array)
    let buf = util.createBuffer();
    const view = new Uint8Array([1, 2, 3]);
    // Convert the Uint8Array to a binary string before putting it.
    buf.putBytes(Buffer.from(view).toString('binary'));
    assert.strictEqual(buf.length(), 3);
    assert.strictEqual(buf.getBytes(3), Buffer.from([1, 2, 3]).toString('binary'));

    // 2. ArrayBuffer
    buf = util.createBuffer();
    const ab = new Uint8Array([4, 5, 6]).buffer;
    buf.putBytes(ab);
    assert.strictEqual(buf.length(), 3);
    assert.strictEqual(buf.getBytes(3), Buffer.from([4, 5, 6]).toString('binary'));

    // 3. util.DataBuffer instance
    const srcBuf = util.createBuffer();
    // Again, convert the Uint8Array to a binary string.
    srcBuf.putBytes(Buffer.from([7, 8, 9]).toString('binary'));
    buf = util.createBuffer();
    buf.putBytes(srcBuf);
    assert.strictEqual(buf.length(), 3);
    assert.strictEqual(buf.getBytes(3), Buffer.from([7, 8, 9]).toString('binary'));

    // 4. Hex string
    buf = util.createBuffer();
    buf.putBytes('0a0b0c', 'hex');
    assert.strictEqual(buf.length(), 3);
    assert.strictEqual(buf.getBytes(3), Buffer.from([0x0a, 0x0b, 0x0c]).toString('binary'));

    // 5. Base64 string
    buf = util.createBuffer();
    buf.putBytes('AQID', 'base64'); // 0x01 0x02 0x03
    assert.strictEqual(buf.length(), 3);
    assert.strictEqual(buf.getBytes(3), Buffer.from([0x01, 0x02, 0x03]).toString('binary'));

    // 6. UTF-8 string
    buf = util.createBuffer();
    buf.putBytes('é', 'utf8'); // UTF‑8 bytes: 0xC3 0xA9
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getBytes(2), Buffer.from([0xC3, 0xA9]).toString('binary'));

    // 7. Binary (raw) string
    const binaryStr = String.fromCharCode(0x41, 0x42, 0x43); // "ABC"
    buf = util.createBuffer();
    buf.putBytes(binaryStr, 'binary');
    assert.strictEqual(buf.length(), 3);
    assert.strictEqual(buf.getBytes(3), binaryStr);

    // 8. UTF-16 string (2 bytes per character)
    buf = util.createBuffer();
    buf.putBytes('Z', 'utf16');
    assert.strictEqual(buf.length(), 2); // one character → two bytes

    // 9. Invalid encoding should throw
    buf = util.createBuffer();
    assert.throws(() => {
      buf.putBytes('deadbeef', 'unknown-enc');
    }, /Invalid encoding/);

    // 10. Invalid parameter type should throw
    buf = util.createBuffer();
    assert.throws(() => {
      buf.putBytes(12345);
    }, /Invalid parameter/);

    done();
  });
});