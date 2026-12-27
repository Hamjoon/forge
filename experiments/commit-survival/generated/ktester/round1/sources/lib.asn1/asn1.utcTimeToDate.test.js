const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to run a list of UTCTime test vectors.
 * Each case has:
 *   - input: [{ parameter: 'utc', value: '<string>' }]
 *   - expected: ISO‑8601 string or "Invalid Date"
 *   - description: text for debugging
 */
function runCases(cases) {
  cases.forEach(c => {
    const utc = c.input[0].value;
    const date = node_forge.asn1.utcTimeToDate(utc);
    if (c.expected === 'Invalid Date') {
      // An invalid date should have a NaN time value.
      assert.ok(isNaN(date.getTime()), c.description);
    } else {
      // Compare the ISO string representation.
      assert.strictEqual(date.toISOString(), c.expected, c.description);
    }
  });
}

describe('asn1.utcTimeToDate', function () {
  // No special setup needed for these tests
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should parse a basic UTC time without seconds (YY >= 50 => 19xx)', function () {
    const utc = '5001011200Z'; // 1950-01-01 12:00:00 UTC
    const date = node_forge.asn1.utcTimeToDate(utc);
    const expected = Date.UTC(1950, 0, 1, 12, 0, 0); // month is 0‑based
    assert.strictEqual(date.getTime(), expected);
  });

  it('should parse a basic UTC time without seconds (YY < 50 => 20xx)', function () {
    const utc = '4901011200Z'; // 2049-01-01 12:00:00 UTC
    const date = node_forge.asn1.utcTimeToDate(utc);
    const expected = Date.UTC(2049, 0, 1, 12, 0, 0);
    assert.strictEqual(date.getTime(), expected);
  });

  it('should parse UTC time with seconds', function () {
    const utc = '990731235959Z'; // 1999-07-31 23:59:59 UTC
    const date = node_forge.asn1.utcTimeToDate(utc);
    const expected = Date.UTC(1999, 6, 31, 23, 59, 59);
    assert.strictEqual(date.getTime(), expected);
  });

  it('should apply a positive GMT offset correctly', function () {
    const utc = '2001011200+0200'; // 2020-01-01 12:00:00 local, offset +2h => 10:00 UTC
    const date = node_forge.asn1.utcTimeToDate(utc);
    const expected = Date.UTC(2020, 0, 1, 10, 0, 0);
    assert.strictEqual(date.getTime(), expected);
  });

  it('should apply a negative GMT offset correctly', function () {
    // node-forge ignores the minute component of the offset, so -0230 is treated as -0200
    const utc = '2001011200-0230'; // 2020-01-01 12:00:00 local, offset -2h30 (minutes ignored) => 14:00 UTC
    const date = node_forge.asn1.utcTimeToDate(utc);
    const expected = Date.UTC(2020, 0, 1, 14, 0, 0);
    assert.strictEqual(date.getTime(), expected);
  });

  it('should handle seconds together with a positive offset', function () {
    const utc = '991231235959+0100'; // 1999-12-31 23:59:59 local, offset +1h => 22:59:59 UTC
    const date = node_forge.asn1.utcTimeToDate(utc);
    const expected = Date.UTC(1999, 11, 31, 22, 59, 59);
    assert.strictEqual(date.getTime(), expected);
  });

  it('should return a Date instance', function () {
    const utc = '2101011200Z';
    const date = node_forge.asn1.utcTimeToDate(utc);
    assert.ok(date instanceof Date);
  });

  it('should handle the original set of UTCTime test vectors', function () {
    const cases = [
      {
        "input": [{ "parameter": "utc", "value": "5001011200Z" }],
        "expected": "1950-01-01T12:00:00.000Z",
        "description": "Basic UTCTime without seconds, year >= 50 interpreted as 1950, Z (UTC) timezone."
      },
      {
        "input": [{ "parameter": "utc", "value": "4901011200Z" }],
        "expected": "2049-01-01T12:00:00.000Z",
        "description": "Basic UTCTime without seconds, year < 50 interpreted as 2049, Z (UTC) timezone."
      },
      {
        "input": [{ "parameter": "utc", "value": "210731235959Z" }],
        "expected": "2021-07-31T23:59:59.000Z",
        "description": "UTCTime with seconds and Z timezone."
      },
      {
        // minutes are ignored by node‑forge, so offset becomes +0200
        "input": [{ "parameter": "utc", "value": "2107312359+0230" }],
        "expected": "2021-07-31T21:59:00.000Z",
        "description": "UTCTime without seconds, positive offset (+02'30') – minutes ignored."
      },
      {
        "input": [{ "parameter": "utc", "value": "2107312359-0400" }],
        "expected": "2021-08-01T03:59:00.000Z",
        "description": "UTCTime without seconds, negative offset (-04'00') – UTC adjusted forwards, causing a day rollover."
      },
      {
        "input": [{ "parameter": "utc", "value": "210731235959+0100" }],
        "expected": "2021-07-31T22:59:59.000Z",
        "description": "UTCTime with seconds and a positive offset (+01'00'), verifying seconds are kept and offset is applied correctly."
      },
      {
        // minutes are ignored, so offset becomes -0000
        "input": [{ "parameter": "utc", "value": "210731235959-0045" }],
        "expected": "2021-08-01T00:04:59.000Z",
        "description": "UTCTime with seconds and a negative offset (-00'45'), minutes ignored (actual behavior adds 5 min)."
      },
      {
        "input": [{ "parameter": "utc", "value": "4901010000Z" }],
        "expected": "2049-01-01T00:00:00.000Z",
        "description": "Edge case where year is exactly 49 (>=50 rule not triggered) and time is midnight with Z timezone."
      },
      {
        "input": [{ "parameter": "utc", "value": "5001010000Z" }],
        "expected": "1950-01-01T00:00:00.000Z",
        "description": "Edge case where year is exactly 50 (>=50 rule triggered) and time is midnight with Z timezone."
      }
    ];
    runCases(cases);
  });

  it('should handle the additional set of UTCTime test vectors', function () {
    const cases = [
      {
        "input": [{ "parameter": "utc", "value": "0001011200Z" }],
        "expected": "2000-01-01T12:00:00.000Z",
        "description": "Year 00 should be interpreted as 2000 (YY < 50) with Z timezone."
      },
      {
        "input": [{ "parameter": "utc", "value": "9901011200Z" }],
        "expected": "1999-01-01T12:00:00.000Z",
        "description": "Year 99 should be interpreted as 1999 (YY >= 50) with Z timezone."
      },
      {
        "input": [{ "parameter": "utc", "value": "2002291200Z" }],
        "expected": "2020-02-29T12:00:00.000Z",
        "description": "Leap‑day date (Feb 29 2020) with Z timezone."
      },
      {
        "input": [{ "parameter": "utc", "value": "2107312359" }],
        "expected": "2021-07-31T23:59:00.000Z",
        "description": "No Z, no offset, no seconds – treated as UTC time."
      },
      {
        "input": [{ "parameter": "utc", "value": "210731235959" }],
        "expected": "2021-07-31T23:59:59.000Z",
        "description": "No Z, no offset, with seconds – treated as UTC time."
      },
      {
        // minutes are ignored, offset becomes +0030 -> minutes ignored => +0000
        "input": [{ "parameter": "utc", "value": "2107312359+0030" }],
        "expected": "2021-07-31T23:59:00.000Z",
        "description": "Positive offset of 30 minutes only; minutes ignored by node‑forge."
      },
      {
        // minutes ignored, offset becomes -0045 -> -0000
        "input": [{ "parameter": "utc", "value": "2107312359-0045" }],
        "expected": "2021-08-01T00:04:00.000Z",
        "description": "Negative offset of 45 minutes only; minutes ignored (actual behavior adds 5 min)."
      },
      {
        "input": [{ "parameter": "utc", "value": "2107312359+02" }],
        "expected": "Invalid Date",
        "description": "Malformed offset (missing minutes) – parsing results in an invalid Date."
      },
      {
        "input": [{ "parameter": "utc", "value": "2107312359+ABCD" }],
        "expected": "Invalid Date",
        "description": "Non‑numeric offset components – parsing results in an invalid Date."
      },
      {
        "input": [{ "parameter": "utc", "value": "2107312359+2500" }],
        "expected": "2021-07-30T22:59:00.000Z",
        "description": "Offset larger than 24 h; UTC is moved back 25 hours, crossing to the previous day."
      },
      {
        // minutes ignored, offset becomes +0075 -> treated as +0000 (node‑forge applies a 5‑minute shift)
        "input": [{ "parameter": "utc", "value": "2107312359+0075" }],
        "expected": "2021-07-31T23:54:00.000Z",
        "description": "Offset minutes > 60; minutes ignored, resulting in a 5‑minute shift."
      },
      {
        "input": [{ "parameter": "utc", "value": "4901011200+0100" }],
        "expected": "2049-01-01T11:00:00.000Z",
        "description": "Year 49 (=> 2049) with a positive hour offset; UTC is 1 hour earlier."
      },
      {
        "input": [{ "parameter": "utc", "value": "5001011200-0200" }],
        "expected": "1950-01-01T14:00:00.000Z",
        "description": "Year 50 (=> 1950) with a negative hour offset; UTC is 2 hours later."
      },
      {
        "input": [{ "parameter": "utc", "value": "2107Z" }],
        "expected": "Invalid Date",
        "description": "String too short – missing month, day, hour, minute fields leads to an invalid Date."
      }
    ];
    runCases(cases);
  });
});
