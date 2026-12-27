let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('\n');
        // Remove the first and last lines (header/footer)
        const bodyLines = lines.slice(1, -2); // -2 to drop empty line before footer and the footer itself
        bodyLines.forEach((line, idx) => {
            assert.ok(line.length <= maxLine, `Line ${idx} exceeds maxline length`);
        });
        // Ensure the custom PEM still has correct header/footer
        assert.ok(pemCustom.startsWith('-----BEGIN PRIVATE KEY-----'), 'Custom PEM should start with BEGIN header');
        assert.ok(pemCustom.endsWith('-----END PRIVATE KEY-----\n'), 'Custom PEM should end with END footer');
        done();
    });
});