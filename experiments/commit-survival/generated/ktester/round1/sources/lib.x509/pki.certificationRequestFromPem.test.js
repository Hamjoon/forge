const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

describe('pki.certificationRequestFromPem', function () {
  let keyPair;
  let csrPem;
  let csrObj;

  // Helper to create a simple CSR PEM for testing
  function createTestCsr() {
    // generate a small RSA key pair (synchronous, 512 bits for speed)
    const kp = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    // create an empty CSR
    const csr = node_forge.pki.createCertificationRequest();
    // set subject attributes
    csr.setSubject([
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' }
    ]);
    // assign public key and sign
    csr.publicKey = kp.publicKey;
    csr.sign(kp.privateKey);
    // convert to PEM
    const pem = node_forge.pki.certificationRequestToPem(csr);
    return { pem, csr, kp };
  }

  before(function () {
    // generate once for the whole suite
    const result = createTestCsr();
    csrPem = result.pem;
    csrObj = result.csr;
    keyPair = result.kp;
  });

  // expose some aliases used by later tests
  const validCsrPem = () => csrPem;
  const rsaKeyPair = () => keyPair;
  const createRsaCsr = () => createTestCsr();

  it('should parse a valid CSR PEM and return an equivalent object', function () {
    const parsed = node_forge.pki.certificationRequestFromPem(csrPem, true);
    assert.strictEqual(parsed.version, 0);
    const originalAttrs = csrObj.subject.attributes;
    const parsedAttrs = parsed.subject.attributes;
    assert.strictEqual(parsedAttrs.length, originalAttrs.length);
    for (let i = 0; i < originalAttrs.length; ++i) {
      assert.strictEqual(parsedAttrs[i].type, originalAttrs[i].type);
      assert.strictEqual(parsedAttrs[i].value, originalAttrs[i].value);
    }
    assert.strictEqual(parsed.publicKey.n.toString(16), keyPair.publicKey.n.toString(16));
    assert.strictEqual(parsed.publicKey.e.toString(16), keyPair.publicKey.e.toString(16));
    assert.ok(parsed.signature);
    assert.notStrictEqual(parsed.signature, '');
  });

  it('should compute the hash when computeHash flag is true', function () {
    const parsed = node_forge.pki.certificationRequestFromPem(csrPem, true);
    assert.ok(parsed.md);
    assert.strictEqual(typeof parsed.md.digest, 'function');
  });

  it('should not compute the hash when computeHash flag is false or omitted', function () {
    const parsed = node_forge.pki.certificationRequestFromPem(csrPem);
    assert.strictEqual(parsed.md, null);
  });

  it('should throw an error for PEM data that is not a CSR', function () {
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keyPair.publicKey;
    cert.privateKey = keyPair.privateKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notAfter.getFullYear() + 1);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer(cert.subject);
    cert.sign(keyPair.privateKey);
    const certPem = node_forge.pki.certificateToPem(cert);

    assert.throws(() => {
      node_forge.pki.certificationRequestFromPem(certPem);
    }, err => /PEM header type is not "CERTIFICATE REQUEST"/.test(err.message));
  });

  it('should throw an error when the PEM is encrypted (simulated)', function () {
    // prepend encryption‑related headers **inside** the CSR PEM block
    const bodyLines = csrPem
      .split('\n')
      .filter(l => l && !l.startsWith('-----BEGIN') && !l.startsWith('-----END'));
    const encryptedPem = [
      '-----BEGIN CERTIFICATE REQUEST-----',
      'Proc-Type: 4,ENCRYPTED',
      'DEK-Info: DES-EDE3-CBC,0123456789ABCDEF',
      '',
      ...bodyLines,
      '-----END CERTIFICATE REQUEST-----'
    ].join('\n');

    assert.throws(() => {
      node_forge.pki.certificationRequestFromPem(encryptedPem);
    }, err => /PEM is encrypted|Invalid PEM formatted message/.test(err.message));
  });

  it('should throw for PEM data that is not a CSR (wrong header)', function () {
    const cert = forge.pki.createCertificate();
    cert.publicKey = rsaKeyPair().publicKey;
    cert.privateKey = rsaKeyPair().privateKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notAfter.getFullYear() + 1);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer(cert.subject);
    cert.sign(rsaKeyPair().privateKey);
    const certPem = forge.pki.certificateToPem(cert);

    assert.throws(() => {
      forge.pki.certificationRequestFromPem(certPem);
    }, err => /PEM header type is not "CERTIFICATE REQUEST"/.test(err.message));
  });

  it('should reject an encrypted PEM (simulated)', function () {
    const encryptedPem = [
      '-----BEGIN CERTIFICATE REQUEST-----',
      'Proc-Type: 4,ENCRYPTED',
      'DEK-Info: DES-EDE3-CBC,0123456789ABCDEF',
      '',
      'MIIB... (truncated)',
      '-----END CERTIFICATE REQUEST-----'
    ].join('\n');

    assert.throws(() => {
      forge.pki.certificationRequestFromPem(encryptedPem);
    }, err => /PEM is encrypted|Invalid PEM formatted message/.test(err.message));
  });

  it('should accept a PEM with Proc‑Type not equal to ENCRYPTED', function () {
    const pemWithHeader = [
      'Proc-Type: 4,NO',
      csrPem
    ].join('\n');

    const parsed = forge.pki.certificationRequestFromPem(pemWithHeader, true);
    assert.strictEqual(parsed.version, 0);
    assert.ok(parsed.signature);
  });

  it('should use the first PEM block when multiple blocks are present', function () {
    const secondCsr = createRsaCsr().pem;
    const multiPem = [csrPem, secondCsr].join('\n');
    const parsed = forge.pki.certificationRequestFromPem(multiPem);
    const cn = parsed.subject.getField('CN').value;
    assert.strictEqual(cn, 'example.org');
  });

  it('should throw when the PEM body is empty', function () {
    const emptyBodyPem = [
      '-----BEGIN CERTIFICATE REQUEST-----',
      '',
      '-----END CERTIFICATE REQUEST-----'
    ].join('\n');

    assert.throws(() => {
      forge.pki.certificationRequestFromPem(emptyBodyPem);
    }, err => /Too few bytes/.test(err.message));
  });

  it('should throw a validation error for malformed DER', function () {
    const malformedPem = [
      '-----BEGIN CERTIFICATE REQUEST-----',
      'YWJjZGVmZ2hpamtsbW5vcA==', // "abcdefghijklmnopqrstuvwxyz"
      '-----END CERTIFICATE REQUEST-----'
    ].join('\n');

    assert.throws(() => {
      forge.pki.certificationRequestFromPem(malformedPem);
    }, err => /Too few bytes/.test(err.message));
  });

  it('should succeed with strict = false even if DER is truncated', function () {
    const body = csrPem
      .replace(/-----BEGIN CERTIFICATE REQUEST-----/, '')
      .replace(/-----END CERTIFICATE REQUEST-----/, '')
      .replace(/\s+/g, '')
      .slice(0, -8); // truncate

    const truncatedPem = [
      '-----BEGIN CERTIFICATE REQUEST-----',
      body,
      '-----END CERTIFICATE REQUEST-----'
    ].join('\n');

    const parsed = forge.pki.certificationRequestFromPem(truncatedPem, false, false);
    assert.ok(parsed);
    assert.strictEqual(parsed.version, 0);
  });

  it('should throw when strict = true and DER is truncated', function () {
    const body = csrPem
      .replace(/-----BEGIN CERTIFICATE REQUEST-----/, '')
      .replace(/-----END CERTIFICATE REQUEST-----/, '')
      .replace(/\s+/g, '')
      .slice(0, -8); // truncate

    const truncatedPem = [
      '-----BEGIN CERTIFICATE REQUEST-----',
      body,
      '-----END CERTIFICATE REQUEST-----'
    ].join('\n');

    assert.throws(() => {
      forge.pki.certificationRequestFromPem(truncatedPem, false, true);
    }, err => /Too few bytes|invalid/i.test(err.message));
  });

  it('should use defaults when computeHash and strict are undefined', function () {
    const parsed = forge.pki.certificationRequestFromPem(csrPem, undefined, undefined);
    assert.strictEqual(parsed.md, null);
    assert.ok(parsed);
  });

  it('should throw when the input cannot be parsed as PEM (no block)', function () {
    const notPem = 'this is definitely not a PEM block';
    assert.throws(() => {
      forge.pki.certificationRequestFromPem(notPem);
    }, err => err instanceof Error);
  });

  it('should throw when the decoded PEM object lacks a `type` property', function () {
    const weirdPem = [
      '-----BEGIN -----',
      csrPem
        .replace(/-----BEGIN CERTIFICATE REQUEST-----/, '')
        .replace(/-----END CERTIFICATE REQUEST-----/, '')
        .trim(),
      '-----END -----'
    ].join('\n');

    assert.throws(() => {
      forge.pki.certificationRequestFromPem(weirdPem);
    }, err => /PEM header type is not "CERTIFICATE REQUEST"|Invalid PEM formatted message/.test(err.message));
  });

  it('should throw when the PEM block has no body (msg.body undefined)', function () {
    const headerOnlyPem = [
      '-----BEGIN CERTIFICATE REQUEST-----',
      'Proc-Type: 4,NO',
      'DEK-Info: DES-EDE3-CBC,0123456789AB',
      // No blank line / base64 data
      '-----END CERTIFICATE REQUEST-----'
    ].join('\n');

    assert.throws(() => {
      forge.pki.certificationRequestFromPem(headerOnlyPem);
    }, err => /Too few bytes|Invalid PEM formatted message/.test(err.message));
  });

  it('should throw when PEM input is null', function () {
    assert.throws(() => {
      forge.pki.certificationRequestFromPem(null);
    }, err => err instanceof Error);
  });

  it('should reject a CSR whose public‑key algorithm OID is not RSA', function () {
    const ecOid = '1.2.840.10045.2.1'; // id‑ecPublicKey
    const subject = forge.pki.distinguishedNameToAsn1({
      attributes: [{ type: forge.pki.oids.commonName, value: 'example.org' }]
    });
    const dummyKeyInfo = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        // algorithm identifier (EC OID)
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
          forge.asn1.create(
            forge.asn1.Class.UNIVERSAL,
            forge.asn1.Type.OID,
            false,
            forge.asn1.oidToDer(ecOid).getBytes()
          ),
          forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.NULL, false, '')
        ]),
        // subjectPublicKey = BIT STRING (empty)
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.BITSTRING, false,
          String.fromCharCode(0x00))
      ]
    );

    const cri = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
      forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.INTEGER, false,
        forge.asn1.integerToDer(0).getBytes()),
      subject,
      dummyKeyInfo,
      forge.asn1.create(forge.asn1.Class.CONTEXT_SPECIFIC, 0, true, [])
    ]);

    const sigOid = forge.pki.oids.sha256WithRSAEncryption;
    const signature = forge.util.createBuffer('deadbeef', 'hex').bytes();

    const csrAsn1 = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
      cri,
      forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.OID, false,
          forge.asn1.oidToDer(sigOid).getBytes()),
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.NULL, false, '')
      ]),
      forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.BITSTRING, false,
        String.fromCharCode(0x00) + signature)
    ]);

    const der = forge.asn1.toDer(csrAsn1).getBytes();
    const pem = forge.pem.encode({ type: 'CERTIFICATE REQUEST', body: der });

    assert.throws(() => {
      forge.pki.certificationRequestFromPem(pem);
    }, err => /Cannot read public key/.test(err.message));
  });
});
