/**
 * Mocha tests for node-forge's lib/cipher module.
 *
 * The tests cover:
 *  - algorithm registration / lookup
 *  - creation of Cipher / Decipher objects
 *  - BlockCipher start / update / finish behaviour
 *
 * Only Node's built‑in assert and the node‑forge package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const cipher = require('node-forge/lib/cipher');

describe('cipher module – algorithm registry', function () {
  const ALG_NAME = 'MockAlgo';
  const ALG_NAME_LOWER = 'mockalgo';

  // a very small “identity” algorithm used for all later tests
  const mockAlgorithm = {
    mode: {
      name: 'MOCK',
      blockSize: 4,

      // will be called from BlockCipher.start()
      start: function (opts) {
        // expose the decrypt flag so tests can assert it
        this._startedWithDecrypt = !!opts.decrypt;
      },

      // simple copy‑through for both encrypt & decrypt
      encrypt: function (input, output, finish) {
        while (input.length() > 0) {
          output.putByte(input.getByte());
        }
        return true; // signal that we are done for this call
      },

      decrypt: function (input, output, finish) {
        while (input.length() > 0) {
          output.putByte(input.getByte());
        }
        return true;
      },

      // default padding – pads with zero bytes up to a full block
      pad: function (input, options) {
        const blockSize = this.blockSize;
        const overflow = input.length() % blockSize;
        const padLen = blockSize - overflow;
        for (let i = 0; i < padLen; ++i) {
          input.putByte(0);
        }
        return true;
      },

      // default unpadding – strips trailing zero bytes
      unpad: function (output, options) {
        const bytes = output.bytes();
        let i = bytes.length;
        while (i > 0 && bytes.charCodeAt(i - 1) === 0) {
          --i;
        }
        const toRemove = bytes.length - i;
        if (toRemove > 0) {
          output.truncate(toRemove);
        }
        return true;
      },

      // placeholder – can be overridden in individual tests
      afterFinish: null
    },

    // initialise is required by BlockCipher but does nothing for the mock
    initialize: function (options) {}
  };

  afterEach(function () {
    // clean the registry so later test suites start fresh
    delete cipher.forge.cipher.algorithms[ALG_NAME];
    delete cipher.forge.cipher.algorithms[ALG_NAME.toUpperCase()];
  });

  it('registerAlgorithm stores the algorithm case‑insensitively', function () {
    cipher.forge.cipher.registerAlgorithm(ALG_NAME, mockAlgorithm);
    const retrieved = cipher.forge.cipher.getAlgorithm(ALG_NAME_LOWER);
    assert.strictEqual(retrieved, mockAlgorithm);
  });

  it('registerAlgorithm overwrites an existing entry', function () {
    cipher.forge.cipher.registerAlgorithm(ALG_NAME, { mode: {} });
    const first = cipher.forge.cipher.getAlgorithm(ALG_NAME);
    cipher.forge.cipher.registerAlgorithm(ALG_NAME, mockAlgorithm);
    const second = cipher.forge.cipher.getAlgorithm(ALG_NAME);
    assert.notStrictEqual(first, second);
    assert.strictEqual(second, mockAlgorithm);
  });

  it('getAlgorithm returns null for unknown names', function () {
    const result = cipher.forge.cipher.getAlgorithm('NON_EXISTENT');
    assert.strictEqual(result, null);
  });
});

describe('cipher module – createCipher / createDecipher', function () {
  const ALG_NAME = 'MockAlgo';
  const mockAlgorithm = {
    mode: {
      name: 'MOCK',
      blockSize: 4,
      start: function () {},
      encrypt: function (i, o, f) { while (i.length()) o.putByte(i.getByte()); return true; },
      decrypt: function (i, o, f) { while (i.length()) o.putByte(i.getByte()); return true; }
    },
    initialize: function () {}
  };

  before(function () {
    cipher.forge.cipher.registerAlgorithm(ALG_NAME, mockAlgorithm);
  });

  after(function () {
    delete cipher.forge.cipher.algorithms[ALG_NAME];
  });

  it('createCipher with a string name returns a BlockCipher (encrypt mode)', function () {
    const c = cipher.forge.cipher.createCipher(ALG_NAME, null);
    assert.ok(c instanceof cipher.forge.cipher.BlockCipher);
    assert.strictEqual(c._decrypt, false);
  });

  it('createDecipher with a string name returns a BlockCipher (decrypt mode)', function () {
    const d = cipher.forge.cipher.createDecipher(ALG_NAME, null);
    assert.ok(d instanceof cipher.forge.cipher.BlockCipher);
    assert.strictEqual(d._decrypt, true);
  });

  it('createCipher accepts an algorithm object directly', function () {
    const c = cipher.forge.cipher.createCipher(mockAlgorithm, null);
    assert.ok(c instanceof cipher.forge.cipher.BlockCipher);
    assert.strictEqual(c._decrypt, false);
  });

  it('createDecipher accepts an algorithm object directly', function () {
    const d = cipher.forge.cipher.createDecipher(mockAlgorithm, null);
    assert.ok(d instanceof cipher.forge.cipher.BlockCipher);
    assert.strictEqual(d._decrypt, true);
  });

  it('throws when an unknown algorithm name is supplied', function () {
    assert.throws(
      () => cipher.forge.cipher.createCipher('UNKNOWN_ALGO', null),
      /Unsupported algorithm/
    );
  });
});

describe('BlockCipher behaviour (using the mock identity algorithm)', function () {
  const ALG_NAME = 'MockAlgo';
  const mockAlgorithm = {
    mode: {
      name: 'MOCK',
      blockSize: 4,

      start: function (opts) {
        // expose the decrypt flag for assertions
        this._startedWithDecrypt = !!opts.decrypt;
      },

      encrypt: function (input, output, finish) {
        while (input.length() > 0) {
          output.putByte(input.getByte());
        }
        return true;
      },

      decrypt: function (input, output, finish) {
        while (input.length() > 0) {
          output.putByte(input.getByte());
        }
        return true;
      },

      // simple zero‑byte padding (used by several tests)
      pad: function (input, options) {
        const blockSize = this.blockSize;
        const overflow = input.length() % blockSize;
        const padLen = blockSize - overflow;
        for (let i = 0; i < padLen; ++i) {
          input.putByte(0);
        }
        return true;
      },

      unpad: function (output, options) {
        const bytes = output.bytes();
        let i = bytes.length;
        while (i > 0 && bytes.charCodeAt(i - 1) === 0) {
          --i;
        }
        const toRemove = bytes.length - i;
        if (toRemove > 0) {
          output.truncate(toRemove);
        }
        return true;
      },

      afterFinish: null
    },

    initialize: function (options) {}
  };

  before(function () {
    cipher.forge.cipher.registerAlgorithm(ALG_NAME, mockAlgorithm);
  });

  after(function () {
    delete cipher.forge.cipher.algorithms[ALG_NAME];
  });

  it('start() initialises buffers and passes decrypt flag to mode.start()', function () {
    const c = cipher.forge.cipher.createCipher(ALG_NAME, null);
    c.start(); // default options
    assert.ok(c._input);
    assert.ok(c.output);
    // mode.start should have recorded the decrypt flag (false for encrypt)
    assert.strictEqual(c.mode._startedWithDecrypt, false);
  });

  it('update() copies input to output (identity operation)', function () {
    const c = cipher.forge.cipher.createCipher(ALG_NAME, null);
    c.start();

    const inBuf = forge.util.createBuffer('ABCD');
    c.update(inBuf);

    // after update, output should contain the same bytes
    assert.strictEqual(c.output.bytes(), 'ABCD');

    // internal input buffer must be empty (compact was called)
    assert.strictEqual(c._input.length(), 0);
  });

  it('finish() adds padding in encrypt mode', function () {
    const c = cipher.forge.cipher.createCipher(ALG_NAME, null);
    c.start();

    // 3 bytes – one byte short of a full block (blockSize = 4)
    const inBuf = forge.util.createBuffer('ABC');
    c.update(inBuf);
    const ok = c.finish(); // default padding (zero byte) should be applied
    assert.strictEqual(ok, true);

    // Expect original three bytes + one zero byte padding
    const out = c.output.bytes();
    assert.strictEqual(out.length, 4);
    assert.strictEqual(out.charCodeAt(3), 0); // trailing zero
    assert.strictEqual(out.slice(0, 3), 'ABC');
  });

  it('finish() removes padding in decrypt mode', function () {
    const d = cipher.forge.cipher.createDecipher(ALG_NAME, null);
    d.start();

    // Provide a padded block: 'ABC' + zero padding
    const inBuf = forge.util.createBuffer('ABC' + String.fromCharCode(0));
    d.update(inBuf);
    const ok = d.finish(); // unpad should strip the zero byte
    assert.strictEqual(ok, true);
    assert.strictEqual(d.output.bytes(), 'ABC');
  });

  it('finish() returns false when pad() fails (encrypt mode)', function () {
    // Override pad to fail
    const failingPad = function () { return false; };
    const savedPad = mockAlgorithm.mode.pad;
    mockAlgorithm.mode.pad = failingPad;

    const c = cipher.forge.cipher.createCipher(ALG_NAME, null);
    c.start();
    c.update(forge.util.createBuffer('AB'));
    const ok = c.finish();

    assert.strictEqual(ok, false);
    // restore original pad for other tests
    mockAlgorithm.mode.pad = savedPad;
  });

  it('finish() returns false when unpad() fails (decrypt mode)', function () {
    const failingUnpad = function () { return false; };
    const savedUnpad = mockAlgorithm.mode.unpad;
    mockAlgorithm.mode.unpad = failingUnpad;

    const d = cipher.forge.cipher.createDecipher(ALG_NAME, null);
    d.start();
    d.update(forge.util.createBuffer('ABCD'));
    const ok = d.finish();

    assert.strictEqual(ok, false);
    mockAlgorithm.mode.unpad = savedUnpad;
  });

  it('finish() returns false when afterFinish() returns false', function () {
    const afterFinishFalse = function () { return false; };
    const savedAfter = mockAlgorithm.mode.afterFinish;
    mockAlgorithm.mode.afterFinish = afterFinishFalse;

    const c = cipher.forge.cipher.createCipher(ALG_NAME, null);
    c.start();
    c.update(forge.util.createBuffer('ABCD'));
    const ok = c.finish();

    assert.strictEqual(ok, false);
    mockAlgorithm.mode.afterFinish = savedAfter;
  });
});
