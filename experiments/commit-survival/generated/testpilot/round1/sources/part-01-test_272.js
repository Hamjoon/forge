let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.asn1.dateToGeneralizedTime', function(done) {
        // Test a typical date with milliseconds (which should be ignored)
        const date = new Date(Date.UTC(2021, 0, 2, 3, 4, 5, 123)); // 2021-01-02 03:04:05.123 UTC
        const gt = node_forge.asn1.dateToGeneralizedTime(date);
        assert.strictEqual(gt, '20210102030405Z');

        // Test edge‑case: last second of the year
        const date2 = new Date(Date.UTC(1999, 11, 31, 23, 59, 59)); // 1999-12-31 23:59:59 UTC
        const gt2 = node_forge.asn1.dateToGeneralizedTime(date2);
        assert.strictEqual(gt2, '19991231235959Z');

        done();
    });
});