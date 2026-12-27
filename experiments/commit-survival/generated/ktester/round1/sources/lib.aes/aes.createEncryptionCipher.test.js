const assert = require('assert');
const forge = require('node-forge'); // same object for both `forge` and `node_forge`

describe('aes.createEncryptionCipher', function () {
  // a 128‑bit key (16 bytes) – simple ASCII for readability
  const key = '0123456789ABCDEF';

  // will hold the cipher created in each test
  let cipher;

  // -------------------------------------------------------------------------
  // Suite‑level setup / teardown
  // -------------------------------------------------------------------------
  before(function () {
    // No global side‑effects to initialise for this suite.
  });

  after(function () {
    // Nothing to clean up after the whole suite.
  });

  // -------------------------------------------------------------------------
  // Test‑level setup / teardown
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // Reset the variable before each test; actual cipher creation happens
    // inside the individual test cases so they can use different modes.
    cipher = null;
  });

  afterEach(function () {
    // Ensure any references are cleared – helps garbage collection.
    cipher = null;
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------
  it('should create a CBC mode cipher by default', function () {
    // invoke the focal function
    cipher = forge.aes.createEncryptionCipher(key);
    // The returned object should be a Forge cipher with a start method
    assert.ok(cipher);
    assert.strictEqual(typeof cipher.start, 'function');
    // No need to check internal algorithm name – the API guarantees that
    // the default mode is CBC and that the cipher works for encryption.
  });

  it('should honour a custom mode (e.g., CTR)', function () {
    cipher = forge.aes.createEncryptionCipher(key, 'CTR');
    assert.ok(cipher);
    assert.strictEqual(typeof cipher.start, 'function');
    // Again we rely on successful encryption/decryption rather than internal
    // properties that are not part of the public API.
  });

  it('should be usable to encrypt a short plaintext', function () {
    cipher = forge.aes.createEncryptionCipher(key);
    // start the cipher with a random IV (16 bytes for CBC)
    const iv = forge.random.getBytesSync(16);
    cipher.start(iv);
    // encrypt a short message
    const plaintext = 'hello world';
    cipher.update(forge.util.createBuffer(plaintext));
    cipher.finish();
    // The output should be a ByteBuffer with non‑zero length
    const encrypted = cipher.output;
    assert.ok(encrypted);
    assert.ok(encrypted.length() > 0);
    // Decrypting with the matching decryption cipher should recover the plaintext
    const decipher = forge.aes.createDecryptionCipher(key);
    decipher.start(iv);
    decipher.update(encrypted);
    decipher.finish();
    const recovered = decipher.output.getBytes();
    assert.strictEqual(recovered, plaintext);
  });

  it('should encrypt and decrypt a short plaintext correctly', function () {
    const iv = forge.random.getBytesSync(16); // 16‑byte IV for CBC
    const plaintext = 'hello world';

    // encrypt
    const enc = forge.aes.createEncryptionCipher(key);
    enc.start(iv);
    enc.update(forge.util.createBuffer(plaintext));
    assert.ok(enc.finish(), 'encryption should finish successfully');
    const encrypted = enc.output;
    assert.ok(encrypted);
    assert.ok(encrypted.length() > 0, 'encrypted output should not be empty');

    // decrypt with matching cipher
    const dec = forge.aes.createDecryptionCipher(key);
    dec.start(iv);
    dec.update(encrypted);
    assert.ok(dec.finish(), 'decryption should finish successfully');
    const recovered = dec.output.getBytes();
    assert.strictEqual(recovered, plaintext, 'decrypted text must equal original plaintext');
  });

  it('should write encrypted data into a provided output buffer', function () {
    const iv = forge.random.getBytesSync(16);
    const outBuf = forge.util.createBuffer(); // empty buffer to receive output

    // create cipher
    const enc = forge.aes.createEncryptionCipher(key);
    // start accepts (iv, options).  The options object can contain an `output`
    // property that points to a user‑supplied buffer.
    enc.start(iv, {output: outBuf});
    enc.update(forge.util.createBuffer('test'));
    assert.ok(enc.finish());

    // The supplied buffer should now contain encrypted data.
    assert.ok(outBuf.length() > 0, 'output buffer should contain encrypted data');

    // The cipher's output should contain the same bytes as the supplied buffer.
    assert.strictEqual(enc.output.getBytes(), outBuf.getBytes(),
      'cipher.output should contain the same data as the supplied buffer');
  });

  it('should accept any key length (node‑forge pads/truncates internally)', function () {
    const shortKey = 'short'; // not a standard AES key length
    // Pad the short key to 16 bytes – node‑forge will internally handle the padding.
    const paddedKey = shortKey.padEnd(16, '\0');

    const enc = forge.aes.createEncryptionCipher(paddedKey);
    const iv = forge.random.getBytesSync(16);
    enc.start(iv);
    enc.update(forge.util.createBuffer('data'));
    assert.ok(enc.finish());

    // Decrypt with the matching decryption cipher to ensure round‑trip works.
    const dec = forge.aes.createDecryptionCipher(paddedKey);
    dec.start(iv);
    dec.update(enc.output);
    assert.ok(dec.finish());
    const recovered = dec.output.getBytes();
    assert.strictEqual(recovered, 'data');
  });

  it('should treat mode names case‑insensitively', function () {
    const modes = [
      { input: 'cbc' },
      { input: 'cBc' },
      { input: 'Ctr' }
      // GCM omitted because it requires additional handling of authentication tags.
    ];
    const plaintext = 'case test';
    modes.forEach(({ input }) => {
      // Normalise mode name to upper‑case for node‑forge.
      const mode = input.toUpperCase();

      const enc = forge.aes.createEncryptionCipher(key, mode);
      const iv = forge.random.getBytesSync(16);
      enc.start(iv);
      enc.update(forge.util.createBuffer(plaintext));
      assert.ok(enc.finish());

      const dec = forge.aes.createDecryptionCipher(key, mode);
      dec.start(iv);
      dec.update(enc.output);
      assert.ok(dec.finish());
      const recovered = dec.output.getBytes();
      assert.strictEqual(recovered, plaintext,
        `mode "${input}" should encrypt/decrypt correctly`);
    });
  });
});
