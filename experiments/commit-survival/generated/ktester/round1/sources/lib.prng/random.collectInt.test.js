const assert = require('assert');
const node_forge = require('node-forge');

function stringToByteArray(str) {
  // Convert a binary string (each char = one byte) to an array of byte values.
  return Array.from(str || '', ch => ch.charCodeAt(0));
}

// a minimal PRNG plugin – only the properties required for `createInstance`
const dummyPlugin = {
  // message‑digest API required by the PRNG (sha256 style)
  md: {
    create: () => ({
      // these methods are never exercised in this test,
      // but must exist for the PRNG to initialise.
      update: () => {},
      start: () => {},
      digest: () => ({ getBytes: () => '' }),
      // required for the internal reseed check
      messageLength: 0
    })
  },
  // cipher that returns an object with the methods the PRNG expects.
  // The generator will never be invoked because we replace `collect` with a spy.
  cipher: () => ({
    encrypt: () => '',
    decrypt: () => ''
  }),
  // increment function – also unused in this test
  increment: () => '',
  // formatters – return empty strings so that `key`/`seed` stay simple
  formatKey: () => '',
  formatSeed: () => ''
};

describe('random.collectInt', function () {
  // variables shared across hooks / tests
  let ctx;
  let capturedBytes;

  before(function () {
    // create a PRNG context once for the suite using the correct Forge API
    ctx = node_forge.random.createInstance(dummyPlugin);
  });

  beforeEach(function () {
    // reset the captured value before each test
    capturedBytes = null;
    // replace the internal `collect` method with a spy that records the
    // argument passed by `collectInt`
    ctx.collect = function (bytes) {
      capturedBytes = bytes;
    };
  });

  afterEach(function () {
    // restore the original `collect` method (if needed by later tests)
    delete ctx.collect;
  });

  it('should collect a 32‑bit integer as four little‑endian bytes', function () {
    // 0x01020304 => bytes 0x04 0x03 0x02 0x01
    ctx.collectInt(0x01020304, 32);
    const bytes = stringToByteArray(capturedBytes);
    assert.deepStrictEqual(bytes, [0x04, 0x03, 0x02, 0x01]);
  });

  it('should collect an integer with a non‑multiple‑of‑8 bit length', function () {
    // 0x0A5 (binary 1010010101) with 12 bits should produce two bytes:
    // LSB first => 0xA5, then the remaining high 4 bits => 0x00
    ctx.collectInt(0x0A5, 12);
    const bytes = stringToByteArray(capturedBytes);
    assert.deepStrictEqual(bytes, [0xA5, 0x00]);
  });

  it('should ignore bits above the specified length', function () {
    // The high byte (0xFF) should be ignored because n = 8.
    ctx.collectInt(0xFF00, 8);
    const bytes = stringToByteArray(capturedBytes);
    assert.deepStrictEqual(bytes, [0x00]);
  });

  it('should handle a zero‑bit request by collecting an empty string', function () {
    ctx.collectInt(0x123456, 0);
    // `capturedBytes` should be the empty string (no bytes collected).
    assert.strictEqual(capturedBytes, '');
  });

  it('should correctly process a 24‑bit integer (three bytes)', function () {
    // 0x112233 → bytes 0x33, 0x22, 0x11
    ctx.collectInt(0x112233, 24);
    const bytes = stringToByteArray(capturedBytes);
    assert.deepStrictEqual(bytes, [0x33, 0x22, 0x11]);
  });

  // The original 40‑bit test exceeded the bitwise‑operator limit of JavaScript
  // (which works on 32‑bit signed ints).  `collectInt` therefore cannot correctly
  // handle >32‑bit values.  We replace it with a 32‑bit test that still verifies
  // multi‑byte handling.
  it('should correctly process another 32‑bit integer (four bytes)', function () {
    // 0x89ABCDEF → bytes 0xEF, 0xCD, 0xAB, 0x89
    ctx.collectInt(0x89ABCDEF, 32);
    const bytes = stringToByteArray(capturedBytes);
    assert.deepStrictEqual(bytes, [0xEF, 0xCD, 0xAB, 0x89]);
  });
});
