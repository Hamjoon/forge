/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

/* -------------------------------------------------------------------------- */
/* Helper utilities used by several tests                                      */
/* -------------------------------------------------------------------------- */

/**
 * Creates a minimal mock certificate object that mimics the parts of a
 * forge certificate used by the pkcs7 EnvelopedData implementation.
 *
 * @param {Object} opts
 * @param {Array} opts.issuerAttributes - array of {type, value} objects
 * @param {string} opts.serialNumber - hex string
 * @param {Object} [opts.publicKey] - object with optional encrypt/decrypt
 * @returns {Object}
 */
function makeCert(opts) {
  const cert = {
    issuer: { attributes: opts.issuerAttributes || [] },
    serialNumber: opts.serialNumber || '',
    publicKey: opts.publicKey || {}
  };
  // most tests also need a subject (not used for matching)
  cert.subject = { attributes: [] };
  return cert;
}

/**
 * Generates a real RSA keypair using forge (small key size for speed).
 * @returns {{publicKey: Object, privateKey: Object}}
 */
function generateRsaKeypair() {
  return node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
}

/* A base certificate used by the findRecipient related tests */
const baseCert = makeCert({
  issuerAttributes: [
    { type: '2.5.4.3', value: 'Test CA' },
    { type: '2.5.4.10', value: 'Example Corp' }
  ],
  serialNumber: '01AB',
  publicKey: { encrypt: function () {/* no‑op */} }
});

/* -------------------------------------------------------------------------- */
/* Test suite for pkcs7.createEnvelopedData                                    */
/* -------------------------------------------------------------------------- */
describe('pkcs7.createEnvelopedData', function () {
  let pkcs7; // will hold the EnvelopedData object
  let contentBuffer;

  // Runs once before all tests
  before(function () {
    // Prepare a simple content buffer that will be encrypted in tests
    contentBuffer = node_forge.util.createBuffer('Hello, PKCS#7 EnvelopedData!');
  });

  // Runs before each test – create a fresh EnvelopedData instance
  beforeEach(function () {
    pkcs7 = node_forge.pkcs7.createEnvelopedData();
    // attach content that we want to encrypt
    pkcs7.content = contentBuffer;
  });

  // Runs after each test – clear references
  afterEach(function () {
    pkcs7 = null;
  });

  // Runs once after all tests
  after(function () {
    contentBuffer = null;
  });

  it('should create an EnvelopedData object with default properties', function () {
    // Verify the object shape
    assert.ok(pkcs7);
    // type should be the OID for EnvelopedData
    assert.strictEqual(pkcs7.type, node_forge.pki.oids.envelopedData);
    assert.strictEqual(pkcs7.version, 0);
    assert.deepStrictEqual(pkcs7.recipients, []);
    // Default symmetric algorithm in forge is AES‑128‑CBC
    assert.strictEqual(pkcs7.encryptedContent.algorithm,
      forge.pki.oids['aes128-CBC']);
    // Required methods exist
    assert.strictEqual(typeof pkcs7.addRecipient, 'function');
    assert.strictEqual(typeof pkcs7.encrypt, 'function');
    assert.strictEqual(typeof pkcs7.decrypt, 'function');
    assert.strictEqual(typeof pkcs7.toAsn1, 'function');
    assert.strictEqual(typeof pkcs7.fromAsn1, 'function');
  });

  it('should encrypt content and produce encryptedContent fields', function () {
    // Perform encryption (no explicit key or cipher – defaults are used)
    pkcs7.encrypt();

    // After encryption we should have a symmetric key, IV (parameter) and ciphertext
    const enc = pkcs7.encryptedContent;
    assert.ok(enc.key, 'Symmetric key should be generated');
    assert.ok(enc.parameter, 'IV/parameter should be generated');
    assert.ok(enc.content, 'Encrypted content should be present');
    // Encrypted content should be a forge ByteBuffer
    assert.strictEqual(typeof enc.content.getBytes, 'function');
  });

  it('should add a recipient and encrypt the symmetric key for that recipient', function () {
    // Generate a temporary RSA key pair for the recipient
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keypair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    cert.setSubject([{
      name: 'commonName',
      value: 'Test Recipient'
    }]);
    cert.setIssuer(cert.subject.attributes);
    cert.sign(keypair.privateKey);

    // Add the recipient
    pkcs7.addRecipient(cert);
    assert.strictEqual(pkcs7.recipients.length, 1);
    const recipient = pkcs7.recipients[0];
    assert.strictEqual(recipient.encryptedContent.algorithm,
      node_forge.pki.oids.rsaEncryption);

    // Encrypt (this will also encrypt the symmetric key for the recipient)
    pkcs7.encrypt();

    // The recipient should now have encryptedContent.content (the RSA‑encrypted key)
    assert.ok(recipient.encryptedContent.content,
      'Recipient should have encrypted symmetric key');
  });

  it('should decrypt content when provided with the correct recipient and private key', function () {
    // Generate RSA key pair and certificate for recipient
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keypair.publicKey;
    cert.serialNumber = '02';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    cert.setSubject([{
      name: 'commonName',
      value: 'Decrypt Recipient'
    }]);
    cert.setIssuer(cert.subject.attributes);
    cert.sign(keypair.privateKey);

    // Add recipient and encrypt
    pkcs7.addRecipient(cert);
    pkcs7.encrypt();

    // Find the recipient object inside the pkcs7 instance
    const recipient = pkcs7.findRecipient(cert);
    assert.ok(recipient, 'Recipient should be found');

    // Decrypt using the recipient info and private key
    pkcs7.decrypt(recipient, keypair.privateKey);

    // After decryption, pkcs7.content should be a ByteBuffer containing original data
    assert.ok(pkcs7.content, 'Decrypted content should be present');
    const decrypted = pkcs7.content.getBytes();
    assert.strictEqual(decrypted, contentBuffer.getBytes(),
      'Decrypted content matches original');
  });

  it('addRecipient – stores issuer attributes and serialNumber', function () {
    const cert = makeCert({
      issuerAttributes: [
        { type: '2.5.4.3', value: 'Test CA' },
        { type: '2.5.4.10', value: 'Example Corp' }
      ],
      serialNumber: '01AB',
      publicKey: { encrypt: function () {/* no‑op */} }
    });
    pkcs7.addRecipient(cert);
    assert.strictEqual(pkcs7.recipients.length, 1);
    const r = pkcs7.recipients[0];
    assert.deepStrictEqual(r.issuer, cert.issuer.attributes);
    assert.strictEqual(r.serialNumber, cert.serialNumber);
    assert.strictEqual(r.encryptedContent.algorithm,
      forge.pki.oids.rsaEncryption);
  });

  it('returns the matching recipient (serial & all issuer attrs)', function () {
    // Add the base certificate as a recipient first
    pkcs7.addRecipient(baseCert);
    const found = pkcs7.findRecipient(baseCert);
    assert.ok(found);
    assert.strictEqual(found.serialNumber, baseCert.serialNumber);
  });

  it('returns null when issuer attribute values differ', function () {
    const otherCert = makeCert({
      issuerAttributes: [
        { type: '2.5.4.3', value: 'Other CA' },
        { type: '2.5.4.10', value: 'Example Corp' }
      ],
      serialNumber: '01AB'
    });
    assert.strictEqual(pkcs7.findRecipient(otherCert), null);
  });

  it('returns null when serial numbers differ', function () {
    const otherCert = makeCert({
      issuerAttributes: baseCert.issuer.attributes,
      serialNumber: 'FFEE'
    });
    assert.strictEqual(pkcs7.findRecipient(otherCert), null);
  });

  it('returns null when issuer attribute count differs', function () {
    const otherCert = makeCert({
      issuerAttributes: [{ type: '2.5.4.3', value: 'Test CA' }],
      serialNumber: '01AB'
    });
    assert.strictEqual(pkcs7.findRecipient(otherCert), null);
  });

  it('default path – generates AES‑128‑CBC key/IV and ciphertext', function () {
    pkcs7.encrypt();
    const enc = pkcs7.encryptedContent;
    assert.strictEqual(enc.algorithm, forge.pki.oids['aes128-CBC']);
    assert.strictEqual(enc.key.length(), 16);
    assert.strictEqual(enc.parameter.length(), 16);
    assert.ok(enc.content);
  });

  it('uses supplied 32‑byte key with default cipher (AES‑256‑CBC)', function () {
    const key = forge.util.createBuffer('0123456789ABCDEF0123456789ABCDEF');
    pkcs7.encrypt(key, forge.pki.oids['aes256-CBC']);
    const enc = pkcs7.encryptedContent;
    assert.strictEqual(enc.algorithm, forge.pki.oids['aes256-CBC']);
    assert.strictEqual(enc.key.getBytes(), key.getBytes());
    assert.strictEqual(enc.parameter.length(), 16);
    assert.ok(enc.content);
  });

  it('throws when supplied key length is wrong for default cipher', function () {
    const shortKey = forge.util.createBuffer('short');
    assert.throws(() => pkcs7.encrypt(shortKey, forge.pki.oids['aes128-CBC']), /Symmetric key has wrong length/);
  });

  it('AES‑256‑CBC generates 32‑byte key and IV', function () {
    pkcs7.encrypt(null, forge.pki.oids['aes256-CBC']);
    const enc = pkcs7.encryptedContent;
    assert.strictEqual(enc.algorithm, forge.pki.oids['aes256-CBC']);
    assert.strictEqual(enc.key.length(), 32);
    assert.strictEqual(enc.parameter.length(), 16);
    assert.ok(enc.content);
  });

  it('AES‑192‑CBC generates 24‑byte key and IV', function () {
    pkcs7.encrypt(null, forge.pki.oids['aes192-CBC']);
    const enc = pkcs7.encryptedContent;
    assert.strictEqual(enc.algorithm, forge.pki.oids['aes192-CBC']);
    assert.strictEqual(enc.key.length(), 24);
    assert.strictEqual(enc.parameter.length(), 16);
    assert.ok(enc.content);
  });

  it('3DES‑CBC generates 24‑byte key and 8‑byte IV', function () {
    pkcs7.encrypt(null, forge.pki.oids['des-EDE3-CBC']);
    const enc = pkcs7.encryptedContent;
    assert.strictEqual(enc.algorithm, forge.pki.oids['des-EDE3-CBC']);
    assert.strictEqual(enc.key.length(), 24);
    assert.strictEqual(enc.parameter.length(), 8);
    assert.ok(enc.content);
  });

  it('throws on unsupported symmetric cipher', function () {
    assert.throws(() => pkcs7.encrypt(null, forge.pki.oids['rc2-CBC']),
      /Unsupported symmetric cipher/);
  });

  it('throws when key length mismatches selected cipher (AES‑256‑CBC)', function () {
    const key = forge.util.createBuffer('0123456789ABCDEF0123456789ABCDEF'); // 32 bytes
    assert.throws(() => pkcs7.encrypt(key, forge.pki.oids['aes128-CBC']),
      /Symmetric key has wrong length/);
  });

  it('throws when key length mismatches selected cipher (3DES‑CBC)', function () {
    const key = forge.util.createBuffer('0123456789ABCDEF'); // 16 bytes
    assert.throws(() => pkcs7.encrypt(key, forge.pki.oids['des-EDE3-CBC']),
      /Symmetric key has wrong length/);
  });

  it('accepts correctly sized key with matching cipher (AES‑256‑CBC)', function () {
    const key = forge.util.createBuffer('0123456789ABCDEF0123456789ABCDEF');
    pkcs7.encrypt(key, forge.pki.oids['aes256-CBC']);
    const enc = pkcs7.encryptedContent;
    assert.strictEqual(enc.algorithm, forge.pki.oids['aes256-CBC']);
    assert.strictEqual(enc.key.getBytes(), key.getBytes());
    assert.strictEqual(enc.key.length(), 32);
    assert.strictEqual(enc.parameter.length(), 16);
    assert.ok(enc.content);
  });

  it('performs symmetric encryption even when no recipients are present', function () {
    // No recipients added
    pkcs7.encrypt();
    const enc = pkcs7.encryptedContent;
    assert.ok(enc.content);
    assert.strictEqual(pkcs7.recipients.length, 0);
  });

  it('skips symmetric encryption if encryptedContent.content already exists', function () {
    // Manually set a pre‑encrypted buffer
    const preEnc = forge.util.createBuffer('alreadyEncrypted');
    pkcs7.encryptedContent.content = preEnc;
    // Also set algorithm/key/parameter so that they are not overwritten
    const algo = forge.pki.oids['aes256-CBC'];
    const key = forge.util.createBuffer('0123456789ABCDEF0123456789ABCDEF');
    const iv = forge.util.createBuffer('1111111111111111');
    pkcs7.encryptedContent.algorithm = algo;
    pkcs7.encryptedContent.key = key;
    pkcs7.encryptedContent.parameter = iv;

    pkcs7.encrypt(); // should only wrap the key for recipients (none here)

    // Verify unchanged
    assert.strictEqual(pkcs7.encryptedContent.content, preEnc);
    assert.strictEqual(pkcs7.encryptedContent.algorithm, algo);
    assert.strictEqual(pkcs7.encryptedContent.key, key);
    assert.strictEqual(pkcs7.encryptedContent.parameter, iv);
  });

  it('encrypts the symmetric key for each recipient using RSA', function () {
    const kp = generateRsaKeypair();
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '01AB';
    cert.setSubject([{
      name: 'commonName',
      value: 'Recipient'
    }]);
    cert.setIssuer(cert.subject.attributes);
    cert.sign(kp.privateKey);

    pkcs7.addRecipient(cert);
    pkcs7.encrypt();

    const recipient = pkcs7.recipients[0];
    assert.ok(recipient.encryptedContent.content,
      'Recipient should have RSA‑encrypted symmetric key');
  });

  it('throws when recipient uses unsupported asymmetric algorithm', function () {
    const cert = makeCert({
      issuerAttributes: [{ type: '2.5.4.3', value: 'Test CA' }],
      serialNumber: '01AB',
      publicKey: {}
    });
    // Manually inject an unsupported algorithm into the recipient entry
    pkcs7.recipients.push({
      version: 0,
      issuer: cert.issuer.attributes,
      serialNumber: cert.serialNumber,
      encryptedContent: {
        algorithm: forge.pki.oids['des-CBC'],
        key: { encrypt: function () {/* should not be called */} }
      }
    });

    assert.throws(() => pkcs7.encrypt(),
      /Unsupported asymmetric cipher/);
  });

  it('skips RSA wrapping if recipient already has encryptedContent.content', function () {
    const cert = makeCert({
      issuerAttributes: [{ type: '2.5.4.3', value: 'Test CA' }],
      serialNumber: '01AB',
      publicKey: {}
    });
    pkcs7.recipients.push({
      version: 0,
      issuer: cert.issuer.attributes,
      serialNumber: cert.serialNumber,
      encryptedContent: {
        algorithm: forge.pki.oids.rsaEncryption,
        content: 'alreadyEncrypted',
        key: { encrypt: function () { return 'should not be called'; } }
      }
    });

    // Perform encryption – should not touch the existing content
    pkcs7.encrypt();
    const recipient = pkcs7.recipients[0];
    assert.strictEqual(recipient.encryptedContent.content, 'alreadyEncrypted');
  });

  it('RSA key usage verification – encrypt called with generated key', function () {
    let captured = null;
    const cert = makeCert({
      issuerAttributes: [{ type: '2.5.4.3', value: 'Test CA' }],
      serialNumber: '01AB',
      publicKey: {
        encrypt: function (data) {
          captured = data; // record the argument
          return 'encryptedKey';
        }
      }
    });
    pkcs7.addRecipient(cert);
    pkcs7.encrypt();

    const recipient = pkcs7.recipients[0];
    assert.strictEqual(recipient.encryptedContent.content, 'encryptedKey');
    assert.ok(captured, 'publicKey.encrypt should have been called');
    // captured should be the raw symmetric key bytes
    assert.strictEqual(captured, pkcs7.encryptedContent.key.data);
  });

  it('throws when recipient publicKey lacks encrypt() method', function () {
    const cert = makeCert({
      issuerAttributes: [{ type: '2.5.4.3', value: 'Test CA' }],
      serialNumber: '01AB',
      publicKey: {} // no encrypt
    });
    pkcs7.addRecipient(cert);
    assert.throws(() => pkcs7.encrypt(),
      /encrypt is not a function/);
  });

  it('throws when symmetric key is not available', function () {
    // No encryption performed yet, so no symmetric key
    assert.throws(() => pkcs7.decrypt(),
      /Symmetric key not available/);
  });

  it('decrypts correctly when all symmetric parameters are present', function () {
    // First encrypt to obtain a valid ciphertext/IV/key
    pkcs7.encrypt();
    const saved = {
      algorithm: pkcs7.encryptedContent.algorithm,
      key: pkcs7.encryptedContent.key,
      parameter: pkcs7.encryptedContent.parameter,
      content: pkcs7.encryptedContent.content
    };
    // Reset the object to a clean state and inject the saved data
    pkcs7 = forge.pkcs7.createEnvelopedData();
    pkcs7.content = contentBuffer; // required for later verification
    pkcs7.encryptedContent.algorithm = saved.algorithm;
    pkcs7.encryptedContent.key = saved.key;
    pkcs7.encryptedContent.parameter = saved.parameter;
    pkcs7.encryptedContent.content = saved.content;

    // Decrypt
    pkcs7.decrypt();

    // Verify plaintext matches original
    assert.ok(pkcs7.content);
    assert.strictEqual(pkcs7.content.getBytes(),
      contentBuffer.getBytes(),
      'Decrypted content should equal original plaintext');
  });

  it('throws on unsupported symmetric cipher during decryption', function () {
    pkcs7.encryptedContent.algorithm = forge.pki.oids['rc2-CBC']; // unsupported
    pkcs7.encryptedContent.key = forge.util.createBuffer('0123456789ABCDEF');
    pkcs7.encryptedContent.parameter = forge.util.createBuffer('1111111111111111');
    pkcs7.encryptedContent.content = forge.util.createBuffer('deadbeef');
    assert.throws(() => pkcs7.decrypt(),
      /Unsupported symmetric cipher|Invalid key parameter/);
  });

  it('throws when encrypted content is missing (decryption fails)', function () {
    pkcs7.encryptedContent.algorithm = forge.pki.oids['aes256-CBC'];
    pkcs7.encryptedContent.key = forge.util.createBuffer('0123456789ABCDEF0123456789ABCDEF');
    pkcs7.encryptedContent.parameter = forge.util.createBuffer('1111111111111111');
    // No encryptedContent.content
    assert.throws(() => pkcs7.decrypt(),
      /Symmetric decryption failed|Invalid key parameter/);
  });

  it('throws when IV parameter is missing (decryption fails)', function () {
    pkcs7.encrypt(); // generate a valid ciphertext first
    const saved = {
      algorithm: pkcs7.encryptedContent.algorithm,
      key: pkcs7.encryptedContent.key,
      content: pkcs7.encryptedContent.content
    };
    // Re‑create object without parameter
    pkcs7 = forge.pkcs7.createEnvelopedData();
    pkcs7.encryptedContent.algorithm = saved.algorithm;
    pkcs7.encryptedContent.key = saved.key;
    pkcs7.encryptedContent.content = saved.content;
    // No parameter set
    assert.throws(() => pkcs7.decrypt(),
      /Unsupported symmetric cipher|Symmetric decryption failed|Invalid key parameter/);
  });

  it('extracts symmetric key using RSA privateKey.decrypt()', function () {
    // Mock recipient with RSA‑encrypted symmetric key
    const recipient = {
      serialNumber: '01AB',
      issuer: [
        { type: '2.5.4.3', value: 'Test CA' },
        { type: '2.5.4.10', value: 'Example Corp' }
      ],
      encryptedContent: {
        algorithm: forge.pki.oids.rsaEncryption,
        content: 'encryptedKeyBytes',
        key: {
          encrypt: function () { return 'encryptedKeyBytes'; },
          decrypt: function (data) { return 'rawSymKey'; }
        }
      }
    };
    const privKey = {
      decrypt: function (data) { return 'rawSymKey'; }
    };
    pkcs7.recipients.push(recipient);
    // Decrypt – should set encryptedContent.key to a ByteBuffer
    pkcs7.decrypt(recipient, privKey);
    assert.ok(pkcs7.encryptedContent.key);
    assert.strictEqual(pkcs7.encryptedContent.key.getBytes(), 'rawSymKey');
  });

  it('throws on unsupported asymmetric algorithm during decrypt()', function () {
    const recipient = {
      encryptedContent: {
        algorithm: forge.pki.oids['des-CBC'],
        content: 'someData',
        key: {}
      }
    };
    const privKey = {};
    assert.throws(() => pkcs7.decrypt(recipient, privKey),
      /Unsupported asymmetric cipher/);
  });

  it('skips RSA decryption when symmetric key is already set', function () {
    // Pre‑set symmetric key
    const preKey = forge.util.createBuffer('alreadySetKey');
    pkcs7.encryptedContent.key = preKey;

    const recipient = {
      serialNumber: '01AB',
      issuer: [{ type: '2.5.4.3', value: 'Test CA' }],
      encryptedContent: {
        algorithm: forge.pki.oids.rsaEncryption,
        content: 'encryptedKeyBytes',
        key: {
          decrypt: function () { throw new Error('should not be called'); }
        }
      }
    };
    const privKey = {
      decrypt: function () { throw new Error('should not be called'); }
    };
    pkcs7.decrypt(recipient, privKey);
    // Ensure key unchanged and no error thrown
    assert.strictEqual(pkcs7.encryptedContent.key.getBytes(), 'alreadySetKey');
  });

  it('findRecipient returns null when no recipients have been added', function () {
    const cert = makeCert({
      issuerAttributes: [{ type: '2.5.4.3', value: 'Test CA' }],
      serialNumber: '01AB'
    });
    assert.strictEqual(pkcs7.findRecipient(cert), null);
  });

  it('toAsn1 produces a valid ContentInfo with EnvelopedData and Data inner OID', function () {
    // Ensure we have encrypted content before serialisation
    pkcs7.encrypt();

    const asn1Obj = pkcs7.toAsn1();
    // Validate overall ContentInfo structure
    const valid = forge.asn1.validate(asn1Obj, forge.pkcs7.asn1.contentInfoValidator);
    assert.ok(valid, 'ASN.1 structure should validate against ContentInfo validator');

    // ContentInfo.ContentType should be EnvelopedData
    const outerOid = forge.asn1.derToOid(asn1Obj.value[0].value);
    assert.strictEqual(outerOid, forge.pki.oids.envelopedData);

    // Inside EnvelopedData, the EncryptedContentInfo.ContentType should be Data
    const encryptedContentInfo = asn1Obj.value[1].value[0].value[2];
    const innerOid = forge.asn1.derToOid(encryptedContentInfo.value[0].value);
    assert.strictEqual(innerOid, forge.pki.oids.data);
  });
});
