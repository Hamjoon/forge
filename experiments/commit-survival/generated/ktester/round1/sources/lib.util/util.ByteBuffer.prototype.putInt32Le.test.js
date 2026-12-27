const assert = require('assert');
const node_forge = require('node-forge');

const testGroups = [
  {
    group: "putInt32Le basic positive",
    cases: [
      {
        input: [{ parameter: "i", value: 305419896 }],
        expected: "78563412",
        description:
          "Writes the integer 0x12345678 (305419896) in little‑endian order, producing the byte sequence 78 56 34 12."
      }
    ]
  },
  {
    group: "putInt32Le zero",
    cases: [
      {
        input: [{ parameter: "i", value: 0 }],
        expected: "00000000",
        description: "Zero is encoded as four zero bytes."
      }
    ]
  },
  {
    group: "putInt32Le max unsigned",
    cases: [
      {
        input: [{ parameter: "i", value: 4294967295 }],
        expected: "ffffffff",
        description: "Maximum 32‑bit unsigned value (0xFFFFFFFF) results in four 0xFF bytes."
      }
    ]
  },
  {
    group: "putInt32Le negative one",
    cases: [
      {
        input: [{ parameter: "i", value: -1 }],
        expected: "ffffffff",
        description: "JavaScript bitwise conversion treats -1 as 0xFFFFFFFF, yielding four 0xFF bytes."
      }
    ]
  },
  {
    group: "putInt32Le overflow truncation",
    cases: [
      {
        input: [{ parameter: "i", value: 8589934591 }],
        expected: "ffffffff",
        description: "Value larger than 32 bits (0x1FFFFFFFF) is truncated to low 32 bits (0xFFFFFFFF)."
      }
    ]
  },
  {
    group: "putInt32Le float truncation",
    cases: [
      {
        input: [{ parameter: "i", value: 1.5 }],
        expected: "01000000",
        description: "Floating‑point numbers are coerced to 32‑bit integers; 1.5 becomes 1, encoded as 01 00 00 00."
      }
    ]
  },
  {
    group: "putInt32Le chaining",
    cases: [
      {
        input: [
          { parameter: "i", value: 287454020 },   // 0x11223344
          { parameter: "i2", value: 3721182125 } // 0xAABBCCDD
        ],
        expected: "44332211ddccbbaa",
        description:
          "Two successive calls append correctly: 0x11223344 → 44 33 22 11, then 0xAABBCCDD → DD CC BB AA."
      }
    ]
  },
  {
    group: "putInt32Le return value",
    cases: [
      {
        input: [{ parameter: "i", value: 1234 }],
        expected: "true",
        description:
          "Method returns the same buffer instance, enabling chaining (object identity test)."
      }
    ]
  }
];

describe('util.ByteBuffer.prototype.putInt32Le', function () {
  // the buffer instance used in each test
  let buf;

  // -------------------------------------------------------------------------
  // Lifecycle hooks – initialise a fresh buffer before each test
  // -------------------------------------------------------------------------
  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // ByteBuffer is an alias for ByteStringBuffer (binary‑string backed)
    buf = new node_forge.util.ByteBuffer();
  });

  afterEach(function () {
    // Explicitly clear the buffer to avoid accidental cross‑test contamination
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  after(function () {
    // No global teardown required
  });

  // -------------------------------------------------------------------------
  // Explicit test cases
  // -------------------------------------------------------------------------

  it('should write a 32‑bit integer in little‑endian order', function () {
    // 0x12345678 => bytes 78 56 34 12
    buf.putInt32Le(0x12345678);
    const hex = node_forge.util.bytesToHex(buf.getBytes());
    assert.strictEqual(hex, '78563412');
  });

  it('should correctly handle negative numbers (two\'s complement)', function () {
    // -1 => 0xFFFFFFFF => bytes ff ff ff ff
    buf.putInt32Le(-1);
    const hex = node_forge.util.bytesToHex(buf.getBytes());
    assert.strictEqual(hex, 'ffffffff');
  });

  it('should return the same buffer instance to allow chaining', function () {
    const ret = buf.putInt32Le(0x01020304);
    // The method should return the buffer itself
    assert.strictEqual(ret, buf);

    // Append another integer and verify the concatenated result
    buf.putInt32Le(0x0a0b0c0d);
    const hex = node_forge.util.bytesToHex(buf.getBytes());
    // Expected: first integer little‑endian 04 03 02 01,
    // second integer little‑endian 0d 0c 0b 0a
    assert.strictEqual(hex, '040302010d0c0b0a');
  });

  it('should correctly write zero (0) as 00000000', function () {
    buf.putInt32Le(0);
    const hex = node_forge.util.bytesToHex(buf.getBytes());
    assert.strictEqual(hex, '00000000');
  });

  // -------------------------------------------------------------------------
  // Dynamically generated test groups
  // -------------------------------------------------------------------------

  testGroups.forEach(function (group) {
    it(group.group, function () {
      group.cases.forEach(function (tc) {
        // Ensure a clean buffer for every case
        buf.clear();

        // ---------------------------------------------------------------
        // Single‑argument cases (most groups)
        // ---------------------------------------------------------------
        if (tc.input.length === 1) {
          const value = tc.input[0].value;
          const ret = buf.putInt32Le(value);

          // Some groups expect the method's return value to be the buffer itself
          if (tc.expected === "true") {
            assert.strictEqual(
              ret,
              buf,
              `Return value test failed – ${tc.description}`
            );
          } else {
            const hex = node_forge.util.bytesToHex(buf.getBytes());
            assert.strictEqual(
              hex,
              tc.expected,
              `Encoding mismatch – ${tc.description}`
            );
          }
        }
        // ---------------------------------------------------------------
        // Two‑argument chaining case
        // ---------------------------------------------------------------
        else if (tc.input.length === 2) {
          // First integer
          buf.putInt32Le(tc.input[0].value);
          // Second integer – chaining should work because the method returns `this`
          buf.putInt32Le(tc.input[1].value);

          const hex = node_forge.util.bytesToHex(buf.getBytes());
          assert.strictEqual(
            hex,
            tc.expected,
            `Chaining mismatch – ${tc.description}`
          );
        }
        // ---------------------------------------------------------------
        // Defensive: unexpected number of inputs
        // ---------------------------------------------------------------
        else {
          throw new Error(`Unexpected number of inputs in test case: ${JSON.stringify(tc)}`);
        }
      });
    });
  });
});
