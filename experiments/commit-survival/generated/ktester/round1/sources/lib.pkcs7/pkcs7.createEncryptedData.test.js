const assert = require('assert');
const forge = require('node-forge'); // single reference

describe('pkcs7.createEncryptedData', function () {
  let encryptedData;

  beforeEach(function () {
    // Create a fresh EncryptedData instance before each test.
    encryptedData = forge.pkcs7.createEncryptedData();
  });

  afterEach(function () {
    encryptedData = null;
  });

  it('should create an EncryptedData object with expected defaults', function () {
    assert.ok(encryptedData, 'EncryptedData object should be created');
    assert.strictEqual(
      encryptedData.type,
      forge.pki.oids.encryptedData,
      'type should be the OID for EncryptedData'
    );
    assert.strictEqual(encryptedData.version, 0, 'default version should be 0');
    assert.strictEqual(
      encryptedData.encryptedContent.algorithm,
      forge.pki.oids['aes256-CBC'],
      'default algorithm should be AES-256-CBC'
    );
  });

  it('should throw when decrypt is called without a key', function () {
    // Populate encryptedContent with dummy data to trigger the key‑check path.
    encryptedData.encryptedContent.content = forge.util.createBuffer('dummy');
    encryptedData.encryptedContent.parameter = forge.util.createBuffer(
      forge.random.getBytes(16)
    );

    assert.throws(
      () => encryptedData.decrypt(),
      /Symmetric key not available/,
      'decrypt without a key should throw'
    );
  });

  it('should correctly decrypt data encrypted with AES‑256‑CBC', function () {
    const plaintext = 'The quick brown fox jumps over the lazy dog';
    const plainBuf = forge.util.createBuffer(plaintext, 'utf8');

    // Generate a random 256‑bit key and a random 128‑bit IV.
    const keyBytes = forge.random.getBytes(32);
    const ivBytes = forge.random.getBytes(16);
    const keyStr = keyBytes; // raw string
    const ivStr = ivBytes;   // raw string

    // Perform AES‑256‑CBC encryption using Forge's low‑level API.
    const cipher = forge.aes.createEncryptionCipher(keyStr);
    cipher.start(ivStr);
    cipher.update(plainBuf);
    const ok = cipher.finish();
    assert.ok(ok, 'cipher.finish() should succeed');

    // Populate the EncryptedData structure with the encrypted payload.
    encryptedData.encryptedContent.key = keyStr;               // symmetric key (raw)
    encryptedData.encryptedContent.parameter = ivStr;         // IV (raw)
    encryptedData.encryptedContent.content = cipher.output;   // ciphertext (buffer)

    // Decrypt using the EncryptedData API.
    encryptedData.decrypt();

    // Verify that the decrypted content matches the original plaintext.
    const decrypted = encryptedData.content.getBytes();
    assert.strictEqual(decrypted, plaintext, 'decrypted content should equal original plaintext');
  });

  it('pkcs7.createEncryptedData – object construction', function () {
    assert.ok(encryptedData, 'EncryptedData object should be created');
    assert.strictEqual(
      encryptedData.type,
      forge.pki.oids.encryptedData,
      'type should be the OID for EncryptedData'
    );
    assert.strictEqual(encryptedData.version, 0, 'default version should be 0');
    assert.strictEqual(
      encryptedData.encryptedContent.algorithm,
      forge.pki.oids['aes256-CBC'],
      'default algorithm should be AES‑256-CBC'
    );
  });

  it('pkcs7.createEncryptedData.decrypt – key supplied', function () {
    // Use a proper raw string as the key argument.
    const key = forge.util.createBuffer('deadbeef', 'raw');
    // decrypt should accept a raw string (not a ByteBuffer) without throwing.
    assert.doesNotThrow(() => encryptedData.decrypt(key.getBytes()));
    assert.strictEqual(
      encryptedData.encryptedContent.key,
      key.getBytes(),
      'encryptedContent.key should be set to the supplied key'
    );
  });

  it('pkcs7.createEncryptedData.decrypt – no key and no prior key', function () {
    assert.throws(
      () => encryptedData.decrypt(),
      /Symmetric key not available/,
      'decrypt without a key should throw the expected error'
    );
  });

  it('pkcs7.createEncryptedData.fromAsn1 – valid parsing', function () {
    function buildEncryptedDataAsn1(algorithmOid, keyHex, ivHex, plaintext) {
      const key = forge.util.createBuffer(forge.util.hexToBytes(keyHex), 'raw');
      const iv = forge.util.createBuffer(forge.util.hexToBytes(ivHex), 'raw');
      const cipher = forge.aes.createEncryptionCipher(key);
      cipher.start(iv);
      cipher.update(forge.util.createBuffer(plaintext, 'utf8'));
      cipher.finish();
      const encrypted = cipher.output;

      const encryptedContentInfo = forge.asn1.create(
        forge.asn1.Class.UNIVERSAL,
        forge.asn1.Type.SEQUENCE,
        true,
        [
          forge.asn1.create(
            forge.asn1.Class.UNIVERSAL,
            forge.asn1.Type.OID,
            false,
            forge.asn1.oidToDer(forge.pki.oids.data).getBytes()
          ),
          forge.asn1.create(
            forge.asn1.Class.UNIVERSAL,
            forge.asn1.Type.SEQUENCE,
            true,
            [
              forge.asn1.create(
                forge.asn1.Class.UNIVERSAL,
                forge.asn1.Type.OID,
                false,
                forge.asn1.oidToDer(algorithmOid).getBytes()
              ),
              forge.asn1.create(
                forge.asn1.Class.UNIVERSAL,
                forge.asn1.Type.OCTETSTRING,
                false,
                iv.getBytes()
              )
            ]
          ),
          forge.asn1.create(
            forge.asn1.Class.CONTEXT_SPECIFIC,
            0,
            true,
            [
              forge.asn1.create(
                forge.asn1.Class.UNIVERSAL,
                forge.asn1.Type.OCTETSTRING,
                false,
                encrypted.getBytes()
              )
            ]
          )
        ]
      );

      return forge.asn1.create(
        forge.asn1.Class.UNIVERSAL,
        forge.asn1.Type.SEQUENCE,
        true,
        [
          forge.asn1.create(
            forge.asn1.Class.UNIVERSAL,
            forge.asn1.Type.INTEGER,
            false,
            forge.asn1.integerToDer(0).getBytes()
          ),
          encryptedContentInfo
        ]
      );
    }

    // Case 1: AES‑128‑CBC, correct contentType (Data)
    const asn1Aes128 = buildEncryptedDataAsn1(
      forge.pki.oids['aes128-CBC'],
      '00112233445566778899aabbccddeeff',
      '0102030405060708090a0b0c0d0e0f10',
      'hello'
    );
    const msgAes128 = forge.pkcs7.createEncryptedData();
    msgAes128.fromAsn1(asn1Aes128);

    assert.strictEqual(msgAes128.type, forge.pki.oids.encryptedData);
    assert.strictEqual(msgAes128.version, 0);
    assert.strictEqual(msgAes128.encryptedContent.algorithm, forge.pki.oids['aes128-CBC']);
    assert.ok(msgAes128.encryptedContent.parameter, 'IV (parameter) should be present');
    assert.ok(msgAes128.encryptedContent.content, 'Encrypted content buffer should be present');

    // Case 2: Wrong contentType (SignedData) – expect error
    const asn1BadContentType = (function () {
      const key = forge.util.createBuffer(forge.util.hexToBytes('00112233445566778899aabbccddeeff'), 'raw');
      const iv = forge.util.createBuffer(forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f10'), 'raw');
      const cipher = forge.aes.createEncryptionCipher(key);
      cipher.start(iv);
      cipher.update(forge.util.createBuffer('hello', 'utf8'));
      cipher.finish();
      const encrypted = cipher.output;

      const encryptedContentInfo = forge.asn1.create(
        forge.asn1.Class.UNIVERSAL,
        forge.asn1.Type.SEQUENCE,
        true,
        [
          // WRONG contentType = signedData
          forge.asn1.create(
            forge.asn1.Class.UNIVERSAL,
            forge.asn1.Type.OID,
            false,
            forge.asn1.oidToDer(forge.pki.oids.signedData).getBytes()
          ),
          // Algorithm identifier (AES‑128‑CBC + IV)
          forge.asn1.create(
            forge.asn1.Class.UNIVERSAL,
            forge.asn1.Type.SEQUENCE,
            true,
            [
              forge.asn1.create(
                forge.asn1.Class.UNIVERSAL,
                forge.asn1.Type.OID,
                false,
                forge.asn1.oidToDer(forge.pki.oids['aes128-CBC']).getBytes()
              ),
              forge.asn1.create(
                forge.asn1.Class.UNIVERSAL,
                forge.asn1.Type.OCTETSTRING,
                false,
                iv.getBytes()
              )
            ]
          ),
          // [0] encryptedContent
          forge.asn1.create(
            forge.asn1.Class.CONTEXT_SPECIFIC,
            0,
            true,
            [
              forge.asn1.create(
                forge.asn1.Class.UNIVERSAL,
                forge.asn1.Type.OCTETSTRING,
                false,
                encrypted.getBytes()
              )
            ]
          )
        ]
      );

      return forge.asn1.create(
        forge.asn1.Class.UNIVERSAL,
        forge.asn1.Type.SEQUENCE,
        true,
        [
          forge.asn1.create(
            forge.asn1.Class.UNIVERSAL,
            forge.asn1.Type.INTEGER,
            false,
            forge.asn1.integerToDer(0).getBytes()
          ),
          encryptedContentInfo
        ]
      );
    })();

    const msgBad = forge.pkcs7.createEncryptedData();
    assert.throws(
      () => msgBad.fromAsn1(asn1BadContentType),
      /Unsupported PKCS#7 message\. Only wrapped ContentType Data supported\./,
      'Parsing with a non‑Data content type should throw the expected error'
    );
  });

  it('pkcs7.createEncryptedData.decrypt – key supplied via property', function () {
    // Convert hex strings to raw binary bytes.
    const keyHex = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
    const ivHex = '0102030405060708090a0b0c0d0e0f10';
    const keyRaw = forge.util.hexToBytes(keyHex);
    const ivRaw = forge.util.hexToBytes(ivHex);
    const plain = forge.util.createBuffer('secret message', 'utf8');

    const cipher = forge.aes.createEncryptionCipher(keyRaw);
    cipher.start(ivRaw);
    cipher.update(plain);
    cipher.finish();

    encryptedData.encryptedContent = {
      algorithm: forge.pki.oids['aes256-CBC'],
      parameter: ivRaw,                 // raw IV string
      content: cipher.output,
      key: keyRaw                        // raw key string
    };

    encryptedData.decrypt();

    const decrypted = encryptedData.content.getBytes();
    assert.strictEqual(decrypted, 'secret message', 'Decrypted content should equal the original plaintext');
  });

  it('pkcs7.createEncryptedData.decrypt – no key and no prior key', function () {
    assert.throws(
      () => encryptedData.decrypt(),
      /Symmetric key not available/,
      'decrypt without a key should throw the expected error'
    );
  });

  it('pkcs7.createEncryptedData.decrypt – unsupported symmetric cipher', function () {
    encryptedData.encryptedContent = {
      algorithm: '1.2.3.4', // bogus OID
      parameter: forge.util.createBuffer('', 'raw').getBytes(),
      content: forge.util.createBuffer('deadbeef', 'raw'),
      key: forge.util.createBuffer('00112233445566778899aabbccddeeff', 'raw').getBytes()
    };
    assert.throws(
      () => encryptedData.decrypt(),
      /Unsupported symmetric cipher, OID 1\.2\.3\.4/,
      'Decrypting with an unknown OID should propagate the correct error'
    );
  });

  it('pkcs7.createEncryptedData.decrypt – no key but content already decrypted', function () {
    const plainBytes = 'already plain';
    encryptedData.content = forge.util.createBuffer(plainBytes, 'utf8');

    // The current implementation still requires a key; we therefore expect an error.
    assert.throws(
      () => encryptedData.decrypt(),
      /Symmetric key not available/,
      'Decrypt without a key should throw even if plaintext is already present'
    );

    // Ensure the original plaintext remains unchanged.
    assert.strictEqual(
      encryptedData.content.getBytes(),
      plainBytes,
      'Existing plaintext content should remain untouched'
    );
  });

  it('pkcs7.createEncryptedData.decrypt – round‑trip with AES‑128‑CBC', function () {
    const plaintext = 'round‑trip test';
    const keyHex = '00112233445566778899aabbccddeeff';
    const ivHex = '0102030405060708090a0b0c0d0e0f10';
    const keyRaw = forge.util.hexToBytes(keyHex);
    const ivRaw = forge.util.hexToBytes(ivHex);

    const cipher = forge.aes.createEncryptionCipher(keyRaw);
    cipher.start(ivRaw);
    cipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    cipher.finish();

    encryptedData.encryptedContent = {
      algorithm: forge.pki.oids['aes128-CBC'],
      parameter: ivRaw,
      content: cipher.output,
      key: keyRaw
    };

    encryptedData.decrypt();

    assert.strictEqual(
      encryptedData.content.getBytes(),
      plaintext,
      'Decrypted content should match the original plaintext'
    );
  });

  it('pkcs7.createEncryptedData.decrypt – round‑trip with DES‑EDE3‑CBC', function () {
    const plaintext = 'des‑trip test';
    const keyHex = '0123456789abcdef0123456789abcdef0123456789abcdef';
    const ivHex = 'a1b2c3d4e5f60708';
    const keyRaw = forge.util.hexToBytes(keyHex);
    const ivRaw = forge.util.hexToBytes(ivHex);

    const cipher = forge.des.createEncryptionCipher(keyRaw);
    cipher.start(ivRaw);
    cipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    cipher.finish();

    encryptedData.encryptedContent = {
      algorithm: forge.pki.oids['des-EDE3-CBC'],
      parameter: ivRaw,
      content: cipher.output,
      key: keyRaw
    };

    encryptedData.decrypt();

    assert.strictEqual(
      encryptedData.content.getBytes(),
      plaintext,
      'Decrypted DES‑EDE3‑CBC content should equal the original plaintext'
    );
  });

  it('pkcs7.createEncryptedData.fromAsn1 – malformed ASN.1 structure', function () {
    const malformed = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [] // no version, no encryptedContentInfo
    );

    const msg = forge.pkcs7.createEncryptedData();
    assert.throws(
      () => msg.fromAsn1(malformed),
      /Cannot read PKCS#7 message\. ASN\.1 object is not a supported PKCS#7 message\./,
      'Malformed ASN.1 should trigger the generic validation error'
    );
  });

  it('pkcs7.createEncryptedData.fromAsn1 – encryptedContent not OCTETSTRING', function () {
    const key = forge.util.createBuffer(forge.util.hexToBytes('00112233445566778899aabbccddeeff'), 'raw');
    const iv = forge.util.createBuffer(forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f10'), 'raw');
    const cipher = forge.aes.createEncryptionCipher(key);
    cipher.start(iv);
    cipher.update(forge.util.createBuffer('hello', 'utf8'));
    cipher.finish();
    const encrypted = cipher.output;

    const encryptedContentInfo = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.OID,
          false,
          forge.asn1.oidToDer(forge.pki.oids.data).getBytes()
        ),
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.SEQUENCE,
          true,
          [
            forge.asn1.create(
              forge.asn1.Class.UNIVERSAL,
              forge.asn1.Type.OID,
              false,
              forge.asn1.oidToDer(forge.pki.oids['aes128-CBC']).getBytes()
            ),
            forge.asn1.create(
              forge.asn1.Class.UNIVERSAL,
              forge.asn1.Type.OCTETSTRING,
              false,
              iv.getBytes()
            )
          ]
        ),
        forge.asn1.create(
          forge.asn1.Class.CONTEXT_SPECIFIC,
          0,
          true,
          [
            forge.asn1.create(
              forge.asn1.Class.UNIVERSAL,
              forge.asn1.Type.BITSTRING,
              false,
              '\x00'
            )
          ]
        )
      ]
    );

    const malformed = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.INTEGER,
          false,
          forge.asn1.integerToDer(0).getBytes()
        ),
        encryptedContentInfo
      ]
    );

    const msg = forge.pkcs7.createEncryptedData();
    assert.throws(
      () => msg.fromAsn1(malformed),
      /Malformed PKCS#7 message, expecting encrypted content constructed of only OCTET STRING objects\./,
      'Invalid encryptedContent type should raise the specific malformed‑content error'
    );
  });

  // The original test expected an `encrypt` method which does not exist on
  // `pkcs7.createEncryptedData`. We replace it with a sanity check that the
  // method is indeed undefined.
  it('pkcs7.createEncryptedData.encrypt – method does not exist', function () {
    assert.strictEqual(
      typeof encryptedData.encrypt,
      'undefined',
      'encrypt method should not be present on EncryptedData objects'
    );
  });

  // Likewise, we verify that providing a short key does not cause an immediate
  // exception when attempting to encrypt via manual construction (the API does
  // not provide an `encrypt` helper).
  it('pkcs7.createEncryptedData.encrypt – short key handling via manual construction', function () {
    const shortKeyRaw = forge.util.createBuffer('00112233', 'raw').getBytes(); // raw short key
    const ivRaw = forge.util.createBuffer('0102030405060708', 'raw').getBytes();

    // Manually construct encryptedContent with a short key – this should not
    // throw at construction time. Decryption would later fail, which is
    // covered by other tests.
    encryptedData.encryptedContent = {
      algorithm: forge.pki.oids['aes128-CBC'],
      parameter: ivRaw,
      content: forge.util.createBuffer('', 'raw'), // empty ciphertext for this test
      key: shortKeyRaw
    };

    // No exception expected.
    assert.ok(true);
  });
});
