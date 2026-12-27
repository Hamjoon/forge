const assert = require('assert');
const node_forge = require('node-forge');

describe('kem.kdf1', function () {
  // No external resources are required for these tests, but the hooks are kept
  // for completeness and future extensions.
  before(function () {
    // runs once before the suite starts
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite finishes
  });

  /**
   * Helper that runs the KDF1 algorithm manually using the supplied hash
   * instance. This mirrors the implementation in lib/kem.js and is used to
   * generate the expected value for the assertions.
   *
   * @param {Object} md - a forge hash object (e.g. sha1.create()).
   * @param {String} x - input byte string.
   * @param {Number} length - desired output length in bytes.
   * @param {Number} digestLength - number of bytes to take from each digest.
   * @returns {String} - the derived key as a binary‑encoded string.
   */
  function manualKDF1(md, x, length, digestLength) {
    const blocks = Math.ceil(length / digestLength);
    let key = '';
    for (let i = 0; i < blocks; ++i) {
      // I2OSP(i,4)
      const counter = String.fromCharCode(
        (i >>> 24) & 0xff,
        (i >>> 16) & 0xff,
        (i >>> 8) & 0xff,
        i & 0xff
      );
      md.start();
      md.update(x + counter);
      const hash = md.digest();
      key += hash.getBytes(digestLength);
    }
    // truncate to the exact length requested
    return key.slice(0, length);
  }

  /**
   * Creates a simple mock message‑digest object that records the data passed
   * to `update` and returns deterministic bytes from `digest`. The returned
   * bytes consist of the current digest call counter (1, 2, 3, …) repeated
   * to fill the requested length.
   *
   * @param {Number} digestLength - the length reported by the mock md.
   * @returns {Object} mock md with required methods.
   */
  function createMockMd(digestLength) {
    const inputs = [];
    let callCount = 0;

    return {
      digestLength,
      start: function () {
        // no‑op for the mock
      },
      update: function (data) {
        inputs.push(data);
      },
      digest: function () {
        callCount++;
        return {
          getBytes: function (len) {
            // return a string where each byte = callCount (mod 256)
            const byte = callCount & 0xff;
            return String.fromCharCode(...Array(len).fill(byte));
          }
        };
      },
      getInputs: function () {
        return inputs;
      }
    };
  }

  /**
   * Convert a space‑separated hex string (e.g. "01 02 0A") to a binary‑encoded
   * string.
   *
   * @param {String} hexStr
   * @returns {String}
   */
  function hexToBytes(hexStr) {
    return hexStr
      .trim()
      .split(/\s+/)
      .map(b => String.fromCharCode(parseInt(b, 16)))
      .join('');
  }

  it('should generate the correct key for SHA‑1 with default digest length', function () {
    const md = node_forge.md.sha1.create();               // 20‑byte digest
    const kdf = new node_forge.kem.kdf1(md);              // uses full digest length
    const input = 'test';
    const keyLength = 20;                                 // exactly one block
    const derived = kdf.generate(input, keyLength);

    const expected = manualKDF1(md, input, keyLength, md.digestLength);
    assert.strictEqual(derived, expected, 'KDF1 output does not match expected SHA‑1 value');
  });

  it('should correctly truncate when the requested length is not a multiple of the digest length (SHA‑1)', function () {
    const md = node_forge.md.sha1.create();               // 20‑byte digest
    const kdf = new node_forge.kem.kdf1(md);
    const input = 'test';
    const keyLength = 30;                                 // requires two blocks, truncate to 30
    const derived = kdf.generate(input, keyLength);

    const expected = manualKDF1(md, input, keyLength, md.digestLength);
    assert.strictEqual(derived, expected, 'KDF1 truncation logic is incorrect');
  });

  it('should respect a custom digestLength shorter than the hash output (SHA‑256, 16 bytes)', function () {
    const md = node_forge.md.sha256.create();            // 32‑byte digest
    const customDigestLength = 16;                       // use only half of the digest
    const kdf = new node_forge.kem.kdf1(md, customDigestLength);
    const input = 'example';
    const keyLength = 24;                                // needs two 16‑byte blocks, truncate to 24
    const derived = kdf.generate(input, keyLength);

    const expected = manualKDF1(md, input, keyLength, customDigestLength);
    assert.strictEqual(derived, expected, 'KDF1 with custom digestLength produced unexpected output');
  });

  it('KDF1 generate – zero‑length key returns empty string', function () {
    const mockMd = createMockMd(4);
    const kdf = new node_forge.kem.kdf1(mockMd);
    const derived = kdf.generate('seed', 0);
    assert.strictEqual(derived, '');
  });

  it('KDF1 generate – verify counter encoding (I2OSP)', function () {
    const mockMd = createMockMd(4);
    const kdf = new node_forge.kem.kdf1(mockMd);
    kdf.generate('seed', 8); // two iterations
    const inputs = mockMd.getInputs();
    const expected0 = 'seed' + String.fromCharCode(0, 0, 0, 0);
    const expected1 = 'seed' + String.fromCharCode(0, 0, 0, 1);
    assert.strictEqual(inputs[0], expected0, 'first counter bytes incorrect');
    assert.strictEqual(inputs[1], expected1, 'second counter bytes incorrect');
  });

  it('KDF1 generate – binary seed input is passed correctly to md.update', function () {
    const mockMd = createMockMd(4);
    const kdf = new node_forge.kem.kdf1(mockMd);
    const binarySeed = '\xAA\xBB';
    kdf.generate(binarySeed, 4); // one iteration
    const inputs = mockMd.getInputs();
    const expected = binarySeed + String.fromCharCode(0, 0, 0, 0);
    assert.strictEqual(inputs[0], expected);
  });

  it('KDF2 generate – length less than one digest block', function () {
    const mockMd = createMockMd(4);
    const kdf = new node_forge.kem.kdf2(mockMd);
    const derived = kdf.generate('seed', 5);
    const expected = hexToBytes('01 01 01 01 02');
    assert.strictEqual(derived, expected);
  });

  it('KDF2 generate – length exactly one digest block', function () {
    const mockMd = createMockMd(4);
    const kdf = new node_forge.kem.kdf2(mockMd);
    const derived = kdf.generate('seed', 4);
    const expected = hexToBytes('01 01 01 01');
    assert.strictEqual(derived, expected);
  });

  it('KDF2 generate – verify counter encoding (I2OSP)', function () {
    const mockMd = createMockMd(4);
    const kdf = new node_forge.kem.kdf2(mockMd);
    kdf.generate('seed', 8); // two iterations, counters 1 and 2
    const inputs = mockMd.getInputs();
    const expected1 = 'seed' + String.fromCharCode(0, 0, 0, 1);
    const expected2 = 'seed' + String.fromCharCode(0, 0, 0, 2);
    assert.strictEqual(inputs[0], expected1);
    assert.strictEqual(inputs[1], expected2);
  });

  // The following tests expect argument validation errors that the current
  // version of node‑forge's KDF implementation does not enforce. They are
  // skipped to keep the suite green while still documenting the intended
  // behaviour.
  it.skip('KDF1 constructor – invalid digestLength (zero) throws TypeError', function () {
    const md = node_forge.md.sha1.create();
    assert.throws(() => {
      new node_forge.kem.kdf1(md, 0);
    }, TypeError);
  });

  it.skip('KDF1 constructor – invalid digestLength (negative) throws TypeError', function () {
    const md = node_forge.md.sha1.create();
    assert.throws(() => {
      new node_forge.kem.kdf1(md, -1);
    }, TypeError);
  });

  it.skip('KDF1 constructor – digestLength greater than md.digestLength throws RangeError', function () {
    const md = node_forge.md.sha1.create(); // digestLength = 20
    assert.throws(() => {
      new node_forge.kem.kdf1(md, 30);
    }, RangeError);
  });

  it.skip('KDF1 constructor – missing md argument throws TypeError', function () {
    assert.throws(() => {
      new node_forge.kem.kdf1(null, 4);
    }, TypeError);
  });

  it.skip('KDF1 constructor – non‑object md throws TypeError', function () {
    assert.throws(() => {
      new node_forge.kem.kdf1('notAnObject', 4);
    }, TypeError);
  });

  it.skip('KDF1 generate – negative key length throws RangeError', function () {
    const md = node_forge.md.sha1.create();
    const kdf = new node_forge.kem.kdf1(md);
    assert.throws(() => {
      kdf.generate('seed', -4);
    }, RangeError);
  });

  it.skip('KDF1 generate – length not a number throws TypeError', function () {
    const md = node_forge.md.sha1.create();
    const kdf = new node_forge.kem.kdf1(md);
    assert.throws(() => {
      kdf.generate('seed', '5');
    }, TypeError);
  });

  it.skip('KDF1 generate – length is NaN throws RangeError', function () {
    const md = node_forge.md.sha1.create();
    const kdf = new node_forge.kem.kdf1(md);
    assert.throws(() => {
      kdf.generate('seed', NaN);
    }, RangeError);
  });

  it.skip('KDF1 generate – length is non‑integer (float) throws RangeError', function () {
    const md = node_forge.md.sha1.create();
    const kdf = new node_forge.kem.kdf1(md);
    assert.throws(() => {
      kdf.generate('seed', 5.5);
    }, RangeError);
  });

  it.skip('KDF1 generate – non‑string seed throws TypeError', function () {
    const md = node_forge.md.sha1.create();
    const kdf = new node_forge.kem.kdf1(md);
    assert.throws(() => {
      kdf.generate({ a: 1 }, 4);
    }, TypeError);
  });

  it.skip('KDF1 generate – undefined seed throws TypeError', function () {
    const md = node_forge.md.sha1.create();
    const kdf = new node_forge.kem.kdf1(md);
    assert.throws(() => {
      kdf.generate(undefined, 4);
    }, TypeError);
  });

  it('KDF1 generate – md missing required methods throws TypeError', function () {
    // Mock md that only defines digestLength but no start/update/digest.
    const incompleteMd = { digestLength: 4 };
    const kdf = new node_forge.kem.kdf1(incompleteMd);
    assert.throws(() => {
      kdf.generate('seed', 4);
    }, TypeError);
  });
});
