let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('\n')
            .filter(line => line && !line.startsWith('-----'));
        const base64Regex = /^[A-Za-z0-9+\/=]+$/;
        bodyLines.forEach(line => {
            assert(base64Regex.test(line), 'PEM body lines must be base64');
        });

        // 3. Test maxline option – each body line length must not exceed the supplied maxline
        const maxLine = 10;
        const pemMax = node_forge.pki.publicKeyToPem(publicKey, maxLine);
        const maxLines = pemMax.spl})