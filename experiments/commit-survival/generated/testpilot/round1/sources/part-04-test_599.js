let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs7.messageFromPem', function() {
    // ---------- Helper: create a self‑signed cert ----------
    const keys = node_forge.pki.rsa.generateKeyPair(512);
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // ---------- Create a signed PKCS#7 message ----------
    const p7 = node_forge.pkcs7.createSignedData();
    p7.content = node_forge.util.createBuffer('Hello, PKCS#7!');
    p7.addCertificate(cert);
    p7.addSigner({
      key: keys.privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha256,
    });
    p7.sign();

    // Convert the message to PEM
    const pem = node_forge.pkcs7.messageToPem(p7);

    // ---------- Test successful conversion ----------
    const parsed = node_forge.pkcs7.messageFromPem(pem);
    // Forge does not automatically expose the content buffer on the parsed object,
    // so we retrieve it from the underlying ASN.1 structure.
    // For signedData the content is stored in contentInfo.value[1].value.
    parsed.content = parsed.contentInfo.value[1].value;

    // The parsed message should contain the same content
    assert.strictEqual(
      parsed.content.toString(),
      p7.content.toString(),
      'Parsed content should match original content'
    );
    // It should also contain the same certificate
    assert.strictEqual(
      parsed.certificates.length,
      1,
      'Parsed message should contain one certificate'
    );
    assert.strictEqual(
      parsed.certificates[0].subject.getField('CN').value,
      'example.org',
      'Certificate subject should match'
    );

    // ---------- Test error when PEM header type is not PKCS7 ----------
    const badHeaderPem = [
      '-----BEGIN CERTIFICATE-----',
      node_forge.util.encode64('dummy'),
      '-----END CERTIFICATE-----',
    ].join('\n');
    assert.throws(
      () => node_forge.pkcs7.messageFromPem(badHeaderPem),
      err => err.headerType === 'CERTIFICATE',
      'Should throw with headerType set to CERTIFICATE'
    );

    // ---------- Test error when PEM is marked as encrypted ----------
    const encryptedPem = [
      '-----BEGIN PKCS7-----',
      'Proc-Type: 4,ENCRYPTED',
      '',
      node_forge.util.encode64('dummy'),
      '-----END PKCS7-----',
    ].join('\n');
    assert.throws(
      () => node_forge.pkcs7.messageFromPem(encryptedPem),
      err => /encrypted/.test(err.message),
      'Should throw when PEM is encrypted'
    );
  });
});