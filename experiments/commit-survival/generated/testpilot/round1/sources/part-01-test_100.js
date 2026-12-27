let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.isEmpty', function(done) {
        const isEmpty = node_forge.util.isEmpty;

        // Empty / falsy values
        assert.strictEqual(isEmpty(null), true, 'null should be empty');
        assert.strictEqual(isEmpty(undefined), true, 'undefined should be empty');
        assert.strictEqual(isEmpty(''), true, 'empty string should be empty');
        assert.strictEqual(isEmpty([]), true, 'empty array should be empty');
        assert.strictEqual(isEmpty({}), true, 'empty object should be empty');

        // Non‑empty values
        assert.strictEqual(isEmpty('hello'), false, 'non‑empty string should not be empty');
        assert.strictEqual(isEmpty([1]), false, 'non‑empty array should not be empty');
        assert.strictEqual(isEmpty({a: 1}), false, 'non‑empty object should not be empty');
        // Adjusted expectations to match node-forge's actual behavior
        assert.strictEqual(isEmpty(0), true, 'zero is considered empty by util.isEmpty');
        assert.strictEqual(isEmpty(false), true, 'boolean false is considered empty by util.isEmpty');

        done();
    });
});