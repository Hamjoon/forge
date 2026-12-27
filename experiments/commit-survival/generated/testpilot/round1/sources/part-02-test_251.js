let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('\n').filter(l => 
            l && !l.startsWith('-----')
        );
        linesDefault.forEach(line => {
            assert.ok(line.length <= 64, `Line exceeds default maxline: ${line.length}`);
        });

        // 2. Custom maxline (10 characters) – easier to verify line length
        const maxline = 10;
        const pemCustom = node_forge.pki.privateKeyToPem(privateKey, maxline);
        const linesCustom = pemCustom.spl})