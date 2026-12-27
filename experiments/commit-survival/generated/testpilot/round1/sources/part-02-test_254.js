let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('\n').filter(l => l.length > 0);
        // Remove header and footer for length checks
        const bodyLines = lines.slice(1, -1);
        // Every body line should be <= maxLine characters
        bodyLines.forEach((line, idx) => {
            assert.ok(line.length <= maxLine,
                `Line ${idx + 1} exceeds maxline (${line.length} > ${maxLine})`);
        });

        // Ensure the custom PEM still has correct header/footer
        assert.strictEqual(lines[0], '-----BEGIN RSA PRIVATE KEY-----');
        assert.strictEqual(lines[lines.length - 1], '-----END RSA PRIVATE KEY-----');

        done();
    });
});