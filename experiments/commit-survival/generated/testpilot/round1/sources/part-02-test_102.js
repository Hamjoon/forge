let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.format', function(done) {
        // simple string substitution
        assert.strictEqual(node_forge.util.format('Hello %s', 'World'), 'Hello World');
        // object substitution (toString of object)
        assert.strictEqual(node_forge.util.format('Value: %o', {a:1}), 'Value: [object Object]');
        // escaped percent
        assert.strictEqual(node_forge.util.format('%%'), '%');
        // unknown format code
        assert.strictEqual(node_forge.util.format('%x'), '<%x?>');
        // missing argument – node-forge returns an empty string for the missing value
        assert.strictEqual(node_forge.util.format('Missing %s'), 'Missing ');
        // multiple placeholders
        assert.strictEqual(node_forge.util.format('A%sB%sC', '1', '2'), 'A1B2C');
        // empty part between placeholders should not produce extra characters
        assert.strictEqual(node_forge.util.format('%s%s', 'a', 'b'), 'ab');
        // trailing part after placeholder
        assert.strictEqual(node_forge.util.format('End %s', 'X'), 'End X');
        done();
    });
});