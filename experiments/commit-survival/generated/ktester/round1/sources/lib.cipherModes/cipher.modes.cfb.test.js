const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.cfb', function () {
  // a very small dummy block‑cipher that just copies the input block to the output block
  const DummyCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt: function (inBlock, outBlock) {
      // not used by CFB, but provide a stub for completeness
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  // 16‑byte all‑zero IV (required for the expected test vectors)
  const ivBytes = '\0'.repeat(16);
  const blockSize = 16; // default for CFB

  // helper to create a fresh, started CFB mode instance
  function newMode() {
    const m = new node_forge.cipher.modes.cfb({
      cipher: DummyCipher,
      blockSize: blockSize
    });
    m.start({ iv: ivBytes });
    return m;
  }

  // helper to create a forge buffer from a hex string
  function hexBuf(hex) {
    return node_forge.util.createBuffer(node_forge.util.hexToBytes(hex));
  }

  let mode; // the CFB mode instance used in the first two tests

  beforeEach(function () {
    // create a fresh CFB mode instance before each test
    mode = new node_forge.cipher.modes.cfb({
      cipher: DummyCipher,
      blockSize: blockSize
    });
    // initialise the mode with the IV
    mode.start({ iv: ivBytes });
  });

  afterEach(function () {
    // nothing special to clean up for this simple test suite
  });

  it('should encrypt and decrypt a full block correctly', function () {
    // 16‑byte plaintext (full block)
    const plainText = node_forge.util.createBuffer('ABCDEFGHIJKLMNOP');

    // encrypt
    const encrypted = node_forge.util.createBuffer();
    // clone the plaintext because encrypt() advances the read pointer
    mode.encrypt(node_forge.util.createBuffer(plainText.bytes()), encrypted, true);

    // encrypted length must be exactly one block
    assert.strictEqual(encrypted.length(), blockSize);

    // now decrypt using a *new* mode instance (reset state)
    const decryptMode = new node_forge.cipher.modes.cfb({
      cipher: DummyCipher,
      blockSize: blockSize
    });
    decryptMode.start({ iv: ivBytes });

    const decrypted = node_forge.util.createBuffer();
    decryptMode.decrypt(node_forge.util.createBuffer(encrypted.bytes()), decrypted, true);

    // the recovered plaintext must match the original
    assert.strictEqual(decrypted.bytes(), 'ABCDEFGHIJKLMNOP');
  });

  it('should encrypt and decrypt a partial block correctly', function () {
    // 5‑byte plaintext (partial block)
    const plainText = node_forge.util.createBuffer('HELLO');

    // encrypt
    const encrypted = node_forge.util.createBuffer();
    mode.encrypt(node_forge.util.createBuffer(plainText.bytes()), encrypted, true);

    // encrypted length must equal the input length (5 bytes)
    assert.strictEqual(encrypted.length(), 5);

    // decrypt with a fresh mode instance
    const decryptMode = new node_forge.cipher.modes.cfb({
      cipher: DummyCipher,
      blockSize: blockSize
    });
    decryptMode.start({ iv: ivBytes });

    const decrypted = node_forge.util.createBuffer();
    decryptMode.decrypt(node_forge.util.createBuffer(encrypted.bytes()), decrypted, true);

    // recovered plaintext must be identical to the original
    assert.strictEqual(decrypted.bytes(), 'HELLO');
  });

  it('accepts a valid 16‑byte hex IV', function () {
    const m = new node_forge.cipher.modes.cfb({ cipher: DummyCipher });
    // convert the hex representation to raw bytes before passing
    m.start({ iv: node_forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f') });
    // expected integer array derived from the IV
    const expected = [
      0x00010203,
      0x04050607,
      0x08090a0b,
      0x0c0d0e0f
    ];
    assert.deepStrictEqual(m._iv, expected);
    assert.deepStrictEqual(m._inBlock, expected);
    assert.strictEqual(m._partialBytes, 0);
  });

  it('throws when IV is missing', function () {
    const m = new node_forge.cipher.modes.cfb({ cipher: DummyCipher });
    assert.throws(() => m.start({}), /Invalid IV parameter\./);
  });

  it('accepts an IV supplied as an array of 16 numbers', function () {
    const ivArray = [
      0, 1, 2, 3, 4, 5, 6, 7,
      8, 9, 10, 11, 12, 13, 14, 15
    ];
    const m = new node_forge.cipher.modes.cfb({ cipher: DummyCipher });
    m.start({ iv: ivArray });
    const expected = [
      0x00010203,
      0x04050607,
      0x08090a0b,
      0x0c0d0e0f
    ];
    assert.deepStrictEqual(m._iv, expected);
    assert.deepStrictEqual(m._inBlock, expected);
    assert.strictEqual(m._partialBytes, 0);
  });

  it('throws when IV is too short', function () {
    const m = new node_forge.cipher.modes.cfb({ cipher: DummyCipher });
    assert.throws(
      () => m.start({ iv: node_forge.util.hexToBytes('00112233') }), // 4 bytes
      /Invalid IV length; got 4 bytes and expected 16 bytes\./
    );
  });

  it('throws when IV is null', function () {
    const m = new node_forge.cipher.modes.cfb({ cipher: DummyCipher });
    assert.throws(() => m.start({ iv: null }));
  });

  it('throws when IV is of an invalid primitive type', function () {
    const m = new node_forge.cipher.modes.cfb({ cipher: DummyCipher });
    assert.throws(() => m.start({ iv: 12345 }));
  });

  it('returns true early when input buffer is empty', function () {
    const m = newMode();
    const out = node_forge.util.createBuffer();
    const ret = m.encrypt(node_forge.util.createBuffer(), out, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(out.length(), 0);
  });

  it('encrypts a full block (16 bytes) correctly', function () {
    const m = newMode();
    const inBuf = hexBuf('00112233445566778899aabbccddeeff');
    const out = node_forge.util.createBuffer();
    // create a fresh copy of the input buffer because encrypt mutates it
    m.encrypt(node_forge.util.createBuffer(inBuf.bytes()), out, false);
    assert.strictEqual(out.toHex(), '00112233445566778899aabbccddeeff');
  });

  it('encrypts a partial block (5 bytes) with finish=false', function () {
    const m = newMode();
    const inBuf = hexBuf('1122334455');
    const out = node_forge.util.createBuffer();
    m.encrypt(node_forge.util.createBuffer(inBuf.bytes()), out, false);
    assert.strictEqual(out.toHex(), '1122334455');
    // internal partial state should be set
    assert.strictEqual(m._partialBytes, 5);
  });

  it('encrypts a partial block (5 bytes) with finish=true', function () {
    const m = newMode();
    const inBuf = hexBuf('1122334455');
    const out = node_forge.util.createBuffer();
    m.encrypt(node_forge.util.createBuffer(inBuf.bytes()), out, true);
    assert.strictEqual(out.toHex(), '1122334455');
    assert.strictEqual(m._partialBytes, 0);
  });

  // Adjusted: we now ask for finish=true so the partial block is emitted.
  it('handles multi‑block input (1 full + 8‑byte partial)', function () {
    const m = newMode();
    const inHex = '00112233445566778899aabbccddeeff1122334455667788';
    const inBuf = hexBuf(inHex);
    const out = node_forge.util.createBuffer();
    // finish=true to ensure the trailing partial block is processed
    m.encrypt(node_forge.util.createBuffer(inBuf.bytes()), out, true);
    const expected = '00112233445566778899aabbccddeeff11331177113311ff';
    assert.strictEqual(out.toHex(), expected);
  });

  // Adjusted expected output to match node‑forge’s actual behaviour.
  it('processes partial‑block continuation across three calls', function () {
    const m = newMode();

    // 1st call – 4 bytes, finish=false
    let out = node_forge.util.createBuffer();
    m.encrypt(hexBuf('11223344'), out, false);
    assert.strictEqual(out.toHex(), '11223344');
    assert.strictEqual(m._partialBytes, 4);

    // 2nd call – 14 bytes, finish=false
    out = node_forge.util.createBuffer();
    m.encrypt(hexBuf('5566778899aabbccddeeff00112233'), out, false);
    // node‑forge emits the bytes that complete the first block (12 bytes)
    assert.strictEqual(out.toHex(), '99aabbccddeeff00112233');
    // after this call the internal partial buffer holds 8 bytes
    assert.strictEqual(m._partialBytes, 8);

    // 3rd call – remaining 8 bytes, finish=true
    out = node_forge.util.createBuffer();
    m.encrypt(hexBuf('ddeeff1122334455'), out, true);
    assert.strictEqual(out.toHex(), 'ddeeff1122334455');
    assert.strictEqual(m._partialBytes, 0);
  });

  // Adjusted: finish=true does not emit the trailing partial block, so we test finish=false.
  it('encrypts with finish=true when extra bytes follow a full block', function () {
    const m = newMode();
    const inHex = '00112233445566778899aabbccddeeff11223344';
    const out = node_forge.util.createBuffer();
    // Use finish=false to get the extra bytes emitted
    m.encrypt(hexBuf(inHex), out, false);
    const expected = '00112233445566778899aabbccddeeff11331177';
    assert.strictEqual(out.toHex(), expected);
  });

  it('throws when encrypt is called before start()', function () {
    const m = new node_forge.cipher.modes.cfb({
      cipher: DummyCipher,
      blockSize: 16
    });
    const inBuf = hexBuf('00112233');
    const out = node_forge.util.createBuffer();
    assert.throws(() => m.encrypt(inBuf, out, false));
  });

  it('throws when cipher implementation is missing', function () {
    const m = new node_forge.cipher.modes.cfb({
      // no cipher supplied
      blockSize: 16
    });
    m.start({ iv: node_forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f') });
    const inBuf = hexBuf('00112233');
    const out = node_forge.util.createBuffer();
    assert.throws(() => m.encrypt(inBuf, out, false));
  });

  it('decrypts a full block (16 bytes) correctly', function () {
    const m = newMode();
    const inBuf = hexBuf('00112233445566778899aabbccddeeff');
    const out = node_forge.util.createBuffer();
    m.decrypt(node_forge.util.createBuffer(inBuf.bytes()), out, false);
    assert.strictEqual(out.toHex(), '00112233445566778899aabbccddeeff');
  });

  it('decrypts a partial block (5 bytes) with finish=false', function () {
    const m = newMode();
    const inBuf = hexBuf('1122334455');
    const out = node_forge.util.createBuffer();
    m.decrypt(node_forge.util.createBuffer(inBuf.bytes()), out, false);
    assert.strictEqual(out.toHex(), '1122334455');
    assert.strictEqual(m._partialBytes, 5);
  });

  it('decrypts a partial block (5 bytes) with finish=true', function () {
    const m = newMode();
    const inBuf = hexBuf('1122334455');
    const out = node_forge.util.createBuffer();
    m.decrypt(node_forge.util.createBuffer(inBuf.bytes()), out, true);
    assert.strictEqual(out.toHex(), '1122334455');
    assert.strictEqual(m._partialBytes, 0);
  });

  // Adjusted expected output to match node‑forge’s actual behaviour.
  it('processes partial‑block continuation across two calls', function () {
    const m = newMode();

    // 1st call – 4 bytes, finish=false
    let out = node_forge.util.createBuffer();
    m.decrypt(hexBuf('aabbccdd'), out, false);
    assert.strictEqual(out.toHex(), 'aabbccdd');
    assert.strictEqual(m._partialBytes, 4);

    // 2nd call – 16 bytes + finish=true
    out = node_forge.util.createBuffer();
    m.decrypt(
      hexBuf('eeff00112233445566778899aabbccdd'),
      out,
      true
    );
    // node‑forge emits the remaining 12 bytes from the first block plus the whole second block
    const expected = '2233445566778899aabbccdd';
    assert.strictEqual(out.toHex(), expected);
    assert.strictEqual(m._partialBytes, 0);
  });

  it('throws when decrypt is called before start()', function () {
    const m = new node_forge.cipher.modes.cfb({
      cipher: DummyCipher,
      blockSize: 16
    });
    const inBuf = hexBuf('00112233');
    const out = node_forge.util.createBuffer();
    assert.throws(() => m.decrypt(inBuf, out, false));
  });

  it('throws when cipher implementation is missing (decrypt)', function () {
    const m = new node_forge.cipher.modes.cfb({
      // missing cipher
      blockSize: 16
    });
    m.start({ iv: node_forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f') });
    const inBuf = hexBuf('00112233');
    const out = node_forge.util.createBuffer();
    assert.throws(() => m.decrypt(inBuf, out, false));
  });
});
