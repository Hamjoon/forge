let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('\n');
        const bodyLinesDefault = linesDefault.slice(1, -2); // drop header, footer, and trailing empty line
        bodyLinesDefault.forEach(line => {
            assert.ok(line.length <= 64, `Line length ${line.length} exceeds default 64`);
        });

        // ----- Custom maxline (10) -----
        const max = 10;
        const pemCustom = node_forge.pki.publicKeyToRSAPublicKeyPem(keypair.publicKey, max);
        const linesCustom = pemCustom.spl})