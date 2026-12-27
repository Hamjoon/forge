let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ecb.prototype.unpad', function(done) {
        // Grab the unpad function from the prototype
        const unpad = node_forge.cipher.modes.ecb.prototype.unpad;

        // Helper to create a mock output object
        function createMockOutput(initialArray) {
            const data = initialArray.slice(); // copy
            return {
                length() { return data.length; },
                at(idx) { return data[idx]; },
                truncate(count) {
                    // remove `count` bytes from the end
                    data.splice(data.length - count, count);
                },
                // expose internal data for verification
                _data: data
            };
        }

        // 1. overflow > 0 should cause immediate failure
        (function() {
            const mock = createMockOutput([1,2,3,4]);
            const options = { overflow: 1 };
            const ctx = { blockSize: 8 };
            const result = unpad.call(ctx, mock, options);
            assert.strictEqual(result, false, 'Expected false when overflow > 0');
            // ensure data unchanged
            assert.deepStrictEqual(mock._data, [1,2,3,4], 'Data should not be modified on overflow error');
        })();

        // 2. padding count larger than allowed (blockSize << 2) should fail
        (function() {
            const blockSize = 8;
            const tooLargeCount = (blockSize << 2) + 1; // 33 for blockSize 8
            const mock = createMockOutput([0,0,0,0,0,0,0,0,0,tooLargeCount]);
            const options = { overflow: 0 };
            const ctx = { blockSize };
            const result = unpad.call(ctx, mock, options);
            assert.strictEqual(result, false, 'Expected false when padding count exceeds limit');
            // data should stay the same
            assert.deepStrictEqual(mock._data, [0,0,0,0,0,0,0,0,0,tooLargeCount],
                'Data should not be modified when padding count is invalid');
        })();

        // 3. valid padding should be removed and function should return true
        (function() {
            const blockSize = 8;
            const padCount = 5; // valid because 5 <= 32
            // create data ending with padCount bytes of padding (value = padCount)
            const original = [10,20,30,40,50,60,70,80,90, padCount];
            const mock = createMockOutput(original);
            const options = { overflow: 0 };
            const ctx = { blockSize };
            const result = unpad.call(ctx, mock, options);
            assert.strictEqual(result, true, 'Expected true for valid padding');
            // after truncation, length should be original length - padCount
            assert.strictEqual(mock.length(), original.length - padCount,
                'Length after unpad should be reduced by padding count');
            // verify the remaining data matches the original without the padding byte(s)
            assert.deepStrictEqual(mock._data, original.slice(0, original.length - padCount),
                'Remaining data should match original data without padding');
        })();

        done();
    });
});