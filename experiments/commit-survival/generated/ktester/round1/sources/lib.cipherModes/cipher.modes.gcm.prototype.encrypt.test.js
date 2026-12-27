const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.encrypt', function () {
  // -------------------------------------------------------------------------
  // Helper: a constant block‑cipher whose encrypt method writes a predefined
  // 32‑bit word array (the keystream) into the output block.  This makes the
  // GCM encrypt operation deterministic for the tests.
  // -------------------------------------------------------------------------
  function createConstantCipher(keystream) {
    return {
      encrypt: function (inBlock, outBlock) {
        // copy the predefined keystream into the output block
        for (let i = 0; i < keystream.length; ++i) {
          outBlock[i] = keystream[i];
        }
      },
      decrypt: function () {
        // not needed for the encrypt tests
      }
    };
  }

  // -------------------------------------------------------------------------
  // Helper: creates a GCM mode instance that uses the constant cipher.
  // -------------------------------------------------------------------------
  function createGcmWithConstantCipher(keystream) {
    const mode = new node_forge.cipher.modes.gcm({
      cipher: createConstantCipher(keystream),
      blockSize: 16
    });
    // 12‑byte zero IV – deterministic for all tests
    const iv = new Uint8Array(12);
    mode.start({ iv });
    return mode;
  }

  // -------------------------------------------------------------------------
  // Shared fixtures.
  // -------------------------------------------------------------------------
  let iv;           // 12‑byte IV (all zeros)
  let input;        // forge.util.Buffer that will be encrypted
  let output;       // forge.util.Buffer that will receive the ciphertext

  before(function () {
    iv = new Uint8Array(12);
  });

  beforeEach(function () {
    // Fresh buffers for each test.
    input = node_forge.util.createBuffer();
    output = node_forge.util.createBuffer();
  });

  // -------------------------------------------------------------------------
  // Test: encrypt a partial block (4‑byte input) using a keystream that has
  // only the last 32‑bit word equal to 0x00000002 (the expected counter block
  // for a zero IV).
  // -------------------------------------------------------------------------
  it('should correctly encrypt a partial block (4‑byte input)', function () {
    const gcm = createGcmWithConstantCipher([0, 0, 0, 2]);

    // Prepare a 4‑byte plaintext.
    input.putBytes('test'); // ASCII: 0x74 0x65 0x73 0x74

    // Perform encryption; `finish` is true because this is the only chunk.
    gcm.encrypt(input, output, true);

    // Verify that the output length matches the input length.
    assert.strictEqual(output.length(), 4);

    // Expected ciphertext: "tesv" (last byte XORed with 0x02).
    const expected = node_forge.util.createBuffer('tesv').bytes();
    assert.strictEqual(output.bytes(), expected);
  });

  // -------------------------------------------------------------------------
  // Test: encrypt a full 16‑byte block with the same keystream.
  // -------------------------------------------------------------------------
  it('should correctly encrypt a full 16‑byte block', function () {
    const gcm = createGcmWithConstantCipher([0, 0, 0, 2]);

    // 16‑byte plaintext – each 4‑byte word will have its last byte toggled.
    const plain = 'ABCDEFGHIJKLMNOP'; // 16 ASCII chars
    input.putBytes(plain);

    gcm.encrypt(input, output, true);

    // Expected ciphertext: every 4th character (i.e., the 4th, 8th, 12th,
    // 16th) is incremented by 2 (because 0x00 ^ 0x02 = 0x02).
    const expectedBytes = Buffer.from(plain, 'utf8')
      .map((b, i) => ((i + 1) % 4 === 0 ? b ^ 0x02 : b));

    const expected = node_forge.util.createBuffer(expectedBytes).bytes();

    assert.strictEqual(output.length(), 16);
    assert.strictEqual(output.bytes(), expected);
  });

  // -------------------------------------------------------------------------
  // Helper for the remaining tests – a constant keystream that matches the
  // expectations in the original test suite.
  // -------------------------------------------------------------------------
  const constantKeystream = [
    0xAAAAAAAA, // word 0
    0xBBBBBBBB, // word 1
    0xCCCCCCCC, // word 2
    0xDDDDDDDD  // word 3
  ];

  it('should return true for empty input without touching output', function () {
    const mode = createGcmWithConstantCipher(constantKeystream);
    const ret = mode.encrypt(node_forge.util.createBuffer(), output, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('should encrypt a full block and update _cipherLength', function () {
    const mode = createGcmWithConstantCipher(constantKeystream);
    input.putInt32(0x11111111)
         .putInt32(0x22222222)
         .putInt32(0x33333333)
         .putInt32(0x44444444);
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, undefined);
    // Expected XOR values
    const expected = [
      0xBBBBBBBB, // AAAAAAAA ^ 11111111
      0x99999999, // BBBBBBBB ^ 22222222
      0xFFFFFFFF, // CCCCCCCC ^ 33333333
      0x99999999  // DDDDDDDD ^ 44444444
    ];
    const outWords = [
      output.getInt32(),
      output.getInt32(),
      output.getInt32(),
      output.getInt32()
    ];
    assert.deepStrictEqual(outWords, expected);
    assert.strictEqual(mode._cipherLength, 16);
  });

  it('should handle partial block without finish (early true)', function () {
    const mode = createGcmWithConstantCipher(constantKeystream);
    input.putInt32(0x01020304).putInt32(0x05060708); // 8 bytes
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    // Expected XORed bytes (keystream word 0xAAAAAAAA ^ 0x01020304 = 0xAB... etc.)
    const expected = Buffer.from([0xAB, 0xA8, 0xA9, 0xAE, 0xBE, 0xBD, 0xBC, 0xB3]);
    assert.strictEqual(output.length(), 8);
    assert.strictEqual(output.bytes(), expected.toString('binary'));
    assert.strictEqual(mode._partialBytes, 8);
  });

  it('should handle partial block with finish true', function () {
    const mode = createGcmWithConstantCipher(constantKeystream);
    input.putInt32(0x01020304).putInt32(0x05060708);
    const ret = mode.encrypt(input, output, true);
    assert.strictEqual(ret, undefined);
    const expected = Buffer.from([0xAB, 0xA8, 0xA9, 0xAE, 0xBE, 0xBD, 0xBC, 0xB3]);
    assert.strictEqual(output.length(), 8);
    assert.strictEqual(output.bytes(), expected.toString('binary'));
    assert.strictEqual(mode._cipherLength, 8);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('should emit remaining bytes when previous partial bytes exist', function () {
    const mode = createGcmWithConstantCipher(constantKeystream);
    // simulate previous partial state
    mode._partialBytes = 2;
    mode._partialOutput = node_forge.util.createBuffer();
    mode._partialOutput.putInt32(0xABA8A9AE).putInt32(0xBEBDBCB3);
    // new input (another 8‑byte block)
    input.putInt32(0x01020304).putInt32(0x05060708);
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    // Expected: bytes 2‑7 of the XOR result
    const expected = Buffer.from([0xA9, 0xAE, 0xBE, 0xBD, 0xBC, 0xB3]);
    assert.strictEqual(output.length(), 6);
    assert.strictEqual(output.bytes(), expected.toString('binary'));
    assert.strictEqual(mode._partialBytes, 8);
  });

  it('should encrypt a full block with finish true', function () {
    const mode = createGcmWithConstantCipher(constantKeystream);
    input.putInt32(0x11111111)
         .putInt32(0x22222222)
         .putInt32(0x33333333)
         .putInt32(0x44444444);
    const ret = mode.encrypt(input, output, true);
    assert.strictEqual(ret, undefined);
    const expected = [
      0xBBBBBBBB,
      0x99999999,
      0xFFFFFFFF,
      0x99999999
    ];
    const outWords = [
      output.getInt32(),
      output.getInt32(),
      output.getInt32(),
      output.getInt32()
    ];
    assert.deepStrictEqual(outWords, expected);
    assert.strictEqual(mode._cipherLength, 16);
  });

  it('should correctly encrypt two consecutive full blocks', function () {
    const mode = createGcmWithConstantCipher(constantKeystream);
    input.putInt32(0x11111111).putInt32(0x22222222)
         .putInt32(0x33333333).putInt32(0x44444444) // block 1
         .putInt32(0x55555555).putInt32(0x66666666)
         .putInt32(0x77777777).putInt32(0x88888888); // block 2
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, undefined);
    const expected = [
      // block 1
      0xBBBBBBBB, 0x99999999, 0xFFFFFFFF, 0x99999999,
      // block 2
      0xFFFFFFFF, 0xDDDDDDDD, 0xBBBBBBBB, 0x55555555
    ];
    const outWords = [];
    for (let i = 0; i < 8; ++i) {
      outWords.push(output.getInt32());
    }
    assert.deepStrictEqual(outWords, expected);
    assert.strictEqual(mode._cipherLength, 32);
  });

  it('should throw when encrypt is called before start()', function () {
    const mode = new node_forge.cipher.modes.gcm({
      cipher: createConstantCipher([0, 0, 0, 0])
    });
    // deliberately do NOT call start()
    const badInput = node_forge.util.createBuffer().putInt32(0x01020304);
    assert.throws(() => {
      mode.encrypt(badInput, output, false);
    }, /undefined|_m|ghash/);
  });

  it('should throw TypeError when input is null', function () {
    const mode = createGcmWithConstantCipher(constantKeystream);
    assert.throws(() => {
      mode.encrypt(null, output, false);
    }, /Cannot read property 'length'|TypeError/);
  });

  it('should throw TypeError when input lacks length()/getInt32()', function () {
    const mode = createGcmWithConstantCipher(constantKeystream);
    const malformed = {};
    assert.throws(() => {
      mode.encrypt(malformed, output, false);
    }, /length|getInt32|TypeError/);
  });

  it('should throw TypeError when output is null', function () {
    const mode = createGcmWithConstantCipher(constantKeystream);
    input.putInt32(0x01020304);
    assert.throws(() => {
      mode.encrypt(input, null, false);
    }, /Cannot read property 'putInt32'|TypeError/);
  });

  it('should propagate errors thrown by the underlying cipher', function () {
    // Use a working cipher for start, then replace it with a failing one.
    const mode = createGcmWithConstantCipher(constantKeystream);
    // Replace the encrypt method to simulate a failure during encryption.
    mode.cipher.encrypt = function () {
      throw new Error('cipher failure');
    };
    input.putInt32(0x01020304).putInt32(0x05060708);
    assert.throws(() => {
      mode.encrypt(input, output, false);
    }, /cipher failure/);
  });

  it('should throw when IV length is shorter than block size', function () {
    const mode = new node_forge.cipher.modes.gcm({ cipher: createConstantCipher([0, 0, 0, 0]) });
    const shortIv = new Uint8Array(5); // 5 bytes
    assert.throws(() => {
      mode.start({ iv: shortIv });
    }, /Invalid IV length/);
  });
});
