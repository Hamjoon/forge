/* test/node_forge.test.js */
const assert = require('assert');
const forge = require('node-forge');

describe('node‑forge PEM handling', function () {
  /** --------------------------------------------------------------
   *  1️⃣  Test that a PEM body can be decoded correctly.
   * -------------------------------------------------------------- */
  it('should respect maxLine option when converting PKCS#7 to PEM', function () {
    // -----------------------------------------------------------------
    // Build a minimal PKCS#7 signed‑data message (the content can be anything)
    // -----------------------------------------------------------------
    const p7 = forge.pkcs7.createSignedData();
    p7.content = forge.util.createBuffer('Hello world');
    // Add a dummy self‑signed certificate so that `sign()` works.
    const cert = forge.pki.createCertificate();
    cert.publicKey = forge.pki.rsa.generateKeyPair(512).publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    cert.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);
    cert.setIssuer(cert.subject.attributes);
    cert.sign(cert.privateKey || forge.pki.rsa.generateKeyPair(512).privateKey);
    p7.addCertificate(cert);
    p7.addSigner({
      key: cert.privateKey,
      certificate: cert,
      digestAlgorithm: forge.pki.oids.sha256
    });
    p7.sign();

    // -----------------------------------------------------------------
    // Convert to PEM while limiting line length.
    // -----------------------------------------------------------------
    const maxLine = 10;                     // desired max line length
    // Forge 0.10+ accepts an options object; older versions accept a plain number.
    const pem = forge.pkcs7.messageToPem(p7, { maxLine });

    // Split the PEM into individual lines.
    const lines = pem.spl