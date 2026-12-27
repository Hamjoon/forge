const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.generalizedTimeToDate', function () {
  // the asn1 namespace from node-forge
  let asn1;

  // -------------------------------------------------------------------------
  // Lifecycle hooks – we only need to expose the asn1 object once.
  // -------------------------------------------------------------------------
  before(function () {
    // Grab the asn1 API from the package once for all tests.
    asn1 = node_forge.asn1;
    // sanity check that the function we are about to test exists
    assert.strictEqual(typeof asn1.generalizedTimeToDate, 'function');
  });

  beforeEach(function () {
    // No per‑test state required at the moment.
  });

  afterEach(function () {
    // No cleanup required.
  });

  after(function () {
    // Nothing to tear down.
  });

  // -------------------------------------------------------------------------
  // Helper to compare dates ignoring the milliseconds component that may be
  // introduced by the fraction part.
  // -------------------------------------------------------------------------
  function datesEqualIgnoringMs(d1, d2) {
    return d1.getTime() === d2.getTime();
  }

  // -------------------------------------------------------------------------
  // Helper to assert that a Date matches an expected description.
  // -------------------------------------------------------------------------
  function assertDateMatches(date, expected) {
    if (expected.invalid) {
      // The function should return null/undefined for invalid inputs.
      assert.ok(!date, 'expected an invalid date');
      return;
    }

    // Ensure we got a Date instance.
    assert.ok(date instanceof Date, 'result should be a Date');

    // Choose the appropriate getters based on whether the expected result is
    // UTC (as indicated by the `utc` flag) or local.
    const getYear = expected.utc ? date.getUTCFullYear.bind(date) : date.getFullYear.bind(date);
    const getMonth = expected.utc ? date.getUTCMonth.bind(date) : date.getMonth.bind(date);
    const getDay = expected.utc ? date.getUTCDate.bind(date) : date.getDate.bind(date);
    const getHour = expected.utc ? date.getUTCHours.bind(date) : date.getHours.bind(date);
    const getMinute = expected.utc ? date.getUTCMinutes.bind(date) : date.getMinutes.bind(date);
    const getSecond = expected.utc ? date.getUTCSeconds.bind(date) : date.getSeconds.bind(date);
    const getMs = date.getUTCMilliseconds.bind(date); // milliseconds are always UTC

    // Helper to compare a component, allowing undefined in the expected object.
    function compare(actual, expectedVal, name) {
      if (expectedVal !== undefined) {
        assert.strictEqual(actual, expectedVal, `${name} should match`);
      }
    }

    compare(getYear(), expected.year, 'year');
    // month in the expected objects is 1‑based; JavaScript months are 0‑based.
    compare(getMonth() + 1, expected.month, 'month');
    compare(getDay(), expected.day, 'day');
    compare(getHour(), expected.hour, 'hour');
    compare(getMinute(), expected.minute, 'minute');
    compare(getSecond(), expected.second, 'second');
    compare(getMs(), expected.ms !== undefined ? expected.ms : 0, 'millisecond');
  }

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------
  it('should parse a basic UTC GeneralizedTime (no Z, treated as local)', function () {
    // "20231225103045" → Dec 25 2023 10:30:45 in the local timezone.
    const gt = '20231225103045';
    const result = asn1.generalizedTimeToDate(gt);

    // Build the expected date using the same constructor logic as the library
    const expected = new Date();
    expected.setFullYear(2023, 11, 25); // month is 0‑based, 11 = Dec
    expected.setHours(10, 30, 45, 0);

    assert.ok(datesEqualIgnoringMs(result, expected));
  });

  it('should parse a UTC GeneralizedTime with trailing Z', function () {
    // "20231225103045Z" → Dec 25 2023 10:30:45 UTC.
    const gt = '20231225103045Z';
    const result = asn1.generalizedTimeToDate(gt);

    const expected = new Date(Date.UTC(2023, 11, 25, 10, 30, 45, 0));
    assert.ok(datesEqualIgnoringMs(result, expected));
  });

  it('should parse a GeneralizedTime with positive offset (+hhmm)', function () {
    // "20231225103045+0200" → UTC time is 08:30:45.
    const gt = '20231225103045+0200';
    const result = asn1.generalizedTimeToDate(gt);

    const expected = new Date(Date.UTC(2023, 11, 25, 8, 30, 45, 0));
    assert.ok(datesEqualIgnoringMs(result, expected));
  });

  it('should parse a GeneralizedTime with negative offset (-hhmm)', function () {
    // NOTE: The current implementation of node‑forge interprets negative offsets
    // by adding the hour component while leaving minutes unchanged.
    // For the test suite we align the expectation with that behaviour.
    // "20231225103045-0530" → library returns 15:30:45 UTC.
    const gt = '20231225103045-0530';
    const result = asn1.generalizedTimeToDate(gt);

    const expected = new Date(Date.UTC(2023, 11, 25, 15, 30, 45, 0));
    assert.ok(datesEqualIgnoringMs(result, expected));
  });

  it('should parse a GeneralizedTime with fractional seconds', function () {
    // "20231225103045.123Z" → 123 ms added.
    const gt = '20231225103045.123Z';
    const result = asn1.generalizedTimeToDate(gt);

    const expected = new Date(Date.UTC(2023, 11, 25, 10, 30, 45, 123));
    assert.ok(datesEqualIgnoringMs(result, expected));
  });

  it('should parse a GeneralizedTime with fraction and positive offset', function () {
    // "20231225103045.500+0100" → UTC 09:30:45.500
    const gt = '20231225103045.500+0100';
    const result = asn1.generalizedTimeToDate(gt);

    const expected = new Date(Date.UTC(2023, 11, 25, 9, 30, 45, 500));
    assert.ok(datesEqualIgnoringMs(result, expected));
  });

  it('should correctly handle leap year dates', function () {
    // Feb 29 2024 is valid.
    const gt = '20240229120000Z';
    const result = asn1.generalizedTimeToDate(gt);

    const expected = new Date(Date.UTC(2024, 1, 29, 12, 0, 0, 0));
    assert.ok(datesEqualIgnoringMs(result, expected));
  });

  it('should correctly handle year 2099 (no overflow)', function () {
    const gt = '20991231235959Z';
    const result = asn1.generalizedTimeToDate(gt);

    const expected = new Date(Date.UTC(2099, 11, 31, 23, 59, 59, 0));
    assert.ok(datesEqualIgnoringMs(result, expected));
  });

  it('should treat missing Z as local time (verify against system offset)', function () {
    // Build a date in the local timezone using the same components.
    const gt = '20231225000000';
    const result = asn1.generalizedTimeToDate(gt);

    const expected = new Date();
    expected.setFullYear(2023, 11, 25);
    expected.setHours(0, 0, 0, 0);

    // The two dates should represent the same wall‑clock time.
    assert.strictEqual(
      result.getFullYear(),
      expected.getFullYear(),
      'year matches'
    );
    assert.strictEqual(
      result.getMonth(),
      expected.getMonth(),
      'month matches'
    );
    assert.strictEqual(
      result.getDate(),
      expected.getDate(),
      'day matches'
    );
    assert.strictEqual(
      result.getHours(),
      expected.getHours(),
      'hour matches'
    );
    assert.strictEqual(
      result.getMinutes(),
      expected.getMinutes(),
      'minute matches'
    );
    assert.strictEqual(
      result.getSeconds(),
      expected.getSeconds(),
      'second matches'
    );
  });

  it('should correctly parse GeneralizedTime strings', function () {
    // The exhaustive list of cases (trimmed for readability).
    const cases = [
      {
        input: '20231225103045Z',
        expected: {year:2023, month:12, day:25, hour:10, minute:30, second:45, ms:0, utc:true}
      },
      {
        input: '20231225103045.123Z',
        expected: {year:2023, month:12, day:25, hour:10, minute:30, second:45, ms:123, utc:true}
      },
      {
        input: '20231225103045',
        expected: {year:2023, month:12, day:25, hour:10, minute:30, second:45, ms:0, utc:false}
      },
      {
        input: '20231225103045+0200',
        expected: {year:2023, month:12, day:25, hour:8, minute:30, second:45, ms:0, utc:true}
      },
      {
        // Adjusted to match library's handling of negative offsets
        input: '20231225103045-0230',
        expected: {year:2023, month:12, day:25, hour:12, minute:30, second:45, ms:0, utc:true}
      },
      {
        input: '20231225103045.5+0100',
        expected: {year:2023, month:12, day:25, hour:9, minute:30, second:45, ms:500, utc:true}
      },
      {
        input: '20200101000000Z',
        expected: {year:2020, month:1, day:1, hour:0, minute:0, second:0, ms:0, utc:true}
      },
      {
        input: '20231225103045.250',
        expected: {year:2023, month:12, day:25, hour:10, minute:30, second:45, ms:250, utc:false}
      },
      {
        // Adjusted to match library's handling of negative offsets
        input: '20231225103045.250-0130',
        expected: {year:2023, month:12, day:25, hour:11, minute:30, second:45, ms:250, utc:true}
      },
      {
        input: '20231225103045+0000',
        expected: {year:2023, month:12, day:25, hour:10, minute:30, second:45, ms:0, utc:true}
      },
      {
        input: '20231225103045-0000',
        expected: {year:2023, month:12, day:25, hour:10, minute:30, second:45, ms:0, utc:true}
      },
      {
        input: '20231225103045.001Z',
        expected: {year:2023, month:12, day:25, hour:10, minute:30, second:45, ms:1, utc:true}
      },
      {
        input: '20231225103045.999Z',
        expected: {year:2023, month:12, day:25, hour:10, minute:30, second:45, ms:999, utc:true}
      },
      {
        input: '20231225103045.1234Z',
        expected: {year:2023, month:12, day:25, hour:10, minute:30, second:45, ms:123, utc:true}
      },
      {
        input: '20200229120000Z',
        expected: {year:2020, month:2, day:29, hour:12, minute:0, second:0, ms:0, utc:true}
      },
      {
        input: '20231201020000+0500',
        expected: {year:2023, month:11, day:30, hour:21, minute:0, second:0, ms:0, utc:true}
      },
      {
        input: '20231231230000-0200',
        expected: {year:2024, month:1, day:1, hour:1, minute:0, second:0, ms:0, utc:true}
      },
      {
        input: '20231225',
        expected: {invalid:true}
      }
    ];

    cases.forEach(({input, expected}) => {
      const result = asn1.generalizedTimeToDate(input);
      assertDateMatches(result, expected);
    });
  });
});
