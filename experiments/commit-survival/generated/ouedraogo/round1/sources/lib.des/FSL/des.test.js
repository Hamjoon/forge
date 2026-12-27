const assert = require('assert');
const forge = require('node-forge');
/* load the DES implementation – it augments `forge` and registers algorithms */
require('node-forge/lib/des');
/* the file also returns the `forge.des` namespace (not used directly) */
const des = require('node-forge/lib/des');

/* -------------------------------------------------------------------------- */
/* Helper utilities                                                          */
/* -------------------------------------------------------------------------- */
function hexToBuffer(hex) {
  return forge.util.createBuffer(forge.util.hexToBytes(hex));
}

/* -------------------------------------------------------------------------- */
/* Test suite for the internal DES implementation                             */
/* -------------------------------------------------------------------------- */
describe('node‑forge DES implementation (internal functions)', function () {

  /* ---------------------------------------------------------------------- */
  /* _createKeys – exercised via algorithm initialization                     */
  /* ---------------------------------------------------------------------- */
  describe('_createKeys (via Algorithm initialization)', function () {

    it('creates 16 sub‑keys for single‑DES (key length 8 bytes)', function () {
      // Use the public API that eventually calls `_createKeys`.
      const key = hexToBuffer('133457799BBCDFF1'); // 8‑byte key
      const cipher = forge.cipher.createCipher('DES-ECB', key);
      // The cipher lazily initialises the algorithm on the first update.
      cipher.start();
      // encrypt a single block – if the key were wrong the operation would fail.
      cipher.update(hexToBuffer('0123456789ABCDEF'));
      const ok = cipher.finish();
      assert.ok(ok, 'cipher should finish successfully');
    });

    it('creates 48 sub‑keys for 3DES (key length 24 bytes)', function () {
      const key = hexToBuffer(
        '0123456789ABCDEFFEDCBA98765432100123456789ABCDEF'
      ); // 24‑byte (192‑bit) key
      const cipher = forge.cipher.createCipher('3DES-ECB', key);
      cipher.start();
      cipher.update(hexToBuffer('0123456789ABCDEF'));
      const ok = cipher.finish();
      assert.ok(ok, '3DES cipher should finish successfully');
    });

    it('throws when a 3DES key is not exactly 24 bytes', function () {
      const shortKey = hexToBuffer('00112233445566778899AABBCCDDEEFF'); // 16 bytes
      assert.throws(() => {
        const cipher = forge.cipher.createCipher('3DES-ECB', shortKey);
        cipher.start(); // initialization triggers the key‑size check
      }, /Invalid Triple-DES key size/);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* _updateBlock – exercised via encryption/decryption of known vectors    */
  /* ---------------------------------------------------------------------- */
  describe('_updateBlock (via encryption/decryption)', function () {

    const key = hexToBuffer('133457799BBCDFF1'); // standard DES test key
    const plaintext = hexToBuffer('0123456789ABCDEF');
    const expectedCiphertextECB = '85E813540F0AB405'; // NIST test vector

    it('encrypts a single block correctly in ECB mode (forge.cipher API)', function () {
      const cipher = forge.cipher.createCipher('DES-ECB', key);
      cipher.start();               // ECB does not need an IV
      cipher.update(plaintext);
      const finished = cipher.finish();
      assert.ok(finished, 'encryption should finish');

      const outHex = forge.util.bytesToHex(cipher.output.getBytes());
      assert.strictEqual(outHex.toUpperCase(), expectedCiphertextECB);
    });

    it('decrypts a single block correctly in ECB mode (forge.cipher API)', function () {
      const decipher = forge.cipher.createDecipher('DES-ECB', key);
      decipher.start();
      decipher.update(hexToBuffer(expectedCiphertextECB));
      const finished = decipher.finish();
      assert.ok(finished, 'decryption should finish');

      const outHex = forge.util.bytesToHex(decipher.output.getBytes());
      assert.strictEqual(outHex.toUpperCase(), plaintext.toHex().toUpperCase());
    });

    it('encrypts using the deprecated startEncrypting (which uses _createCipher)', function () {
      // startEncrypting defaults to ECB when iv === null
      const cipher = des.startEncrypting(key.bytes(), null, null, 'ECB');
      // the returned cipher is already started; just feed data
      cipher.update(plaintext);
      const finished = cipher.finish();
      assert.ok(finished, 'deprecated encryption should finish');

      const outHex = forge.util.bytesToHex(cipher.output.getBytes());
      assert.strictEqual(outHex.toUpperCase(), expectedCiphertextECB);
    });

    it('decrypts using the deprecated startDecrypting (which uses _createCipher)', function () {
      const decipher = des.startDecrypting(key.bytes(), null, null, 'ECB');
      decipher.update(hexToBuffer(expectedCiphertextECB));
      const finished = decipher.finish();
      assert.ok(finished, 'deprecated decryption should finish');

      const outHex = forge.util.bytesToHex(decipher.output.getBytes());
      assert.strictEqual(outHex.toUpperCase(), plaintext.toHex().toUpperCase());
    });

    it('encrypt‑/‑decrypt round‑trip works in CBC mode with a non‑null IV', function () {
      const iv = hexToBuffer('1234567890ABCDEF');
      const cipher = forge.cipher.createCipher('DES-CBC', key);
      cipher.start({ iv: iv });
      cipher.update(plaintext);
      assert.ok(cipher.finish(), 'CBC encryption should finish');

      const ct = cipher.output.getBytes();

      const decipher = forge.cipher.createDecipher('DES-CBC', key);
      decipher.start({ iv: iv });
      decipher.update(forge.util.createBuffer(ct));
      assert.ok(decipher.finish(), 'CBC decryption should finish');

      const recovered = decipher.output.getBytes();
      assert.strictEqual(forge.util.bytesToHex(recovered), forge.util.bytesToHex(plaintext.getBytes()));
    });
  });

  /* ---------------------------------------------------------------------- */
  /* _createCipher – exercised via the public wrapper functions               */
  /* ---------------------------------------------------------------------- */
  describe('_createCipher (via startEncrypting / startDecrypting)', function () {

    const key = hexToBuffer('133457799BBCDFF1').bytes(); // raw binary string
    const iv = hexToBuffer('1234567890ABCDEF').bytes(); // raw binary string
    const data = hexToBuffer('0011223344556677');

    it('startEncrypting creates a cipher that respects the supplied IV (CBC)', function () {
      const cipher = des.startEncrypting(key, iv, null, 'CBC');
      cipher.update(data);
      assert.ok(cipher.finish(), 'cipher should finish');

      // Decrypt with the matching startDecrypting call – should get original data.
      const decipher = des.startDecrypting(key, iv, null, 'CBC');
      decipher.update(cipher.output);
      assert.ok(decipher.finish(), 'decipher should finish');
      const outHex = forge.util.bytesToHex(decipher.output.getBytes());
      assert.strictEqual(outHex.toUpperCase(), forge.util.bytesToHex(data.getBytes()).toUpperCase());
    });

    it('startEncrypting with null IV defaults to ECB mode', function () {
      // ECB does not use the IV; we pass null and expect the same ciphertext
      // as the direct forge.cipher ECB test.
      const cipher = des.startEncrypting(key, null, null, 'ECB');
      cipher.update(data);
      assert.ok(cipher.finish(), 'cipher should finish');

      const outHex = forge.util.bytesToHex(cipher.output.getBytes());

      // Verify against the same operation performed with the public API.
      const refCipher = forge.cipher.createCipher('DES-ECB', key);
      refCipher.start();
      refCipher.update(data);
      assert.ok(refCipher.finish(), 'reference cipher should finish');
      const refHex = forge.util.bytesToHex(refCipher.output.getBytes());

      assert.strictEqual(outHex.toUpperCase(), refHex.toUpperCase());
    });
  });

  /* ---------------------------------------------------------------------- */
  /* registerAlgorithm – indirectly verified by creating algorithms        */
  /* ---------------------------------------------------------------------- */
  describe('registerAlgorithm (indirect verification)', function () {

    it('allows creation of all documented DES algorithm names', function () {
      const modes = ['ECB', 'CBC', 'CFB', 'OFB', 'CTR'];
      const base = ['DES', '3DES'];
      base.forEach(b => {
        modes.forEach(m => {
          const name = `${b}-${m}`;
          const key = (b === 'DES')
            ? hexToBuffer('133457799BBCDFF1')
            : hexToBuffer('0123456789ABCDEFFEDCBA98765432100123456789ABCDEF');
          // The factory should exist and produce a cipher without throwing.
          const cipher = forge.cipher.createCipher(name, key);
          // Start the cipher (IV is optional for ECB, required for CBC/CFB/OFB/CTR)
          const iv = (m === 'ECB') ? null : hexToBuffer('0001020304050607');
          cipher.start({ iv: iv });
          // Simple update to ensure the algorithm runs.
          cipher.update(hexToBuffer('FFFFFFFFFFFFFFFF'));
          assert.ok(cipher.finish(), `${name} should encrypt a block`);
        });
      });
    });
  });
});
