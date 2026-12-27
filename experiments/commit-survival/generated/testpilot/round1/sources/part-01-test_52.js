let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use the main export

describe('test node_forge', function () {
  it('test forge.util.createBuffer().putInt32Le', function (done) {
    // -------------------------------------------------
    // Helper to convert a Forge buffer (string) to an array of byte values
    // -------------------------------------------------
    const toByteArray = (str) => [...str].map(ch => ch.charCodeAt(0));

    // -------------------------------------------------
    // 1️⃣  Positive integer (0x01020304)
    // -------------------------------------------------
    const buf = forge.util.createBuffer();          // creates an empty ByteStringBuffer
    const testValue = 0x01020304;
    buf.putInt32Le(testValue);                      // write little‑endian 32‑bit int

    const raw = buf.getBytes();                     // retrieve the raw bytes as a string
    assert.strictEqual(raw.length, 4, 'Buffer should contain 4 bytes after putInt32Le');

    const bytes = toByteArray(raw);
    // Expected little‑endian order: [0x04, 0x03, 0x02, 0x01]
    assert.deepStrictEqual(
      bytes,
      [0x04, 0x03, 0x02, 0x01],
      `Little‑endian bytes do not match expected for value 0x${testValue.toString(16)}`
    );

    // -------------------------------------------------
    // 2️⃣  Negative integer (-1 => 0xFFFFFFFF)
    // -------------------------------------------------
    const bufNeg = forge.util.createBuffer();
    bufNeg.putInt32Le(-1);                           // -1 is encoded as 0xFFFFFFFF

    const rawNeg = bufNeg.getBytes();
    assert.strictEqual(rawNeg.length, 4, 'Buffer should contain 4 bytes after putInt32Le with -1');

    const bytesNeg = toByteArray(rawNeg);
    // All bytes should be 0xFF
    assert.deepStrictEqual(
      bytesNeg,
      [0xFF, 0xFF, 0xFF, 0xFF],
      'Little‑endian bytes for -1 should be all 0xFF'
    );

    done();
  });
});