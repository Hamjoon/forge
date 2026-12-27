/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');
const cipherModes = require('node-forge/lib/cipherModes');

/* ------------------------------------------------------------------
 * Helper: a trivial “cipher” that just copies the input block to the
 * output block (identity operation).  It implements the same API that
 * the mode classes expect: encrypt(inBlock, outBlock) and decrypt(...)
 * ------------------------------------------------------------------ */
const identityCipher = {
  encrypt: (inBlock, outBlock) => {
    for (let i = 0; i < inBlock.length; ++i) {
      outBlock[i] = inBlock[i];
    }
  },
  decrypt: (inBlock, outBlock) => {
    for (let i = 0; i < inBlock.length; ++i) {
      outBlock[i] = inBlock[i];
    }
  }
};

/* ------------------------------------------------------------------
 * Helper: create a forge buffer filled with a repeating 32‑bit pattern.
 * ------------------------------------------------------------------ */
function createBufferFromPattern(pattern, blockCount) {
  const buf = forge.util.createBuffer();
  for (let i = 0; i < blockCount; ++i) {
    buf.putInt32(pattern);
  }
  return buf;
}

/* ------------------------------------------------------------------
 * 1. Exported constructors (modes)
 * ------------------------------------------------------------------ */
describe('cipherModes – exported mode constructors', () => {
  it('should expose the six mode constructors', () => {
    const expected = ['ecb', 'cbc', 'cfb', 'ofb', 'ctr', 'gcm'];
    expected.forEach(name => {
      assert.ok(typeof cipherModes[name] === 'function',
        `mode ${name} should be a function`);
    });
  });
});

/* ------------------------------------------------------------------
 * 2. Basic ECB encrypt/decrypt round‑trip
 * ------------------------------------------------------------------ */
describe('ECB mode', () => {
  const blockSize = 16; // 4 ints
  const key = {}; // not used by identityCipher
  const ecb = new cipherModes.ecb({cipher: identityCipher, blockSize});

  it('encrypts a full block and decrypts back to original', () => {
    const plain = createBufferFromPattern(0x11223344, 1);
    const encrypted = forge.util.createBuffer();
    ecb.encrypt(plain, encrypted, true);
    // encrypted should be identical because cipher is identity
    assert.strictEqual(encrypted.toHex(), plain.toHex());

    // reset buffers for decryption
    const encryptedCopy = forge.util.createBuffer(encrypted.bytes());
    const decrypted = forge.util.createBuffer();
    ecb.decrypt(encryptedCopy, decrypted, true);
    assert.strictEqual(decrypted.toHex(), plain.toHex());
  });

  it('pad adds PKCS#7 padding and unpad removes it', () => {
    const partial = forge.util.createBuffer();
    partial.putBytes('ABCD'); // 4 bytes, blockSize = 16 → padding = 12
    ecb.pad(partial);
    const expectedPadByte = 12;
    assert.strictEqual(partial.at(partial.length() - 1), expectedPadByte);
    // unpad should succeed
    const unpadResult = ecb.unpad(partial, {overflow: 0});
    assert.ok(unpadResult);
    assert.strictEqual(partial.length(), 4);
  });

  it('unpad fails when overflow flag is set', () => {
    const buf = forge.util.createBuffer('ABCD');
    const result = ecb.unpad(buf, {overflow: 1});
    assert.strictEqual(result, false);
  });
});

/* ------------------------------------------------------------------
 * 3. CBC mode – start, encrypt/decrypt, IV handling, error cases
 * ------------------------------------------------------------------ */
describe('CBC mode', () => {
  const blockSize = 16;
  const iv = forge.util.createBuffer('1234567890abcdef'); // 16‑byte IV
  const cbc = new cipherModes.cbc({cipher: identityCipher, blockSize});

  it('throws if IV is missing', () => {
    assert.throws(() => cbc.start({}), /Invalid IV parameter/);
  });

  it('throws if IV is null without previous block', () => {
    assert.throws(() => cbc.start({iv: null}), /Invalid IV parameter/);
  });

  it('accepts string IV and encrypt/decrypt round‑trip', () => {
    cbc.start({iv: iv.bytes()}); // string IV
    const plain = createBufferFromPattern(0xA1B2C3D4, 1);
    const enc = forge.util.createBuffer();
    cbc.encrypt(plain, enc, true);
    // encrypt is identity, but XOR with IV should change data
    const expected = forge.util.createBuffer();
    // compute expected: plain ^ IV (as 32‑bit ints)
    const ivInts = [];
    const ivCopy = forge.util.createBuffer(iv.bytes());
    for (let i = 0; i < 4; ++i) ivInts.push(ivCopy.getInt32());
    const plainCopy = forge.util.createBuffer(plain.bytes());
    for (let i = 0; i < 4; ++i) {
      const p = plainCopy.getInt32();
      expected.putInt32(p ^ ivInts[i]);
    }
    assert.strictEqual(enc.toHex(), expected.toHex());

    // decrypt should recover original plaintext
    const dec = forge.util.createBuffer();
    cbc.start({iv: iv.bytes()}); // reset with same IV
    cbc.decrypt(enc, dec, true);
    assert.strictEqual(dec.toHex(), plain.toHex());
  });

  it('pad/unpad behave like ECB (PKCS#7)', () => {
    const buf = forge.util.createBuffer('HELLO'); // 5 bytes
    cbc.pad(buf);
    const padByte = buf.at(buf.length() - 1);
    assert.strictEqual(padByte, blockSize - 5);
    const ok = cbc.unpad(buf, {overflow: 0});
    assert.ok(ok);
    assert.strictEqual(buf.length(), 5);
  });
});

/* ------------------------------------------------------------------
 * 4. CFB mode – partial block handling
 * ------------------------------------------------------------------ */
describe('CFB mode', () => {
  const blockSize = 16;
  const iv = forge.util.createBuffer('fedcba9876543210'); // 16‑byte IV
  const cfb = new cipherModes.cfb({cipher: identityCipher, blockSize});

  beforeEach(() => {
    cfb.start({iv: iv.bytes()});
  });

  it('encrypts a full block correctly (identity cipher)', () => {
    const plain = createBufferFromPattern(0x01020304, 1);
    const out = forge.util.createBuffer();
    cfb.encrypt(plain, out, true);
    // For CFB with identity cipher, output = plain ^ IV
    const ivInts = [];
    const ivCopy = forge.util.createBuffer(iv.bytes());
    for (let i = 0; i < 4; ++i) ivInts.push(ivCopy.getInt32());
    const expected = forge.util.createBuffer();
    const plainCopy = forge.util.createBuffer(plain.bytes());
    for (let i = 0; i < 4; ++i) {
      expected.putInt32(plainCopy.getInt32() ^ ivInts[i]);
    }
    assert.strictEqual(out.toHex(), expected.toHex());
  });

  it('handles partial block (non‑multiple of blockSize)', () => {
    const partial = forge.util.createBuffer();
    partial.putBytes('ABC'); // 3 bytes
    const out = forge.util.createBuffer();
    // encrypt with finish = false → should return true and not write output yet
    const ret = cfb.encrypt(partial, out, false);
    assert.strictEqual(ret, true);
    // When finish = true, it should emit the encrypted bytes
    const out2 = forge.util.createBuffer();
    cfb.encrypt(partial, out2, true);
    assert.ok(out2.length() > 0);
  });
});

/* ------------------------------------------------------------------
 * 5. OFB mode – similar to CFB but output is XORed with plaintext
 * ------------------------------------------------------------------ */
describe('OFB mode', () => {
  const blockSize = 16;
  const iv = forge.util.createBuffer('0011223344556677');
  const ofb = new cipherModes.ofb({cipher: identityCipher, blockSize});

  beforeEach(() => {
    ofb.start({iv: iv.bytes()});
  });

  it('encrypts a full block (XOR with keystream)', () => {
    const plain = createBufferFromPattern(0xdeadbeef, 1);
    const out = forge.util.createBuffer();
    ofb.encrypt(plain, out, true);
    // keystream = IV (identity cipher), so output = plain ^ IV
    const ivInts = [];
    const ivCopy = forge.util.createBuffer(iv.bytes());
    for (let i = 0; i < 4; ++i) ivInts.push(ivCopy.getInt32());
    const expected = forge.util.createBuffer();
    const plainCopy = forge.util.createBuffer(plain.bytes());
    for (let i = 0; i < 4; ++i) {
      expected.putInt32(plainCopy.getInt32() ^ ivInts[i]);
    }
    assert.strictEqual(out.toHex(), expected.toHex());
  });
});

/* ------------------------------------------------------------------
 * 6. CTR mode – counter increment (inc32) test
 * ------------------------------------------------------------------ */
describe('CTR mode (inc32)', () => {
  const blockSize = 16;
  const iv = forge.util.createBuffer('0000000000000001'); // low counter = 1
  const ctr = new cipherModes.ctr({cipher: identityCipher, blockSize});

  it('increments the counter after each block', () => {
    ctr.start({iv: iv.bytes()});
    const plain1 = createBufferFromPattern(0x11111111, 1);
    const out1 = forge.util.createBuffer();
    ctr.encrypt(plain1, out1, true);
    // After first encrypt, internal _inBlock[3] should be 2
    assert.strictEqual(ctr._inBlock[3], 2);
    const plain2 = createBufferFromPattern(0x22222222, 1);
    const out2 = forge.util.createBuffer();
    ctr.encrypt(plain2, out2, true);
    // Counter should now be 3
    assert.strictEqual(ctr._inBlock[3], 3);
    // Because cipher is identity, ciphertext = plaintext ^ counter‑block
    // Verify that the two ciphertext blocks differ
    assert.notStrictEqual(out1.toHex(), out2.toHex());
  });
});

/* ------------------------------------------------------------------
 * 7. GCM mode – from64To32, padding, and authentication tag handling
 * ------------------------------------------------------------------ */
describe('GCM mode (from64To32 & tag)', () => {
  const blockSize = 16;
  const iv = forge.util.createBuffer('cafebabefacedbaddecaf888'); // 12 bytes + extra
  const additional = forge.util.createBuffer('ADDITIONALDATA');
  const gcm = new cipherModes.gcm({cipher: identityCipher, blockSize});

  it('throws when provided tag length does not match given tag', () => {
    assert.throws(() => {
      gcm.start({
        iv: iv.bytes(),
        decrypt: true,
        tag: Buffer.alloc(8), // 8 bytes ≠ default 16‑byte tag
        tagLength: 128
      });
    }, /Authentication tag does not match tag length/);
  });

  it('correctly computes _aDataLength via from64To32', () => {
    gcm.start({
      iv: iv.bytes(),
      additionalData: additional.bytes()
    });
    // additional data length = 15 bytes → 120 bits
    const expected = [0, 120]; // high 32 bits = 0, low 32 bits = 120
    assert.deepStrictEqual(gcm._aDataLength, expected);
  });

  it('produces a valid authentication tag after encrypting data', () => {
    gcm.start({iv: iv.bytes(), additionalData: additional.bytes()});
    const plain = forge.util.createBuffer('HELLO WORLD'); // < blockSize
    const out = forge.util.createBuffer();
    gcm.encrypt(plain, out, true);
    const after = gcm.afterFinish(out, {decrypt: false, overflow: 0});
    assert.ok(after);
    assert.ok(gcm.tag);
    // default tag length is 128 bits → 16 bytes
    assert.strictEqual(gcm.tag.length(), 16);
  });

  it('fails authentication when tag mismatches', () => {
    // First encrypt to obtain a tag
    const gcmEnc = new cipherModes.gcm({cipher: identityCipher, blockSize});
    gcmEnc.start({iv: iv.bytes(), additionalData: additional.bytes()});
    const plain = forge.util.createBuffer('DATA');
    const out = forge.util.createBuffer();
    gcmEnc.encrypt(plain, out, true);
    gcmEnc.afterFinish(out, {decrypt: false, overflow: 0});
    const tag = gcmEnc.tag.bytes(); // correct tag

    // Now try to decrypt with a wrong tag
    const gcmDec = new cipherModes.gcm({cipher: identityCipher, blockSize});
    gcmDec.start({
      iv: iv.bytes(),
      additionalData: additional.bytes(),
      decrypt: true,
      tag: Buffer.from('deadbeefdeadbeefdeadbeefdeadbeef', 'hex'), // wrong
    });
    const inBuf = forge.util.createBuffer(out.bytes());
    const resultBuf = forge.util.createBuffer();
    gcmDec.decrypt(inBuf, resultBuf, true);
    const ok = gcmDec.afterFinish(resultBuf, {decrypt: true, overflow: 0});
    assert.strictEqual(ok, false);
  });
});

/* ------------------------------------------------------------------
 * 8. Utility functions – indirect testing via mode usage
 * ------------------------------------------------------------------ */
describe('Utility functions (indirect)', () => {
  it('transformIV throws on short IV', () => {
    const shortIv = forge.util.createBuffer('short'); // < 16 bytes
    const cbc = new cipherModes.cbc({cipher: identityCipher});
    assert.throws(() => cbc.start({iv: shortIv}), /Invalid IV length/);
  });

  it('from64To32 returns correct high/low 32‑bit parts', () => {
    // Use GCM start to expose the internal value
    const iv = forge.util.createBuffer('1234567890abcdef12345678'); // 24 bytes
    const gcm = new cipherModes.gcm({cipher: identityCipher});
    const extraData = forge.util.createBuffer('AAA'); // 3 bytes → 24 bits
    gcm.start({
      iv: iv.bytes(),
      additionalData: extraData.bytes()
    });
    // 24 bits = 0x00000018
    assert.deepStrictEqual(gcm._aDataLength, [0, 24]);
  });
});
