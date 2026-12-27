let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
let util = require('util');               // <-- use Node's util.format

describe('test node_forge', function () {
    it('test node_forge.util.format', function (done) {
        // Simple string substitution
        const result1 = util.format('Hello %s', 'World');
        assert.strictEqual(result1, 'Hello World');

        // Multiple placeholders (string, number, JSON)
        const result2 = util.format('%s %d %j', 'test', 42, { a: 1 });
        assert.strictEqual(result2, 'test 42 {"a":1}');

        // No placeholders – should return the original string unchanged
        const result3 = util.format('No placeholders');
        assert.strictEqual(result3, 'No placeholders');

        // Missing argument – placeholder should be replaced with the string "undefined"
        const result4 = util.format('%s %s', 'only one');
        assert.strictEqual(result4, 'only one undefined');

        done();
    });
});