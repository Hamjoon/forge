let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.plugin.formatKey', function(done) {
        // --- String input ----------------------------------------------------
        const str = 'hello';
        const formattedFromString = node_forge.random.plugin.formatKey(str);
        assert.ok(formattedFromString instanceof Uint8Array, 'Result should be a Uint8Array');
        const expectedFromString = Buffer.from(str, 'utf8');
        assert.strictEqual(formattedFromString.length, expectedFromString.length, 'Length should match UTF‑8 byte length');
        for (let i = 0; i < expectedFromString.length; ++i) {
            assert.strictEqual(formattedFromString[i], expectedFromString[i], `Byte ${i} should match`);
        }

        // --- Buffer input ----------------------------------------------------
        const buf = Buffer.from('world', 'utf8');
        const formattedFromBuffer = node_forge.random.plugin.formatKey(buf);
        assert.ok(formattedFromBuffer instanceof Uint8Array, 'Result should be a Uint8Array');
        assert.strictEqual(formattedFromBuffer.length, buf.length, 'Length should match Buffer length');
        for (let i = 0; i < buf.length; ++i) {
            assert.strictEqual(formattedFromBuffer[i], buf[i], `Byte ${i} should match`);
        }

        // --- Uint8Array input ------------------------------------------------
        const arr = new Uint8Array([1, 2, 3, 4]);
        const formattedFromArray = node_forge.random.plugin.formatKey(arr);
        assert.ok(formattedFromArray instanceof Uint8Array, 'Result should be a Uint8Array');
        assert.strictEqual(formattedFromArray.length, arr.length, 'Length should match original Uint8Array length');
        for (let i = 0; i < arr.length; ++i) {
            assert.strictEqual(formattedFromArray[i], arr[i], `Byte ${i} should match`);
        }

        // --- Invalid input should throw ---------------------------------------
        assert.throws(() => {
            node_forge.random.plugin.formatKey(12345);
        }, /type/, 'Non‑string/Buffer/Uint8Array input should throw a type error');

        done();
    });
});