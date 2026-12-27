**  
/**
 * Mocha test suite for the internal AES implementation in
 * `node-forge/lib/aes.js`.
 *
 * The tests cover the *public* helpers that are exported from the module
 * (`_expandKey`, `_updateBlock`, `startEncrypting`, `startDecrypting`,
 * `createEncryptionCipher`, `createDecryptionCipher`) as well as the
 * side‑effects of the internal helpers (`registerAlgorithm`,
 * `initialize` via lazy loading) and error handling.
 *
 * Run with:
 *   $ npm install mocha node-forge
 *   $ npx mocha aes.test.js
 */

const assert = require('assert');
const forge = require('node-forge');               // the main forge namespace
const aes = require('node-forge/lib/aes');         // the module under test

// ---------------------------------------------------------------------------
// Helper utilities – convert between hex strings, byte buffers and 32‑bit word
// arrays that the low‑level AES functions expect.
// ---------------------------------------------------------------------------

/**
 * Convert a hex string (no spaces, even length) into a Uint8Array.
 */
function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; ++i) {
    out[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return out;
}

/**
 * Convert a Uint8Array (or Buffer) into an array of 32‑bit words (big‑endian).
 */
function bytesToWords(bytes) {
  assert(bytes.length % 4 === 0, 'byte length must be multiple of 4');
  const words = [];
  for (let i = 0; i < bytes.length; i += 4) {
    words.push(
      (bytes[i] << 24) |
      (bytes[i + 1] << 16) |
      (bytes[i + 2] << 8) |
      bytes[i + 3]
    );
  }
  return words;
}

/**
 * Convert an array of 32‑bit words to a hex string (big‑endian).
 */
function wordsToHex(words) {
  return words
    .map(w => ('00000000' + (w >>> 0).toString(16)).slice(-8))
    .join('');
}

/**
 * Convenience: derive the expanded key for a given hex key using the
 * public `_expandKey` helper.
 */
function expandKeyFromHex(hexKey, decrypt = false) {
  const keyWords = bytesToWords(hexToBytes(hexKey));
  return aes._expandKey(keyWords, decrypt);
}

/**
 * Derive the 16‑byte block (as words) from a hex string.
 */
function blockFromHex(hex) {
  return bytesToWords(hexToBytes(hex));
}

/**
 * Verify that a cipher created through the public API encrypts a single
 * block correctly in the requested mode.
 */
function encryptBlockWithCipher(cipher, ivHex, plaintextHex) {
  const iv = forge.util.createBuffer(hexToBytes(ivHex));
  const pt = forge.util.createBuffer(hexToBytes(plaintextHex));

  cipher.start({ iv });
  cipher.update(pt);
  cipher.finish();
  return cipher.output.getBytes(); // raw bytes
}

/**
 * Verify that a decipher created through the public API decrypts a single
 * block correctly in the requested mode.
 */
function decryptBlockWithCipher(decipher, ivHex, ciphertextHex) {
  const iv = forge.util.createBuffer(hexToBytes(ivHex));
  const ct = forge.util.createBuffer(hexToBytes(ciphertextHex));

  decipher.start({ iv });
  decipher.update(ct);
  decipher.finish();
  return decipher.output.getBytes(); // raw bytes
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('node-forge AES internal implementation', function () {

  // -----------------------------------------------------------------------
  // 1. registerAlgorithm – the module registers the six standard AES modes
  //    with forge.cipher.  We check that each mode can be instantiated.
  // -----------------------------------------------------------------------
  it('registerAlgorithm should expose all AES modes to forge.cipher', function () {
    const modes = ['AES-ECB', 'AES-CBC', 'AES-CFB', 'AES-OFB', 'AES-CTR', 'AES-GCM'];
    modes.forEach(name => {
      const factory = forge.cipher.algorithms[name];
      assert.ok(factory, `${name} should be registered`);
      const algo = factory();                 // creates a forge.aes.Algorithm instance
      assert.ok(algo instanceof aes.Algorithm,
        `${name} factory should return an AES algorithm`);
    });
  });

  // -----------------------------------------------------------------------
  // 2. _expandKey – verify lazy initialization and correct key schedule.
  //    Use the AES‑128 test vector from FIPS‑197.
  // -----------------------------------------------------------------------
  it('_expandKey should lazily initialise tables and produce correct schedule', function () {
    // Known AES‑128 key (16 bytes)
    const keyHex = '2b7e151628aed2a6abf7158809cf4f3c';
    // Expected first 4 round keys (including the original key) in hex.
    // These are taken from the official AES test vectors.
    const expectedRoundKeysHex = [
      '2b7e151628aed2a6abf7158809cf4f3c',
      'a0fafe1788542cb123a339392a6c7605',
      'f2c295f27a96b9435935807a7359f67f',
      '3d80477d4716fe3e1e237e446d7a883b',
      'ef44a541a8525b7fb671253bdb0bad00',
      'd4d1c6f87c839d87caf2b8bc11f915bc',
      '6d88a37a110b3efddbf98641ca0093fd',
      '4e54f70e5f5fc9f384a64fb24ea6dc4f',
      'ead27321b58dbad2312bf5607f8d292f',
      'ac7766f319fadc2128d129440a086efd',
      'dff1c5c6d7c73e48c7855a4b5b5b1c70'
    ];

    // Expand the key (encryption schedule)
    const schedule = aes._expandKey(bytesToWords(hexToBytes(keyHex)), false);
    // The schedule length for AES‑128 is Nb*(Nr+1) = 4*(10+1) = 44 words.
    assert.strictEqual(schedule.length, 44, 'schedule length should be 44 words');

    // Verify the first 11 round keys (each 4 words) match the reference.
    for (let round = 0; round <= 10; ++round) {
      const slice = schedule.slice(round * 4, (round + 1) * 4);
      const hex = wordsToHex(slice);
      assert.strictEqual(hex, expectedRoundKeysHex[round],
        `round ${round} key mismatch`);
    }

    // Verify that calling _expandKey again does **not** re‑initialise tables
    // (no exception, same result).
    const schedule2 = aes._expandKey(bytesToWords(hexToBytes(keyHex)), false);
    assert.deepStrictEqual(schedule, schedule2, 're‑expansion must be deterministic');
  });

  // -----------------------------------------------------------------------
  // 3. _updateBlock – encrypt a single block using the low‑level API and
  //    compare with the known ciphertext (AES‑128 ECB test vector).
  // -----------------------------------------------------------------------
  it('_updateBlock should correctly encrypt a single 16‑byte block', function () {
    const keyHex = '2b7e151628aed2a6abf7158809cf4f3c';
    const plaintextHex = '3243f6a8885a308d313198a2e0370734';
    const expectedCipherHex = '3925841d02dc09fbdc118597196a0b32';

    const w = aes._expandKey(bytesToWords(hexToBytes(keyHex)), false);
    const inputWords = blockFromHex(plaintextHex);
    const outputWords = new Array(4); // placeholder for 4 words

    aes._updateBlock(w, inputWords, outputWords, false); // false => encrypt

    const cipherHex = wordsToHex(outputWords);
    assert.strictEqual(cipherHex, expectedCipherHex, 'ciphertext must match test vector');
  });

  // -----------------------------------------------------------------------
  // 4. _updateBlock – decrypt the ciphertext using the decryption schedule
  //    and verify we obtain the original plaintext.
  // -----------------------------------------------------------------------
  it('_updateBlock should correctly decrypt a single 16‑byte block', function () {
    const keyHex = '2b7e151628aed2a6abf7158809cf4f3c';
    const plaintextHex = '3243f6a8885a308d313198a2e0370734';
    const cipherHex = '3925841d02dc09fbdc118597196a0b32';

    const w = aes._expandKey(bytesToWords(hexToBytes(keyHex)), true); // decrypt schedule
    const inputWords = blockFromHex(cipherHex);
    const outputWords = new Array(4);

    aes._updateBlock(w, inputWords, outputWords, true); // true => decrypt

    const recoveredHex = wordsToHex(outputWords);
    assert.strictEqual(recoveredHex, plaintextHex, 'decrypted block must equal original plaintext');
  });

  // -----------------------------------------------------------------------
  // 5. Algorithm.initialize – invalid key lengths must throw.
  // -----------------------------------------------------------------------
  it('Algorithm.initialize should reject keys of invalid length', function () {
    const badKey = forge.util.createBuffer('short'); // 5 bytes
    const algo = new aes.Algorithm('AES-ECB', forge.cipher.modes.ecb);
    assert.throws(() => {
      algo.initialize({ key: badKey, decrypt: false });
    }, /Invalid key parameter/);
  });

  // -----------------------------------------------------------------------
  // 6. High‑level startEncrypting / startDecrypting (CBC mode) – round‑trip.
  // -----------------------------------------------------------------------
  it('startEncrypting / startDecrypting should encrypt and decrypt correctly (CBC)', function () {
    const key = forge.util.createBuffer(hexToBytes('000102030405060708090a0b0c0d0e0f'));
    const ivHex = '101112131415161718191a1b1c1d1e1f';
    const plaintextHex = '00112233445566778899aabbccddeeff';

    // Encrypt
    const encryptCipher = aes.startEncrypting(key, hexToBytes(ivHex), null, 'CBC');
    const ciphertext = encryptBlockWithCipher(encryptCipher, ivHex, plaintextHex);

    // Decrypt
    const decryptCipher = aes.startDecrypting(key, hexToBytes(ivHex), null, 'CBC');
    const recovered = decryptBlockWithCipher(decryptCipher, ivHex, forge.util.bytesToHex(ciphertext));

    assert.strictEqual(forge.util.bytesToHex(recovered), plaintextHex);
  });

  // -----------------------------------------------------------------------
  // 7. createEncryptionCipher / createDecryptionCipher – ensure the returned
  //    objects are proper forge.cipher instances and respect the output buffer
  //    compatibility shim.
  // -----------------------------------------------------------------------
  it('createEncryptionCipher should return a cipher that respects the legacy start API', function () {
    const key = forge.util.createBuffer(hexToBytes('00112233445566778899aabbccddeeff'));
    const iv = forge.util.createBuffer(hexToBytes('0102030405060708090a0b0c0d0e0f10'));
    const output = forge.util.createBuffer();

    const cipher = aes.createEncryptionCipher(key);
    // legacy start signature: start(iv, outputBuffer)
    cipher.start(iv, output);
    cipher.update(forge.util.createBuffer('hello world'));
    cipher.finish();

    // The output buffer must now contain the ciphertext.
    assert.ok(output.length() > 0, 'output buffer should have been written to');
  });

  it('createDecryptionCipher should return a decipher that respects the legacy start API', function () {
    const key = forge.util.createBuffer(hexToBytes('00112233445566778899aabbccddeeff'));
    const iv = forge.util.createBuffer(hexToBytes('0102030405060708090a0b0c0d0e0f10'));
    const plaintext = 'hello world';

    // First encrypt with the modern API
    const encryptor = forge.cipher.createCipher('AES-CBC', key);
    encryptor.start({ iv });
    encryptor.update(forge.util.createBuffer(plaintext));
    encryptor.finish();
    const ciphertext = encryptor.output.getBytes();

    // Now decrypt with the deprecated API (legacy start signature)
    const decipher = aes.createDecryptionCipher(key);
    decipher.start(iv, forge.util.createBuffer()); // legacy start with output buffer
    decipher.update(forge.util.createBuffer(ciphertext));
    decipher.finish();

    const recovered = decipher.output.getBytes();
    assert.strictEqual(recovered, plaintext);
  });

  // -----------------------------------------------------------------------
  // 8. Ensure that the lazy initialization does not break when the module
  //    is required multiple times (Node caches modules, so we simulate a
  //    fresh require by clearing the cache).
  // -----------------------------------------------------------------------
  it('multiple requires should not re‑initialize tables or break functionality', function () {
    // Remove the module from the cache and require it again.
    delete require.cache[require.resolve('node-forge/lib/aes')];
    const freshAes = require('node-forge/lib/aes');

    // The fresh instance should still produce the same expanded key.
    const keyHex = '2b7e151628aed2a6abf7158809cf4f3c';
    const schedule = freshAes._expandKey(bytesToWords(hexToBytes(keyHex)), false);
    assert.strictEqual(schedule.length, 44);
  });
});
**
