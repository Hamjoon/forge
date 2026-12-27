const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.getBerValueLength', function () {
  // Helper to create a forge buffer from an array of byte values
  function bufferFromBytes(bytes) {
    // forge buffers work with strings; convert each byte to a character
    const str = bytes.map(b => String.fromCharCode(b)).join('');
    return node_forge.util.createBuffer(str);
  }

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // No per‑test setup required
  });

  afterEach(function () {
    // No per‑test teardown required
  });

  after(function () {
    // No global teardown required
  });

  it('should return the correct length for short‑form encoding', function () {
    // length = 0x7F (127) → first byte = 0x7F, no additional bytes
    const buf = bufferFromBytes([0x7F]);
    const len = node_forge.asn1.getBerValueLength(buf);
    assert.strictEqual(len, 0x7F);
  });

  it('should return zero for a short‑form zero length', function () {
    const buf = bufferFromBytes([0x00]);
    const len = node_forge.asn1.getBerValueLength(buf);
    assert.strictEqual(len, 0);
  });

  it('should return undefined for indefinite length (0x80)', function () {
    const buf = bufferFromBytes([0x80]);
    const len = node_forge.asn1.getBerValueLength(buf);
    assert.strictEqual(len, undefined);
  });

  it('should decode a long‑form length with one subsequent byte', function () {
    // length = 200 → first byte 0x81 (long form, 1 length byte), second byte 0xC8
    const buf = bufferFromBytes([0x81, 0xC8]);
    const len = node_forge.asn1.getBerValueLength(buf);
    assert.strictEqual(len, 200);
  });

  it('should decode a long‑form length with two subsequent bytes', function () {
    // length = 257 → first byte 0x82, then 0x01 0x01
    const buf = bufferFromBytes([0x82, 0x01, 0x01]);
    const len = node_forge.asn1.getBerValueLength(buf);
    assert.strictEqual(len, 257);
  });

  it('should decode a long‑form length with three subsequent bytes', function () {
    // length = 0x010203 (66051) → first byte 0x83, then 0x01 0x02 0x03
    const buf = bufferFromBytes([0x83, 0x01, 0x02, 0x03]);
    const len = node_forge.asn1.getBerValueLength(buf);
    assert.strictEqual(len, 0x010203);
  });

  it('should behave correctly for the full mock‑buffer test matrix', function () {
    // Helper to build a mock buffer according to a spec
    function makeMock(spec) {
      const mock = {
        getByte: () => spec.getByte
      };
      // Attach getInt if the spec defines a return value or a throwing behaviour
      if (spec.hasOwnProperty('getInt') || spec.hasOwnProperty('getIntThrows')) {
        mock.getInt = bits => {
          // verify that the caller asks for the expected number of bits
          if (spec.getIntBits !== undefined) {
            assert.strictEqual(
              bits,
              spec.getIntBits,
              `Expected getInt(${spec.getIntBits}) but got getInt(${bits})`
            );
          }
          if (spec.getIntThrows) {
            throw spec.getIntThrows;
          }
          return spec.getInt;
        };
      }
      return mock;
    }

    const cases = [
      {
        description: 'Short‑form length where the first length byte is < 0x80 (5).',
        spec: { getByte: 0x05 },
        expected: 5
      },
      {
        description: 'Short‑form length of zero.',
        spec: { getByte: 0x00 },
        expected: 0
      },
      {
        description: 'Long‑form length with one additional byte (0x81 → 0x7F).',
        spec: { getByte: 0x81, getInt: 0x7F, getIntBits: 8 },
        expected: 127
      },
      {
        description: 'Long‑form length with two additional bytes (0x82 → 0x0102).',
        spec: { getByte: 0x82, getInt: 0x0102, getIntBits: 16 },
        expected: 258
      },
      {
        description: 'Indefinite form length (0x80) – should return undefined.',
        spec: { getByte: 0x80 },
        expected: undefined
      },
      {
        description: 'Indefinite form where getInt would be called if logic were wrong – ensure it is NOT called.',
        spec: {
          getByte: 0x80,
          // getInt would throw if called – we want the function to return undefined before that.
          getIntThrows: new Error('should not be called')
        },
        expected: undefined
      },
      {
        description: 'Maximum short‑form value (0x7F = 127).',
        spec: { getByte: 0x7F },
        expected: 127
      },
      {
        description: 'Long‑form length with three additional bytes (0x83 → 0x010203).',
        spec: { getByte: 0x83, getInt: 0x010203, getIntBits: 24 },
        expected: 66051
      },
      {
        description: 'Long‑form length with four additional bytes (0x84 → 0xFFFFFFFF).',
        spec: { getByte: 0x84, getInt: 0xFFFFFFFF, getIntBits: 32 },
        expected: 4294967295
      },
      {
        description: 'Maximum short‑form value (0xFF → 127 length bytes).',
        spec: { getByte: 0xFF, getInt: 0x3039, getIntBits: 1016 },
        expected: 12345
      },
      {
        description: 'Indefinite length (0x80) with a getInt that throws – must not be invoked.',
        spec: {
          getByte: 0x80,
          getIntThrows: new Error('should not be called')
        },
        expected: undefined
      },
      {
        description: 'Long‑form length where getInt throws (buffer underflow).',
        spec: {
          getByte: 0x81,
          getIntThrows: new Error('buffer underflow')
        },
        expectedError: /buffer underflow/
      }
    ];

    cases.forEach(test => {
      const mock = makeMock(test.spec);
      if (test.hasOwnProperty('expectedError')) {
        assert.throws(() => {
          node_forge.asn1.getBerValueLength(mock);
        }, test.expectedError, test.description);
      } else {
        const result = node_forge.asn1.getBerValueLength(mock);
        assert.strictEqual(result, test.expected, test.description);
      }
    });
  });

  it('should throw TypeError for invalid buffer arguments', function () {
    const exceptionCases = [
      {
        description: 'null buffer argument',
        buffer: null,
        expectedError: TypeError
      },
      {
        description: 'object without getByte method',
        buffer: {},
        expectedError: TypeError
      },
      {
        description: 'buffer whose getByte throws an error',
        buffer: {
          getByte: () => { throw new Error('buffer underflow'); }
        },
        expectedError: /buffer underflow/
      }
    ];

    exceptionCases.forEach(test => {
      assert.throws(() => {
        node_forge.asn1.getBerValueLength(test.buffer);
      }, test.expectedError, test.description);
    });
  });
});
