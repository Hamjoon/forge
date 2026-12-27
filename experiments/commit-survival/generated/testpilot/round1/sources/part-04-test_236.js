let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('\n');

        // The first line is the BEGIN delimiter, the last line is the END delimiter (or empty after split)
        // All intermediate lines (the base64 data) must be <= maxLine characters
        for (let i = 1; i < lines.length - 2; ++i) {
            // ignore possible empty line at the very end after split
            if (lines[i].length === 0) continue;
            assert.ok(lines[i].length <= maxLine, `Line ${i} exceeds maxline (${lines[i].length} > ${maxLine})`);
        }

        done();
    });
});