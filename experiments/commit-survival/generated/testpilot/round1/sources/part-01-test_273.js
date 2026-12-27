let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.asn1.dateToGeneralizedTime', function(done) {
        // 1. When a string is passed, it should be returned unchanged.
        const inputString = '20221231235959Z';
        const resultString = node_forge.asn1.dateToGeneralizedTime(inputString);
        assert.strictEqual(resultString, inputString, 'String input should be returned unchanged');

        // 2. When a Date object is passed, it should be formatted as YYYYMMDDHHMMSSZ
        // Use a date with single‑digit month, day, hour, minute, and second to test zero‑padding.
        const testDate = new Date(Date.UTC(2023, 0, 5, 9, 7, 3)); // 2023-01-05 09:07:03 UTC
        const expected = '20230105090703Z';
        const resultDate = node_forge.asn1.dateToGeneralizedTime(testDate);
        assert.strictEqual(resultDate, expected, 'Date should be converted to GeneralizedTime with proper zero‑padding');

        // 3. Verify that a date with double‑digit components does not get extra padding.
        const doubleDigitDate = new Date(Date.UTC(1999, 11, 31, 23, 59, 59)); // 1999-12-31 23:59:59 UTC
        const expectedDouble = '19991231235959Z';
        const resultDouble = node_forge.asn1.dateToGeneralizedTime(doubleDigitDate);
        assert.strictEqual(resultDouble, expectedDouble, 'Date with double‑digit components should be formatted correctly');

        done();
    });
});