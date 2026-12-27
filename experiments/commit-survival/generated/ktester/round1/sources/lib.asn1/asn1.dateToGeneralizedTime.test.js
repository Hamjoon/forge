const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.dateToGeneralizedTime', function () {
  // reference to the function under test
  const dateToGeneralizedTime = node_forge.asn1.dateToGeneralizedTime;

  it('should return the same string when a string is passed', function () {
    const input = '20231231235959Z';
    const output = dateToGeneralizedTime(input);
    assert.strictEqual(output, input, 'String input must be returned unchanged');
  });

  it('should convert a Date to GeneralizedTime with correct zero‑padding', function () {
    // 2023‑01‑05 09:07:03 UTC (milliseconds are ignored)
    const utcDate = new Date(Date.UTC(2023, 0, 5, 9, 7, 3, 123));
    const expected = '20230105090703Z';
    const result = dateToGeneralizedTime(utcDate);
    assert.strictEqual(result, expected);
  });

  it('should handle month, day, hour, minute, and second zero‑padding', function () {
    // 2023‑10‑03 04:05:06 UTC
    const utcDate = new Date(Date.UTC(2023, 9, 3, 4, 5, 6));
    const expected = '20231003040506Z';
    const result = dateToGeneralizedTime(utcDate);
    assert.strictEqual(result, expected);
  });

  it('should ignore milliseconds in Date objects', function () {
    // 2023‑06‑15 12:30:45.999 UTC -> milliseconds are dropped
    const utcDate = new Date(Date.UTC(2023, 5, 15, 12, 30, 45, 999));
    const expected = '20230615123045Z';
    const result = dateToGeneralizedTime(utcDate);
    assert.strictEqual(result, expected);
  });
});
