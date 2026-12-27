let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.asn1.utcTimeToDate', function(done) {
        // Various UTC time strings and their expected Date values.
        const testCases = [
            // Full format with seconds, year 2023 (23 -> 2023)
            { utc: '230101120000Z', expected: new Date(Date.UTC(2023, 0, 1, 12, 0, 0)) },
            // Full format with seconds, year 1999 (99 -> 1999)
            { utc: '990731235959Z', expected: new Date(Date.UTC(1999, 6, 31, 23, 59, 59)) },
            // Full format, year 1950 (50 -> 1950)
            { utc: '500101000000Z', expected: new Date(Date.UTC(1950, 0, 1, 0, 0, 0)) },
            // Full format, year 2000 (00 -> 2000)
            { utc: '000101000000Z', expected: new Date(Date.UTC(2000, 0, 1, 0, 0, 0)) },
            // Short format without seconds, year 2021 (21 -> 2021)
            { utc: '2101011200Z', expected: new Date(Date.UTC(2021, 0, 1, 12, 0, 0)) }
        ];

        testCases.forEach(({ utc, expected }) => {
            const result = node_forge.asn1.utcTimeToDate(utc);
            // Compare the underlying timestamp values.
            assert.strictEqual(
                result.getTime(),
                expected.getTime(),
                `utcTimeToDate failed for "${utc}"`
            );
        });

        done();
    });
});