let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('\n').filter(l => l.length > 0);
        // Verify that every line between the header and footer does not exceed 64 characters
        for (let i = 1; i < lines.length - 1; i++) {
            assert.ok(
                lines[i].length <= 64,
                `Line ${i} length ${lines[i].length} exceeds maxline of 64`
            );
        }
        done();
    });
});