let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.getBytes', function(done) {
        // ensure the async callback is actually asynchronous
        let syncFlag = false;

        // request 32 random bytes asynchronously
        node_forge.random.getBytes(32, function(bytes) {
            // The callback should be called after the current call stack
            assert.strictEqual(syncFlag, true, 'callback was not asynchronous');

            // Verify the result is a string of the correct length
            assert.strictEqual(typeof bytes, 'string', 'bytes should be a string');
            assert.strictEqual(bytes.length, 32, 'bytes length should match requested count');

            // Verify that the bytes are not all identical (basic randomness check)
            // Convert to an array of character codes
            const charCodes = Array.from(bytes).map(ch => ch.charCodeAt(0));
            const uniqueCodes = new Set(charCodes);
            assert.ok(uniqueCodes.size > 1, 'bytes appear to be non‑random (all identical)');

            done();
        });

        // set the flag after the async call has been queued
        syncFlag = true;
    });
});