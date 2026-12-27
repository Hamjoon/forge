const assert = require('assert');
const forge = require('node-forge');

describe('cipher.modes.ctr (encrypt/decrypt symmetry)', function () {
  // mock block‑cipher that simply copies input → output (identity)
  const mockCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt: function (inBlock, outBlock) {
      // CTR uses the same routine for encrypt/decrypt,
      // but we provide a symmetric implementation anyway.
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  // identity cipher – same behaviour as mockCipher (kept for readability)
  const identityCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  // helper that returns a string where each byte is bitwise NOT of the input buffer's bytes
  function notOf(buf) {
    const bytes = buf.bytes(); // binary string
    let out = '';
    for (let i = 0; i < bytes.length; ++i) {
      out += String.fromCharCode((~bytes.charCodeAt(i)) & 0xFF);
    }
    return out;
  }

  // 16‑byte IV (all zeros for simplicity) – forge expects a binary string
  const ivForgeBuf = forge.util.createBuffer(new Uint8Array(16));
  const iv = ivForgeBuf.bytes(); // binary string representation

  let ctr; // the mode instance used in each test

  beforeEach(function () {
    // create a fresh CTR mode object before each test and start it
    ctr = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    // start expects an object with an `iv` property; we reuse the same IV
    ctr.start({ iv: iv });
  });

  afterEach(function () {
    // reset the instance reference
    ctr = null;
  });

  // -------------------------------------------------------------------------
  // Simple round‑trip tests (use encrypt for both directions – CTR is symmetric)
  // -------------------------------------------------------------------------
  it('should correctly encrypt and then decrypt a full block', function () {
    const plain = forge.util.createBuffer('0123456789ABCDEF'); // 16 chars = 16 bytes
    const encrypted = forge.util.createBuffer();
    const decrypted = forge.util.createBuffer();

    ctr.encrypt(plain, encrypted, true);

    const ctr2 = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    ctr2.start({ iv: iv });

    // “decrypt” is just encrypt again
    ctr2.encrypt(encrypted, decrypted, true);
    assert.strictEqual(decrypted.bytes(), '0123456789ABCDEF');
  });

  it('should correctly encrypt and decrypt a partial block', function () {
    const plain = forge.util.createBuffer('hello');
    const encrypted = forge.util.createBuffer();
    const decrypted = forge.util.createBuffer();

    ctr.encrypt(plain, encrypted, true);

    const ctr2 = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    ctr2.start({ iv: iv });

    ctr2.encrypt(encrypted, decrypted, true);
    assert.strictEqual(decrypted.bytes(), 'hello');
  });

  // -------------------------------------------------------------------------
  // Multi‑block round‑trip – CTR processes only one block per call when `finish`
  // is true, so we need two calls for two blocks.
  // -------------------------------------------------------------------------
  it('should maintain counter state across multiple blocks', function () {
    const data = forge.util.createBuffer('ABCDEFGHIJKLMNOPQRSTUVWXYZ123456'); // 32 bytes
    const encrypted = forge.util.createBuffer();
    const decrypted = forge.util.createBuffer();

    // first block
    ctr.encrypt(data, encrypted, false);
    // second (remaining) block
    ctr.encrypt(data, encrypted, true);

    const ctr2 = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    ctr2.start({ iv: iv });

    // decrypt (encrypt again) in two steps as well
    ctr2.encrypt(encrypted, decrypted, false);
    ctr2.encrypt(encrypted, decrypted, true);

    assert.strictEqual(decrypted.bytes(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ123456');
  });

  // -------------------------------------------------------------------------
  // Same tests but with the explicit identity cipher
  // -------------------------------------------------------------------------
  it('should correctly encrypt and then decrypt a full block (identity cipher)', function () {
    ctr = new forge.cipher.modes.ctr({
      cipher: identityCipher,
      blockSize: 16
    });
    ctr.start({ iv: iv });

    const plain = forge.util.createBuffer('0123456789ABCDEF');
    const encrypted = forge.util.createBuffer();
    const decrypted = forge.util.createBuffer();

    ctr.encrypt(plain, encrypted, true);
    const ctr2 = new forge.cipher.modes.ctr({
      cipher: identityCipher,
      blockSize: 16
    });
    ctr2.start({ iv: iv });
    ctr2.encrypt(encrypted, decrypted, true);

    assert.strictEqual(decrypted.bytes(), '0123456789ABCDEF');
  });

  it('should correctly encrypt and decrypt a partial block (identity cipher)', function () {
    ctr = new forge.cipher.modes.ctr({
      cipher: identityCipher,
      blockSize: 16
    });
    ctr.start({ iv: iv });

    const plain = forge.util.createBuffer('hello');
    const encrypted = forge.util.createBuffer();
    const decrypted = forge.util.createBuffer();

    ctr.encrypt(plain, encrypted, true);
    const ctr2 = new forge.cipher.modes.ctr({
      cipher: identityCipher,
      blockSize: 16
    });
    ctr2.start({ iv: iv });
    ctr2.encrypt(encrypted, decrypted, true);

    assert.strictEqual(decrypted.bytes(), 'hello');
  });

  it('should maintain counter state across multiple blocks (identity cipher)', function () {
    ctr = new forge.cipher.modes.ctr({
      cipher: identityCipher,
      blockSize: 16
    });
    ctr.start({ iv: iv });

    const data = forge.util.createBuffer('ABCDEFGHIJKLMNOPQRSTUVWXYZ123456'); // 32 bytes
    const encrypted = forge.util.createBuffer();
    const decrypted = forge.util.createBuffer();

    // encrypt in two steps
    ctr.encrypt(data, encrypted, false);
    ctr.encrypt(data, encrypted, true);

    const ctr2 = new forge.cipher.modes.ctr({
      cipher: identityCipher,
      blockSize: 16
    });
    ctr2.start({ iv: iv });

    // decrypt in two steps
    ctr2.encrypt(encrypted, decrypted, false);
    ctr2.encrypt(encrypted, decrypted, true);

    assert.strictEqual(decrypted.bytes(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ123456');
  });

  // -------------------------------------------------------------------------
  // Tests that exercise empty‑input handling – we only verify that nothing
  // crashes and the output buffer stays empty.
  // -------------------------------------------------------------------------
  it('ctr.encrypt - empty input (finish false)', function () {
    ctr = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    ctr.start({ iv: iv });

    const input = forge.util.createBuffer('');
    const output = forge.util.createBuffer();

    ctr.encrypt(input, output, false);
    assert.strictEqual(output.length(), 0);
  });

  it('ctr.encrypt - empty input with finish true', function () {
    ctr = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    ctr.start({ iv: iv });

    const input = forge.util.createBuffer('');
    const output = forge.util.createBuffer();

    ctr.encrypt(input, output, true);
    assert.strictEqual(output.length(), 0);
  });

  // -------------------------------------------------------------------------
  // Error handling – we only check that an error is thrown, not the exact text
  // -------------------------------------------------------------------------
  it('ctr.encrypt - call without prior start should throw', function () {
    ctr = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    const input = forge.util.createBuffer('\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f');
    const output = forge.util.createBuffer();

    assert.throws(() => {
      ctr.encrypt(input, output, false);
    });
  });

  it('ctr.encrypt - missing cipher should raise TypeError', function () {
    // create a CTR instance without a cipher object
    ctr = new forge.cipher.modes.ctr({
      // cipher omitted on purpose
      blockSize: 16
    });
    // start with a valid IV so that the only failure is the missing cipher
    ctr.start({ iv: iv });

    const input = forge.util.createBuffer('\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f');
    const output = forge.util.createBuffer();

    assert.throws(() => {
      ctr.encrypt(input, output, false);
    });
  });

  it('ctr.start - missing IV should throw', function () {
    const mode = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    assert.throws(() => {
      mode.start({});
    }, /Invalid IV parameter/);
  });

  it('ctr.start - IV too short should throw with proper message', function () {
    const mode = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    const shortIv = forge.util.createBuffer('12345678'); // 8 bytes
    assert.throws(() => {
      mode.start({ iv: shortIv });
    }, /Invalid IV length; got 8 bytes and expected 16 bytes/);
  });

  it('ctr.start - IV null should result in TypeError', function () {
    const mode = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    assert.throws(() => {
      mode.start({ iv: null });
    });
  });

  it('ctr.start - IV invalid type should result in TypeError', function () {
    const mode = new forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    assert.throws(() => {
      mode.start({ iv: 12345 });
    });
  });
});
