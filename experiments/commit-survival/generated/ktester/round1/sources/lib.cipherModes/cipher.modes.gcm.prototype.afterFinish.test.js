/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

/**
 * Helper to create a fresh 96‑bit zero IV for each use.
 */
function makeZeroIv() {
  return forge.util.createBuffer('\x00'.repeat(12));
}

/**
 * Simple mock output object used by a few tests. It implements a
 * `truncate` method that records the number of bytes it was called with.
 */
function createMockOutput(callback) {
  return {
    truncate: function (bytes) {
      // `this` is the mock object so the callback can store the value.
      callback.call(this, bytes);
    }
  };
}

/**
 * Very small “block cipher” that just copies the input block to the output block.
 * It works with both Forge ByteBuffers and Node Buffers/Uint8Arrays.
 */
const dummyCipher = {
  encrypt: function (inBlock, outBlock) {
    // Determine the raw bytes from the input.
    let bytes;
    if (inBlock && typeof inBlock.getBytes === 'function') {
      // Forge ByteBuffer
      bytes = inBlock.getBytes();
    } else if (inBlock && (inBlock instanceof Uint8Array || Buffer.isBuffer(inBlock))) {
      // Node Buffer / Uint8Array
      bytes = Buffer.from(inBlock).toString('binary');
    } else {
      // Fallback – treat as empty.
      bytes = '';
    }

    // Write the bytes to the output (expects a Forge ByteBuffer).
    if (outBlock && typeof outBlock.putBytes === 'function') {
      outBlock.putBytes(bytes);
    }
  },

  decrypt: function (inBlock, outBlock) {
    // Decryption is identical for this dummy cipher.
    this.encrypt(inBlock, outBlock);
  }
};

let ciphertext; // ciphertext produced by the encryption run
let tag;        // authentication tag produced by afterFinish
let goodTag;    // tag used by the duplicated test suite

describe('cipher.modes.gcm.prototype.afterFinish', function () {
  let gcmEnc; // GCM instance used for encryption

  beforeEach(function () {
    // create a fresh GCM mode object for each test
    gcmEnc = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcmEnc.start({ iv: makeZeroIv() });
  });

  it('should generate a tag and return true on successful encryption finish', function () {
    // encrypt a short piece of data (finish = true)
    const plain = forge.util.createBuffer('hello world');
    const out = forge.util.createBuffer();
    gcmEnc.encrypt(plain, out, true);

    // afterFinish should compute the tag
    const result = gcmEnc.afterFinish(out, { decrypt: false, overflow: 0 });
    assert.strictEqual(result, true, 'afterFinish should return true');

    // default tag length is 128 bits = 16 bytes
    assert.ok(gcmEnc.tag, 'tag should be set');
    assert.strictEqual(gcmEnc.tag.length(), 16, 'tag length should be 16 bytes');

    // keep ciphertext and tag for the decryption test
    ciphertext = out.getBytes();
    tag = gcmEnc.tag.bytes();
  });

  it('should verify a correct tag on decryption and return true', function () {
    if (!ciphertext || !tag) {
      this.skip();
    }

    const gcmDec = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcmDec.start({ iv: makeZeroIv() });

    const inBuf = forge.util.createBuffer(ciphertext);
    const outBuf = forge.util.createBuffer();

    // decrypt the ciphertext (finish = true)
    gcmDec.decrypt(inBuf, outBuf, true);

    // afterFinish with the correct tag should succeed
    const result = gcmDec.afterFinish(outBuf, {
      decrypt: true,
      overflow: 0,
      tag: tag
    });
    assert.strictEqual(result, true, 'authentication should succeed with correct tag');
  });

  it('should reject an incorrect tag on decryption and return false', function () {
    if (!ciphertext) {
      this.skip();
    }

    const gcmDecBad = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcmDecBad.start({ iv: makeZeroIv() });

    const inBuf = forge.util.createBuffer(ciphertext);
    const outBuf = forge.util.createBuffer();

    gcmDecBad.decrypt(inBuf, outBuf, true);

    // corrupt the tag by flipping a byte
    const badTag = Buffer.from(tag, 'binary');
    badTag[0] = badTag[0] ^ 0xff; // invert first byte
    const badTagStr = badTag.toString('binary');

    const result = gcmDecBad.afterFinish(outBuf, {
      decrypt: true,
      overflow: 0,
      tag: badTagStr
    });
    assert.strictEqual(result, false, 'authentication should fail with incorrect tag');
  });

  it('encryption – should generate a 16‑byte tag and return true (no overflow)', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    const plain = forge.util.createBuffer('hello world');
    const out = forge.util.createBuffer();

    // encrypt the whole plaintext in one call (finish = true)
    gcm.encrypt(plain, out, true);

    // afterFinish must compute the tag
    const result = gcm.afterFinish(out, { decrypt: false, overflow: 0 });
    assert.strictEqual(result, true, 'afterFinish should return true');

    // default tag length = 128 bits = 16 bytes
    assert.ok(gcm.tag, 'tag buffer should be created');
    assert.strictEqual(gcm.tag.length(), 16, 'tag length must be 16 bytes');

    // store ciphertext and tag for later decryption tests
    ciphertext = out.getBytes();
    goodTag = gcm.tag.bytes();
  });

  it('decryption – should verify a correct tag and return true', function () {
    if (!ciphertext || !goodTag) {
      this.skip(); // previous test did not run
    }

    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    const inBuf = forge.util.createBuffer(ciphertext);
    const outBuf = forge.util.createBuffer();

    gcm.decrypt(inBuf, outBuf, true);

    const result = gcm.afterFinish(outBuf, {
      decrypt: true,
      overflow: 0,
      tag: goodTag
    });
    assert.strictEqual(result, true, 'authentication must succeed with correct tag');
  });

  it('decryption – should reject an incorrect tag and return false', function () {
    if (!ciphertext || !goodTag) {
      this.skip();
    }

    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    const inBuf = forge.util.createBuffer(ciphertext);
    const outBuf = forge.util.createBuffer();

    gcm.decrypt(inBuf, outBuf, true);

    // corrupt the tag (flip first byte)
    const badTag = Buffer.from(goodTag, 'binary');
    badTag[0] ^= 0xff;
    const badTagStr = badTag.toString('binary');

    const result = gcm.afterFinish(outBuf, {
      decrypt: true,
      overflow: 0,
      tag: badTagStr
    });
    assert.strictEqual(result, false, 'authentication must fail with wrong tag');
  });

  it('encryption – should truncate output when overflow > 0', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    // No real data needed – we only test the truncation logic.
    const mockOut = createMockOutput(function (bytes) {
      this.calledWith = bytes;
    });

    const result = gcm.afterFinish(mockOut, { decrypt: false, overflow: 5 });
    assert.strictEqual(result, true, 'afterFinish should return true');
    assert.strictEqual(mockOut.calledWith, 11, 'output.truncate must be called with blockSize - overflow (16-5)');
  });

  it('encryption – should truncate tag to 8 bytes when tagLength = 64', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    const mockOut = createMockOutput(function () { /* no‑op */ });

    const result = gcm.afterFinish(mockOut, {
      decrypt: false,
      overflow: 0,
      tagLength: 64
    });
    assert.strictEqual(result, true, 'afterFinish should return true');
    assert.strictEqual(gcm.tag.length(), 8, 'tag must be truncated to 8 bytes');
  });

  it('decryption – should truncate output before tag verification (overflow)', function () {
    if (!ciphertext || !goodTag) {
      this.skip();
    }

    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    const inBuf = forge.util.createBuffer(ciphertext);
    const outBuf = forge.util.createBuffer();

    gcm.decrypt(inBuf, outBuf, true);

    const mockOut = createMockOutput(function (bytes) {
      this.calledWith = bytes;
    });

    // use the same tag as before, but request overflow = 3
    const result = gcm.afterFinish(mockOut, {
      decrypt: true,
      overflow: 3,
      tag: goodTag
    });
    assert.strictEqual(result, true, 'authentication must succeed');
    assert.strictEqual(mockOut.calledWith, 13, 'output.truncate called with 16-3');
  });

  it('decryption – should truncate computed tag to 8 bytes before comparison', function () {
    if (!ciphertext || !goodTag) {
      this.skip();
    }

    // Compute an 8‑byte tag using a fresh instance.
    const gcmEnc = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcmEnc.start({ iv: makeZeroIv() });
    const plain = forge.util.createBuffer('test');
    const out = forge.util.createBuffer();
    gcmEnc.encrypt(plain, out, true);
    const shortTagOk = gcmEnc.afterFinish(out, {
      decrypt: false,
      overflow: 0,
      tagLength: 64
    });
    assert.strictEqual(shortTagOk, true);
    const expectedTag8 = gcmEnc.tag.bytes(); // 8‑byte tag

    // Decrypt and verify with the same short tag.
    const gcmDec = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcmDec.start({ iv: makeZeroIv() });
    const inBuf = forge.util.createBuffer(out.getBytes());
    const outBuf = forge.util.createBuffer();
    gcmDec.decrypt(inBuf, outBuf, true);
    const result = gcmDec.afterFinish(outBuf, {
      decrypt: true,
      overflow: 0,
      tagLength: 64,
      tag: expectedTag8
    });
    assert.strictEqual(result, true, 'short tag verification must succeed');
  });

  it('decryption – mismatching tag should return false', function () {
    if (!ciphertext) {
      this.skip();
    }

    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    const inBuf = forge.util.createBuffer(ciphertext);
    const outBuf = forge.util.createBuffer();

    gcm.decrypt(inBuf, outBuf, true);

    const wrongTag = Buffer.from(goodTag, 'binary');
    wrongTag[0] ^= 0xaa;
    const result = gcm.afterFinish(outBuf, {
      decrypt: true,
      overflow: 0,
      tag: wrongTag.toString('binary')
    });
    assert.strictEqual(result, false, 'authentication must fail with wrong tag');
  });

  it('decryption – overflow handling occurs before tag check (mismatch)', function () {
    if (!ciphertext) {
      this.skip();
    }

    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    const inBuf = forge.util.createBuffer(ciphertext);
    const outBuf = forge.util.createBuffer();

    gcm.decrypt(inBuf, outBuf, true);

    const mockOut = createMockOutput(function (bytes) {
      this.calledWith = bytes;
    });

    const wrongTag = Buffer.from(goodTag, 'binary');
    wrongTag[0] ^= 0x55;

    const result = gcm.afterFinish(mockOut, {
      decrypt: true,
      overflow: 4,
      tag: wrongTag.toString('binary')
    });
    assert.strictEqual(result, false, 'authentication must fail');
    assert.strictEqual(mockOut.calledWith, 12, 'output.truncate called with 16-4');
  });

  it('encryption – edge overflow (15) should truncate 1 byte', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    const mockOut = createMockOutput(function (bytes) {
      this.calledWith = bytes;
    });

    const result = gcm.afterFinish(mockOut, {
      decrypt: false,
      overflow: 15
    });
    assert.strictEqual(result, true);
    assert.strictEqual(mockOut.calledWith, 1, 'truncate should be called with 1 byte');
    // tag length stays default 16 bytes
    assert.strictEqual(gcm.tag.length(), 16);
  });

  it('encryption – short tag length (32 bits) should produce 4‑byte tag', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    const mockOut = createMockOutput(function () {});

    const result = gcm.afterFinish(mockOut, {
      decrypt: false,
      overflow: 0,
      tagLength: 32
    });
    assert.strictEqual(result, true);
    assert.strictEqual(gcm.tag.length(), 4, 'tag must be 4 bytes long');
  });

  it('decryption – edge overflow with zero tag should succeed', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    // Overwrite internal fields so that everything is zero.
    gcm._hashSubkey = [0, 0, 0, 0];
    gcm._s = [0, 0, 0, 0];
    gcm._j0 = [0, 0, 0, 0];
    gcm._inBlock = [0, 0, 0, 0];
    gcm._cipherLength = 0;

    const mockOut = createMockOutput(function (bytes) {
      this.calledWith = bytes;
    });

    const zeroTag16 = '\x00'.repeat(16);
    const result = gcm.afterFinish(mockOut, {
      decrypt: true,
      overflow: 15,
      tag: zeroTag16
    });
    assert.strictEqual(result, true);
    assert.strictEqual(mockOut.calledWith, 1, 'truncate called with 1 byte');
  });

  it('decryption – short zero tag (32 bits) should succeed', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    // Zero‑out internal state.
    gcm._hashSubkey = [0, 0, 0, 0];
    gcm._s = [0, 0, 0, 0];
    gcm._j0 = [0, 0, 0, 0];
    gcm._inBlock = [0, 0, 0, 0];
    gcm._cipherLength = 0;

    const zeroTag4 = '\x00'.repeat(4);
    const result = gcm.afterFinish(createMockOutput(() => {}), {
      decrypt: true,
      overflow: 0,
      tagLength: 32,
      tag: zeroTag4
    });
    assert.strictEqual(result, true);
    assert.strictEqual(gcm.tag.length(), 4, 'computed tag must be 4 bytes');
  });

  it('decryption – short mismatching tag should return false', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    // Zero internal state → computed tag = 0…0
    gcm._hashSubkey = [0, 0, 0, 0];
    gcm._s = [0, 0, 0, 0];
    gcm._j0 = [0, 0, 0, 0];
    gcm._inBlock = [0, 0, 0, 0];
    gcm._cipherLength = 0;

    const wrongTag4 = '\x01\x02\x03\x04';
    const result = gcm.afterFinish(createMockOutput(() => {}), {
      decrypt: true,
      overflow: 0,
      tagLength: 32,
      tag: wrongTag4
    });
    assert.strictEqual(result, false);
  });

  it('decryption – overflow + short mismatching tag should return false', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    // Zero internal state again.
    gcm._hashSubkey = [0, 0, 0, 0];
    gcm._s = [0, 0, 0, 0];
    gcm._j0 = [0, 0, 0, 0];
    gcm._inBlock = [0, 0, 0, 0];
    gcm._cipherLength = 0;

    const mockOut = createMockOutput(function (bytes) {
      this.calledWith = bytes;
    });

    const wrongTag4 = '\xAA\xBB\xCC\xDD';
    const result = gcm.afterFinish(mockOut, {
      decrypt: true,
      overflow: 7,
      tagLength: 32,
      tag: wrongTag4
    });
    assert.strictEqual(result, false);
    assert.strictEqual(mockOut.calledWith, 9, 'truncate called with 16-7');
  });

  it('should throw TypeError when output.truncate is missing and overflow > 0', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });

    const badOutput = {}; // no truncate method

    assert.throws(() => {
      gcm.afterFinish(badOutput, { decrypt: true, overflow: 4 });
    }, TypeError);
  });

  it('should throw TypeError when start() was never called (missing _aDataLength)', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    // deliberately omit gcm.start(...)
    const mockOut = createMockOutput(() => {});

    assert.throws(() => {
      gcm.afterFinish(mockOut, { decrypt: false, overflow: 0 });
    }, TypeError);
  });

  it('should throw TypeError when cipher is undefined', function () {
    // Create GCM without a cipher but *do not* call start().
    const gcm = new forge.cipher.modes.gcm({}); // no cipher supplied
    const mockOut = createMockOutput(() => {});

    // afterFinish should detect the missing cipher and throw.
    assert.throws(() => {
      gcm.afterFinish(mockOut, { decrypt: false, overflow: 0 });
    }, TypeError);
  });

  it('should throw an Error when tagLength is undefined', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    // start not called → _tagLength never set
    const mockOut = createMockOutput(() => {});

    assert.throws(() => {
      gcm.afterFinish(mockOut, { decrypt: false, overflow: 0 });
    }, Error);
  });

  it('should throw TypeError when internal hash table _m is missing', function () {
    const gcm = new forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcm.start({ iv: makeZeroIv() });
    // delete the pre‑computed table
    delete gcm._m;

    const mockOut = createMockOutput(() => {});

    assert.throws(() => {
      gcm.afterFinish(mockOut, { decrypt: false, overflow: 0 });
    }, TypeError);
  });
});
