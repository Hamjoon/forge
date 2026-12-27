let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.plugin.formatKey', function(done) {
        // Helper to treat the result uniformly as a Uint8Array‑like object
        const toUint8Array = (val) => {
            // node‑forge may return a Buffer, a Uint8Array, or (unlikely) a string.
            if (val instanceof Uint8Array) {
                return val;
            }
            if (Buffer.isBuffer(val)) {
                // Buffer is already Uint8Array‑compatible (shares the same indexing)
                return new Uint8Array(val);
            }
            // Fallback – treat as UTF‑8 string
            return new Uint8Array(Buffer.from(String(val), 'utf8'));
        };

        // --- String input ----------------------------------------------------
        const str = 'hello';
        const formattedFromString = node_forge.random.plugin.formatKey(str);
        const arrFromString = toUint8Array(formattedFromString);
        assert.ok(
            formattedFromString instanceof Uint8Array || Buffer.isBuffer(formattedFromString),
            'Result should be a Uint8Array or Buffer'
        );
        const expectedFromString = Buffer.from(str, 'utf8');
        assert.strictEqual(arrFromString.length, expectedFromString.length,
            'Length should match UTF‑8 byte length');
        for (let i = 0; i < expectedFromString.length; ++i) {
            assert.strictEqual(arrFromString[i], expectedFromString[i],
                `Byte ${i} should match`);
        }

        // --- Buffer input ----------------------------------------------------
        const buf = Buffer.from('world', 'utf8');
        const formattedFromBuffer = node_forge.random.plugin.formatKey(buf);
        const arrFromBuffer = toUint8Array(formattedFromBuffer);
        assert.ok(
            formattedFromBuffer instanceof Uint8Array || Buffer.isBuffer(formattedFromBuffer),
            'Result should be a Uint8Array or Buffer'
        );
        assert.strictEqual(arrFromBuffer.length, buf.length,
            'Length should match Buffer length');
        for (let i = 0; i < buf.length; ++i) {
            assert.strictEqual(arrFromBuffer[i], buf[i],
                `Byte ${i} should match`);
        }

        // --- Uint8Array input ------------------------------------------------
        const arr = new Uint8Array([1, 2, 3, 4]);
        const formattedFromArray = node_forge.random.plugin.formatKey(arr);
        const arrFromArray = toUint8Array(formattedFromArray);
        assert.ok(
            formattedFromArray instanceof Uint8Array || Buffer.isBuffer(formattedFromArray),
            'Result should be a Uint8Array or Buffer'
        );
        assert.strictEqual(arrFromArray.length, arr.length,
            'Length should match original Uint8Array length');
        for (let i = 0; i < arr.length; ++i) {
            assert.strictEqual(arrFromArray[i], arr[i],
                `Byte ${i} should match`);
        }

        // --- Invalid input should throw ---------------------------------------
        assert.throws(() => {
            node_forge.random.plugin.formatKey(12345);
        }, /type/, 'Non‑string/Buffer/Uint8Array input should throw a type error');

        done();
    });
});