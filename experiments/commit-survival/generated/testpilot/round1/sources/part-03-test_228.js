let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('\n').filter(l => l.length > 0);
            // Remove the first and last lines (header/footer)
            const bodyLines = lines.slice(1, -1);
            bodyLines.forEach((line, idx) => {
                assert.ok(line.length <= maxline, `Line ${idx} exceeds maxline (${maxline})`);
            });

            done();
        });
    });
});