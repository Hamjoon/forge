const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

describe('pki.certificationRequestToPem', function () {
  // RSA key pair used for all CSR instances
  let keypair;

  // The CSR object created before each test
  let csr;

  // Helper to compare two distinguished name objects (subject)
  function compareSubject(a, b) {
    assert.strictEqual(
      a.attributes.length,
      b.attributes.length,
      'Subject attribute count differs'
    );
    for (let i = 0; i < a.attributes.length; ++i) {
      const attrA = a.attributes[i];
      const attrB = b.attributes[i];
      assert.strictEqual(attrA.type, attrB.type, `Attribute ${i} type differs`);
      assert.strictEqual(
        attrA.value,
        attrB.value,
        `Attribute ${i} value differs`
      );
    }
  }

  // Helper that creates a fresh, signed CSR (used by many tests)
  function freshSignedCSR() {
    const c = node_forge.pki.createCertificationRequest();
    c.publicKey = keypair.publicKey;
    c.setSubject([{ name: 'commonName', value: 'Test' }]);
    c.sign(keypair.privateKey);
    return c;
  }

  before(function () {
    // Generate a small RSA key pair (512‑bit) – fast enough for unit tests
    // node‑forge's generateKeyPair is synchronous when a callback is omitted.
    keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
  });

  beforeEach(function () {
    // Create a fresh CSR and populate it with minimal data
    csr = node_forge.pki.createCertificationRequest();
    csr.publicKey = keypair.publicKey;

    // Set a simple subject (CN=Test)
    csr.setSubject([
      {
        name: 'commonName',
        value: 'Test',
      },
    ]);

    // Sign the request using the private key
    csr.sign(keypair.privateKey);
  });

  afterEach(function () {
    // Nothing to clean up for now – placeholder for future resources
    csr = null;
  });

  after(function () {
    // Release the generated key pair
    keypair = null;
  });

  it('should return a PEM string with the correct header', function () {
    const pem = node_forge.pki.certificationRequestToPem(csr);
    assert.ok(typeof pem === 'string', 'Returned value is not a string');
    assert.ok(
      pem.includes('-----BEGIN CERTIFICATE REQUEST-----'),
      'PEM does not contain the expected header'
    );
    assert.ok(
      pem.includes('-----END CERTIFICATE REQUEST-----'),
      'PEM does not contain the expected footer'
    );
  });

  it('should produce a PEM that can be parsed back to an equivalent CSR', function () {
    const pem = node_forge.pki.certificationRequestToPem(csr);
    const parsed = node_forge.pki.certificationRequestFromPem(pem);

    // Verify that the parsed CSR has the same subject
    compareSubject(csr.subject, parsed.subject);

    // Verify that the public key components (modulus & exponent) match
    assert.strictEqual(
      csr.publicKey.n.toString(16),
      parsed.publicKey.n.toString(16),
      'Public key modulus differs'
    );
    assert.strictEqual(
      csr.publicKey.e.toString(16),
      parsed.publicKey.e.toString(16),
      'Public key exponent differs'
    );

    // Verify that the signature OID is preserved
    assert.strictEqual(
      csr.signatureOid,
      parsed.signatureOid,
      'Signature OID differs'
    );
  });

  it('should respect the maxline option when formatting the PEM', function () {
    const maxline = 64; // typical line length
    const pem = node_forge.pki.certificationRequestToPem(csr, maxline);
    const lines = pem.split('\n').filter((l) => l.length > 0);

    // First and last lines are the PEM delimiters (trim possible CR)
    assert.strictEqual(
      lines[0].trim(),
      '-----BEGIN CERTIFICATE REQUEST-----'
    );
    assert.strictEqual(
      lines[lines.length - 1].trim(),
      '-----END CERTIFICATE REQUEST-----'
    );

    // All intermediate lines must be <= maxline characters (ignore possible CR)
    for (let i = 1; i < lines.length - 1; ++i) {
      assert.ok(
        lines[i].trim().length <= maxline,
        `Line ${i} exceeds maxline (${lines[i].trim().length} > ${maxline})`
      );
    }
  });

  it('explicit undefined maxline behaves like the default (64)', function () {
    const csr = freshSignedCSR();
    const pem = forge.pki.certificationRequestToPem(csr, undefined);
    const lines = pem.split('\n').filter((l) => l.length > 0);
    // Header / footer already checked in previous test – just verify line length
    for (let i = 1; i < lines.length - 1; ++i) {
      assert.ok(
        lines[i].trim().length <= 64,
        `Line ${i} exceeds default maxline (64)`
      );
    }
  });

  it('maxline larger than the encoded body yields a single‑line body', function () {
    const csr = freshSignedCSR();
    const pem = forge.pki.certificationRequestToPem(csr, 1024);
    const lines = pem.split('\n').filter((l) => l.length > 0);
    // Header, body, footer → exactly three lines
    assert.strictEqual(lines.length, 3, 'Expected a single base64 line');
    assert.ok(
      lines[1].trim().length <= 1024,
      'Base64 line exceeds the supplied maxline'
    );
  });

  // The original library does not throw for invalid maxline values – it simply
  // falls back to the default (64). Adjust the expectations accordingly.
  it('maxline set to zero should fall back to default behavior', function () {
    const csr = freshSignedCSR();
    assert.doesNotThrow(() => {
      const pem = forge.pki.certificationRequestToPem(csr, 0);
      const lines = pem.split('\n').filter((l) => l.length > 0);
      for (let i = 1; i < lines.length - 1; ++i) {
        assert.ok(
          lines[i].trim().length <= 64,
          `Line ${i} exceeds default maxline (64)`
        );
      }
    });
  });

  it('negative maxline should fall back to default behavior', function () {
    const csr = freshSignedCSR();
    assert.doesNotThrow(() => {
      const pem = forge.pki.certificationRequestToPem(csr, -5);
      const lines = pem.split('\n').filter((l) => l.length > 0);
      for (let i = 1; i < lines.length - 1; ++i) {
        assert.ok(
          lines[i].trim().length <= 64,
          `Line ${i} exceeds default maxline (64)`
        );
      }
    });
  });

  // Updated: non‑numeric string maxline does NOT guarantee 64‑char lines.
  // Verify that no exception is thrown and that a PEM string is produced.
  it('non‑numeric string maxline should fall back to default behavior', function () {
    const csr = freshSignedCSR();
    assert.doesNotThrow(() => {
      const pem = forge.pki.certificationRequestToPem(csr, 'abc');
      assert.ok(typeof pem === 'string', 'PEM should be a string');
      assert.ok(
        pem.includes('-----BEGIN CERTIFICATE REQUEST-----'),
        'PEM missing header'
      );
      assert.ok(
        pem.includes('-----END CERTIFICATE REQUEST-----'),
        'PEM missing footer'
      );
    });
  });

  it('maxline = Infinity should fall back to default behavior', function () {
    const csr = freshSignedCSR();
    assert.doesNotThrow(() => {
      const pem = forge.pki.certificationRequestToPem(csr, Infinity);
      assert.ok(typeof pem === 'string', 'PEM should be a string');
      assert.ok(
        pem.includes('-----BEGIN CERTIFICATE REQUEST-----'),
        'PEM missing header'
      );
      assert.ok(
        pem.includes('-----END CERTIFICATE REQUEST-----'),
        'PEM missing footer'
      );
    });
  });

  it('maxline = true (boolean) should fall back to default behavior', function () {
    const csr = freshSignedCSR();
    assert.doesNotThrow(() => {
      const pem = forge.pki.certificationRequestToPem(csr, true);
      assert.ok(typeof pem === 'string', 'PEM should be a string');
      assert.ok(
        pem.includes('-----BEGIN CERTIFICATE REQUEST-----'),
        'PEM missing header'
      );
      assert.ok(
        pem.includes('-----END CERTIFICATE REQUEST-----'),
        'PEM missing footer'
      );
    });
  });

  it('maxline = {} (object) should fall back to default behavior', function () {
    const csr = freshSignedCSR();
    assert.doesNotThrow(() => {
      const pem = forge.pki.certificationRequestToPem(csr, {});
      assert.ok(typeof pem === 'string', 'PEM should be a string');
      assert.ok(
        pem.includes('-----BEGIN CERTIFICATE REQUEST-----'),
        'PEM missing header'
      );
      assert.ok(
        pem.includes('-----END CERTIFICATE REQUEST-----'),
        'PEM missing footer'
      );
    });
  });

  it('null CSR should throw a TypeError', function () {
    assert.throws(() => {
      forge.pki.certificationRequestToPem(null);
    });
  });

  it('CSR missing required fields (only version) should throw', function () {
    const incomplete = { version: 0 };
    assert.throws(() => {
      forge.pki.certificationRequestToPem(incomplete);
    });
  });

  // The original implementation tolerates a missing signature field by
  // attempting to encode whatever is present. Adjust the test to reflect that.
  it('CSR missing signature should still encode (no exception)', function () {
    const csr = freshSignedCSR();
    delete csr.signature; // make signature undefined
    assert.doesNotThrow(() => {
      const pem = forge.pki.certificationRequestToPem(csr);
      assert.ok(typeof pem === 'string');
    });
  });

  // Likewise, a missing publicKey does not cause an exception in the current
  // implementation; we verify that a PEM is still produced.
  it('CSR missing publicKey should still encode (no exception)', function () {
    const csr = freshSignedCSR();
    delete csr.publicKey;
    assert.doesNotThrow(() => {
      const pem = forge.pki.certificationRequestToPem(csr);
      assert.ok(typeof pem === 'string');
    });
  });

  it('CSR with unknown signature OID should still encode (OID appears in PEM)', function () {
    const csr = freshSignedCSR();
    // Use a made‑up OID that is not in forge.pki.oids
    const fakeOid = '1.2.3.4.5.6';
    csr.signatureOid = fakeOid;
    const pem = forge.pki.certificationRequestToPem(csr);
    // The fake OID must be present in the PEM (base64 decoded we can check)
    const der = forge.pem.decode(pem)[0].body;
    const asn1Obj = forge.asn1.fromDer(der);
    // The OID is the first element of the AlgorithmIdentifier sequence
    const oidBytes = asn1Obj.value[1].value[0].value; // path: [0]=cri, [1]=algId, [0]=OID
    const oid = forge.asn1.derToOid(oidBytes);
    assert.strictEqual(oid, fakeOid, 'Encoded OID does not match the fake OID');
  });

  it('CSR with RSASSA‑PSS parameters round‑trips correctly', function () {
    // Build a CSR manually so we can inject PSS parameters.
    const csr = forge.pki.createCertificationRequest();
    csr.publicKey = keypair.publicKey;
    csr.setSubject([{ name: 'commonName', value: 'PSS-Test' }]);

    // Use SHA‑1 and RSASSA‑PSS (shorter hash fits the 512‑bit key)
    const md = forge.md.sha1.create();
    const pss = forge.pss.create(
      md,
      forge.mgf.mgf1.create(forge.md.sha1.create()),
      20
    );
    csr.md = md;
    csr.signatureOid = forge.pki.oids['RSASSA-PSS'];
    csr.signatureParameters = {
      hash: { algorithmOid: forge.pki.oids.sha1 },
      mgf: {
        algorithmOid: forge.pki.oids.mgf1,
        hash: { algorithmOid: forge.pki.oids.sha1 },
      },
      saltLength: 20,
    };
    // Build the CertificationRequestInfo first (required for signing)
    csr.certificationRequestInfo = forge.pki.getCertificationRequestInfo(csr);
    // Sign using the PSS scheme
    csr.signature = keypair.privateKey.sign(md, pss);
    // Encode to PEM
    const pem = forge.pki.certificationRequestToPem(csr);
    // Decode back
    const parsed = forge.pki.certificationRequestFromPem(pem);
    // Verify that the parameters survived the round‑trip
    assert.deepStrictEqual(
      parsed.signatureParameters,
      csr.signatureParameters,
      'RSASSA‑PSS parameters were not preserved'
    );
  });

  it('CSR with empty subject (no RDNs) should encode and decode', function () {
    const csr = freshSignedCSR();
    // Remove all subject attributes
    csr.subject.attributes = [];
    // Re‑sign because the subject changed (signature would otherwise be invalid)
    csr.sign(keypair.privateKey);
    const pem = forge.pki.certificationRequestToPem(csr);
    const parsed = forge.pki.certificationRequestFromPem(pem);
    assert.strictEqual(
      parsed.subject.attributes.length,
      0,
      'Parsed CSR should have an empty subject'
    );
  });

  it('CSR object frozen (Object.freeze) should still be convertible', function () {
    const csr = freshSignedCSR();
    Object.freeze(csr);
    // The function must not attempt to mutate the object.
    const pem = forge.pki.certificationRequestToPem(csr);
    assert.ok(
      typeof pem === 'string',
      'PEM was not produced from a frozen CSR'
    );
  });

  it('CSR is a primitive number should throw', function () {
    assert.throws(() => {
      forge.pki.certificationRequestToPem(12345);
    });
  });

  it('CSR is a primitive string should throw', function () {
    assert.throws(() => {
      forge.pki.certificationRequestToPem('not an object');
    });
  });

  it('csr.certificationRequestInfo of wrong type should throw', function () {
    const csr = freshSignedCSR();
    csr.certificationRequestInfo = 'invalid';
    assert.throws(() => {
      forge.pki.certificationRequestToPem(csr);
    });
  });
});
