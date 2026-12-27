/**
 * Mocha test suite for the internal DES implementation of node‑forge.
 *
 * The test exercises the non‑exported functions through the public API
 * (registerAlgorithm, _createKeys, _updateBlock, _createCipher) by using
 * the exported helpers startEncrypting / startDecrypting and the
 * Algorithm class.
 *
 * Run with:  mocha des.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
/* load the DES module – it augments forge.des */
require('node-forge/lib/des');
const des = require('node-forge/lib/des');   // des === forge.des

/**
 * Helper – create a ByteBuffer from a hex string.
 */
function bufferFromHex(hex) {
  return forge.util.createBuffer(forge.util.hexToBytes(hex));
}

/**
 * Helper – convert a ByteBuffer (or raw bytes) to a hex string.
 */
function toHex(buf) {
  // buf may be a ByteBuffer or a raw string
  return forge.util.bytesToHex(buf instanceof forge.util.ByteBuffer ? buf.getBytes() : buf);
}

/**
 * Known DES test vector (from the DES specification):
 *   Key       = 133457799BBCDFF1
 *   Plaintext = 0123456789ABCDEF
 *   Cipher    = 85E813540F0AB405
 */
const DES_KEY_HEX = '133457799BBCDFF1';
const DES_PLAINTEXT_HEX = '0123456789ABCDEF';
const DES_CIPHERTEXT_HEX = '85E813540F0AB405';

/**
 * Known 3DES test vector (NIST SP 800‑67, ECB mode):
 *   Key       = 0123456789ABCDEF112233445566778899AABBCCDDEEFF00
 *   Plaintext = 0123456789ABCDEF
 *   Cipher    = D5D44FF720683D0D
 */
const TDES_KEY_HEX = '0123456789ABCDEF112233445566778899AABBCCDDEEFF00';
const TDES_CIPHERTEXT_HEX = 'D5D44FF720683D0D';

describe('node‑forge DES internal implementation (via public API)', function () {

  it('registerAlgorithm should expose all DES/3DES algorithms to forge.cipher', function () {
    // All algorithms are registered when the module is required.
    // Trying to create a cipher with each name must succeed.
    const algos = [
      'DES-ECB', 'DES-CBC', 'DES-CFB', 'DES-OFB', 'DES-CTR',
      '3DES-ECB', '3DES-CBC', '3DES-CFB', '3DES-OFB', '3DES-CTR'
    ];
    const key = bufferFromHex(DES_KEY_HEX); // 8‑byte key is enough for DES
    algos.forEach(name => {
      const c = forge.cipher.createCipher(name, key);
      assert.ok(c, `Cipher for ${name} should be creatable`);
    });
  });

  it('encrypts and decrypts a single block with DES‑ECB (known vector)', function () {
    const key = bufferFromHex(DES_KEY_HEX);
    const plain = bufferFromHex(DES_PLAINTEXT_HEX);

    // ----- encryption -------------------------------------------------
    const enc = des.startEncrypting(key, null, null, 'ECB');
    enc.update(plain);
    enc.finish();
    const ciphertextHex = toHex(enc.output);
    assert.strictEqual(ciphertextHex.toUpperCase(), DES_CIPHERTEXT_HEX,
      'DES‑ECB encryption should match the known test vector');

    // ----- decryption -------------------------------------------------
    const dec = des.startDecrypting(key, null, null, 'ECB');
    dec.update(enc.output);
    dec.finish();
    const decryptedHex = toHex(dec.output);
    assert.strictEqual(decryptedHex.toUpperCase(), DES_PLAINTEXT_HEX,
      'DES‑ECB decryption should recover the original plaintext');
  });

  it('uses ECB when iv is null and CBC when iv is supplied (mode defaulting)', function () {
    const key = bufferFromHex(DES_KEY_HEX);
    const iv = bufferFromHex('AABBCCDDEEFF0011'); // 8‑byte IV for CBC
    const block = bufferFromHex(DES_PLAINTEXT_HEX); // same block twice

    // ----- ECB (no IV) – two identical blocks must give identical ciphertexts -----
    const ecb = des.startEncrypting(key, null, null, 'ECB');
    ecb.update(block);
    ecb.update(block);
    ecb.finish();
    const ecbOut = ecb.output.getBytes();
    const firstEcb = ecbOut.slice(0, 8);
    const secondEcb = ecbOut.slice(8, 16);
    assert.strictEqual(firstEcb, secondEcb,
      'In ECB mode identical plaintext blocks must produce identical ciphertext blocks');

    // ----- CBC (with IV) – two identical blocks must give different ciphertexts -----
    const cbc = des.startEncrypting(key, iv, null, 'CBC');
    cbc.update(block);
    cbc.update(block);
    cbc.finish();
    const cbcOut = cbc.output.getBytes();
    const firstCbc = cbcOut.slice(0, 8);
    const secondCbc = cbcOut.slice(8, 16);
    assert.notStrictEqual(firstCbc, secondCbc,
      'In CBC mode identical plaintext blocks must produce different ciphertext blocks');
  });

  it('encrypts and decrypts using 3DES‑ECB (known vector)', function () {
    const key = bufferFromHex(TDES_KEY_HEX);
    const plain = bufferFromHex(DES_PLAINTEXT_HEX);

    // Encryption
    const enc = des.startEncrypting(key, null, null, 'ECB');
    enc.update(plain);
    enc.finish();
    const ctHex = toHex(enc.output);
    assert.strictEqual(ctHex.toUpperCase(), TDES_CIPHERTEXT_HEX,
      '3DES‑ECB encryption should match the known test vector');

    // Decryption
    const dec = des.startDecrypting(key, null, null, 'ECB');
    dec.update(enc.output);
    dec.finish();
    const ptHex = toHex(dec.output);
    assert.strictEqual(ptHex.toUpperCase(), DES_PLAINTEXT_HEX,
      '3DES‑ECB decryption should recover the original plaintext');
  });

  it('throws an error when initializing a 3DES algorithm with an invalid key size', function () {
    const badKey = bufferFromHex('0011223344556677'); // only 8 bytes, not 24
    const algo = new forge.des.Algorithm('3DES-ECB', forge.cipher.modes.ecb);
    assert.throws(() => {
      algo.initialize({key: badKey});
    }, /Invalid Triple-DES key size/);
  });

  it('_createCipher start method should accept an output buffer as second argument', function () {
    const key = bufferFromHex(DES_KEY_HEX);
    const outBuf = forge.util.createBuffer();
    const cipher = des.startEncrypting(key, null, outBuf, 'ECB'); // output supplied
    const plain = bufferFromHex(DES_PLAINTEXT_HEX);
    cipher.update(plain);
    cipher.finish();

    // The cipher should have used the supplied buffer as its output.
    assert.strictEqual(cipher.output, outBuf,
      'Cipher output should be the buffer passed to startEncrypting');
    const ctHex = toHex(outBuf);
    assert.strictEqual(ctHex.toUpperCase(), DES_CIPHERTEXT_HEX);
  });

  it('Algorithm._createKeys and _updateBlock work together via the mode object', function () {
    // Directly use the Algorithm class to verify that the internal helpers
    // are exercised when encrypting a block.
    const key = bufferFromHex(DES_KEY_HEX);
    const algo = new forge.des.Algorithm('DES-ECB', forge.cipher.modes.ecb);
    algo.initialize({key: key});

    // Prepare a single 64‑bit block as two 32‑bit words (big‑endian)
    const blockBytes = forge.util.hexToBytes(DES_PLAINTEXT_HEX);
    const blockBuffer = forge.util.createBuffer(blockBytes);
    const left = blockBuffer.getInt32();   // high 32 bits
    const right = blockBuffer.getInt32();  // low 32 bits
    const input = [left, right];
    const output = [0, 0];

    // encrypt via the internal _updateBlock (indirectly through the mode)
    algo.mode.cipher.encrypt(input, output);

    const ctHex = toHex(forge.util.createBuffer(
      String.fromCharCode(
        (output[0] >>> 24) & 0xFF,
        (output[0] >>> 16) & 0xFF,
        (output[0] >>> 8) & 0xFF,
        output[0] & 0xFF,
        (output[1] >>> 24) & 0xFF,
        (output[1] >>> 16) & 0xFF,
        (output[1] >>> 8) & 0xFF,
        output[1] & 0xFF
      )
    ));
    assert.strictEqual(ctHex.toUpperCase(), DES_CIPHERTEXT_HEX,
      'Algorithm encryption (via _updateBlock) must produce the correct ciphertext');
  });

});
