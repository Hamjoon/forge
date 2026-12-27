const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs7.createEncryptedData', function () {
  // The forge namespace is used throughout the tests
  const forge = node_forge;
  const p7 = forge.pkcs7;

  // Helper to generate a ByteBuffer with random bytes
  function randomBuffer(len) {
    return forge.util.createBuffer(forge.random.getBytesSync(len));
  }

  // Helper to encrypt plaintext for a given symmetric cipher OID and key
  function encryptForTest(oid, key, plain) {
    // `key` is expected to be a ByteBuffer
    const clearBuf = forge.util.createBuffer(plain, 'utf8');
    const iv = forge.util.createBuffer(forge.random.getBytesSync(16));
    const cipher = forge.aes.createEncryptionCipher(key);
    cipher.start(iv);
    cipher.update(clearBuf);
    cipher.finish();
    return {
      parameter: iv,
      content: cipher.output
    };
  }

  let encryptedData;

  before(function () {
    // nothing to set up globally
  });

  beforeEach(function () {
    // create a fresh EncryptedData object before each test
    encryptedData = p7.createEncryptedData();
  });

  afterEach(function () {
    // clear reference
    encryptedData = null;
  });

  after(function () {
    // nothing to tear down
  });

  it('should create an EncryptedData object with correct defaults', function () {
    assert.ok(encryptedData);
    // type should be the OID for encryptedData
    assert.strictEqual(encryptedData.type, forge.pki.oids.encryptedData);
    // version defaults to 0
    assert.strictEqual(encryptedData.version, 0);
    // default algorithm is AES-256-CBC
    assert.strictEqual(
      encryptedData.encryptedContent.algorithm,
      forge.pki.oids['aes256-CBC']
    );
  });

  it('should throw when decrypt is called without a key', function () {
    // No encryptedContent.key is set – decrypt must fail
    assert.throws(() => {
      encryptedData.decrypt();
    }, /Symmetric key not available/);
  });

  it('should encrypt and decrypt data correctly using AES-256-CBC', function () {
    // ----- prepare clear text -----
    const clearText = 'Hello, Forge!';
    const clearBuffer = forge.util.createBuffer(clearText, 'utf8');

    // ----- generate symmetric key and IV -----
    const keyBytes = forge.random.getBytesSync(32); // 256‑bit key
    const ivBytes = forge.random.getBytesSync(16); // 128‑bit IV

    const keyBuffer = forge.util.createBuffer(keyBytes);
    const ivBuffer = forge.util.createBuffer(ivBytes);

    // ----- encrypt the clear text -----
    const encryptCipher = forge.aes.createEncryptionCipher(keyBuffer);
    encryptCipher.start(ivBuffer);
    encryptCipher.update(clearBuffer);
    const ok = encryptCipher.finish();
    assert.ok(ok, 'AES encryption should finish successfully');

    const encryptedContent = encryptCipher.output; // ByteBuffer

    // ----- populate the EncryptedData object -----
    encryptedData.encryptedContent = {
      algorithm: forge.pki.oids['aes256-CBC'],
      key: keyBuffer,          // store the key for later decryption
      parameter: ivBuffer,     // IV (parameter)
      content: encryptedContent
    };

    // ----- decrypt using the stored key -----
    encryptedData.decrypt(); // should populate encryptedData.content

    // ----- verify the decrypted content matches the original -----
    assert.ok(encryptedData.content, 'Decrypted content should be present');
    const decrypted = encryptedData.content.getBytes();
    assert.strictEqual(decrypted, clearText);
  });

  it('should accept an explicit key argument to decrypt', function () {
    // ----- same setup as previous test -----
    const clearText = 'Explicit key test';
    const clearBuffer = forge.util.createBuffer(clearText, 'utf8');

    const keyBytes = forge.random.getBytesSync(32);
    const ivBytes = forge.random.getBytesSync(16);
    const keyBuffer = forge.util.createBuffer(keyBytes);
    const ivBuffer = forge.util.createBuffer(ivBytes);

    const encryptCipher = forge.aes.createEncryptionCipher(keyBuffer);
    encryptCipher.start(ivBuffer);
    encryptCipher.update(clearBuffer);
    assert.ok(encryptCipher.finish());

    encryptedData.encryptedContent = {
      algorithm: forge.pki.oids['aes256-CBC'],
      // Do NOT store the key here to test passing it explicitly
      parameter: ivBuffer,
      content: encryptCipher.output
    };

    // ----- decrypt by passing the key explicitly -----
    encryptedData.decrypt(keyBuffer);

    // ----- verify -----
    assert.ok(encryptedData.content);
    const decrypted = encryptedData.content.getBytes();
    assert.strictEqual(decrypted, clearText);
  });

  it('should decrypt correctly using supported symmetric ciphers', function () {
    const plain = 'Test plaintext';
    const algorithms = [
      { name: 'aes256-CBC', oid: forge.pki.oids['aes256-CBC'], keyLen: 32 },
      { name: 'aes128-CBC', oid: forge.pki.oids['aes128-CBC'], keyLen: 16 }
    ];

    algorithms.forEach(({ name, oid, keyLen }) => {
      // fresh EncryptedData for each iteration
      encryptedData = p7.createEncryptedData();

      const key = randomBuffer(keyLen);
      const enc = encryptForTest(oid, key, plain);

      encryptedData.encryptedContent = {
        algorithm: oid,
        key: key,
        parameter: enc.parameter,
        content: enc.content
      };

      encryptedData.decrypt();

      assert.ok(encryptedData.content, `content should be populated for ${name}`);
      const decrypted = encryptedData.content.getBytes();
      assert.strictEqual(decrypted, plain, `decrypted text must match original for ${name}`);
    });
  });

  it('should throw for an unsupported symmetric cipher OID', function () {
    const key = randomBuffer(16);
    // Use a made‑up OID that Forge does not recognise for symmetric ciphers
    const unsupportedOid = '1.2.3.4.5';
    // Populate with dummy encrypted data (just random bytes – decryption will never be reached)
    encryptedData.encryptedContent = {
      algorithm: unsupportedOid,
      key: key,
      parameter: randomBuffer(16),
      content: randomBuffer(16)
    };
    assert.throws(() => encryptedData.decrypt(), /Unsupported symmetric cipher/);
  });

  it('should reuse a pre‑set key when decrypt() is called without arguments', function () {
    const plain = 'Pre‑set‑key‑test';
    const key = randomBuffer(32);
    const enc = encryptForTest(forge.pki.oids['aes256-CBC'], key, plain);

    encryptedData.encryptedContent = {
      algorithm: forge.pki.oids['aes256-CBC'],
      key: key,
      parameter: enc.parameter,
      content: enc.content
    };
    // Now call decrypt with no argument – it should use the stored key
    encryptedData.decrypt();
    assert.ok(encryptedData.content);
    assert.strictEqual(encryptedData.content.getBytes(), plain);
  });

  it('should throw "Symmetric decryption failed." when key length is incorrect', function () {
    const plain = 'Wrong‑length‑key';
    const correctKey = randomBuffer(16); // AES‑128‑CBC correct length
    const enc = encryptForTest(forge.pki.oids['aes128-CBC'], correctKey, plain);

    // Provide a key of the wrong length (e.g., 10 bytes)
    const wrongKey = randomBuffer(10);

    encryptedData.encryptedContent = {
      algorithm: forge.pki.oids['aes128-CBC'],
      key: wrongKey,
      parameter: enc.parameter,
      content: enc.content
    };

    assert.throws(() => encryptedData.decrypt(), /Symmetric decryption failed/);
  });

  it('should not re‑decrypt when content is already present', function () {
    const plain = 'Already‑decrypted';
    const key = randomBuffer(32);
    const enc = encryptForTest(forge.pki.oids['aes256-CBC'], key, plain);

    encryptedData.encryptedContent = {
      algorithm: forge.pki.oids['aes256-CBC'],
      key: key,
      parameter: enc.parameter,
      content: enc.content
    };
    // First successful decryption
    encryptedData.decrypt();
    const firstContent = encryptedData.content.getBytes();

    // Modify the encryptedContent.key to a different buffer (should be ignored)
    encryptedData.encryptedContent.key = randomBuffer(32);
    // Call decrypt again – should short‑circuit without error
    encryptedData.decrypt();
    const secondContent = encryptedData.content.getBytes();

    assert.strictEqual(secondContent, firstContent, 'content must remain unchanged');
  });

  it('should produce the expected plaintext bytes after AES‑256‑CBC decryption', function () {
    const plainHex = 'deadbeef';
    const plain = forge.util.createBuffer(plainHex, 'raw').getBytes(); // convert hex to string
    const key = randomBuffer(32);
    const enc = encryptForTest(forge.pki.oids['aes256-CBC'], key, plain);

    encryptedData.encryptedContent = {
      algorithm: forge.pki.oids['aes256-CBC'],
      key: key,
      parameter: enc.parameter,
      content: enc.content
    };
    encryptedData.decrypt();

    assert.ok(encryptedData.content);
    const gotHex = forge.util.bytesToHex(encryptedData.content.getBytes());
    assert.strictEqual(gotHex, plainHex, 'decrypted content hex must match expected');
  });
});
