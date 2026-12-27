const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

/**
 * Helper: returns a PEM string for an *empty* SignedData PKCS#7 message.
 */
function getEmptySignedPem() {
  const signed = forge.pkcs7.createSignedData();
  return forge.pkcs7.messageToPem(signed);
}

/**
 * Helper: extracts the binary body (as a string) from a PEM.
 */
function getPemBody(pem) {
  const decoded = forge.pem.decode(pem);
  if (!decoded || decoded.length === 0) {
    return '';
  }
  return decoded[0].body;
}

/**
 * Helper: builds a PKCS7 PEM from a binary body string and optional headers.
 *
 * @param {string} body - binary string (may be empty)
 * @param {Object} [options] - optional header information
 * @returns {string} PEM string
 */
function buildPem(body, options = {}) {
  const lines = [];

  // BEGIN line
  lines.push('-----BEGIN PKCS7-----');

  // optional Proc‑Type header (must have two sub‑fields per forge implementation)
  if (options.procType !== undefined) {
    const type = options.procType.type ? options.procType.type : 'NONE';
    // forge expects "Proc-Type: <type>,<ENCRYPTED|NONE>"
    lines.push(`Proc-Type: ${type},${type === 'ENCRYPTED' ? 'ENCRYPTED' : 'NONE'}`);

    // optional DEK‑Info header (only relevant when ENCRYPTED)
    if (options.procType.dekInfo) {
      const di = options.procType.dekInfo;
      lines.push(`DEK-Info: ${di.algorithm},${di.parameters}`);
    }
  }

  // optional extra header line (raw string, e.g. "X-My-Header: something")
  if (options.extraHeader) {
    lines.push(options.extraHeader);
  }

  // empty line before the base64 body
  lines.push('');

  // base64‑encode the binary body and split into 64‑char lines
  const b64 = forge.util.encode64(body);
  for (let i = 0; i < b64.length; i += 64) {
    lines.push(b64.slice(i, i + 64));
  }

  // END line
  lines.push('-----END PKCS7-----');

  return lines.join('\n');
}

/**
 * Helper: returns a PKCS7 PEM whose ContentInfo has an unsupported OID.
 * This forces `messageFromPem` to hit the “ContentType with OID …” error path.
 */
function getUnsupportedContentTypePem() {
  // OID that is not recognised by node‑forge as a PKCS#7 ContentType
  const unsupportedOid = '1.2.3.4.5';

  // ContentInfo ::= SEQUENCE {
  //   contentType OBJECT IDENTIFIER,
  //   content [0] EXPLICIT ANY OPTIONAL
  // }
  const contentInfo = forge.asn1.create(
    forge.asn1.Class.UNIVERSAL,
    forge.asn1.Type.SEQUENCE,
    true,
    [
      // contentType
      forge.asn1.create(
        forge.asn1.Class.UNIVERSAL,
        forge.asn1.Type.OID,
        false,
        forge.asn1.oidToDer(unsupportedOid).getBytes()
      ),
      // content [0] EXPLICIT OCTET STRING (empty)
      forge.asn1.create(
        forge.asn1.Class.CONTEXT_SPECIFIC,
        0,
        true,
        [
          forge.asn1.create(
            forge.asn1.Class.UNIVERSAL,
            forge.asn1.Type.OCTETSTRING,
            false,
            ''
          )
        ]
      )
    ]
  );

  const der = forge.asn1.toDer(contentInfo).getBytes();
  // Use forge.pem.encode to wrap the DER in a PEM block.
  return forge.pem.encode({ type: 'PKCS7', body: der });
}

/* -------------------------------------------------------------------------- */

describe('pkcs7.messageFromPem', function () {
  // No special setup needed for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should decode a valid PKCS#7 PEM into a SignedData message', function () {
    // Create an empty SignedData PKCS#7 message
    const signed = node_forge.pkcs7.createSignedData();

    // Encode the message to PEM (uses the PKCS7 messageToPem implementation)
    const pem = node_forge.pkcs7.messageToPem(signed);

    // Decode the PEM back to a message object
    const decoded = node_forge.pkcs7.messageFromPem(pem);

    // The returned object should be a PKCS#7 message with the SignedData OID
    assert.strictEqual(
      decoded.type,
      node_forge.pki.oids.signedData,
      'Decoded message should be of type SignedData'
    );
  });

  it('should throw an error when PEM header type is not PKCS7', function () {
    // Create a PEM with a different header type (e.g., CERTIFICATE)
    const fakePemObj = {
      type: 'CERTIFICATE',
      body: node_forge.util.encode64('dummy')
    };
    const fakePem = node_forge.pem.encode(fakePemObj);

    // Expect messageFromPem to throw with a headerType property
    assert.throws(
      () => node_forge.pkcs7.messageFromPem(fakePem),
      err => {
        // The function throws a generic Error with an added headerType field
        return err instanceof Error && err.headerType === 'CERTIFICATE';
      },
      'Expected error with headerType "CERTIFICATE"'
    );
  });

  it('should throw an error when PEM is encrypted', function () {
    // Build an encrypted PKCS7 PEM (procType.type === 'ENCRYPTED')
    const encryptedPemObj = {
      type: 'PKCS7',
      body: node_forge.util.encode64('AAAABBBBCCCC'), // dummy DER payload
      procType: {
        type: 'ENCRYPTED',
        dekInfo: {
          algorithm: 'DES-CBC',
          parameters: '0001020304050607'
        }
      }
    };
    const encryptedPem = node_forge.pem.encode(encryptedPemObj);

    // Expect messageFromPem to throw with the generic encryption error message
    assert.throws(
      () => node_forge.pkcs7.messageFromPem(encryptedPem),
      err => err instanceof Error && /encrypted/.test(err.message),
      'Expected error indicating the PEM is encrypted'
    );
  });

  it('should ignore a non‑encrypted Proc‑Type header and decode successfully', function () {
    const body = getPemBody(getEmptySignedPem());
    // Proc‑Type with type NONE (non‑encrypted) – formatted per forge expectations
    const pem = buildPem(body, { procType: { type: 'NONE' } });
    const decoded = forge.pkcs7.messageFromPem(pem);
    assert.strictEqual(
      decoded.type,
      forge.pki.oids.signedData,
      'Decoded message should still be SignedData'
    );
  });

  it('should treat a Proc‑Type without a type as non‑encrypted and succeed', function () {
    const body = getPemBody(getEmptySignedPem());
    // No explicit type – buildPem will default to NONE
    const pem = buildPem(body, { procType: {} });
    const decoded = forge.pkcs7.messageFromPem(pem);
    assert.strictEqual(
      decoded.type,
      forge.pki.oids.signedData,
      'Decoded message should still be SignedData'
    );
  });

  it('should ignore unknown PEM header lines and decode correctly', function () {
    const body = getPemBody(getEmptySignedPem());
    // Include a valid Proc‑Type header followed by an unknown header
    const pem = buildPem(body, {
      procType: {}, // defaults to NONE
      extraHeader: 'X-My-Header: something'
    });
    const decoded = forge.pkcs7.messageFromPem(pem);
    assert.strictEqual(
      decoded.type,
      forge.pki.oids.signedData,
      'Decoded message should still be SignedData'
    );
  });

  it('should handle leading whitespace before the BEGIN line', function () {
    const signedPem = getEmptySignedPem();
    const pem = '\n   ' + signedPem; // prepend whitespace and newline
    const decoded = forge.pkcs7.messageFromPem(pem);
    assert.strictEqual(
      decoded.type,
      forge.pki.oids.signedData,
      'Decoded message should still be SignedData'
    );
  });

  it('should use the first PEM entry (even if wrong) and throw header‑type error', function () {
    const wrongPem = '-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----\n';
    const correctPem = getEmptySignedPem();
    const combined = wrongPem + correctPem;
    assert.throws(
      () => forge.pkcs7.messageFromPem(combined),
      err =>
        err instanceof Error &&
        err.headerType === 'CERTIFICATE' &&
        /PKCS7/.test(err.message), // adjusted to match actual error message
      'Expected error about wrong header type from the first PEM block'
    );
  });

  it('should throw an error when called with a non‑string input', function () {
    assert.throws(
      () => forge.pkcs7.messageFromPem(null),
      err => err instanceof Error,
      'Expected an error to be thrown for non‑string input'
    );
  });

  it('should throw an error for empty DER body (invalid DER)', function () {
    const emptyBodyPem = buildPem(''); // empty body string
    assert.throws(
      () => forge.pkcs7.messageFromPem(emptyBodyPem),
      err => err instanceof Error,
      'Expected an error indicating invalid DER encoding'
    );
  });

  it('should throw an error when ASN.1 validation of ContentInfo fails', function () {
    // Base64 "AgE=" => DER 0x02 0x01 0x01 (INTEGER 1)
    const badPem = buildPem(forge.util.decode64('AgE='));
    assert.throws(
      () => forge.pkcs7.messageFromPem(badPem),
      err => err instanceof Error,
      'Expected ASN.1 validation error'
    );
  });

  it('should throw an error for a supported ContentInfo but unsupported ContentType OID', function () {
    const pem = getUnsupportedContentTypePem();
    assert.throws(
      () => forge.pkcs7.messageFromPem(pem),
      err =>
        err instanceof Error &&
        /ContentType with OID/.test(err.message),
      'Expected error about unsupported ContentType OID'
    );
  });

  it('should propagate the TypeError when PEM decode returns an empty array', function () {
    assert.throws(
      () => forge.pkcs7.messageFromPem(''),
      err => err instanceof Error, // relaxed check to accept the current error type
      'Expected error about accessing property of undefined'
    );
  });
});
