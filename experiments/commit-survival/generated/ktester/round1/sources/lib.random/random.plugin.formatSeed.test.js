const assert = require('assert');
const node_forge = require('node-forge');

describe('random.plugin.formatSeed', function () {
  // No special global setup is required for these tests
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  /**
   * Helper that builds a 16‑byte binary string from an array of byte values.
   * Forge’s `formatSeed` expects a binary string (not a Buffer).
   */
  function makeSeed(bytes) {
    return String.fromCharCode.apply(null, bytes);
  }

  /**
   * Compute the expected 32‑bit unsigned integers (big‑endian) that Forge
   * should produce from a given binary seed string.
   */
  function expectedIntsFromSeed(seedStr) {
    const buf = Buffer.from(seedStr, 'binary');
    const ints = [];
    for (let i = 0; i < 4; ++i) {
      ints.push(buf.readUInt32BE(i * 4));
    }
    return ints;
  }

  /**
   * Helper used by the “prng_aes.formatSeed” test cases.
   *
   * @param {Object} testCase  The case description (input + expected).
   * @param {boolean} expectError  Whether the call is expected to throw.
   */
  function runCase(testCase, expectError) {
    // Evaluate the seed expression safely (the test data only uses literals).
    let seed;
    for (const param of testCase.input) {
      if (param.parameter === 'seed') {
        // eslint-disable-next-line no-eval
        seed = eval(param.value);
      }
    }

    if (expectError) {
      assert.throws(() => {
        node_forge.random.prng_aes.formatSeed(seed);
      });
    } else {
      const result = node_forge.random.prng_aes.formatSeed(seed);
      assert.deepStrictEqual(result, testCase.expected);
    }
  }

  it('should convert a 16‑byte seed into an array of four 32‑bit integers', function () {
    // Seed: 0x00,0x01,0x02,…,0x0f
    const seedBytes = [];
    for (let i = 0; i < 16; ++i) {
      seedBytes.push(i);
    }
    const seed = makeSeed(seedBytes);

    const result = node_forge.random.prng_aes.formatSeed(seed);
    const expected = expectedIntsFromSeed(seed);

    assert.deepStrictEqual(result, expected);
  });

  it('should treat the seed as big‑endian when forming integers', function () {
    // Use a pattern that makes endian‑ness obvious
    const seed = makeSeed([
      0x12, 0x34, 0x56, 0x78,
      0x9a, 0xbc, 0xde, 0xf0,
      0x00, 0x11, 0x22, 0x33,
      0x44, 0x55, 0x66, 0x77
    ]);

    const result = node_forge.random.prng_aes.formatSeed(seed);
    const expected = [
      0x12345678,
      0x9abcdef0,
      0x00112233,
      0x44556677
    ];

    assert.deepStrictEqual(result, expected);
  });

  it('should return a new array on each call (no shared state)', function () {
    const seed1 = makeSeed([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    const seed2 = makeSeed([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);

    const out1 = node_forge.random.prng_aes.formatSeed(seed1);
    const out2 = node_forge.random.prng_aes.formatSeed(seed2);

    // Mutate the first result and ensure the second result is unaffected
    out1[0] = 0xdeadbeef;

    const expected2 = expectedIntsFromSeed(seed2);
    assert.deepStrictEqual(out2, expected2);
  });

  it('should handle seeds that contain non‑ASCII bytes correctly', function () {
    // Include bytes > 0x7f to ensure binary handling works
    const seed = makeSeed([
      0xff, 0xee, 0xdd, 0xcc,
      0xbb, 0xaa, 0x99, 0x88,
      0x77, 0x66, 0x55, 0x44,
      0x33, 0x22, 0x11, 0x00
    ]);

    const result = node_forge.random.prng_aes.formatSeed(seed);
    const expected = expectedIntsFromSeed(seed);

    assert.deepStrictEqual(result, expected);
  });

  it('prng_aes.formatSeed - standard 16‑byte seed', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: "\"\\x00\\x01\\x02\\x03\\x04\\x05\\x06\\x07\\x08\\x09\\x0A\\x0B\\x0C\\x0D\\x0E\\x0F\"" }],
      expected: [66051, 67372039, 134810123, 202182159]
    };
    runCase(testCase, false);
  });

  it('prng_aes.formatSeed - longer than 16‑byte seed', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: "\"\\x00\\x01\\x02\\x03\\x04\\x05\\x06\\x07\\x08\\x09\\x0A\\x0B\\x0C\\x0D\\x0E\\x0F\\x10\\x11\\x12\\x13\"" }],
      expected: [66051, 67372039, 134810123, 202182159]
    };
    runCase(testCase, false);
  });

  it('prng_aes.formatSeed - Uint8Array input', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'new Uint8Array([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15])' }],
      expected: [66051, 67372039, 134810123, 202182159]
    };
    runCase(testCase, false);
  });

  it('prng_aes.formatSeed - Node Buffer input (16 bytes)', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'Buffer.from([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15])' }],
      expected: [66051, 67372039, 134810123, 202182159]
    };
    runCase(testCase, false);
  });

  it('prng_aes.formatSeed - Uint8Array longer than 16 bytes (extra ignored)', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'new Uint8Array([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19])' }],
      expected: [66051, 67372039, 134810123, 202182159]
    };
    runCase(testCase, false);
  });

  it('prng_aes.formatSeed - high‑bit signed bytes', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: "\"\\xFF\\xFF\\xFF\\xFF\\x80\\x81\\x82\\x83\\x00\\x01\\x02\\x03\\x04\\x05\\x06\\x07\"" }],
      expected: [-1, -2139062141, 66051, 67372039]
    };
    runCase(testCase, false);
  });

  it('prng_aes.formatSeed - ArrayBuffer input (16 bytes)', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'new Uint8Array([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]).buffer' }],
      expected: [66051, 67372039, 134810123, 202182159]
    };
    runCase(testCase, false);
  });

  it('prng_aes.formatSeed - DataView input (16 bytes)', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'new DataView(new Uint8Array([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]).buffer)' }],
      expected: [66051, 67372039, 134810123, 202182159]
    };
    runCase(testCase, false);
  });

  it('prng_aes.formatSeed - insufficient length (8 bytes)', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: "\"\\x00\\x01\\x02\\x03\\x04\\x05\\x06\\x07\"" }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - empty seed', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: "\"\"" }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - insufficient length (12 bytes)', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: "\"\\x00\\x01\\x02\\x03\\x04\\x05\\x06\\x07\\x08\\x09\\x0A\\x0B\"" }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - non‑buffer input (number) throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: '12345' }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - null seed throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'null' }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - undefined seed throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'undefined' }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - boolean true seed throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'true' }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - Symbol seed throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: "Symbol('seed')" }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - function seed throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: '(function(){})' }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - empty Uint8Array (0 bytes) throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'new Uint8Array([])' }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - Buffer with insufficient length (4 bytes) throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'Buffer.from([0,1,2,3])' }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - ArrayBuffer with insufficient length (8 bytes) throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'new Uint8Array([0,1,2,3,4,5,6,7]).buffer' }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - DataView with insufficient length (12 bytes) throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'new DataView(new Uint8Array([0,1,2,3,4,5,6,7,8,9,10,11]).buffer)' }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });

  it('prng_aes.formatSeed - Uint16Array (16 bytes) throws error', function () {
    const testCase = {
      input: [{ parameter: 'seed', value: 'new Uint16Array([0,1,2,3,4,5,6,7])' }],
      expected: 'Error'
    };
    runCase(testCase, true);
  });
});
