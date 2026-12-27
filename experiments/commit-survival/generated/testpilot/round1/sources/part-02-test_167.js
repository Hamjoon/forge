let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.modes.gcm.prototype.ghash', function(done) {
        // Grab the ghash function from the prototype
        const ghash = node_forge.cipher.modes.gcm.prototype.ghash;

        // Prepare dummy inputs
        const h = new Uint32Array(4); // not used by the implementation
        const y = new Uint32Array([0x11111111, 0x22222222, 0x33333333, 0x44444444]);
        const x = new Uint32Array([0x01010101, 0x02020202, 0x03030303, 0x04040404]);

        // Expected result after y ^= x
        const expectedY = new Uint32Array([0x10101010, 0x20202020, 0x30303030, 0x40404040]);

        // Stub for tableMultiply that records the argument it receives
        let receivedY = null;
        const dummyThis = {
            tableMultiply: function(argY) {
                // Capture a copy of the argument for later inspection
                receivedY = new Uint32Array(argY);
                // Return a sentinel value so we can verify the return path
                return 'stubbed-result';
            }
        };

        // Call ghash with the stubbed `this`
        const result = ghash.call(dummyThis, h, y, x);

        // Verify that y was XOR‑ed with x before being passed to tableMultiply
        assert.deepStrictEqual(receivedY, expectedY, 'y should be XOR‑ed with x');

        // Verify that the return value is whatever tableMultiply returned
        assert.strictEqual(result, 'stubbed-result', 'ghash should return the result of tableMultiply');

        done();
    });
});