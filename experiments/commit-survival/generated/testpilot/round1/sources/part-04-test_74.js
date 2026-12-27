let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.createBuffer', function () {
    // ----- UTF‑8 string ----------------------------------------------------
    const str = 'Hello, 🌍!';
    const buf = node_forge.util.createBuffer(str, 'utf8');

    // Buffer length must match the UTF‑8 byte length of the original string
    const expectedLength = Buffer.byteLength(str, 'utf8');
    assert.strictEqual(buf.length(), expectedLength, 'Buffer length mismatch');

    // Retrieve the bytes and decode back to UTF‑8 – should equal the original
    const retrieved = buf.getBytes();
    const decoded = node_forge.util.decodeUtf8(retrieved);
    assert.strictEqual(decoded, str, 'Decoded string does not match original');

    // ----- Raw binary string -----------------------------------------------
    const raw = '\x00\xFF\x7F';
    const rawBuf = node_forge.util.createBuffer(raw, 'raw');
    assert.strictEqual(rawBuf.length(), raw.length, 'Raw buffer length mismatch');
    assert.strictEqual(rawBuf.getBytes(), raw, 'Raw buffer content mismatch');

    // ----- Uint8Array -------------------------------------------------------
    const uint8 = new Uint8Array([1, 2, 3, 255]);
    const uintBuf = node_forge.util.createBuffer(uint8);
    assert.strictEqual(uintBuf.length(), uint8.length, 'Uint8Array buffer length mismatch');

    // Convert the forge buffer back to a Uint8Array for comparison
    const back = new Uint8Array(
      uintBuf.getBytes().spl)    })
})