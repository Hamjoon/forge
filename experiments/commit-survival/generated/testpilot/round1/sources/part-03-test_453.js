let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.random.getBytes', function (done) {
        // Synchronous usage: should return a string of the requested length
        const syncCount = 32;
        const syncBytes = node_forge.random.getBytes(syncCount);
        assert.strictEqual(typeof syncBytes, 'string', 'Sync result should be a string');
        assert.strictEqual(syncBytes.length, syncCount, `Sync result should be ${syncCount} bytes long`);

        // Asynchronous usage: callback should receive a string (or Buffer) of the requested length
        const asyncCount = 24;
        node_forge.random.getBytes(asyncCount, function (asyncBytes) {
            // node-forge may return a Buffer in newer versions – convert it to a binary string if needed
            const asyncStr = typeof asyncBytes === 'string'
                ? asyncBytes
                : asyncBytes.toString('binary');

            assert.strictEqual(typeof asyncStr, 'string', 'Async result should be a string');
            assert.strictEqual(asyncStr.length, asyncCount, `Async result should be ${asyncCount} bytes long`);
            done();
        });
    });
});