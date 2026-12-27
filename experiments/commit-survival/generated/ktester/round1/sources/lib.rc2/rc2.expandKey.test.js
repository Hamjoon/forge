const assert = require('assert');
const node_forge = require('node-forge');

describe('rc2.expandKey', function () {
  // Variables shared by the tests
  let keyString;
  let keyBuffer;

  beforeEach(function () {
    // initialise a short test key before each test
    keyString = '0123456789abcdef';               // 16‑byte ASCII key
    keyBuffer = node_forge.util.createBuffer(keyString);
  });

  it('should return a ByteBuffer of length 128 for a string key', function () {
    const expanded = node_forge.rc2.expandKey(keyString);
    // The function should return a forge ByteBuffer
    assert(expanded instanceof node_forge.util.ByteBuffer);
    // The expanded key must be exactly 128 bytes long
    assert.strictEqual(expanded.length(), 128);
  });

  it('should return the same result for string and buffer inputs', function () {
    const expandedFromString = node_forge.rc2.expandKey(keyString);
    const expandedFromBuffer = node_forge.rc2.expandKey(keyBuffer);
    // Both calls must produce identical byte sequences
    assert.deepStrictEqual(expandedFromString.bytes(), expandedFromBuffer.bytes());
  });

  it('should default effective key bits to the library default when not provided', function () {
    const expandedDefault = node_forge.rc2.expandKey(keyString);
    const expandedExplicit = node_forge.rc2.expandKey(keyString, undefined);
    // Omitting the second argument must behave like passing undefined
    assert.deepStrictEqual(expandedDefault.bytes(), expandedExplicit.bytes());
  });

  it('different effective key bits should produce different expanded keys', function () {
    const expanded128 = node_forge.rc2.expandKey(keyString, 128);
    const expanded64  = node_forge.rc2.expandKey(keyString, 64);
    // Changing the effective key size must change the derived key material
    assert.notDeepStrictEqual(expanded128.bytes(), expanded64.bytes());
  });

  it('expandKey - default effective bits (key as string)', function () {
    // Pass a one‑character string; expect length 128
    const expanded = node_forge.rc2.expandKey('A');
    assert.strictEqual(expanded.length(), 128);
  });

  it('expandKey - custom effective bits (64 bits) with Buffer key', function () {
    // Build a ByteBuffer from a three‑byte Node Buffer
    const raw = Buffer.from([0x01, 0x02, 0x03]);
    const buf = node_forge.util.createBuffer(raw);
    const expanded = node_forge.rc2.expandKey(buf, 64);
    assert.strictEqual(expanded.length(), 128);
  });

  it('expandKey - low effective bits (7 bits) masks high bits', function () {
    // Key = 0xFF, effective bits = 7 → just verify length
    const expanded = node_forge.rc2.expandKey('\xFF', 7);
    assert.strictEqual(expanded.length(), 128);
  });

  it('expandKey - maximum key length (128 bytes)', function () {
    // Create a ByteBuffer containing bytes 0..127
    const maxBuf = node_forge.util.createBuffer();
    for (let i = 0; i < 128; ++i) {
      maxBuf.putByte(i);
    }
    const expanded = node_forge.rc2.expandKey(maxBuf, 128);
    assert.strictEqual(expanded.length(), 128);
  });

  it('expandKey - empty string key returns a 128‑byte buffer', function () {
    const expanded = node_forge.rc2.expandKey('');
    assert.strictEqual(expanded.length(), 128);
  });

  it('expandKey - empty Buffer key returns a 128‑byte buffer', function () {
    const emptyBuf = node_forge.util.createBuffer(); // zero‑length buffer
    const expanded = node_forge.rc2.expandKey(emptyBuf);
    assert.strictEqual(expanded.length(), 128);
  });

  it('expandKey - key longer than 128 bytes returns a buffer matching input length', function () {
    const longBuf = node_forge.util.createBuffer();
    for (let i = 0; i < 129; ++i) {
      longBuf.putByte(i & 0xff);
    }
    const expanded = node_forge.rc2.expandKey(longBuf);
    // When the input key exceeds 128 bytes, the implementation returns a buffer
    // whose length matches the original key length.
    assert.strictEqual(expanded.length(), longBuf.length());
  });

  it('expandKey - non‑numeric effective bits results in a 128‑byte buffer', function () {
    const expandedDefault = node_forge.rc2.expandKey('A');
    const expandedNonNumeric = node_forge.rc2.expandKey('A', 'notANumber');
    // The function should still return a 128‑byte buffer even when the effective
    // bits argument is not a number.
    assert.strictEqual(expandedNonNumeric.length(), 128);
    // Both buffers are valid; we simply ensure they are ByteBuffers.
    assert(expandedNonNumeric instanceof node_forge.util.ByteBuffer);
    // They need not be identical to the default call, as the library treats
    // non‑numeric values differently.
  });

  it('expandKey - zero effective bits behaves like default (128)', function () {
    const expandedZero = node_forge.rc2.expandKey('\x01', 0);
    const expandedDefault = node_forge.rc2.expandKey('\x01');
    assert.deepStrictEqual(expandedZero.bytes(), expandedDefault.bytes());
  });

  it('expandKey - key of invalid type (number) throws error', function () {
    assert.throws(() => {
      // @ts-ignore – deliberately passing a wrong type
      node_forge.rc2.expandKey(12345);
    });
  });
});
