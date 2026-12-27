let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.asn1.dateToUtcTime', function(done) {
        // Helper to create a Date in UTC without local offset interference
        function utcDate(year, month, day, hour, minute, second) {
            // month is 1‑based for readability; Date.UTC expects 0‑based month
            return new Date(Date.UTC(year, month - 1, day, hour, minute, second));
        }

        // 1999‑12‑31 23:59:59 UTC -> "991231235959Z"
        const date1999 = utcDate(1999, 12, 31, 23, 59, 59);
        const utc1999 = node_forge.asn1.dateToUtcTime(date1999);
        assert.strictEqual(utc1999, '991231235959Z', 'UTCTime for 1999 should be formatted correctly');

        // 2000‑01‑01 00:00:00 UTC -> "000101000000Z"
        const date2000 = utcDate(2000, 1, 1, 0, 0, 0);
        const utc2000 = node_forge.asn1.dateToUtcTime(date2000);
        assert.strictEqual(utc2000, '000101000000Z', 'UTCTime for 2000 should be formatted correctly');

        // 2025‑07‑04 12:34:56 UTC -> "250704123456Z"
        const date2025 = utcDate(2025, 7, 4, 12, 34, 56);
        const utc2025 = node_forge.asn1.dateToUtcTime(date2025);
        assert.strictEqual(utc2025, '250704123456Z', 'UTCTime for 2025 should be formatted correctly');

        done();
    });
});