let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('\n');

        // Every line should be at most `maxline` characters long
        lines.forEach(line => {
            assert.ok(line.length <= maxline, `Line length ${line.length} exceeds maxline ${maxline}`);
        });

        // Decoding should ignore line breaks and return the original string
        const decodedLong = node_forge.util.binary.base58.decode(encodedWithLines);
        assert.strictEqual(decodedLong, longStr, 'Decoded string does not match original with maxline');

        done();
    });
});