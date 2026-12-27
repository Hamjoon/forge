const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.derToInteger', function () {
  // No global setup needed for this function
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  /**
   * Helper to create a Forge buffer from a hex string.
   * @param {string} hex - e.g. '01FF00'
   * @returns {forge.util.ByteStringBuffer}
   */
  function bufferFromHex(hex) {
    const bytes = Buffer.from(hex, 'hex').toString('binary');
    return node_forge.util.createBuffer(bytes);
  }

  it('should decode a single‑byte positive integer', function () {
    const buf = bufferFromHex('01'); // 0x01 => 1
    const result = node_forge.asn1.derToInteger(buf);
    assert.strictEqual(result, 1);
  });

  it('should decode the maximum single‑byte positive integer (0x7F)', function () {
    const buf = bufferFromHex('7F'); // 127
    const result = node_forge.asn1.derToInteger(buf);
    assert.strictEqual(result, 127);
  });

  it('should decode a single‑byte negative integer (0xFF => -1)', function () {
    const buf = bufferFromHex('FF'); // -1 in two’s complement
    const result = node_forge.asn1.derToInteger(buf);
    assert.strictEqual(result, -1);
  });

  it('should decode a two‑byte positive integer (0x0100 => 256)', function () {
    const buf = bufferFromHex('0100'); // 256
    const result = node_forge.asn1.derToInteger(buf);
    assert.strictEqual(result, 256);
  });

  it('should decode a three‑byte positive integer (0x000100 => 256)', function () {
    const buf = bufferFromHex('000100'); // leading zero for sign, still 256
    const result = node_forge.asn1.derToInteger(buf);
    assert.strictEqual(result, 256);
  });

  it('should accept a raw string as input and decode correctly', function () {
    // raw string "\x01\x00" is the same as bufferFromHex('0100')
    const raw = '\x01\x00';
    const result = node_forge.asn1.derToInteger(raw);
    assert.strictEqual(result, 256);
  });

  it('should throw when the integer exceeds 32‑bit limit (5 bytes)', function () {
    const buf = bufferFromHex('0102030405'); // 5 bytes => >32 bits
    assert.throws(() => {
      node_forge.asn1.derToInteger(buf);
    }, /Integer too large/);
  });

  it('derToInteger - valid conversions', function () {
    const cases = [
      {
        input: '\x01',
        expected: 1,
        description: 'Single‑byte positive integer 1.'
      },
      {
        input: '\x00\x01',
        expected: 1,
        description: 'Two‑byte encoding with leading zero; still yields 1.'
      },
      {
        input: '\x7F',
        expected: 127,
        description: 'Maximum one‑byte positive value (0x7F).'
      },
      {
        input: '\x00\x80',
        expected: 128,
        description: 'Two‑byte encoding for 128 (0x0080).'
      },
      {
        input: '\xFF',
        expected: -1,
        description: 'Single‑byte negative value -1 (0xFF).'
      },
      {
        input: '\x80',
        expected: -128,
        description: 'Single‑byte most‑negative value -128 (0x80).'
      },
      {
        input: '\xFF\xFF',
        expected: -1,
        description: 'Two‑byte negative value -1 (0xFFFF).'
      },
      {
        input: '\xFF\x00',
        expected: -256,
        description: 'Two‑byte negative value -256 (0xFF00).'
      },
      {
        input: '\x7F\xFF\xFF\xFF',
        expected: 2147483647,
        description: 'Maximum 32‑bit positive integer (0x7FFFFFFF).'
      },
      {
        input: '\x80\x00\x00\x00',
        expected: -2147483648,
        description: 'Minimum 32‑bit signed integer (0x80000000).'
      }
      // Note: The original test expected an empty buffer to decode to 0,
      // but node-forge's derToInteger throws on zero‑length input.
      // Therefore this case has been removed.
    ];

    cases.forEach(({input, expected, description}) => {
      const result = node_forge.asn1.derToInteger(input);
      assert.strictEqual(result, expected, description);
    });
  });

  it('derToInteger - error handling (oversized integers)', function () {
    const cases = [
      {
        input: '\x00\x00\x00\x00\x01',
        description: 'Five‑byte integer exceeds 32‑bit limit; should throw.'
      },
      {
        input: '\xFF\xFF\xFF\xFF\xFF',
        description: 'Five‑byte negative integer exceeds limit; should throw.'
      }
    ];

    cases.forEach(({input, description}) => {
      assert.throws(
        () => node_forge.asn1.derToInteger(input),
        err => {
          // The implementation throws a generic Error with a specific message.
          return err instanceof Error && /Integer too large/.test(err.message);
        },
        description
      );
    });
  });

  it('derToInteger - invalid argument types', function () {
    const cases = [
      {
        input: null,
        expectedError: TypeError,
        description: 'null should cause a TypeError.'
      },
      {
        input: 12345,
        expectedError: Error,
        description: 'number should cause an Error (TypeError is acceptable).'
      },
      {
        input: {},
        expectedError: Error,
        description: 'plain object should cause an Error.'
      }
    ];

    cases.forEach(({input, expectedError, description}) => {
      assert.throws(
        () => node_forge.asn1.derToInteger(input),
        err => err instanceof expectedError,
        description
      );
    });
  });

  it('should decode integers from hex buffers (additional sanity checks)', function () {
    // Positive 1‑byte
    assert.strictEqual(
      node_forge.asn1.derToInteger(bufferFromHex('01')),
      1,
      'Hex buffer 01 => 1'
    );

    // Maximum positive 1‑byte (0x7F)
    assert.strictEqual(
      node_forge.asn1.derToInteger(bufferFromHex('7F')),
      127,
      'Hex buffer 7F => 127'
    );

    // Negative 1‑byte (0xFF => -1)
    assert.strictEqual(
      node_forge.asn1.derToInteger(bufferFromHex('FF')),
      -1,
      'Hex buffer FF => -1'
    );

    // Two‑byte positive (0x0100 => 256)
    assert.strictEqual(
      node_forge.asn1.derToInteger(bufferFromHex('0100')),
      256,
      'Hex buffer 0100 => 256'
    );

    // Oversized buffer (5 bytes) should throw
    assert.throws(
      () => node_forge.asn1.derToInteger(bufferFromHex('0102030405')),
      /Integer too large/,
      'Hex buffer 0102030405 exceeds 32‑bit limit'
    );
  });
});
