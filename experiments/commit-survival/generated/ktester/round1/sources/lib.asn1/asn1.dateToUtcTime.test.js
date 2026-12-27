const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.dateToUtcTime', function () {
  // No special setup required for these tests, but the hooks are kept
  // for consistency with the provided template.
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

  it('should return the same string when a string is passed', function () {
    const utcString = '230102030405Z';
    const result = node_forge.asn1.dateToUtcTime(utcString);
    assert.strictEqual(result, utcString);
  });

  it('should correctly format a typical Date object (UTC) to UTCTime', function () {
    // 2023‑01‑02 03:04:05 UTC
    const date = new Date(Date.UTC(2023, 0, 2, 3, 4, 5));
    const expected = '230102030405Z';
    const result = node_forge.asn1.dateToUtcTime(date);
    assert.strictEqual(result, expected);
  });

  it('should pad single‑digit month, day, hour, minute, and second with leading zeros', function () {
    // 2025‑02‑03 04:05:06 UTC
    const date = new Date(Date.UTC(2025, 1, 3, 4, 5, 6));
    const expected = '250203040506Z';
    const result = node_forge.asn1.dateToUtcTime(date);
    assert.strictEqual(result, expected);
  });

  it('should handle years in the 1900s correctly (YY >= 50)', function () {
    // 1955‑12‑31 23:59:59 UTC
    const date = new Date(Date.UTC(1955, 11, 31, 23, 59, 59));
    const expected = '551231235959Z';
    const result = node_forge.asn1.dateToUtcTime(date);
    assert.strictEqual(result, expected);
  });

  it('should handle years in the 2000s correctly (YY < 50)', function () {
    // 2049‑01‑01 00:00:00 UTC
    const date = new Date(Date.UTC(2049, 0, 1, 0, 0, 0));
    const expected = '490101000000Z';
    const result = node_forge.asn1.dateToUtcTime(date);
    assert.strictEqual(result, expected);
  });
});
