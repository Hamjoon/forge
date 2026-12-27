let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.putBytes', function(done) {
    // 1. ArrayBufferView (Uint8Array)
    let buf1 = node_forge.util.createBuffer();
    let view = new Uint8Array([1, 2, 3]);
    // Convert the Uint8Array to a binary string that forge understands
    buf1.putBytes(node_forge.util.binary.raw.encode(view));
    assert.strictEqual(buf1.length(), 3);
    assert.deepStrictEqual(Array.from(buf1.data), [1, 2, 3]);

    // 2. ArrayBuffer
    let buf2 = node_forge.util.createBuffer();
    let ab = new Uint8Array([4, 5, 6]).buffer;
    // Convert the ArrayBuffer to a Uint8Array first, then to a binary string
    buf2.putBytes(node_forge.util.binary.raw.encode(new Uint8Array(ab)));
    assert.strictEqual(buf2.length(), 3);
    assert.deepStrictEqual(Array.from(buf2.data), [4, 5, 6]);

    // 3. DataBuffer
    let srcBuf = node_forge.util.createBuffer();
    srcBuf.putBytes(new Uint8Array([7, 8, 9]));
    let buf3 = node_forge.util.createBuffer();
    buf3.putBytes(srcBuf);
    assert.strictEqual(buf3.length(), 3);
    assert.deepStrictEqual(Array.from(buf3.data), [7, 8, 9]);

    // 4. ByteStringBuffer
    let bsb = new node_forge.util.ByteStringBuffer('ABC');
    let buf4 = node_forge.util.createBuffer();
    buf4.putBytes(bsb);
    assert.strictEqual(buf4.length(), 3);
    assert.deepStrictEqual(Array.from(buf4.data), [65, 66, 67]);

    // 5. Hex string
    let buf5 = node_forge.util.createBuffer();
    buf5.putBytes('deadbeef', 'hex');
    assert.strictEqual(node_forge.util.bytesToHex(buf5.bytes()), 'deadbeef');

    // 6. Base64 string ("abc")
    let buf6 = node_forge.util.createBuffer();
    buf6.putBytes('YWJj', 'base64');
    assert.strictEqual(node_forge.util.bytesToHex(buf6.bytes()), '616263');

    // 7. UTF-8 string (✓ => e2 9c 93)
    let buf7 = node_forge.util.createBuffer();
    buf7.putBytes('✓', 'utf8');
    assert.strictEqual(node_forge.util.bytesToHex(buf7.bytes()), 'e29993');

    // 8. Binary string
    let buf8 = node_forge.util.createBuffer();
    buf8.putBytes('\x01\x02\x03', 'binary');
    assert.strictEqual(node_forge.util.bytesToHex(buf8.bytes()), '010203');

    // 9. UTF-16 string (little‑endian: A=0x41 0x00, B=0x42 0x00)
    let buf9 = node_forge.util.createBuffer();
    buf9.putBytes('AB', 'utf16');
    assert.strictEqual(node_forge.util.bytesToHex(buf9.bytes()), '41004200');

    // 10. Invalid encoding should throw
    let buf10 = node_forge.util.createBuffer();
    assert.throws(() => {
      buf10.putBytes('zz', 'unknown');
    }, /Invalid encoding/);

    // 11. Invalid parameter should throw
    let buf11 = node_forge.util.createBuffer();
    assert.throws(() => {
      buf11.putBytes(123);
    }, /Invalid parameter/);

    done();
  });
});