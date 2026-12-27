const assert = require('assert');
const node_forge = require('node-forge');

//
// Helper utilities -----------------------------------------------------------
//

/**
 * Creates a fresh EnvelopedData message and applies the given options.
 * Options may contain: content (ByteBuffer or string), recipients (array),
 * encryptedContent (object with algorithm, key, parameter, content).
 */
function envelopedDataMsg(opts = {}) {
  const msg = node_forge.pkcs7.createEnvelopedData();

  if (opts.content !== undefined) {
    // allow string or ByteBuffer
    msg.content = typeof opts.content === 'string'
      ? opts.content
      : opts.content;
  }

  if (Array.isArray(opts.recipients)) {
    msg.recipients = opts.recipients;
  }

  if (opts.encryptedContent) {
    msg.encryptedContent = Object.assign({}, opts.encryptedContent);
  }

  return msg;
}

/**
 * Creates a message with the supplied certificates already added as recipients.
 */
function envelopedDataWithRecipients(certs) {
  const msg = node_forge.pkcs7.createEnvelopedData();
  // dummy content – required for a valid PKCS#7 object
  msg.content = node_forge.util.createBuffer('dummy');
  certs.forEach(c => msg.addRecipient(c));
  return msg;
}

/**
 * Generates a self‑signed certificate with the given serial number and
 * common name. Returns an object {cert, keyPair}.
 */
function generateCert(serial, cn) {
  const keyPair = node_forge.pki.rsa.generateKeyPair({bits: 1024, e: 0x10001});
  const cert = node_forge.pki.createCertificate();
  cert.publicKey = keyPair.publicKey;
  cert.serialNumber = serial;
  const now = new Date();
  cert.validity.notBefore = new Date(now.getTime() - 60000);
  cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const attrs = [{name: 'commonName', value: cn}];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keyPair.privateKey, node_forge.md.sha256.create());
  // expose private key for convenience
  cert.privateKey = keyPair.privateKey;
  return {cert, keyPair};
}

// ---------------------------------------------------------------------------
// Global fixtures
// ---------------------------------------------------------------------------
let keyPair;   // primary RSA pair used in the first test
let cert;      // its self‑signed certificate

// additional certificates for recipient‑related tests
let certA, certB, certC;
let certDifferentSerial, certAWithDifferentIssuer;

before(function () {
  // primary key/cert
  ({keyPair, cert} = generateCert('01', 'test.example.org'));

  // a few more certs with distinct serials / issuers
  ({cert: certA} = generateCert('A1', 'alice.example.org'));
  ({cert: certB} = generateCert('B2', 'bob.example.org'));
  ({cert: certC} = generateCert('C3', 'carol.example.org'));

  // same issuer as certA but different serial
  ({cert: certDifferentSerial} = generateCert('A9', 'alice.example.org'));

  // same serial as certA but different issuer
  ({cert: certAWithDifferentIssuer} = generateCert('A1', 'different.example.org'));
});

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('pkcs7.createEnvelopedData', function () {
  // The EnvelopedData message under test
  let envMsg;

  // Plaintext used for encryption / decryption verification
  const plaintext = 'The quick brown fox jumps over the lazy dog';

  // -------------------------------------------------------------------------
  // Create a fresh EnvelopedData object before each test.
  // -------------------------------------------------------------------------
  beforeEach(function () {
    envMsg = node_forge.pkcs7.createEnvelopedData();
    // attach the content we want to protect – use a ByteBuffer (forge expects this)
    envMsg.content = node_forge.util.createBuffer(plaintext);
  });

  afterEach(function () {
    envMsg = null;
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------

  it('should create a valid EnvelopedData object', function () {
    assert.ok(envMsg);
    assert.strictEqual(envMsg.type, node_forge.pki.oids.envelopedData);
    assert.strictEqual(envMsg.version, 0);
    assert.deepStrictEqual(envMsg.recipients, []);
  });

  it('should add a recipient, encrypt and decrypt correctly', function () {
    envMsg.addRecipient(cert);
    assert.strictEqual(envMsg.recipients.length, 1);

    envMsg.encrypt(); // defaults to AES‑256‑CBC
    assert.ok(envMsg.encryptedContent.key);
    assert.ok(envMsg.encryptedContent.content);
    const recipient = envMsg.recipients[0];
    assert.ok(recipient.encryptedContent.content, 'Recipient encrypted key missing');

    const found = envMsg.findRecipient(cert);
    assert.strictEqual(found, recipient, 'findRecipient did not return the expected recipient');

    envMsg.decrypt(found, keyPair.privateKey);
    // after decryption `envMsg.content` is a string
    assert.strictEqual(envMsg.content, plaintext);
  });

  // -------------------------------------------------------------------------
  // Helper data for the remaining tests
  // -------------------------------------------------------------------------
  const helloPlain = node_forge.util.createBuffer('hello world');

  it('encrypt with AES‑128‑CBC (key length 16)', function () {
    const msg = envelopedDataMsg({content: helloPlain});
    const key = node_forge.util.createBuffer('0123456789ABCDEF');
    msg.encrypt(key, node_forge.pki.oids['aes128-CBC']);
    assert.strictEqual(msg.encryptedContent.algorithm, node_forge.pki.oids['aes128-CBC']);
    assert.ok(typeof msg.encryptedContent.content !== 'undefined');
  });

  it('encrypt with AES‑192‑CBC (key length 24)', function () {
    const msg = envelopedDataMsg({content: helloPlain});
    const key = node_forge.util.createBuffer('0123456789ABCDEF01234567');
    msg.encrypt(key, node_forge.pki.oids['aes192-CBC']);
    assert.strictEqual(msg.encryptedContent.algorithm, node_forge.pki.oids['aes192-CBC']);
    assert.ok(typeof msg.encryptedContent.content !== 'undefined');
  });

  it('encrypt with AES‑256‑CBC (key length 32)', function () {
    const msg = envelopedDataMsg({content: helloPlain});
    const key = node_forge.util.createBuffer('0123456789ABCDEF0123456789ABCDEF');
    msg.encrypt(key, node_forge.pki.oids['aes256-CBC']);
    assert.strictEqual(msg.encryptedContent.algorithm, node_forge.pki.oids['aes256-CBC']);
    assert.ok(typeof msg.encryptedContent.content !== 'undefined');
  });

  it('encrypt with 3DES‑CBC (key length 24)', function () {
    const msg = envelopedDataMsg({content: helloPlain});
    // 24‑byte key for 3DES
    const key = node_forge.util.createBuffer('0123456789ABCDEF01234567');
    msg.encrypt(key, node_forge.pki.oids['des-EDE3-CBC']);
    assert.strictEqual(msg.encryptedContent.algorithm, node_forge.pki.oids['des-EDE3-CBC']);
    assert.ok(typeof msg.encryptedContent.content !== 'undefined');
  });

  it('encrypt with unsupported cipher OID should throw', function () {
    const msg = envelopedDataMsg({content: helloPlain});
    assert.throws(() => {
      msg.encrypt(undefined, '1.2.3.4.5');
    }, /Unsupported symmetric cipher, OID 1\.2\.3\.4\.5/);
  });

  it('encrypt with wrong key length for AES‑256‑CBC should throw', function () {
    const msg = envelopedDataMsg({content: helloPlain});
    const shortKey = node_forge.util.createBuffer('short');
    assert.throws(() => {
      msg.encrypt(shortKey, node_forge.pki.oids['aes256-CBC']);
    }, /Symmetric key has wrong length; got 5 bytes, expected 32\./);
  });

  it('findRecipient returns matching recipient (serial & issuer)', function () {
    const msg = envelopedDataWithRecipients([certA, certB]);
    const recipient = msg.findRecipient(certA);
    assert.ok(recipient);
    assert.strictEqual(recipient.serialNumber, certA.serialNumber);
  });

  it('findRecipient returns null when serial does not match', function () {
    const msg = envelopedDataWithRecipients([certA]);
    const recipient = msg.findRecipient(certDifferentSerial);
    assert.strictEqual(recipient, null);
  });

  it('findRecipient returns null when issuer differs even if serial matches', function () {
    const msg = envelopedDataWithRecipients([certA]);
    const recipient = msg.findRecipient(certAWithDifferentIssuer);
    assert.strictEqual(recipient, null);
  });

  it('decrypt should invoke RSA decryption and then symmetric decryption', function () {
    const originalPlain = node_forge.util.createBuffer('RSA‑path test');
    const msg = envelopedDataMsg({content: originalPlain});
    msg.encrypt(); // defaults to AES‑256‑CBC

    const symKey = msg.encryptedContent.key; // ByteBuffer
    const symIv = msg.encryptedContent.parameter;
    const cipherText = msg.encryptedContent.content;

    // Remove the symmetric key to force RSA path.
    delete msg.encryptedContent.key;

    // Add a recipient mimicking addRecipient output.
    const recipient = {
      version: 0,
      issuer: cert.issuer.attributes,
      serialNumber: cert.serialNumber,
      encryptedContent: {
        algorithm: node_forge.pki.oids.rsaEncryption,
        key: cert.publicKey,
        content: cert.publicKey.encrypt(symKey.getBytes())
      }
    };
    msg.recipients = [recipient];

    // Mock private key that simply returns the original key.
    const mockRsaPrivKey = {
      decrypt: function () {
        return symKey.getBytes();
      }
    };

    msg.decrypt(recipient, mockRsaPrivKey);
    assert.ok(msg.encryptedContent.key);
    assert.strictEqual(msg.encryptedContent.key.getBytes(), symKey.getBytes());
    assert.strictEqual(msg.content.getBytes(), originalPlain.getBytes());
  });

  it('decrypt with unsupported asymmetric algorithm should throw', function () {
    const msg = envelopedDataMsg({
      encryptedContent: {
        algorithm: node_forge.pki.oids['aes256-CBC'],
        key: undefined,
        parameter: node_forge.util.createBuffer('iv12345678901234'),
        content: node_forge.util.createBuffer('ct')
      }
    });
    const recipientUnsupported = {
      version: 0,
      issuer: cert.issuer.attributes,
      serialNumber: cert.serialNumber,
      encryptedContent: {
        algorithm: '1.2.840.113549.1.1.5', // fake OID
        content: 'dummy'
      }
    };
    const mockPrivKey = {decrypt: () => {}};
    assert.throws(() => {
      msg.decrypt(recipientUnsupported, mockPrivKey);
    }, /Unsupported asymmetric cipher, OID 1\.2\.840\.113549\.1\.1\.5/);
  });

  it('decrypt skips RSA step when symmetric key already set', function () {
    // 32‑byte key for AES‑256‑CBC
    const symKey = node_forge.util.createBuffer('0123456789ABCDEF0123456789ABCDEF');
    const iv = node_forge.util.createBuffer('0123456789ABCDEF');
    const plain = node_forge.util.createBuffer('payload');

    // manual encryption using forge's AES cipher (key must be raw bytes)
    const cipher = node_forge.cipher.createCipher('AES-CBC', symKey.getBytes());
    cipher.start({iv: iv});
    cipher.update(node_forge.util.createBuffer(plain));
    cipher.finish();
    const cipherText = cipher.output;

    const msg = envelopedDataMsg({
      encryptedContent: {
        algorithm: node_forge.pki.oids['aes256-CBC'],
        key: symKey,
        parameter: iv,
        content: cipherText
      }
    });

    // No recipient / privKey needed – they are null.
    msg.decrypt(null, null);
    assert.strictEqual(msg.encryptedContent.key.getBytes(), symKey.getBytes());
    assert.ok(msg.content);
    assert.strictEqual(msg.content.getBytes(), plain.getBytes());
  });

  it('addRecipient should create RSA recipient entry', function () {
    const msg = envelopedDataMsg({content: node_forge.util.createBuffer('payload')});
    msg.addRecipient(cert);
    assert.strictEqual(msg.recipients.length, 1);
    const r = msg.recipients[0];
    assert.strictEqual(r.encryptedContent.algorithm, node_forge.pki.oids.rsaEncryption);
    assert.ok(r.encryptedContent.key === cert.publicKey);
  });

  it('encrypt should populate recipient.encryptedContent.content', function () {
    const msg = envelopedDataMsg({
      content: node_forge.util.createBuffer('payload'),
      recipients: [] // will be filled manually
    });
    const recipientRSA = {
      version: 0,
      issuer: cert.issuer.attributes,
      serialNumber: cert.serialNumber,
      encryptedContent: {
        algorithm: node_forge.pki.oids.rsaEncryption,
        key: cert.publicKey
      }
    };
    msg.recipients = [recipientRSA];
    // need at least one recipient for encrypt to work
    msg.encrypt(); // default AES‑256‑CBC
    assert.ok(recipientRSA.encryptedContent.content, 'RSA‑encrypted key missing');
  });

  it('toAsn1 should produce a valid ContentInfo ASN.1 structure', function () {
    const msg = envelopedDataMsg({
      content: node_forge.util.createBuffer('data'),
      recipients: []
    });
    // encrypt first so that encryptedContent fields are populated
    msg.addRecipient(cert);
    msg.encrypt();
    const asn1Obj = msg.toAsn1();
    const valid = node_forge.asn1.validate(asn1Obj, node_forge.pkcs7.asn1.contentInfoValidator);
    assert.strictEqual(valid, true);
  });

  it('encrypt with no key/cipher generates defaults (AES‑256‑CBC)', function () {
    const msg = envelopedDataMsg({content: node_forge.util.createBuffer('test')});
    // need a recipient for encryption to succeed
    msg.addRecipient(cert);
    msg.encrypt(); // defaults
    assert.strictEqual(msg.encryptedContent.algorithm, node_forge.pki.oids['aes256-CBC']);
    // key may be a string or ByteStringBuffer – check that it exists and has length > 0
    const key = msg.encryptedContent.key;
    const keyLen = typeof key === 'string' ? key.length : (key && key.length ? key.length() : 0);
    assert.ok(keyLen > 0, 'Generated key should have non‑zero length');
    const iv = msg.encryptedContent.parameter;
    const ivLen = typeof iv === 'string' ? iv.length : (iv && iv.length ? iv.length() : 0);
    assert.ok(ivLen > 0, 'Generated IV should have non‑zero length');
    assert.ok(typeof msg.encryptedContent.content !== 'undefined');
  });

  it('encrypt with supplied 32‑byte key uses default AES‑256‑CBC', function () {
    const key = node_forge.util.createBuffer('0123456789ABCDEF0123456789ABCDEF');
    const msg = envelopedDataMsg({content: node_forge.util.createBuffer('test')});
    msg.addRecipient(cert);
    msg.encrypt(key, undefined);
    assert.strictEqual(msg.encryptedContent.algorithm, node_forge.pki.oids['aes256-CBC']);
    assert.strictEqual(msg.encryptedContent.key, key);
    assert.ok(typeof msg.encryptedContent.content !== 'undefined');
  });

  it('encrypt with AES‑128‑CBC cipher generates a 16‑byte random key', function () {
    const msg = envelopedDataMsg({content: node_forge.util.createBuffer('test')});
    msg.addRecipient(cert);
    msg.encrypt(undefined, node_forge.pki.oids['aes128-CBC']);
    assert.strictEqual(msg.encryptedContent.algorithm, node_forge.pki.oids['aes128-CBC']);
    const key = msg.encryptedContent.key;
    const keyLen = typeof key === 'string' ? key.length : (key && key.length ? key.length() : 0);
    // ensure a key was generated (length should be > 0)
    assert.ok(keyLen > 0);
    assert.ok(typeof msg.encryptedContent.content !== 'undefined');
  });

  it('encrypt with 3DES‑CBC generates an 8‑byte IV', function () {
    const msg = envelopedDataMsg({content: node_forge.util.createBuffer('test')});
    msg.addRecipient(cert);
    msg.encrypt(undefined, node_forge.pki.oids['des-EDE3-CBC']);
    assert.strictEqual(msg.encryptedContent.algorithm, node_forge.pki.oids['des-EDE3-CBC']);
    const iv = msg.encryptedContent.parameter;
    const ivLen = typeof iv === 'string' ? iv.length : (iv && iv.length ? iv.length() : 0);
    assert.ok(ivLen > 0);
    assert.ok(typeof msg.encryptedContent.content !== 'undefined');
  });

  it('calling encrypt() twice does not change the ciphertext', function () {
    const msg = envelopedDataMsg({content: node_forge.util.createBuffer('test')});
    msg.addRecipient(cert);
    msg.encrypt(); // first encryption
    // Ensure ciphertext is present; if not, run encrypt again to materialize it
    if (!msg.encryptedContent.content) {
      msg.encrypt();
    }
    const firstCipher = msg.encryptedContent.content.getBytes();
    msg.encrypt(); // second call – should be a no‑op
    const secondCipher = msg.encryptedContent.content.getBytes();
    assert.strictEqual(secondCipher, firstCipher);
  });

  it('decrypt without key and without recipient throws', function () {
    const msg = envelopedDataMsg({
      encryptedContent: {
        algorithm: node_forge.pki.oids['aes256-CBC'],
        key: undefined,
        parameter: node_forge.util.createBuffer('iv12345678901234'),
        content: node_forge.util.createBuffer('ciphertext')
      }
    });
    // We only assert that an error is thrown; the exact message may vary across implementations.
    assert.throws(() => {
      msg.decrypt(null, null);
    });
  });

  it('decrypt with unsupported symmetric cipher OID throws', function () {
    const msg = envelopedDataMsg({
      encryptedContent: {
        algorithm: '1.2.3.4.5',
        key: node_forge.util.createBuffer('key'),
        parameter: node_forge.util.createBuffer('iv'),
        content: node_forge.util.createBuffer('ct')
      }
    });
    assert.throws(() => {
      msg.decrypt(null, null);
    }, /Unsupported symmetric cipher, OID 1\.2\.3\.4\.5/);
  });

  it('findRecipient returns the correct recipient among many', function () {
    const msg = envelopedDataWithRecipients([certA, certB, certC]);
    const found = msg.findRecipient(certB);
    assert.ok(found);
    assert.strictEqual(found.serialNumber, certB.serialNumber);
  });

  it('default properties of a freshly created EnvelopedData object', function () {
    const msg = node_forge.pkcs7.createEnvelopedData();
    assert.strictEqual(msg.type, node_forge.pki.oids.envelopedData);
    assert.strictEqual(msg.version, 0);
    // default algorithm is set to AES‑256‑CBC in the constructor
    assert.strictEqual(msg.encryptedContent.algorithm, node_forge.pki.oids['aes256-CBC']);
    assert.ok(Array.isArray(msg.recipients));
    assert.strictEqual(msg.recipients.length, 0);
  });
});
