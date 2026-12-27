let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.dAddOffset', function(done) {
        // Test a few (n, w) pairs – the result should be n * 2^w
        const testCases = [
            { n: 1,    w: 0,  expected: '1' },
            { n: 5,    w: 3,  expected: (5 * Math.pow(2, 3)).toString() },   // 5 * 8 = 40
            { n: 12345,w: 10, expected: (12345 * Math.pow(2,10)).toString() } // 12345 * 1024
        ];

        testCases.forEach(({n, w, expected}) => {
            // Use a fresh zero instance each iteration (the static ZERO is shared)
            const zero = new node_forge.jsbn.BigInteger(0);
            zero.dAddOffset(n, w);                     // mutate zero in‑place
            const expectedBI = new node_forge.jsbn.BigInteger(expected);
            assert.strictEqual(zero.toString(), expectedBI.toString(),
                `dAddOffset(${n}, ${w}) produced ${zero.toString()}, expected ${expectedBI.toString()}`);
        });

        done();
    });
});