const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.oidToDer', function () {
  let asn1;
  let util;

  // Runs once before all tests
  before(function () {
    // expose the asn1 namespace and util helpers from node-forge
    asn1 = node_forge.asn1;
    util = node_forge.util;
  });

  // Runs before each test (nothing needed now but kept for symmetry)
  beforeEach(function () {});

  // Runs after each test (nothing needed)
  afterEach(function () {});

  // Runs once after all tests (nothing needed)
  after(function () {});

  it('should encode a known OID correctly (1.2.840.113549)', function () {
    const oid = '1.2.840.113549';
    const derBuf = asn1.oidToDer(oid);
    // Expected DER bytes (value only, no tag/length) from the source comment:
    // 0x2A 0x86 0x48 0x86 0xF7 0x0D
    const expectedHex = '2a864886f70d';
    assert.strictEqual(util.bytesToHex(derBuf.getBytes()), expectedHex);
  });

  it('should encode a short OID with small components (2.100.3)', function () {
    const oid = '2.100.3';
    const derBuf = asn1.oidToDer(oid);
    // 40*2 + 100 = 180 = 0xB4, then 3 = 0x03
    const expectedHex = 'b403';
    assert.strictEqual(util.bytesToHex(derBuf.getBytes()), expectedHex);
  });

  it('should correctly encode multi‑byte components', function () {
    // Component 128 (0x80) requires two bytes: 0x81 0x00
    const oid = '1.2.128';
    const derBuf = asn1.oidToDer(oid);
    // First byte: 40*1 + 2 = 42 = 0x2A
    // 128 => 0x81 0x00
    const expectedHex = '2a8100';
    assert.strictEqual(util.bytesToHex(derBuf.getBytes()), expectedHex);
  });

  it('should throw an error for OID components larger than 32‑bits', function () {
    // 0xffffffff + 1 = 4294967296, which is > 0xffffffff
    const oid = '1.2.4294967296';
    assert.throws(() => {
      asn1.oidToDer(oid);
    }, /OID value too large/);
  });

  // Helper data for the comprehensive test below.
  const cases = [
    {
      input: [{ value: '1.2.840.113549' }],
      expected: '2a864886f70d',
      description: 'standard OID from RFC 2312'
    },
    {
      input: [{ value: '2.100.3' }],
      expected: 'b403',
      description: 'short OID with small components'
    },
    {
      input: [{ value: '1.2.128' }],
      expected: '2a8100',
      description: 'multi‑byte component (128)'
    },
    {
      input: [{ value: '1.2.4294967296' }],
      expected: 'Error: OID value too large',
      description: 'component exceeds 32‑bit limit'
    }
  ];

  it('encodes OIDs according to the specification and throws on overflow', function () {
    cases.forEach(function (tc) {
      const oid = tc.input[0].value;

      // Determine whether the case expects an error.
      const expectsError = tc.expected.startsWith('Error');

      if (expectsError) {
        // The implementation should throw an Error containing the message.
        assert.throws(
          () => asn1.oidToDer(oid),
          new RegExp(tc.expected.replace('Error: ', '')),
          `Expected error for OID "${oid}": ${tc.description}`
        );
      } else {
        // Normal encoding – compare the hex representation.
        const derBuf = asn1.oidToDer(oid);
        const actualHex = util.bytesToHex(derBuf.getBytes());
        assert.strictEqual(
          actualHex,
          tc.expected,
          `OID "${oid}" – ${tc.description}`
        );
      }
    });
  });
});
