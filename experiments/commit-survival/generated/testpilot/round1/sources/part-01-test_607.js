let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.ssh.getPublicKeyFingerprint', function(done) {
        // Create a deterministic RSA public key (only e and n are needed)
        const e = new node_forge.jsbn.BigInteger('65537'); // 0x10001
        const n = new node_forge.jsbn.BigInteger('1234567890123456789012345678901234567890');
        const key = { e, n };

        // 1. Default call – should return a MessageDigest object
        const defaultDigest = node_forge.ssh.getPublicKeyFingerprint(key);
        // The object must have a toHex() method (as all forge digests do)
        assert.strictEqual(typeof defaultDigest.toHex, 'function');

        // 2. Hex encoding without delimiter – compare with the default digest
        const hexNoDelim = node_forge.ssh.getPublicKeyFingerprint(key, { encoding: 'hex' });
        const expectedHex = defaultDigest.toHex();
        assert.strictEqual(hexNoDelim, expectedHex, 'Hex output should match default digest');

        // 3. Hex encoding with a delimiter – should insert the delimiter every two hex chars
        const delimiter = ':';
        const hexWithDelim = node_forge.ssh.getPublicKeyFingerprint(key, { encoding: 'hex', delimiter });
        const expectedDelimited = expectedHex.match(/.{2}/g).join(delimiter);
        assert.strictEqual(hexWithDelim, expectedDelimited, 'Delimited hex output is incorrect');

        // 4. Binary encoding – should return the raw MD5 bytes
        const binary = node_forge.ssh.getPublicKeyFingerprint(key, { encoding: 'binary' });
        const expectedBinary = defaultDigest.getBytes();
        assert.strictEqual(binary, expectedBinary, 'Binary output should match raw digest bytes');

        // 5. Unknown encoding – should throw an error
        assert.throws(() => {
            node_forge.ssh.getPublicKeyFingerprint(key, { encoding: 'base64' });
        }, /Unknown encoding "base64"/);

        done();
    });
});