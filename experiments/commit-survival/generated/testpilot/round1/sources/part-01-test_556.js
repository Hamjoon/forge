let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('\n').filter(l => l && !l.startsWith('-----'));
        const bodyB64 = bodyLines.join('');
        const decoded = node_forge.util.decode64(bodyB64);
        assert.ok(decoded && decoded.length > 0, 'Decoded PEM body should not be empty');

        // 2. Test maxline option – lines should not exceed the given length
        const maxLine = 10;
        const pemMax = node_forge.pkcs7.messageToPem(p7, maxLine);
        const pemMaxLines = pemMax.spl})