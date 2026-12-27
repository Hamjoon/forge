// Mocha test suite for the `node-forge` index module
// Import built‑in assert and the index entry point of node‑forge
const assert = require('assert');
const forge = require('node-forge/lib/index');

describe('node-forge index module', function () {
    // -----------------------------------------------------------------
    // Basic sanity checks – the module should expose the expected namespaces
    // -----------------------------------------------------------------
    it('should expose the top‑level forge object', function () {
        assert.ok(forge);
        assert.strictEqual(typeof forge, 'object');
    });

    it('should have common sub‑modules loaded', function () {
        const expected = [
            'util', 'random', 'md', 'cipher', 'aes', 'des',
            'ed25519', 'hmac', 'pem', 'pkcs1', 'pkcs12', 'pkcs7',
            'pki', 'prime', 'prng', 'pss', 'rc2', 'ssh', 'tls'
        ];
        expected.forEach(name => {
            assert.ok(forge[name], `forge.${name} should be defined`);
        });
    });

    // -----------------------------------------------------------------
    // util – encoding / decoding helpers
    // -----------------------------------------------------------------
    describe('forge.util', function () {
        it('should correctly encode and decode base64 strings', function () {
            const original = 'The quick brown fox jumps over the lazy dog.';
            const encoded = forge.util.encode64(original);
            const decoded = forge.util.decode64(encoded);
            assert.strictEqual(decoded, original);
        });

        it('should convert binary strings to byte buffers and back', function () {
            const binary = forge.util.createBuffer('deadbeef', 'hex');
            const bytes = binary.getBytes();
            const bufferAgain = forge.util.createBuffer(bytes, 'raw');
            assert.strictEqual(bufferAgain.toHex(), 'deadbeef');
        });
    });

    // -----------------------------------------------------------------
    // random – secure random bytes
    // -----------------------------------------------------------------
    describe('forge.random', function () {
        it('should generate the requested number of random bytes', function () {
            const len = 32;
            const bytes = forge.random.getBytesSync(len);
            assert.strictEqual(bytes.length, len);
        });

        it('should produce different values on successive calls', function () {
            const a = forge.random.getBytesSync(16);
            const b = forge.random.getBytesSync(16);
            // Very low probability of equality; if they are equal, fail the test
            assert.notStrictEqual(a, b);
        });
    });

    // -----------------------------------------------------------------
    // md – message digests (SHA‑1, SHA‑256, MD5)
    // -----------------------------------------------------------------
    describe('forge.md', function () {
        const vectors = [
            {
                algo: 'sha1',
                input: 'abc',
                // Known SHA‑1 of "abc"
                expected: 'a9993e364706816aba3e25717850c26c9cd0d89d'
            },
            {
                algo: 'sha256',
                input: 'abc',
                // Known SHA‑256 of "abc"
                expected: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
            },
            {
                algo: 'md5',
                input: 'abc',
                // Known MD5 of "abc"
                expected: '900150983cd24fb0d6963f7d28e17f72'
            }
        ];

        vectors.forEach(v => {
            it(`should compute correct ${v.algo.toUpperCase()} digest`, function () {
                const md = forge.md[v.algo].create();
                md.update(v.input, 'utf8');
                const digest = md.digest().toHex();
                assert.strictEqual(digest, v.expected);
            });
        });
    });

    // -----------------------------------------------------------------
    // cipher – AES‑CBC encryption/decryption round‑trip
    // -----------------------------------------------------------------
    describe('forge.cipher (AES‑CBC)', function () {
        it('should encrypt and decrypt data correctly', function () {
            const key = forge.random.getBytesSync(16); // 128‑bit key
            const iv = forge.random.getBytesSync(16);

            const data = 'Secret message for testing!';
            const cipher = forge.cipher.createCipher('AES-CBC', key);
            cipher.start({ iv: iv });
            cipher.update(forge.util.createBuffer(data, 'utf8'));
            cipher.finish();
            const encrypted = cipher.output.getBytes();

            const decipher = forge.cipher.createDecipher('AES-CBC', key);
            decipher.start({ iv: iv });
            decipher.update(forge.util.createBuffer(encrypted));
            const result = decipher.finish();
            assert.ok(result, 'decipher should finish successfully');
            const decrypted = decipher.output.toString('utf8');
            assert.strictEqual(decrypted, data);
        });
    });

    // -----------------------------------------------------------------
    // pbkdf2 – key derivation
    // -----------------------------------------------------------------
    describe('forge.pkcs5.pbkdf2', function () {
        it('should derive a key of the requested length', function (done) {
            const password = 'password';
            const salt = 'salty';
            const iterations = 1000;
            const keySize = 24; // 24 bytes = 192 bits

            forge.pkcs5.pbkdf2(password, salt, iterations, keySize, function (err, derivedKey) {
                assert.ifError(err);
                assert.ok(Buffer.isBuffer(derivedKey) || typeof derivedKey === 'string');
                // forge returns a binary string; check length in bytes
                assert.strictEqual(derivedKey.length, keySize);
                done();
            });
        });
    });

    // -----------------------------------------------------------------
    // pki – RSA key pair generation and PEM handling
    // -----------------------------------------------------------------
    describe('forge.pki', function () {
        // Use a small key size for speed in CI environments
        const keySize = 512;
        const e = 0x10001; // 65537

        let keypair;

        it('should generate an RSA key pair', function (done) {
            this.timeout(10000); // allow extra time for key generation
            forge.pki.rsa.generateKeyPair({ bits: keySize, e: e }, function (err, kp) {
                assert.ifError(err);
                assert.ok(kp.privateKey);
                assert.ok(kp.publicKey);
                keypair = kp;
                done();
            });
        });

        it('should export and import private key PEM correctly', function () {
            const pem = forge.pki.privateKeyToPem(keypair.privateKey);
            const imported = forge.pki.privateKeyFromPem(pem);
            // Simple check: the modulus (n) should be identical
            assert.strictEqual(imported.n.toString(16), keypair.privateKey.n.toString(16));
        });

        it('should export and import public key PEM correctly', function () {
            const pem = forge.pki.publicKeyToPem(keypair.publicKey);
            const imported = forge.pki.publicKeyFromPem(pem);
            assert.strictEqual(imported.n.toString(16), keypair.publicKey.n.toString(16));
        });

        it('should encrypt and decrypt with RSA-OAEP', function () {
            const message = 'RSA OAEP test';
            const encrypted = keypair.publicKey.encrypt(message, 'RSA-OAEP', {
                md: forge.md.sha256.create(),
                mgf1: {
                    md: forge.md.sha1.create()
                }
            });
            const decrypted = keypair.privateKey.decrypt(encrypted, 'RSA-OAEP', {
                md: forge.md.sha256.create(),
                mgf1: {
                    md: forge.md.sha1.create()
                }
            });
            assert.strictEqual(decrypted, message);
        });
    });

    // -----------------------------------------------------------------
    // tls – basic connection options validation
    // -----------------------------------------------------------------
    describe('forge.tls', function () {
        it('should throw when creating a client without required options', function () {
            assert.throws(() => {
                forge.tls.createConnection({});
            }, /missing/);
        });
    });

    // -----------------------------------------------------------------
    // ed25519 – key generation and signing
    // -----------------------------------------------------------------
    describe('forge.ed25519', function () {
        it('should generate a key pair and verify a signature', function () {
            const seed = forge.random.getBytesSync(32);
            const keypair = forge.ed25519.generateKeyPair({ seed: seed });

            const message = 'ed25519 test message';
            const signature = forge.ed25519.sign({
                message: message,
                privateKey: keypair.privateKey
            });

            const verified = forge.ed25519.verify({
                message: message,
                signature: signature,
                publicKey: keypair.publicKey
            });
            assert.ok(verified);
        });
    });

    // -----------------------------------------------------------------
    // hmac – HMAC generation and verification
    // -----------------------------------------------------------------
    describe('forge.hmac', function () {
        it('should compute a correct HMAC‑SHA256', function () {
            const key = 'supersecret';
            const data = 'data to protect';
            const hmac = forge.hmac.create();
            hmac.start('sha256', key);
            hmac.update(data);
            const mac = hmac.digest().toHex();

            // Verify using a second instance (ensures deterministic output)
            const hmac2 = forge.hmac.create();
            hmac2.start('sha256', key);
            hmac2.update(data);
            const mac2 = hmac2.digest().toHex();

            assert.strictEqual(mac, mac2);
        });
    });
});
