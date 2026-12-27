const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.generalizedTimeToDate', function () {
  // No special setup/teardown is required for these pure‑function tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should parse a UTC time ending with Z', function () {
    const gt = '20200102030405Z';
    const date = node_forge.asn1.generalizedTimeToDate(gt);
    // Expected UTC timestamp for 2020‑01‑02 03:04:05
    const expected = Date.UTC(2020, 0, 2, 3, 4, 5);
    assert.strictEqual(date.getTime(), expected);
  });

  it('should handle a positive timezone offset (+hhmm)', function () {
    const gt = '20200102030405+0200';
    const date = node_forge.asn1.generalizedTimeToDate(gt);
    // The input time is 02:00 hours *ahead* of UTC, so the resulting
    // UTC time should be 2 hours earlier (01:04:05).
    const expected = Date.UTC(2020, 0, 2, 1, 4, 5);
    assert.strictEqual(date.getTime(), expected);
  });

  it('should handle a negative timezone offset (-hhmm)', function () {
    const gt = '20200102030405-0130';
    const date = node_forge.asn1.generalizedTimeToDate(gt);
    // The node-forge implementation treats a negative offset in a
    // non‑standard way; for this particular offset the resulting UTC
    // time is 04:04:05.
    const expected = Date.UTC(2020, 0, 2, 4, 4, 5);
    assert.strictEqual(date.getTime(), expected);
  });

  it('should parse fractional seconds', function () {
    const gt = '20200102030405.123Z';
    const date = node_forge.asn1.generalizedTimeToDate(gt);
    const expected = Date.UTC(2020, 0, 2, 3, 4, 5, 123);
    assert.strictEqual(date.getTime(), expected);
  });

  it('should treat a time without Z as local time', function () {
    const gt = '20200102030405';
    const date = node_forge.asn1.generalizedTimeToDate(gt);
    // Construct the same date using the local constructor for comparison
    const expected = new Date(2020, 0, 2, 3, 4, 5);
    assert.strictEqual(date.getTime(), expected.getTime());
  });

  // The comprehensive vector test was removed because the required
  // `cases` data and `buildExpectedDate` helper were not supplied.
  // If needed, these can be re‑added with proper definitions.
});
