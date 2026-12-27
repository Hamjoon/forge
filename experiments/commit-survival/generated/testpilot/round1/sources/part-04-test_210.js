let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('\n').filter(l => l.length > 0);
        // Remove the BEGIN and END lines
        const bodyLinesDefault = linesDefault.slice(1, -1);
        bodyLinesDefault.forEach(line => {
            assert.ok(line.length <= 64, `Line length ${line.length} exceeds default max of 64`);
        });

        // 2️⃣ PEM output with a custom maxline (e.g., 10)
        const maxLine = 10;
        const pemCustom = node_forge.pki.publicKeyToPem(publicKey, maxLine);
        const linesCustom = pemCustom.spl})