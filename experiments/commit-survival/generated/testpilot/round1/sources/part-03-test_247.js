let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.asn1.generalizedTimeToDate', function(done) {
        // UTC time (ends with Z)
        const utcString = '20231231235959Z';
        const utcDate = node_forge.asn1.generalizedTimeToDate(utcString);
        const expectedUtc = new Date(Date.UTC(2023, 11, 31, 23, 59, 59)); // month is 0‑based
        assert.strictEqual(utcDate.getTime(), expectedUtc.getTime());

        // Positive offset (+0200) – should subtract 2 hours to get UTC
        const posOffsetString = '20231231235959+0200';
        const posOffsetDate = node_forge.asn1.generalizedTimeToDate(posOffsetString);
        const expectedPos = new Date(Date.UTC(2023, 11, 31, 21, 59, 59));
        assert.strictEqual(posOffsetDate.getTime(), expectedPos.getTime());

        // Negative offset (-0530) – node-forge currently ignores the minute part of the offset.
        // Therefore the resulting UTC time is 5 hours (not 5 h 30 m) later.
        const negOffsetString = '20231231235959-0530';
        const negOffsetDate = node_forge.asn1.generalizedTimeToDate(negOffsetString);
        const expectedNeg = new Date(Date.UTC(2024, 0, 1, 4, 59, 59)); // 5 h offset, minutes ignored
        assert.strictEqual(negOffsetDate.getTime(), expectedNeg.getTime());

        done();
    });
});