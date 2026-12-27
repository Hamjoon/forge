let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.verifyCertificateChain', function(done) {
        // Helper to create a certificate
        function createCertificate({subjectAttrs, issuerCert, issuerKey, extensions}) {
            const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
            const cert = node_forge.pki.createCertificate();
            cert.publicKey = keys.publicKey;
            cert.serialNumber = (Math.floor(Math.random() * 100000)).toString();
            const now = new Date();
            cert.validity.notBefore = now;
            cert.validity.notAfter = new Date(now.getTime() + 365*24*60*60*1000); // +1 year
            cert.setSubject(subjectAttrs);
            // If issuerCert is supplied use its subject, otherwise self‑sign
            cert.setIssuer(issuerCert ? issuerCert.subject.attributes : subjectAttrs);
            cert.setExtensions(extensions);
            // Sign with issuer's private key (or own key for self‑signed)
            cert.sign(issuerKey || keys.privateKey, node_forge.md.sha256.create());
            return {cert, keys};
        }

        // 1️⃣ Root CA (self‑signed)
        const rootAttrs = [{name: 'commonName', value: 'Root CA'}];
        const rootExt = [{
            name: 'basicConstraints',
            cA: true
        }, {
            name: 'keyUsage',
            keyCertSign: true,
            digitalSignature: true,
            cRLSign: true
        }];
        const {cert: rootCert, keys: rootKeys} = createCertificate({
            subjectAttrs: rootAttrs,
            extensions: rootExt
        });

        // 2️⃣ Intermediate CA signed by Root
        const interAttrs = [{name: 'commonName', value: 'Intermediate CA'}];
        const interExt = [{
            name: 'basicConstraints',
            cA: true,
            pathLenConstraint: 0
        }, {
            name: 'keyUsage',
            keyCertSign: true,
            digitalSignature: true,
            cRLSign: true
        }];
        const {cert: interCert, keys: interKeys} = createCertificate({
            subjectAttrs: interAttrs,
            issuerCert: rootCert,
            issuerKey: rootKeys.privateKey,
            extensions: interExt
        });

        // 3️⃣ End‑entity certificate signed by Intermediate
        const leafAttrs = [{name: 'commonName', value: 'www.example.com'}];
        const leafExt = [{
            name: 'basicConstraints',
            cA: false
        }, {
            name: 'keyUsage',
            digitalSignature: true,
            keyEncipherment: true
        }, {
            name: 'extKeyUsage',
            serverAuth: true,
            clientAuth: true
        }];
        const {cert: leafCert} = createCertificate({
            subjectAttrs: leafAttrs,
            issuerCert: interCert,
            issuerKey: interKeys.privateKey,
            extensions: leafExt
        });

        // Build a CA store containing only the root certificate
        const caStore = node_forge.pki.createCaStore([rootCert]);

        // The chain to verify: leaf first, then intermediate
        const chain = [leafCert, interCert];

        // ---- Positive test: valid chain should verify without error ----
        let verificationPassed = false;
        try {
            const result = node_forge.pki.verifyCertificateChain(caStore, chain);
            verificationPassed = result === true; // verifyCertificateChain returns true on success
        } catch (e) {
            verificationPassed = false;
        }
        assert.strictEqual(verificationPassed, true, 'Valid certificate chain should verify');

        // ---- Negative test: tamper with leaf signature and expect failure ----
        // Clone leaf and corrupt its signature
        const badLeaf = node_forge.pki.certificateFromPem(node_forge.pki.certificateToPem(leafCert));
        // Overwrite the signature with random bytes
        badLeaf.signature = node_forge.util.createBuffer('deadbeef', 'hex');
        const badChain = [badLeaf, interCert];
        let verificationFailed = false;
        try {
            node_forge.pki.verifyCertificateChain(caStore, badChain);
        } catch (e) {
            verificationFailed = true;
        }
        assert.strictEqual(verificationFailed, true, 'Corrupted leaf certificate should fail verification');

        done();
    });
});