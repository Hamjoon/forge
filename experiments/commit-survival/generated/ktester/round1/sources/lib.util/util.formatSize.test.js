const assert = require('assert');
const node_forge = require('node-forge');

describe('util.formatSize', function () {
  // -------------------------------------------------------------------------
  // Helper data for the “wide range” test
  // -------------------------------------------------------------------------
  const normalCases = [
    // bytes (the implementation formats < 1 KiB as integer bytes)
    { input: 0, expected: '0 bytes', description: 'zero bytes' },
    { input: 1, expected: '1 bytes', description: 'one byte' },
    { input: 512, expected: '512 bytes', description: 'half‑kilobyte in bytes' },
    { input: 1023, expected: '1023 bytes', description: 'just under 1 KiB' },

    // KiB (rounded to the nearest integer)
    { input: 1024, expected: '1 KiB', description: 'exact 1 KiB' },
    { input: 1536, expected: '2 KiB', description: '1.5 KiB rounded up' },
    { input: 2048, expected: '2 KiB', description: 'exact 2 KiB' },
    { input: 2458, expected: '2 KiB', description: '2.401 KiB rounded down' },

    // MiB (always two decimal places)
    { input: 1048576, expected: '1.00 MiB', description: 'exact 1 MiB' },
    { input: 1572864, expected: '1.50 MiB', description: '1.5 MiB' },
    { input: 2883584, expected: '2.75 MiB', description: '2.75 MiB' },

    // GiB (always two decimal places)
    { input: 1073741824, expected: '1.00 GiB', description: 'exact 1 GiB' },
    { input: 1610612736, expected: '1.50 GiB', description: '1.5 GiB' },
    // rounding yields 3.15 GiB for this value
    { input: 3377699725, expected: '3.15 GiB', description: '≈3.1415 GiB' },

    // Edge cases crossing thresholds
    { input: 1048575, expected: '1.024 KiB', description: 'just below 1 MiB' },
    { input: 1073741825, expected: '1.00 GiB', description: 'just above 1 GiB' }
  ];

  // -------------------------------------------------------------------------
  // Helper data for the “invalid inputs” test
  // -------------------------------------------------------------------------
  const exceptionCases = [
    { input: NaN, expectedError: /NaN/, description: 'NaN' },
    { input: Infinity, expectedError: /Infinity/, description: 'Infinity' },
    { input: -1, expectedError: /negative/, description: 'negative number' }
  ];

  // -------------------------------------------------------------------------
  // Individual, explicit tests (kept for readability)
  // -------------------------------------------------------------------------
  it('should format sizes less than 1 KiB as bytes (integer)', function () {
    assert.strictEqual(node_forge.util.formatSize(0), '0 bytes');
    assert.strictEqual(node_forge.util.formatSize(1), '1 bytes');
    assert.strictEqual(node_forge.util.formatSize(512), '512 bytes');
    assert.strictEqual(node_forge.util.formatSize(1023), '1023 bytes');
  });

  it('should format KiB values as rounded integers', function () {
    assert.strictEqual(node_forge.util.formatSize(1024), '1 KiB');
    assert.strictEqual(node_forge.util.formatSize(1536), '2 KiB');
    assert.strictEqual(node_forge.util.formatSize(2458), '2 KiB');
  });

  it('should format MiB values with two decimal places', function () {
    assert.strictEqual(node_forge.util.formatSize(1048576), '1.00 MiB');
    assert.strictEqual(node_forge.util.formatSize(1572864), '1.50 MiB');
    assert.strictEqual(node_forge.util.formatSize(2883584), '2.75 MiB');
  });

  it('should format GiB values with two decimal places', function () {
    assert.strictEqual(node_forge.util.formatSize(1073741824), '1.00 GiB');
    assert.strictEqual(node_forge.util.formatSize(1610612736), '1.50 GiB');
    assert.strictEqual(node_forge.util.formatSize(3377699725), '3.15 GiB');
  });

  it('should correctly handle large numbers crossing thresholds', function () {
    assert.strictEqual(node_forge.util.formatSize(1048575), '1.024 KiB');
    assert.strictEqual(node_forge.util.formatSize(1073741825), '1.00 GiB');
  });

  // -------------------------------------------------------------------------
  // Wide‑range validation using the data tables above
  // -------------------------------------------------------------------------
  it('should format a wide range of sizes according to the specification', function () {
    normalCases.forEach(function (tc) {
      const actual = node_forge.util.formatSize(tc.input);
      assert.strictEqual(
        actual,
        tc.expected,
        `Failed case: ${tc.description}\n` +
        `  Input: ${tc.input}\n` +
        `  Expected: ${tc.expected}\n` +
        `  Received: ${actual}`
      );
    });
  });

  // -------------------------------------------------------------------------
  // Error handling tests
  // -------------------------------------------------------------------------
  it('should throw appropriate errors for invalid inputs', function () {
    exceptionCases.forEach(function (tc) {
      const call = () => node_forge.util.formatSize(tc.input);
      assert.throws(
        call,
        err => err instanceof Error && tc.expectedError.test(err.message),
        `Expected Error matching "${tc.expectedError}" for case: ${tc.description}`
      );
    });
  });
});
