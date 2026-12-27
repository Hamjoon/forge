const assert = require('assert');
const forge = require('node-forge');

// helper: create a forge buffer from a hex string
function bufferFromHex(hex) {
  // forge.util.hexToBytes converts hex to a binary string
  return forge.util.createBuffer(forge.util.hexToBytes(hex), 'raw');
}

// helper: finish encryption/decryption and return the tag as hex string
// `mode` is the GCM mode instance created by forge.cipher.modes.gcm
function finishAndGetTag(mode, { decrypt, overflow }) {
  const out = forge.util.createBuffer();
  // afterFinish returns true/false for authentication; we only need the tag
  mode.afterFinish(out, { decrypt, overflow });
  return mode.tag.toHex();
}

describe('cipher.modes.gcm.prototype.start', function () {
  let GCMMode;
  let dummyCipher;

  // Runs once before all tests
  before(function () {
    // a minimal block‑cipher mock that satisfies the GCM implementation:
    // encrypt(inBlock, outBlock) copies the input block to the output block.
    dummyCipher = {
      encrypt: function (inBlock, outBlock) {
        for (let i = 0; i < inBlock.length; ++i) {
          outBlock[i] = inBlock[i];
        }
      }
    };
  });

  // Runs before each test – create a fresh GCM mode instance
  beforeEach(function () {
    GCMMode = new forge.cipher.modes.gcm({ cipher: dummyCipher });
  });

  // Runs after each test – reset references
  afterEach(function () {
    GCMMode = null;
  });

  // Runs once after all tests
  after(function () {
    dummyCipher = null;
  });

  it('should throw if iv option is missing', function () {
    assert.throws(() => {
      GCMMode.start({});
    }, /Invalid IV parameter/);
  });

  it('should initialise correctly with a 96‑bit IV', function () {
    // 12‑byte (96‑bit) IV
    const iv = forge.util.createBuffer('0123456789AB', 'raw'); // 12 bytes
    GCMMode.start({ iv: iv });

    // _j0 should be [ivInt0, ivInt1, ivInt2, 1]
    const j0 = GCMMode._j0;
    assert.strictEqual(j0.length, 4);
    // reconstruct the three 32‑bit ints from the original IV
    const expected = [
      iv.getInt32(),
      iv.getInt32(),
      iv.getInt32(),
      1
    ];
    // reset buffer read pointer for later checks (not needed here)
    iv.read = 0;

    assert.deepStrictEqual(j0, expected);
    // _inBlock should be a copy of _j0 then incremented (counter block)
    const inBlock = GCMMode._inBlock;
    const expectedIn = expected.slice(0);
    // inc32 increments the last 32‑bit word
    expectedIn[3] = (expectedIn[3] + 1) >>> 0;
    assert.deepStrictEqual(inBlock, expectedIn);
  });

  it('should initialise correctly with a non‑96‑bit IV', function () {
    // 16‑byte IV (not 12 bytes)
    const iv = forge.util.createBuffer('00112233445566778899AABBCCDDEEFF', 'raw');
    GCMMode.start({ iv: iv });

    // _j0 must be defined and be an array of four 32‑bit integers
    assert.ok(Array.isArray(GCMMode._j0));
    assert.strictEqual(GCMMode._j0.length, 4);
    // _inBlock should be a copy of _j0 and then incremented
    const inBlock = GCMMode._inBlock;
    const j0 = GCMMode._j0;
    const expectedIn = j0.slice(0);
    expectedIn[3] = (expectedIn[3] + 1) >>> 0;
    assert.deepStrictEqual(inBlock, expectedIn);
  });

  it('should reject a mismatching authentication tag when decrypting', function () {
    // Use a proper 12‑byte IV and a dummy tag of the wrong length
    const iv = forge.util.createBuffer('0123456789AB', 'raw');
    const wrongTag = forge.util.createBuffer('deadbeef', 'raw'); // 4 bytes, but default tagLength is 128 bits (16 bytes)

    assert.throws(() => {
      GCMMode.start({
        iv: iv,
        decrypt: true,
        tag: wrongTag.bytes(),
        tagLength: 128 // expects a 16‑byte tag
      });
    }, /Authentication tag does not match tag length/);
  });

  it('should initialise correctly with a 96‑bit IV (default tag length)', function () {
    // 12‑byte IV (96 bits)
    const iv = forge.util.createBuffer('\x00\x11\x22\x33\x44\x55\x66\x77\x88\x99\xaa\xbb', 'raw');
    GCMMode.start({ iv });

    // J0 = IV || 0x00000001
    const expectedJ0 = [
      iv.getInt32(),
      iv.getInt32(),
      iv.getInt32(),
      1
    ];
    // reset read pointer for possible later use
    iv.read = 0;

    assert.deepStrictEqual(GCMMode._j0, expectedJ0, '_j0 must match IV||1');

    // _inBlock should be J0 incremented (counter block)
    const expectedIn = expectedJ0.slice();
    expectedIn[3] = (expectedIn[3] + 1) >>> 0;
    assert.deepStrictEqual(GCMMode._inBlock, expectedIn, '_inBlock must be J0+1');
  });

  it('should initialise correctly with a non‑96‑bit IV (default tag length)', function () {
    // 16‑byte IV (not 12 bytes)
    const ivHex = '00112233445566778899aabbccddeeff';
    const iv = bufferFromHex(ivHex);
    GCMMode.start({ iv });

    // _j0 must be an array of four 32‑bit ints
    assert.ok(Array.isArray(GCMMode._j0));
    assert.strictEqual(GCMMode._j0.length, 4);

    // _inBlock should be a copy of _j0 incremented
    const expectedIn = GCMMode._j0.slice();
    expectedIn[3] = (expectedIn[3] + 1) >>> 0;
    assert.deepStrictEqual(GCMMode._inBlock, expectedIn);
  });

  it('should initialise correctly with an IV longer than block size (20 bytes)', function () {
    // 20‑byte IV – transformIV will truncate to first 16 bytes
    const ivHex = '00112233445566778899aabbccddeeff01020304';
    const iv = bufferFromHex(ivHex);
    GCMMode.start({ iv });

    // With the dummy cipher (H = 0), GHASH of any IV yields zero.
    const expectedJ0 = [0, 0, 0, 0];
    assert.deepStrictEqual(GCMMode._j0, expectedJ0);
  });

  it('should generate the correct tag for a 12‑byte IV (encryption, default tag length)', function () {
    const iv = forge.util.createBuffer('\x00\x11\x22\x33\x44\x55\x66\x77\x88\x99\xaa\xbb', 'raw');
    // specify a 96‑bit tag length to match the expected 12‑byte tag
    GCMMode.start({ iv, tagLength: 96 });

    // No data is encrypted; directly finish
    const tagHex = finishAndGetTag(GCMMode, { decrypt: false, overflow: 0 });
    // With identity cipher, tag = first 12 bytes of J0 = the IV itself
    const expectedTag = '00112233445566778899aabb';
    assert.strictEqual(tagHex, expectedTag);
    assert.strictEqual(GCMMode.tag.length(), 12);
  });

  it('should generate an all‑zero tag for a 16‑byte IV (encryption, default tag length)', function () {
    const iv = bufferFromHex('00112233445566778899aabbccddeeff');
    GCMMode.start({ iv });

    const tagHex = finishAndGetTag(GCMMode, { decrypt: false, overflow: 0 });
    const expectedTag = '00000000000000000000000000000000';
    assert.strictEqual(tagHex, expectedTag);
    assert.strictEqual(GCMMode.tag.length(), 16);
  });

  it('should generate an all‑zero tag for an IV longer than block size (encryption)', function () {
    const iv = bufferFromHex('00112233445566778899aabbccddeeff01020304');
    GCMMode.start({ iv });

    const tagHex = finishAndGetTag(GCMMode, { decrypt: false, overflow: 0 });
    const expectedTag = '00000000000000000000000000000000';
    assert.strictEqual(tagHex, expectedTag);
  });

  it('should succeed authentication with correct tag in decrypt mode (default tag length)', function () {
    const iv = forge.util.createBuffer('\x00\x11\x22\x33\x44\x55\x66\x77\x88\x99\xaa\xbb', 'raw');
    // With identity cipher and 96‑bit tag, the correct tag is the IV itself
    const correctTagHex = '00112233445566778899aabb';

    // start in decrypt mode with the correct tag (raw bytes) and matching tag length (96 bits)
    GCMMode.start({
      iv,
      decrypt: true,
      tagLength: 96,
      tag: forge.util.hexToBytes(correctTagHex)
    });

    // afterFinish should return true and the generated tag must match
    const out = forge.util.createBuffer();
    const ok = GCMMode.afterFinish(out, { decrypt: true, overflow: 0 });
    assert.strictEqual(ok, true, 'authentication should succeed');
    assert.strictEqual(GCMMode.tag.toHex(), correctTagHex);
  });

  it('should succeed authentication with custom 64‑bit tag length', function () {
    const iv = forge.util.createBuffer('\x00\x11\x22\x33\x44\x55\x66\x77\x88\x99\xaa\xbb', 'raw');
    const tag64Hex = '0011223344556677'; // 8 bytes (first 8 bytes of J0)

    GCMMode.start({
      iv,
      decrypt: true,
      tagLength: 64,
      tag: forge.util.hexToBytes(tag64Hex)
    });

    const out = forge.util.createBuffer();
    const ok = GCMMode.afterFinish(out, { decrypt: true, overflow: 0 });
    assert.strictEqual(ok, true);
    assert.strictEqual(GCMMode.tag.toHex(), tag64Hex);
    assert.strictEqual(GCMMode.tag.length(), 8);
  });

  it('should ignore additional authenticated data (AAD) for tag generation (encryption)', function () {
    const iv = forge.util.createBuffer('\x00\x11\x22\x33\x44\x55\x66\x77\x88\x99\xaa\xbb', 'raw');
    const aad = forge.util.createBuffer('\x01\x02\x03\x04\x05', 'raw');

    GCMMode.start({
      iv,
      additionalData: aad,
      tagLength: 96 // match expected 12‑byte tag
    });

    const tagHex = finishAndGetTag(GCMMode, { decrypt: false, overflow: 0 });
    // Tag should still be the IV (first 12 bytes of J0)
    const expectedTag = '00112233445566778899aabb';
    assert.strictEqual(tagHex, expectedTag);
  });

  it('should throw when the cipher option is omitted', function () {
    // Create a GCM instance without a cipher
    const gcmNoCipher = new forge.cipher.modes.gcm({});
    const iv = bufferFromHex('00000000000000000000000000000000');

    assert.throws(() => {
      gcmNoCipher.start({ iv });
    }, /Cannot read properties.*'encrypt'/);
  });

  it('should throw when the provided cipher lacks an encrypt method', function () {
    const gcmBadCipher = new forge.cipher.modes.gcm({ cipher: {} });
    const iv = bufferFromHex('0102030405060708090a0b0c0d0e0f10');

    assert.throws(() => {
      gcmBadCipher.start({ iv });
    }, /this\.cipher\.encrypt is not a function/);
  });

  it('should throw when decrypt mode is used without a tag', function () {
    const iv = forge.util.createBuffer('\x00\x11\x22\x33\x44\x55\x66\x77\x88\x99\xaa\xbb', 'raw');

    assert.throws(() => {
      GCMMode.start({
        iv,
        decrypt: true
        // no tag supplied
      });
    }, /Authentication tag does not match tag length/);
  });

  it('should throw a TypeError when start is called with null options', function () {
    assert.throws(() => {
      GCMMode.start(null);
    }, TypeError);
  });
});
