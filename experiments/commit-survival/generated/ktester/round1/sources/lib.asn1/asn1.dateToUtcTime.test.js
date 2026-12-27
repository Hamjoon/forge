const assert = require('assert');
const node_forge = require('node-forge');

// helper alias used by the later tests
const callDateToUtcTime = node_forge.asn1.dateToUtcTime;

describe('asn1.dateToUtcTime', function () {
  // No special setup/teardown required for these pure‑function tests
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should return the same string when a string is passed', function () {
    const utcString = '230101120000Z';
    const result = node_forge.asn1.dateToUtcTime(utcString);
    assert.strictEqual(result, utcString);
  });

  it('should correctly format a full‑digit date (no padding needed)', function () {
    // 2023‑01‑02 15:04:05 UTC → "230102150405Z"
    const date = new Date(Date.UTC(2023, 0, 2, 15, 4, 5, 0));
    const result = node_forge.asn1.dateToUtcTime(date);
    assert.strictEqual(result, '230102150405Z');
  });

  it('should zero‑pad month, day, hour, minute and second when needed', function () {
    // 2001‑02‑03 04:05:06 UTC → "010203040506Z"
    const date = new Date(Date.UTC(2001, 1, 3, 4, 5, 6, 0));
    const result = node_forge.asn1.dateToUtcTime(date);
    assert.strictEqual(result, '010203040506Z');
  });

  it('should handle years before 1950 correctly (uses 19xx for YY >= 50)', function () {
    // 1950‑12‑31 23:59:59 UTC → "501231235959Z"
    const date = new Date(Date.UTC(1950, 11, 31, 23, 59, 59, 0));
    const result = node_forge.asn1.dateToUtcTime(date);
    assert.strictEqual(result, '501231235959Z');
  });

  it('should handle years after 2049 (still uses two‑digit year)', function () {
    // 2050‑01‑01 00:00:00 UTC → "500101000000Z"
    const date = new Date(Date.UTC(2050, 0, 1, 0, 0, 0, 0));
    const result = node_forge.asn1.dateToUtcTime(date);
    assert.strictEqual(result, '500101000000Z');
  });

  it('should ignore milliseconds when formatting', function () {
    // 2022‑07‑15 12:30:45.789 UTC → "220715123045Z"
    const date = new Date(Date.UTC(2022, 6, 15, 12, 30, 45, 789));
    const result = node_forge.asn1.dateToUtcTime(date);
    assert.strictEqual(result, '220715123045Z');
  });

  it('should return the same string when a string is passed (early return)', function () {
    const utcString = '210101120000Z';
    const result = callDateToUtcTime(utcString);
    assert.strictEqual(result, utcString);
  });

  it('should zero‑pad all components when needed', function () {
    // 1999‑01‑05 04:03:02 UTC → "990105040302Z"
    const date = new Date(Date.UTC(1999, 0, 5, 4, 3, 2));
    const result = callDateToUtcTime(date);
    assert.strictEqual(result, '990105040302Z');
  });

  it('should not add extra padding when all components are already two digits', function () {
    // 2023‑12‑31 23:59:59 UTC → "231231235959Z"
    const date = new Date(Date.UTC(2023, 11, 31, 23, 59, 59));
    const result = callDateToUtcTime(date);
    assert.strictEqual(result, '231231235959Z');
  });

  it('should pad only the necessary components (mixed padding)', function () {
    // 2005‑10‑10 09:08:07 UTC → "051010090807Z"
    const date = new Date(Date.UTC(2005, 9, 10, 9, 8, 7));
    const result = callDateToUtcTime(date);
    assert.strictEqual(result, '051010090807Z');
  });

  it('should handle years >= 1950 correctly (YY >= 50)', function () {
    // 1950‑01‑01 00:00:00 UTC → "500101000000Z"
    const date = new Date(Date.UTC(1950, 0, 1, 0, 0, 0));
    const result = callDateToUtcTime(date);
    assert.strictEqual(result, '500101000000Z');
  });

  it('should handle years <= 2049 correctly (YY < 50)', function () {
    // 2049‑12‑31 23:59:59 UTC → "491231235959Z"
    const date = new Date(Date.UTC(2049, 11, 31, 23, 59, 59));
    const result = callDateToUtcTime(date);
    assert.strictEqual(result, '491231235959Z');
  });

  it('should correctly format the year 2000 as "00"', function () {
    // 2000‑01‑01 00:00:00 UTC → "000101000000Z"
    const date = new Date(Date.UTC(2000, 0, 1, 0, 0, 0));
    const result = callDateToUtcTime(date);
    assert.strictEqual(result, '000101000000Z');
  });

  it('should pad day, hour, minute and second while leaving month untouched', function () {
    // 2022‑10‑03 14:05:09 UTC → "221003140509Z"
    const date = new Date(Date.UTC(2022, 9, 3, 14, 5, 9));
    const result = callDateToUtcTime(date);
    assert.strictEqual(result, '221003140509Z');
  });

  it('should throw TypeError for null, undefined, non‑Date primitives and objects', function () {
    const badInputs = [null, undefined, 123, true, {}];
    badInputs.forEach((bad) => {
      assert.throws(
        () => callDateToUtcTime(bad),
        TypeError,
        `Expected TypeError for input: ${JSON.stringify(bad)}`
      );
    });
  });
});
