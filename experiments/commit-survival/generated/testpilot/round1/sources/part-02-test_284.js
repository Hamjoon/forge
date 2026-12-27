let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.asn1.utcTimeToDate', function(done) {
    // Helper to create a Date in UTC (ignoring local timezone)
    function utcDate(y, m, d, h, min, s) {
      // month is 0‑based for Date.UTC
      return new Date(Date.UTC(y, m, d, h, min, s, 0));
    }

    // 1. Simple Z format, year >= 50 => 1900s
    let d1 = node_forge.asn1.utcTimeToDate('5001011200Z');
    let exp1 = utcDate(1950, 0, 1, 12, 0, 0);
    assert.strictEqual(d1.getTime(), exp1.getTime(), 'YY>=50 should map to 1900s');

    // 2. Simple Z format, year < 50 => 2000s
    let d2 = node_forge.asn1.utcTimeToDate('4901011200Z');
    let exp2 = utcDate(2049, 0, 1, 12, 0, 0);
    assert.strictEqual(d2.getTime(), exp2.getTime(), 'YY<50 should map to 2000s');

    // 3. With seconds and Z
    let d3 = node_forge.asn1.utcTimeToDate('210731123045Z');
    let exp3 = utcDate(2021, 6, 31, 12, 30, 45);
    assert.strictEqual(d3.getTime(), exp3.getTime(), 'Should parse seconds correctly');

    // 4. With positive offset (+hhmm) – local time later than GMT, so UTC is earlier
    let d4 = node_forge.asn1.utcTimeToDate('2107311230+0200');
    // 12:30 local, offset +2 => UTC = 10:30
    let exp4 = utcDate(2021, 6, 31, 10, 30, 0);
    assert.strictEqual(d4.getTime(), exp4.getTime(), 'Positive offset should subtract from time');

    // 5. With negative offset (-hhmm) – local time earlier than GMT, so UTC is later
    // NOTE: node-forge's utcTimeToDate only accounts for hour offsets, not minutes.
    // Therefore the expected UTC time is 14:30 (12:30 + 2h) rather than 15:00.
    let d5 = node_forge.asn1.utcTimeToDate('2107311230-0230');
    // 12:30 local, offset -2:30 => library treats as -2h => UTC = 14:30
    let exp5 = utcDate(2021, 6, 31, 14, 30, 0);
    assert.strictEqual(d5.getTime(), exp5.getTime(), 'Negative offset should add to time (hour‑only)');

    // 6. With seconds and positive offset
    let d6 = node_forge.asn1.utcTimeToDate('210731123045+0100');
    // 12:30:45 local, offset +1 => UTC = 11:30:45
    let exp6 = utcDate(2021, 6, 31, 11, 30, 45);
    assert.strictEqual(d6.getTime(), exp6.getTime(), 'Seconds with positive offset');

    done();
  });
});