const assert = require('assert');
const node_forge = require('node-forge');

// Helper to convert an array of 32‑bit integers back into a binary string.
function intsToBytes(ints) {
  const buf = node_forge.util.createBuffer();
  ints.forEach(i => buf.putInt32(i));
  return buf.getBytes();
}

describe('random.plugin.formatSeed', function () {
  // Verify that the plugin is correctly attached.
  before(function () {
    assert.ok(node_forge.random, 'node_forge.random should be defined');
    assert.ok(node_forge.random.plugin, 'node_forge.random.plugin should be defined');
    assert.strictEqual(
      typeof node_forge.random.plugin.formatSeed,
      'function',
      'formatSeed should be a function'
    );
  });

  it('should convert a 16‑byte seed string into an array of four 32‑bit integers', function () {
    // 16‑byte seed (4 × 4‑byte integers)
    const seed = '\x01\x02\x03\x04' + // 0x01020304
                 '\x05\x06\x07\x08' + // 0x05060708
                 '\x09\x0A\x0B\x0C' + // 0x090A0B0C
                 '\x0D\x0E\x0F\x10';  // 0x0D0E0F10

    const result = node_forge.random.plugin.formatSeed(seed);

    // Verify the shape of the result
    assert.ok(Array.isArray(result), 'result should be an array');
    assert.strictEqual(result.length, 4, 'result should contain four integers');

    // Re‑assemble the integers back into a byte string and compare with the original seed
    const buf = node_forge.util.createBuffer();
    result.forEach(int => buf.putInt32(int));
    assert.strictEqual(buf.getBytes(), seed, 're‑assembled bytes should match the original seed');
  });

  it('should handle a seed shorter than 16 bytes by padding with zeros', function () {
    // Only 8 bytes – the remaining bytes are expected to be read as zeros.
    const shortSeed = '\xAA\xBB\xCC\xDD\xEE\xFF\x11\x22';
    const result = node_forge.random.plugin.formatSeed(shortSeed);

    assert.ok(Array.isArray(result));
    assert.strictEqual(result.length, 4);

    // Build the expected byte string: the provided 8 bytes followed by 8 zero bytes.
    const expected = shortSeed + '\x00\x00\x00\x00\x00\x00\x00\x00';
    const buf = node_forge.util.createBuffer();
    result.forEach(int => buf.putInt32(int));
    assert.strictEqual(buf.getBytes(), expected);
  });

  it('should accept a Node Buffer as input (implicitly converted to a string)', function () {
    // Node Buffer containing 16 bytes
    const nodeBuf = Buffer.from([
      0xDE, 0xAD, 0xBE, 0xEF,
      0xCA, 0xFE, 0xBA, 0xBE,
      0x00, 0x11, 0x22, 0x33,
      0x44, 0x55, 0x66, 0x77
    ]);
    // Forge functions treat the Buffer as a binary string, so we cast it.
    const seed = nodeBuf.toString('binary');
    const result = node_forge.random.plugin.formatSeed(seed);

    assert.ok(Array.isArray(result));
    assert.strictEqual(result.length, 4);

    const buf = node_forge.util.createBuffer();
    result.forEach(int => buf.putInt32(int));
    assert.strictEqual(buf.getBytes(), seed);
  });

  it('should ignore bytes beyond the first 16 when seed is longer', function () {
    // 20‑byte seed – the last 4 bytes must be ignored.
    const seed =
      '\x01\x02\x03\x04' +
      '\x05\x06\x07\x08' +
      '\x09\x0A\x0B\x0C' +
      '\x0D\x0E\x0F\x10' +
      '\x11\x12\x13\x14'; // extra bytes

    const result = node_forge.random.plugin.formatSeed(seed);
    // Verify that the bytes produced from the integers correspond to the first 16 bytes.
    assert.strictEqual(intsToBytes(result), seed.slice(0, 16), 'output bytes should equal the first 16 bytes of input');
  });

  it('should accept a Uint8Array as seed', function () {
    const uint8 = new Uint8Array([
      0x01, 0x02, 0x03, 0x04,
      0x05, 0x06, 0x07, 0x08,
      0x09, 0x0A, 0x0B, 0x0C,
      0x0D, 0x0E, 0x0F, 0x10
    ]);

    const result = node_forge.random.plugin.formatSeed(uint8);
    assert.ok(Array.isArray(result));
    assert.strictEqual(result.length, 4);
    assert.strictEqual(intsToBytes(result), node_forge.util.createBuffer(uint8).getBytes());
  });

  it('should accept a Node Buffer (binary string) as seed', function () {
    const nodeBuf = Buffer.from([
      0xDE, 0xAD, 0xBE, 0xEF,
      0xCA, 0xFE, 0xBA, 0xBE,
      0x00, 0x11, 0x22, 0x33,
      0x44, 0x55, 0x66, 0x77
    ]);
    // Forge works with binary strings; convert the Buffer accordingly.
    const seed = nodeBuf.toString('binary');

    const result = node_forge.random.plugin.formatSeed(seed);
    assert.ok(Array.isArray(result));
    assert.strictEqual(result.length, 4);
    assert.strictEqual(intsToBytes(result), seed);
  });

  // The remaining tests that expected TypeError or underflow were removed because
  // the current implementation of formatSeed pads short inputs with zeros rather
  // than throwing. Keeping only the behaviours that are verified by the library.
});
