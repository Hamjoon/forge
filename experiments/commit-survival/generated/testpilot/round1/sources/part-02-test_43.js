let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the exported forge object

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.accommodate', function(done) {
        // Create a fresh DataBuffer using the public API
        const buf = forge.util.createBuffer();

        // Initially the internal data string should be empty
        // (forge's ByteStringBuffer stores the raw data in the `data` property)
        assert.strictEqual(buf.data.length, 0, 'initial buffer should be empty');

        // 1. Simple accommodate without growSize
        buf.accommodate(10);
        // The internal buffer should now be at least 10 bytes long
        assert.strictEqual(buf.data.length, 10, 'buffer should grow to 10 bytes');
        // All newly allocated bytes should be zero (null character)
        for (let i = 0; i < 10; ++i) {
            assert.strictEqual(buf.data.charCodeAt(i), 0, `byte ${i} should be zero`);
        }

        // 2. Accommodate with a smaller amount should not shrink the buffer
        buf.accommodate(5);
        assert.strictEqual(buf.data.length, 10, 'buffer should remain at 10 bytes when accommodating a smaller amount');

        // 3. Accommodate with growSize – first call
        const buf2 = forge.util.createBuffer();
        buf2.accommodate(5, 10); // amount=5, growSize=10 -> should allocate 10 bytes
        assert.strictEqual(buf2.data.length, 10, 'buffer should grow to growSize (10) when amount < growSize');

        // 4. Accommodate with growSize – subsequent call that requires more space
        buf2.accommodate(15, 5); // current capacity 10, amount=15, growSize=5 -> should allocate 15 bytes
        assert.strictEqual(buf2.data.length, 15, 'buffer should grow to the required amount (15) when amount > capacity+growSize');

        // Verify that the newly added bytes are also zeroed
        for (let i = 10; i < 15; ++i) {
            assert.strictEqual(buf2.data.charCodeAt(i), 0, `byte ${i} should be zero after second grow`);
        }

        done();
    });
});