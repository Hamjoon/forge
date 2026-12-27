// test_node_forge.js
const mocha = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  // give the test a bit more time – key generation can be a little slow
  this.timeout(5000);

  it('test node-forge.pkcs7.messageToPem', function (done) {
    // 1️⃣  Create a simple self‑signed certificate and key pair
    const keys = forge.pki.rsa.generateKeyPair(512);
    const cert = forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'test' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey);

    // 2️⃣  Build a PKCS#7 signed‑data object
    const p7 = forge.pkcs7.createSignedData();
    p7.content = forge.util.createBuffer('Hello World', 'utf8');
    p7.addCertificate(cert);
    p7.addSigner({
      key: keys.privateKey,
      certificate: cert,
    });
    p7.sign();

    // 3️⃣  Convert the PKCS#7 message to PEM
    const pem = forge.pkcs7.messageToPem(p7);

    // ----- Header / Footer checks -------------------------------------------------
    assert.ok(
      pem.startsWith('-----BEGIN PKCS7-----'),
      'PEM should start with correct header'
    );
    assert.ok(
      pem.trim().endsWith('-----END PKCS7-----'),
      'PEM should end with correct footer'
    );

    // ----- Body checks ------------------------------------------------------------
    // Strip header/footer and any whitespace/newlines
    const body = pem
      .replace('-----BEGIN PKCS7-----', '')
      .replace('-----END PKCS7-----', '')
      .replace(/\r?\n/g, '')
      .trim();

    // Decode the base64 body – it must produce a non‑empty Buffer
    const decoded = Buffer.from(body, 'base64');
    assert.ok(decoded.length > 0, 'Decoded PEM body should be non‑empty');

    // ----- Additional sanity check ------------------------------------------------
    // Re‑parse the PEM back to a PKCS#7 message and verify the content matches
    const parsed = forge.pkcs7.messageFromPem(pem);
    const contentStr = parsed.content.toString('utf8');
    assert.strictEqual(contentStr, 'Hello World', 'Content should round‑trip correctly');

    // All assertions passed – finish the test
    done();
  });
});