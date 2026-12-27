const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.integerToDer', function () {
  // No special setup needed for these tests, but hooks are kept for
  // consistency with the provided template.
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  /**
   * Helper to convert a ByteStringBuffer returned by integerToDer into a hex
   * string without consuming the buffer.
   */
  function bufferToHex(buf) {
    // `bytes()` returns the remaining bytes as a string without altering the buffer.
    return node_forge.util.bytesToHex(buf.bytes());
  }

  it('should encode 0 as a single zero byte', function () {
    const der = node_forge.asn1.integerToDer(0);
    assert.strictEqual(bufferToHex(der), '00');
  });

  it('should encode positive small integers (0‑127) using one byte', function () {
    const der = node_forge.asn1.integerToDer(127);
    assert.strictEqual(bufferToHex(der), '7f');
  });

  it('should encode 128 with a leading zero to indicate positive sign', function () {
    const der = node_forge.asn1.integerToDer(128);
    assert.strictEqual(bufferToHex(der), '0080');
  });

  it('should encode -128 as a single byte (two’s complement)', function () {
    const der = node_forge.asn1.integerToDer(-128);
    assert.strictEqual(bufferToHex(der), '80');
  });

  it('should encode -129 with two bytes (sign‑extended)', function () {
    const der = node_forge.asn1.integerToDer(-129);
    assert.strictEqual(bufferToHex(der), 'ff7f');
  });

  it('should encode the maximum 32‑bit signed integer (0x7fffffff)', function () {
    const der = node_forge.asn1.integerToDer(0x7fffffff);
    // 0x7fffffff = 2147483647 -> needs 4 bytes, no leading zero needed
    assert.strictEqual(bufferToHex(der), '7fffffff');
  });

  it('should encode the minimum 32‑bit signed integer (‑0x80000000)', function () {
    const der = node_forge.asn1.integerToDer(-0x80000000);
    // -0x80000000 = -2147483648 -> 4‑byte two’s complement
    assert.strictEqual(bufferToHex(der), '80000000');
  });

  it('should throw an error for integers larger than 32‑bits (positive)', function () {
    assert.throws(() => {
      node_forge.asn1.integerToDer(0x80000000); // 2^31, out of range
    }, /Integer too large/);
  });

  it('should throw an error for integers larger than 32‑bits (negative)', function () {
    assert.throws(() => {
      node_forge.asn1.integerToDer(-0x80000001); // less than -2^31
    }, /Integer too large/);
  });

    it('encodes integers according to DER rules and validates error handling', function () {
        testCases.forEach(function (tc) {
          const x = tc.input;
          const desc = tc.description;
    
          // Cases that expect an error are identified by an object with an `error` field.
          if (tc.expected && typeof tc.expected === 'object' && 'error' in tc.expected) {
            assert.throws(
              () => {
                node_forge.asn1.integerToDer(x);
              },
              function (err) {
                // Verify that the error message contains the expected text.
                const msgOk = err && typeof err.message === 'string' &&
                  err.message.includes(tc.expected.error);
                // Verify that the error object carries the original integer value.
                const intOk = err && ('integer' in err) && Object.is(err.integer, tc.expected.integer);
                return msgOk && intOk;
              },
              desc
            );
          } else {
            // Normal encoding case – compare the hex representation.
            const der = node_forge.asn1.integerToDer(x);
            const actualHex = bufferToHex(der).toUpperCase();
            const expectedHex = tc.expected.toUpperCase();
            assert.strictEqual(actualHex, expectedHex, desc);
          }
        });
      });
});
