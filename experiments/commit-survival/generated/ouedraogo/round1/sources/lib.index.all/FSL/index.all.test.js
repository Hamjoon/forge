const assert = require('assert');
const node_forge = require('node-forge');

describe('node-forge (index.all) comprehensive sanity tests', function () {
    // -----------------------------------------------------------------
    // Core namespace existence
    // -----------------------------------------------------------------
    it('should expose the core forge object with expected namespaces', function () {
        const expectedNamespaces = [
            'util',
            'md',
            'sha1',
            'sha256',
            'sha512',
            'random',
            'pki',
            'tls',
            'http',
            'xhr',
            'socket',
            'tlssocket',
            'asn1',
            'pkcs7',
            'pkcs12',
            'cipher',
            'jsbn',
            'pkcs5',
            'pkcs8',
            'pem',
            'ed25519',
            'ed448',
            'edDSA',
            'hmac',
        ];

        expectedNamespaces.forEach(ns => {
            assert.ok(node_forge[ns] !== undefined, `Namespace ${ns} should be defined`);
        });
    });

    // -----------------------------------------------------------------
    // util helpers
    // -----------------------------------------------------------------
    describe('forge.util helpers', function () {
        it('byteStringToByteArray and byteArrayToByteString should be inverses', function () {
            const original = 'Hello, 🌍!'; // contains multibyte UTF‑8 characters
            const bytes = node_forge.util.encodeUtf8(original);
            const arr = node_forge.util.createBuffer(bytes).bytes();
            const byteArray = node_forge.util.byteStringToByteArray(arr);
            const backToString = node_forge.util.byteArrayToByteString(byteArray);
            const decoded = node_forge.util.decodeUtf8(backToString);
            assert.strictEqual(decoded, original);
        });

        it('hexToBytes and bytesToHex should be inverses', function () {
            const hex = 'deadbeefcafebabe';
            const bytes = node_forge.util.hexToBytes(hex);
            const back = node_forge.util.bytesToHex(bytes);
            assert.strictEqual(back, hex);
        });
    });

    // -----------------------------------------------------------------
    // Message digests
    // -----------------------------------------------------------------
    describe('forge.md (hashing)', function () {
        const testVector = {
            input: 'The quick brown fox jumps over the lazy dog',
            sha1: '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12',
            sha256: 'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7625e0c8e3b5a5d6e0',
            sha512: '07e547d9586f6a73f73fbac0435ed76951218fb7d0c8d788a309d785436bbb642e93a252a954f23912547d1e8a3b5ed6e1bfd7097821233fa0538f3db854fee6'
        };

        it('should compute correct SHA‑1 digest', function () {
            const md = node_forge.md.sha1.create();
            md.update(testVector.input, 'utf8');
            const digest = md.digest().toHex();
            assert.strictEqual(digest, testVector.sha1);
        });

        it('should compute correct SHA‑256 digest', function () {
            const md = node_forge.md.sha256.create();
            md.update(testVector.input, 'utf8');
            const digest = md.digest().toHex();
            assert.strictEqual(digest, testVector.sha256);
        });

        it('should compute correct SHA‑512 digest', function () {
            const md = node_forge.md.sha512.create();
            md.update(testVector.input, 'utf8');
            const digest = md.digest().toHex();
            assert.strictEqual(digest, testVector.sha512);
        });
    });

    // -----------------------------------------------------------------
    // Random bytes
    // -----------------------------------------------------------------
    describe('forge.random', function () {
        it('should generate the requested number of random bytes', function () {
            const len = 32;
            const bytes = node_forge.random.getBytesSync(len);
            assert.strictEqual(bytes.length, len);
        });

        it('should produce different values on successive calls', function () {
            const a = node_forge.random.getBytesSync(16);
            const b = node_forge.random.getBytesSync(16);
            // Very unlikely to be identical; compare as hex strings
            assert.notStrictEqual(node_forge.util.bytesToHex(a), node_forge.util.bytesToHex(b));
        });
    });

    // -----------------------------------------------------------------
    // PKI: key pair generation, certificate creation, verification
    // -----------------------------------------------------------------
    describe('forge.pki (public‑key infrastructure)', function () {
        let keypair, cert;

        it('should generate a small RSA keypair (for test speed)', function (done) {
            // 512‑bit keys are insecure but fast; acceptable for unit tests
            node_forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function (err, kp) {
                assert.ifError(err);
                assert.ok(kp.privateKey);
                assert.ok(kp.publicKey);
                keypair = kp;
                done();
            });
        });

        it('should create a self‑signed X.509 certificate', function () {
            assert.ok(keypair, 'Keypair must be generated before cert creation');

            cert = node_forge.pki.createCertificate();
            cert.publicKey = keypair.publicKey;
            cert.serialNumber = '01';
            cert.validity.notBefore = new Date();
            cert.validity.notAfter = new Date();
            cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

            const attrs = [{
                name: 'commonName',
                value: 'example.org'
            }, {
                name: 'countryName',
                value: 'US'
            }, {
                shortName: 'ST',
                value: 'California'
            }, {
                name: 'localityName',
                value: 'San Francisco'
            }, {
                name: 'organizationName',
                value: 'Node Forge Test'
            }, {
                shortName: 'OU',
                value: 'Test Unit'
            }];

            cert.setSubject(attrs);
            cert.setIssuer(attrs);

            // self‑sign
            cert.sign(keypair.privateKey, node_forge.md.sha256.create());

            // PEM encode/decode round‑trip
            const pem = node_forge.pki.certificateToPem(cert);
            const parsed = node_forge.pki.certificateFromPem(pem);
            assert.strictEqual(parsed.serialNumber, cert.serialNumber);
        });

        it('should verify the self‑signed certificate with its public key', function () {
            assert.ok(cert, 'Certificate must be created before verification');
            const verified = cert.verify(cert);
            assert.ok(verified, 'Self‑signed certificate should verify against itself');
        });

        it('should encrypt and decrypt a small message with RSA-OAEP', function () {
            const message = 'Secret message';
            const encrypted = node_forge.util.encode64(
                keypair.publicKey.encrypt(node_forge.util.encodeUtf8(message), 'RSA-OAEP')
            );
            const decrypted = node_forge.util.decodeUtf8(
                keypair.privateKey.decrypt(node_forge.util.decode64(encrypted), 'RSA-OAEP')
            );
            assert.strictEqual(decrypted, message);
        });
    });

    // -----------------------------------------------------------------
    // TLS, socket, http, xhr modules existence (runtime check)
    // -----------------------------------------------------------------
    describe('forge networking modules', function () {
        it('should expose a TLS implementation object', function () {
            assert.ok(node_forge.tls, 'tls namespace should exist');
            // Basic sanity: create a client context (no network activity)
            const client = node_forge.tls.createConnection({
                server: false,
                caStore: [],
                sessionCache: {}
            });
            assert.ok(client, 'TLS client connection object should be created');
            client.close(); // clean up
        });

        it('should expose socket utilities', function () {
            assert.ok(node_forge.socket, 'socket namespace should exist');
            // socket.createConnection is a factory – we can instantiate without connecting
            const sock = node_forge.socket.createConnection();
            assert.ok(sock, 'Socket object should be created');
            sock.close(); // no-op cleanup
        });

        it('should expose http helpers', function () {
            assert.ok(node_forge.http, 'http namespace should exist');
            // Verify that a simple request builder exists
            assert.ok(typeof node_forge.http.createServer === 'function', 'http.createServer should be a function');
        });

        it('should expose xhr helpers (browser‑style)', function () {
            assert.ok(node_forge.xhr, 'xhr namespace should exist');
            // xhr.request is the entry point
            assert.ok(typeof node_forge.xhr.request === 'function', 'xhr.request should be a function');
        });
    });

    // -----------------------------------------------------------------
    // ASN.1 encoding/decoding sanity check
    // -----------------------------------------------------------------
    describe('forge.asn1 encoding/decoding', function () {
        it('should encode and decode a simple ASN.1 structure', function () {
            const obj = {
                type: node_forge.asn1.Type.SEQUENCE,
                constructed: true,
                value: [
                    {
                        type: node_forge.asn1.Type.INTEGER,
                        constructed: false,
                        value: [0x01, 0x00] // integer 256
                    },
                    {
                        type: node_forge.asn1.Type.OCTETSTRING,
                        constructed: false,
                        value: 'test'.split('').map(c => c.charCodeAt(0))
                    }
                ]
            };
            const der = node_forge.asn1.toDer(obj).getBytes();
            const decoded = node_forge.asn1.fromDer(der);
            assert.deepStrictEqual(decoded, obj);
        });
    });
});
