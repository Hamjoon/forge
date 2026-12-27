let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.asn1.dateToUtcTime', function(done) {
    const dateToUtcTime = node_forge.asn1.dateToUtcTime;

    // When a string is passed, it should be returned unchanged.
    const utcString = '210101120000Z';
    assert.strictEqual(dateToUtcTime(utcString), utcString);

    // Test various Date objects for correct formatting.
    const testCases = [
      { date: new Date(Date.UTC(2021, 0, 2, 3, 4, 5)), expected: '210102030405Z' },
      { date: new Date(Date.UTC(1999, 11, 31, 23, 59, 59)), expected: '991231235959Z' },
      { date: new Date(Date.UTC(2000, 11, 31, 23, 59, 59)), expected: '001231235959Z' },
      { date: new Date(Date.UTC(2023, 9, 5, 7, 8, 9)), expected: '231005070809Z' } // month 10 (October)
    ];

    testCases.forEach(({date, expected}) => {
      assert.strictEqual(dateToUtcTime(date), expected);
    });

    done();
  });
});