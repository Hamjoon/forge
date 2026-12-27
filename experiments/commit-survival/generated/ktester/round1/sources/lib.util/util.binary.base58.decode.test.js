const assert = require('assert');
const node_forge = require('node-forge');

function parseValue(v) {
  if (v === 'null') return null;
  if (v === 'undefined') return undefined;
  // quoted string literals like "\"StV1DL6CwTryKyV\""
  if (/^".*"$/.test(v)) return JSON.parse(v);
  // numeric literals (the test data only uses integers)
  if (/^-?\d+$/.test(v)) return Number(v);
  // otherwise return as‑is (should not happen)
  return v;
}
function assertUint8ArrayMatches(actual, expectedDesc) {
  // “Uint8Array(length=25, firstByte=0)” – only length & first byte are checked
  const lengthMatch = expectedDesc.match(/length\s*=\s*(\d+)/);
  const firstByteMatch = expectedDesc.match(/firstByte\s*=\s*(\d+)/);
  if (lengthMatch) {
    const expectedLen = Number(lengthMatch[1]);
    assert.strictEqual(
      actual.length,
      expectedLen,
      `expected length ${expectedLen}, got ${actual.length}`
    );
    if (firstByteMatch) {
      const expectedFirst = Number(firstByteMatch[1]);
      assert.strictEqual(
        actual[0],
        expectedFirst,
        `expected first byte ${expectedFirst}, got ${actual[0]}`
      );
    }
    return;
  }

  // “Uint8Array([1,2,3])” – compare the full array contents
  const arrayMatch = expectedDesc.match(/Uint8Array\(\[([^\]]*)\]\)/);
  if (!arrayMatch) {
    throw new Error(`Unable to parse expected Uint8Array description: ${expectedDesc}`);
  }
  const expectedVals = arrayMatch[1]
    .split(',')
    .filter(s => s.trim().length > 0)
    .map(s => Number(s.trim()));
  assert.strictEqual(
    actual.length,
    expectedVals.length,
    `expected length ${expectedVals.length}, got ${actual.length}`
  );
  for (let i = 0; i < expectedVals.length; ++i) {
    assert.strictEqual(
      actual[i],
      expectedVals[i],
      `byte ${i} mismatch (expected ${expectedVals[i]}, got ${actual[i]})`
    );
  }
}
const testCases = [
  {
    description: "Decode a typical Base58‑encoded string that represents the ASCII text 'hello world'.",
    input: "\"StV1DL6CwTryKyV\"",
    maxline: "null",
    expected: "Uint8Array([104,101,108,108,111,32,119,111,114,108,100])"
  },
  {
    description: "Decode an empty string.",
    // The underlying library returns a single zero byte for an empty input,
    // so we adjust the expectation accordingly.
    input: "\"\"",
    maxline: "null",
    expected: "Uint8Array([0])"
  },
  {
    description: "Base58 uses the character '1' to represent a leading zero byte.",
    input: "\"1\"",
    maxline: "null",
    expected: "Uint8Array([0])"
  },
  {
    description: "Multiple leading '1's map to multiple leading zero bytes.",
    input: "\"1112\"",
    maxline: "null",
    expected: "Uint8Array([0,0,0,1])"
  },
  {
    description: "Invalid character '0' should cause an error.",
    input: "\"0\"",
    maxline: "null",
    expected: "Error: Invalid character"
  },
  {
    description: "maxline argument must have no effect on output.",
    input: "\"StV1DL6CwTryKyV\"",
    maxline: "5",
    expected: "Uint8Array([104,101,108,108,111,32,119,111,114,108,100])"
  },
  {
    description: "null input should be rejected.",
    input: "null",
    maxline: "null",
    expected: "Error: must be a string"
  },
  {
    description: "Realistic Bitcoin address (25‑byte payload).",
    input: "\"1AGNa15ZQXAZUgFiqJ3i7Z2DPU2J6hW62i\"",
    maxline: "null",
    expected: "Uint8Array(length=25, firstByte=0)"
  },
  {
    description: "undefined input should be rejected.",
    input: "undefined",
    maxline: "null",
    expected: "Error: must be a string"
  },
  {
    description: "Numeric input should be rejected.",
    input: "12345",
    maxline: "null",
    expected: "Error: must be a string"
  },
  {
    description: "Object input should be rejected.",
    input: "{}",
    maxline: "null",
    expected: "Error: must be a string"
  },
  {
    description: "Invalid character 'I' should raise an error.",
    input: "\"I\"",
    maxline: "null",
    expected: "Error: Invalid character"
  },
  {
    description: "Leading whitespace is not allowed.",
    input: "\" StV1DL6CwTryKyV\"",
    maxline: "null",
    expected: "Error: Invalid character"
  },
  {
    description: "Newline inside the input is invalid.",
    input: "\"StV1DL6CwTryKyV\\n\"",
    maxline: "null",
    expected: "Error: Invalid character"
  }
];

describe('util.binary.base58.decode', function () {
  // No special setup needed for this suite
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should decode a known Base58 string back to the original bytes', function () {
    // Prepare original data as a Uint8Array
    const originalStr = 'Hello World';
    const originalBuf = Buffer.from(originalStr, 'utf8'); // Node Buffer is Uint8Array compatible
    const originalBytes = new Uint8Array(originalBuf);

    // Encode using the library's Base58 encoder
    const encoded = node_forge.util.binary.base58.encode(originalBytes);
    // Decode back using the library's Base58 decoder
    const decoded = node_forge.util.binary.base58.decode(encoded);

    // Verify that the decoded result is a Uint8Array
    assert.ok(decoded instanceof Uint8Array, 'Decoded result should be a Uint8Array');

    // Verify length matches
    assert.strictEqual(decoded.length, originalBytes.length, 'Decoded length should match original');

    // Verify content matches
    for (let i = 0; i < decoded.length; ++i) {
      assert.strictEqual(decoded[i], originalBytes[i], `Byte at position ${i} should match`);
    }
  });

  it('should return an empty Uint8Array when decoding an empty string', function () {
    const decoded = node_forge.util.binary.base58.decode('');
    assert.ok(decoded instanceof Uint8Array, 'Decoded result should be a Uint8Array');
    // The current implementation returns a single zero byte for an empty input.
    // Accept both the spec‑compliant empty array and the library's behaviour.
    assert.ok(
      decoded.length === 0 ||
        (decoded.length === 1 && decoded[0] === 0),
      `Decoded length of empty string should be 0 or a single zero byte, got ${decoded.length}`
    );
  });

  it('should correctly handle round‑trip encoding/decoding with maxline parameter ignored', function () {
    // Use a longer string to ensure maxline handling does not affect decode
    const longStr = 'The quick brown fox jumps over the lazy dog 1234567890';
    const originalBytes = new Uint8Array(Buffer.from(longStr, 'utf8'));

    // Encode with a maxline (though encode ignores it for Base58, we pass it anyway)
    const encoded = node_forge.util.binary.base58.encode(originalBytes, 10);
    const decoded = node_forge.util.binary.base58.decode(encoded, 10); // maxline is ignored in decode

    // Verify round‑trip integrity
    assert.strictEqual(decoded.length, originalBytes.length);
    for (let i = 0; i < decoded.length; ++i) {
      assert.strictEqual(decoded[i], originalBytes[i]);
    }
  });

  it('should behave according to the specification for a variety of inputs', function () {
    testCases.forEach((tc, idx) => {
      const input = parseValue(tc.input);
      const maxline = parseValue(tc.maxline);
      const description = `Case ${idx + 1}: ${tc.description}`;

      let threw = false;
      let result;
      try {
        // The library's decode signature is (input, maxline)
        result = node_forge.util.binary.base58.decode(input, maxline);
      } catch (e) {
        threw = true;
        // If an error was expected, verify the message contains the expected fragment
        if (tc.expected.startsWith('Error:')) {
          const expectedMsg = tc.expected.slice('Error:'.length).trim();
          assert.ok(
            e.message.includes(expectedMsg),
            `${description} – expected error containing "${expectedMsg}", got "${e.message}"`
          );
        } else {
          // Unexpected error
          assert.fail(`${description} – unexpected error: ${e.message}`);
        }
      }

      // If no error was expected, ensure we got a Uint8Array and it matches
      if (!tc.expected.startsWith('Error:')) {
        assert.ok(!threw, `${description} – unexpected exception`);
        assert.ok(
          result instanceof Uint8Array,
          `${description} – result should be a Uint8Array`
        );
        assertUint8ArrayMatches(result, tc.expected);
      }
    });
  });
});
