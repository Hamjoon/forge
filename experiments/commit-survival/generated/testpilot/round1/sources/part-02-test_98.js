let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.util.getItem', function () {
        // Save original internal functions so we can restore them later
        const originalCallStorage = node_forge.util._callStorageFunction;
        const originalGetItem = node_forge.util._getItem;

        // Stub for _callStorageFunction that records its inputs and returns a known value
        const stubReturn = { stub: 'value' };
        let capturedFn, capturedArgs, capturedLocation;
        node_forge.util._callStorageFunction = function (fn, args, location) {
            capturedFn = fn;
            capturedArgs = args;
            capturedLocation = location;
            return stubReturn;
        };

        // Dummy parameters for the call
        const api = { name: 'dummyApi' };
        const id = 42;
        const key = 'testKey';
        const location = 'testLocation';

        // Execute the function under test – wrap in try/catch to ensure any
        // non‑Error throw is re‑thrown as an Error (Mocha expects Error objects)
        let result;
        try {
            result = node_forge.util.getItem(api, id, key, location);
        } catch (e) {
            // If the library throws something that isn’t an Error, convert it
            throw new Error(e);
        }

        // Verify that the stub was called correctly and the result is propagated
        assert.strictEqual(result, stubReturn, 'getItem should return the value from _callStorageFunction');
        assert.strictEqual(capturedFn, originalGetItem, 'First argument to _callStorageFunction should be the internal _getItem function');
        // capturedArgs is an Arguments object; convert to array for deep comparison
        assert.deepStrictEqual(Array.from(capturedArgs), [api, id, key, location], 'Arguments should be forwarded unchanged');
        assert.strictEqual(capturedLocation, location, 'Location should be forwarded unchanged');

        // Restore the original functions
        node_forge.util._callStorageFunction = originalCallStorage;
        // (originalGetItem does not need to be restored because we never modified it)
    });
});