let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  // Helper: turn any supported byte container into a binary string that
  // forge.util.bytesToHex expects.
  function toBinaryString(input) {
    // If it's already a string (binary), return as‑is.
    if (typeof input === 'string') {
      return input;
    }

    // Buffer → binary string
    if (Buffer.isBuffer(input)) {
      return input.toString('binary');
    }

    // Uint8Array → Buffer → binary string
    if (input instanceof Uint8Array) {
      return Buffer.from(input).toString('binary');
    }

    // Array of numbers → Buffer → binary string
    if (Array.isArray(input)) {
      return Buffer.from(input).toString('binary');
    }

    // Fallback – let forge try to handle it (should not happen in our tests)
    return forge.util.createBuffer(input).bytes();
  }

  it('test node-forge.util.bytesToHex', function (done) {
    // Various inputs and their expected hex strings
    const testCases = [
      { bytes: [], expected: '' },
      { bytes: [0, 255, 16, 171], expected: '00ff10ab' },
      { bytes: Buffer.from([0x12, 0x34, 0x56]), expected: '123456' },
      { bytes: new Uint8Array([0xAA, 0xBB, 0xCC]), expected: 'aabbcc' }
    ];

    testCases.forEach(({ bytes, expected }) => {
      const binary = toBinaryString(bytes);
      const result = forge.util.bytesToHex(binary);
      assert.strictEqual(
        result,
        expected,
        `bytesToHex(${JSON.stringify(bytes)}) should be "${expected}"`
      );
    });

    done();
  });
});