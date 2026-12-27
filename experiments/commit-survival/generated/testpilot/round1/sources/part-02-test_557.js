let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.pkcs7.messageFromAsn1', function (done) {
    const forge = node_forge;

    // Generate a small RSA key pair for testing
    const keys = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Create a self‑signed certificate (required for a signer)
    const cert = forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    cert.setSubject([{ name: 'commonName', value: 'test' }]);
    cert.setIssuer([{ name: 'commonName', value: 'test' }]);
    cert.sign(keys.privateKey, forge.md.sha256.create());

    // Build a signed PKCS#7 message
    const p7 = forge.pkcs7.createSignedData();
    const message = 'Hello, world!';
    // Attach the content (so it is encapsulated, not detached)
    p7.content = forge.util.createBuffer(message, 'utf8');
    p7.addSigner({
      key: keys.privateKey,
      certificate: cert,
      digestAlgorithm: forge.pki.oids.sha256,
    });
    p7.sign();

    // Convert to ASN.1, then to DER and back – this mimics a real
    // transport round‑trip and guarantees the structure is what
    // `messageFromAsn1` expects.
    const asn1 = p7.toAsn1();
    const der = forge.asn1.toDer(asn1).getBytes();
    const parsed = forge.pkcs7.messageFromAsn1(forge.asn1.fromDer(der));

    // Basic sanity checks – ensure the parsed object is well‑formed
    assert.ok(parsed.contentInfo, 'Parsed message should contain a ContentInfo');
    assert.strictEqual(
      parsed.contentInfo.type,
      p7.contentInfo.type,
      'ContentInfo type should match'
    );
    // The content is encapsulated, so both messages should have identical bytes
    assert.strictEqual(
      parsed.content.getBytes(),
      p7.content.getBytes(),
      'Message content should be identical'
    );
    // The signer list should be preserved
    assert.strictEqual(
      parsed.signers.length,
      p7.signers.length,
      'Number of signers should be the same'
    );

    done();
  });
});