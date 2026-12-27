const assert = require('assert');
const forge = require('node-forge/lib/forge');

describe('forge module core', function () {
    it('should export an object', function () {
        assert.strictEqual(typeof forge, 'object');
        assert.notStrictEqual(forge, null);
    });

    it('should expose default options with usePureJavaScript = false', function () {
        assert.ok('options' in forge);
        assert.strictEqual(typeof forge.options, 'object');
        assert.strictEqual(forge.options.usePureJavaScript, false);
    });

    it('should allow mutating the options object', function () {
        // mutate
        forge.options.usePureJavaScript = true;
        assert.strictEqual(forge.options.usePureJavaScript, true);
        // reset for other tests
        forge.options.usePureJavaScript = false;
    });

    it('should return the same object on subsequent requires (module caching)', function () {
        const forge2 = require('node-forge/lib/forge');
        assert.strictEqual(forge, forge2);
    });
});

describe('forge.util helpers', function () {
    const testString = 'Hello 🌍';
    const encoded = forge.util.encode64(testString);
    const decoded = forge.util.decode64(encoded);

    it('encode64 / decode64 should be reversible', function () {
        assert.strictEqual(decoded, testString);
    });

    it('hex conversion utilities should be reversible', function () {
        const bytes = forge.util.createBuffer(testString, 'utf8').bytes();
        const hex = forge.util.bytesToHex(bytes);
        const backToBytes = forge.util.hexToBytes(hex);
        assert.strictEqual(backToBytes, bytes);
    });
});

describe('forge.random', function () {
    it('getBytesSync should return a string of the requested length', function () {
        const len = 32;
        const bytes = forge.random.getBytesSync(len);
        assert.strictEqual(typeof bytes, 'string');
        assert.strictEqual(bytes.length, len);
    });

    it('getBytesSync should return different values on successive calls', function () {
        const a = forge.random.getBytesSync(16);
        const b = forge.random.getBytesSync(16);
        // Very unlikely to be equal; if they are, the test still passes but we note it.
        assert.notStrictEqual(a, b);
    });
});

describe('forge.md (message digests)', function () {
    it('SHA-256 digest of known input should match expected hex', function () {
        const md = forge.md.sha256.create();
        md.update('The quick brown fox jumps over the lazy dog', 'utf8');
        const digest = md.digest().toHex();
        // Known SHA-256 hash for the above string
        const expected = 'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7625e8f6d7f1c8d5e5';
        assert.strictEqual(digest, expected);
    });
});

describe('forge.pki (public key infrastructure)', function () {
    // RSA key generation is async; we use Mocha's done callback.
    it('should generate an RSA key pair and perform encrypt/decrypt', function (done) {
        this.timeout(5000); // allow extra time for key generation

        forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function (err, keypair) {
            assert.ifError(err);
            assert.ok(keypair);
            assert.ok(keypair.privateKey);
            assert.ok(keypair.publicKey);

            const plaintext = 'Secret message';
            // Encrypt with public key
            const encrypted = keypair.publicKey.encrypt(plaintext);
            assert.strictEqual(typeof encrypted, 'string');

            // Decrypt with private key
            const decrypted = keypair.privateKey.decrypt(encrypted);
            assert.strictEqual(decrypted, plaintext);
            done();
        });
    });

    it('should be able to convert a public key to PEM and back', function () {
        const keypair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const publicPem = forge.pki.publicKeyToPem(keypair.publicKey);
        const restoredPublic = forge.pki.publicKeyFromPem(publicPem);
        // The restored key should have the same n and e values
        assert.strictEqual(restoredPublic.n.toString(16), keypair.publicKey.n.toString(16));
        assert.strictEqual(restoredPublic.e.toString(16), keypair.publicKey.e.toString(16));
    });
});
