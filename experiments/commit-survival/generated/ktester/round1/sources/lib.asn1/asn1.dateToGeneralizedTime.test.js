const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;

// Test cases for the comprehensive specification test
const cases = [
  {
    description: 'String input should be returned unchanged',
    input: '20231231235959Z',
    expected: '20231231235959Z'
  },
  {
    description: 'Date object conversion (UTC values)',
    input: new Date(Date.UTC(2021, 3, 5, 7, 8, 9, 0)), // 2021‑04‑05 07:08:09 UTC
    expected: '20210405070809Z'
  },
  {
    description: 'Date object conversion with zero‑padding',
    input: new Date(Date.UTC(1999, 0, 2, 3, 4, 5, 0)), // 1999‑01‑02 03:04:05 UTC
    expected: '19990102030405Z'
  },
  {
    description: 'Future date (year 2050)',
    input: new Date(Date.UTC(2050, 11, 31, 23, 59, 59, 0)), // 2050‑12‑31 23:59:59 UTC
    expected: '20501231235959Z'
  },
  {
    description: 'Invalid input: number',
    input: 12345,
    expected: 'TypeError'
  },
  {
    description: 'Invalid input: null',
    input: null,
    expected: 'TypeError'
  },
  {
    description: 'Invalid input: undefined',
    input: undefined,
    expected: 'TypeError'
  },
  {
    description: 'Invalid input: plain object',
    input: {},
    expected: 'TypeError'
  }
];

describe('asn1.dateToGeneralizedTime', function () {
  // No special setup/teardown needed for this pure function,
  // but the hooks are kept for completeness and future extensions.
  before(function () {
    // runs once before all tests
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after all tests
  });

  it('should return the same string when a string is passed', function () {
    const input = '20231231235959Z';
    const result = node_forge.asn1.dateToGeneralizedTime(input);
    assert.strictEqual(result, input);
  });

  it('should convert a Date object to a GeneralizedTime string with UTC values', function () {
    // 2021‑04‑05 07:08:09 UTC
    const date = new Date(Date.UTC(2021, 3, 5, 7, 8, 9, 0));
    const expected = '20210405070809Z';
    const result = node_forge.asn1.dateToGeneralizedTime(date);
    assert.strictEqual(result, expected);
  });

  it('should zero‑pad month, day, hour, minute and second fields', function () {
    // 1999‑01‑02 03:04:05 UTC
    const date = new Date(Date.UTC(1999, 0, 2, 3, 4, 5, 0));
    const expected = '19990102030405Z';
    const result = node_forge.asn1.dateToGeneralizedTime(date);
    assert.strictEqual(result, expected);
  });

  it('should handle dates far in the future (e.g., year 2050)', function () {
    // 2050‑12‑31 23:59:59 UTC
    const date = new Date(Date.UTC(2050, 11, 31, 23, 59, 59, 0));
    const expected = '20501231235959Z';
    const result = node_forge.asn1.dateToGeneralizedTime(date);
    assert.strictEqual(result, expected);
  });

  it('should ignore the local timezone and always use UTC', function () {
    // Create a date in a non‑UTC timezone (e.g., GMT+5)
    const local = new Date(2022, 5, 15, 12, 30, 45); // interpreted as local time
    // Convert to UTC components manually for comparison
    const utcYear = local.getUTCFullYear();
    const utcMonth = String(local.getUTCMonth() + 1).padStart(2, '0');
    const utcDay = String(local.getUTCDate()).padStart(2, '0');
    const utcHour = String(local.getUTCHours()).padStart(2, '0');
    const utcMin = String(local.getUTCMinutes()).padStart(2, '0');
    const utcSec = String(local.getUTCSeconds()).padStart(2, '0');
    const expected = `${utcYear}${utcMonth}${utcDay}${utcHour}${utcMin}${utcSec}Z`;

    const result = node_forge.asn1.dateToGeneralizedTime(local);
    assert.strictEqual(result, expected);
  });

  it('should behave according to the specification for all provided cases', function () {
    cases.forEach(({ description, input, expected }) => {
      if (expected === 'TypeError') {
        // The function should throw a TypeError for invalid inputs.
        assert.throws(
          () => asn1.dateToGeneralizedTime(input),
          TypeError,
          description
        );
      } else {
        // Valid inputs should return the expected GeneralizedTime string.
        const result = asn1.dateToGeneralizedTime(input);
        assert.strictEqual(
          result,
          expected,
          `${description}\nExpected: ${expected}\nGot: ${result}`
        );
      }
    });
  });
});
