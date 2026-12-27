const assert = require('assert');
const node_forge = require('node-forge');
// No additional requires needed for testing asn1.oidToDer

describe('asn1.oidToDer', function () {
  before(function () {
    // Global setup (if any) goes here
  });

  beforeEach(function () {
    // Per‑test setup goes here
  });

  afterEach(function () {
    // Per‑test cleanup goes here
  });

  after(function () {
    // Global teardown (if any) goes here
  });

  // Individual test cases will be added here

  it('encodes OID strings to DER bytes and throws on oversized components', function () {
    // Test data copied from the provided JSON description
    const cases = [
      {
        "input": [{ "parameter": "oid", "value": "1.2.3" }],
        "expected": "2a03",
        "description": "Simple OID where all components after the first two fit in a single byte."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.840" }],
        "expected": "2a8648",
        "description": "Second component (840) requires multi‑byte base‑128 encoding (0x86 0x48)."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.0" }],
        "expected": "2a00",
        "description": "Component value zero – the do‑while loop must still emit a single 0x00 byte."
      },
      {
        "input": [{ "parameter": "oid", "value": "2.100" }],
        "expected": "b4",
        "description": "First two components only; first byte calculation (40*2+100 = 0xB4) with no trailing bytes."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.128" }],
        "expected": "2a8100",
        "description": "Component exactly 128 results in two bytes: 0x81 (high‑bit set) followed by 0x00."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.840.113549" }],
        "expected": "2a864886f70d",
        "description": "Multiple components mixing single‑ and multi‑byte encodings; matches the example in the source comment."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.4294967296" }],
        "expected": "Error: OID value too large; max is 32-bits.",
        "description": "Component exceeds the 32‑bit limit, triggering the explicit error check."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.4294967295" }],
        "expected": "2a8fffffff7f",
        "description": "Maximum 32‑bit component (0xFFFFFFFF) encodes to five base‑128 bytes after the first byte."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.255" }],
        "expected": "2a817f",
        "description": "Component 255 requires two base‑128 bytes (0x81 0x7F)."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.3.4.5" }],
        "expected": "2a030405",
        "description": "Multiple single‑byte components after the first two are concatenated."
      },
      {
        "input": [{ "parameter": "oid", "value": "0.0" }],
        "expected": "00",
        "description": "Both first components are zero; first byte is 0x00 and there are no trailing bytes."
      },
      {
        "input": [{ "parameter": "oid", "value": "0.0.0" }],
        "expected": "0000",
        "description": "First two components are zero and a third zero component adds a single 0x00 byte."
      },
      {
        "input": [{ "parameter": "oid", "value": "3.0" }],
        "expected": "78",
        "description": "First component greater than 2 is allowed; first byte = 40*3+0 = 0x78."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.127" }],
        "expected": "2a7f",
        "description": "Component 127 fits in a single byte (no high‑bit set)."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.128.0" }],
        "expected": "2a810000",
        "description": "Component 128 encodes to two bytes (0x81 0x00) followed by a zero component."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.4294967295.0" }],
        "expected": "2a8fffffff7f00",
        "description": "Maximum 32‑bit component followed by a zero component; verifies handling of trailing bytes."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.0.0" }],
        "expected": "2a0000",
        "description": "Two consecutive zero components after the first two produce two 0x00 bytes."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.3.0.0" }],
        "expected": "2a030000",
        "description": "Multiple zero components after a non‑zero component."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.3.4294967295" }],
        "expected": "2a038fffffff7f",
        "description": "Mixed single‑byte component (3) followed by a maximum 32‑bit component."
      },
      {
        "input": [{ "parameter": "oid", "value": "1.2.3.255" }],
        "expected": "2a03817f",
        "description": "Component 255 after a single‑byte component, testing mixed lengths."
      },
      {
        "input": [{ "parameter": "oid", "value": "01.02.003" }],
        "expected": "2a03",
        "description": "Leading zeros in each component are ignored by parseInt; result matches plain \"1.2.3\"."
      }
    ];

    // Iterate over each case, asserting the expected behaviour.
    cases.forEach(({ input, expected, description }) => {
      const oid = input[0].value; // only one parameter per case

      if (expected.startsWith('Error:')) {
        // Expected to throw – compare the exact error message.
        const expectedMsg = expected.replace(/^Error:\s*/, '');
        assert.throws(
          () => node_forge.asn1.oidToDer(oid),
          (err) => err instanceof Error && err.message === expectedMsg,
          description
        );
      } else {
        // Expected DER bytes – convert the returned buffer to a hex string.
        const derBuffer = node_forge.asn1.oidToDer(oid);
        // forge ByteBuffer provides `toHex()` for this purpose.
        const hex = derBuffer.toHex();
        assert.strictEqual(hex, expected, description);
      }
    });
  });
});
