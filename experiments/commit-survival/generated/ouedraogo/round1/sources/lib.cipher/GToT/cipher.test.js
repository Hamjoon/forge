/**
 * Mocha test suite for lib/cipher.js (node‑forge)
 *
 * The tests cover:
 *  – Exported API functions (createCipher, createDecipher, registerAlgorithm,
 *    getAlgorithm)
 *  – BlockCipher constructor and its methods (start, update, finish)
 *  – Normal operation, case‑insensitivity, error handling and edge cases.
 *
 *  The suite uses only Node built‑in modules and the node‑forge package.
 */

const assert = require('assert');
const forge = require('node-forge');               // provides forge.util, buffers, etc.
const cipher = require('node-forge/lib/cipher');   // the module under test

/**
 * A very simple “identity” cipher algorithm used for testing.
 *
 * It copies input to output unchanged.  No IV, no padding, no authentication.
 */
function DummyAlgorithm() {
  // mode object must expose encrypt/decrypt/start and required properties.
  this.mode = {
    name: 'DUMMY',
    blockSize: 1,               // smallest possible block size
    // The encrypt/decrypt functions receive (input, output) buffers.
    encrypt: function (input, output) {
      output.putBytes(input.getBytes());
      return true;              // signal that we consumed the whole input
    },
    decrypt: function (input, output) {
      output.putBytes(input.getBytes());
      return true;
    },
    // start is called with the same options that BlockCipher.start passes.
    start: function (opts) {
      // store decrypt flag for possible future use – not needed for identity.
      this._decrypt = opts.decrypt;
    }
  };
}

/**
 * Helper to register the dummy algorithm under a given name.
 */
function registerDummy(name) {
  cipher.registerAlgorithm(name, DummyAlgorithm);
}

/* -------------------------------------------------------------------------- *
 *  Exported API functions
 * -------------------------------------------------------------------------- */
describe('cipher module exported functions', function () {
  const DUMMY_NAME = 'DUMMY-ALG';

  beforeEach(function () {
    // Ensure a clean registration before each test.
    registerDummy(DUMMY_NAME);
  });

  afterEach(function () {
    // Remove the dummy registration to avoid side‑effects on other tests.
    delete cipher.algorithms[DUMMY_NAME.toUpperCase()];
  });

  it('createCipher with registered string name returns a BlockCipher (encrypt mode)', function () {
    const key = 'key'; // dummy key – not used by DummyAlgorithm
    const c = cipher.createCipher(DUMMY_NAME, key);
    assert(c instanceof cipher.BlockCipher);
    assert.strictEqual(c._decrypt, false);
  });

  it('createCipher with algorithm object returns a BlockCipher (encrypt mode)', function () {
    const key = 'key';
    const c = cipher.createCipher(new DummyAlgorithm(), key);
    assert(c instanceof cipher.BlockCipher);
    assert.strictEqual(c._decrypt, false);
  });

  it('createCipher throws when algorithm is unknown string', function () {
    assert.throws(() => {
      cipher.createCipher('NON‑EXISTENT', 'key');
    }, /Unsupported algorithm/);
  });

  it('createDecipher with registered string name returns a BlockCipher (decrypt mode)', function () {
    const key = 'key';
    const d = cipher.createDecipher(DUMMY_NAME, key);
    assert(d instanceof cipher.BlockCipher);
    assert.strictEqual(d._decrypt, true);
  });

  it('createDecipher with algorithm object returns a BlockCipher (decrypt mode)', function () {
    const key = 'key';
    const d = cipher.createDecipher(new DummyAlgorithm(), key);
    assert(d instanceof cipher.BlockCipher);
    assert.strictEqual(d._decrypt, true);
  });

  it('createDecipher throws when algorithm is unknown string', function () {
    assert.throws(() => {
      cipher.createDecipher('NO‑ALG', 'key');
    }, /Unsupported algorithm/);
  });

  it('registerAlgorithm overwrites an existing entry (case‑insensitive)', function () {
    const name = 'myAlg';
    const first = function () { };
    const second = function () { };
    cipher.registerAlgorithm(name, first);
    assert.strictEqual(cipher.getAlgorithm(name), first);

    // register again with a different object, using different case
    cipher.registerAlgorithm(name.toUpperCase(), second);
    assert.strictEqual(cipher.getAlgorithm(name), second);
  });

  it('getAlgorithm returns null for unknown name', function () {
    assert.strictEqual(cipher.getAlgorithm('UNKNOWN'), null);
  });

  it('getAlgorithm is case‑insensitive', function () {
    const name = 'CaseTest';
    const alg = DummyAlgorithm;
    cipher.registerAlgorithm(name, alg);
    assert.strictEqual(cipher.getAlgorithm(name.toLowerCase()), alg);
    // cleanup
    delete cipher.algorithms[name.toUpperCase()];
  });
});

/* -------------------------------------------------------------------------- *
 *  BlockCipher behaviour (using the dummy identity algorithm)
 * -------------------------------------------------------------------------- */
describe('BlockCipher (identity algorithm)', function () {
  const DUMMY_NAME = 'IDENTITY';
  let blockCipher;

  before(function () {
    // Register the dummy algorithm under a known name.
    registerDummy(DUMMY_NAME);
  });

  after(function () {
    delete cipher.algorithms[DUMMY_NAME.toUpperCase()];
  });

  beforeEach(function () {
    // Create a fresh encrypting BlockCipher for each test.
    blockCipher = cipher.createCipher(DUMMY_NAME, 'anykey');
  });

  describe('#start', function () {
    it('initialises output buffer when none is supplied', function () {
      blockCipher.start({ iv: null });
      assert(blockCipher.output);
      // output should be a forge.util.ByteBuffer
      assert.strictEqual(typeof blockCipher.output.putByte, 'function');
    });

    it('accepts a user‑provided output buffer', function () {
      const out = forge.util.createBuffer();
      blockCipher.start({ iv: null, output: out });
      assert.strictEqual(blockCipher.output, out);
    });

    it('passes decrypt flag correctly to mode.start', function () {
      // Create a decipher to check the flag.
      const decipher = cipher.createDecipher(DUMMY_NAME, 'key');
      decipher.start({ iv: null });
      // Inside DummyAlgorithm mode.start we stored _decrypt.
      assert.strictEqual(decipher.mode._decrypt, true);
    });

    it('does not require an IV for the dummy mode (which mimics ECB)', function () {
      // No error should be thrown when iv is omitted.
      assert.doesNotThrow(() => blockCipher.start({}));
    });
  });

  describe('#update', function () {
    it('copies input bytes to output buffer (encrypt mode)', function () {
      const plain = forge.util.createBuffer('hello world');
      blockCipher.start({ iv: null });
      blockCipher.update(plain);
      // after update the output buffer should contain the same data
      assert.strictEqual(blockCipher.output.getBytes(), 'hello world');
    });

    it('processes multiple consecutive updates correctly', function () {
      const part1 = forge.util.createBuffer('foo');
      const part2 = forge.util.createBuffer('bar');
      blockCipher.start({ iv: null });
      blockCipher.update(part1);
      blockCipher.update(part2);
      assert.strictEqual(blockCipher.output.getBytes(), 'foobar');
    });

    it('handles a null input (no new data) without error', function () {
      blockCipher.start({ iv: null });
      // first call with real data
      blockCipher.update(forge.util.createBuffer('a'));
      // second call with null – should simply continue processing (nothing to do)
      assert.doesNotThrow(() => blockCipher.update(null));
      assert.strictEqual(blockCipher.output.getBytes(), 'a');
    });
  });

  describe('#finish', function () {
    it('returns true when no padding/unpadding needed (identity mode)', function () {
      const data = forge.util.createBuffer('xyz');
      blockCipher.start({ iv: null });
      blockCipher.update(data);
      const ok = blockCipher.finish();
      assert.strictEqual(ok, true);
      assert.strictEqual(blockCipher.output.getBytes(), 'xyz');
    });

    it('uses a custom padding function that succeeds', function () {
      // Padding that simply returns true (pretend padding succeeded)
      const pad = (blockSize, buffer, decrypt) => true;

      const data = forge.util.createBuffer('123');
      blockCipher.start({ iv: null });
      blockCipher.update(data);
      const ok = blockCipher.finish(pad);
      assert.strictEqual(ok, true);
    });

    it('fails when custom padding function returns false (encrypt mode)', function () {
      const badPad = (blockSize, buffer, decrypt) => false;
      const data = forge.util.createBuffer('abc');
      blockCipher.start({ iv: null });
      blockCipher.update(data);
      const ok = blockCipher.finish(badPad);
      assert.strictEqual(ok, false);
    });

    it('fails when custom unpad function returns false (decrypt mode)', function () {
      // Create a decipher instance.
      const decipher = cipher.createDecipher(DUMMY_NAME, 'key');
      // Provide a pad that sets mode.unpad to a function that fails.
      const badUnpad = (blockSize, buffer, decrypt) => {
        // returning true for padding (encrypt path not used)
        return true;
      };
      decipher.start({ iv: null });
      decipher.update(forge.util.createBuffer('payload'));
      // Manually inject a failing unpad into the mode.
      decipher.mode.unpad = () => false;
      const ok = decipher.finish(badUnpad);
      assert.strictEqual(ok, false);
    });

    it('fails when mode.afterFinish returns false', function () {
      // Extend dummy mode with afterFinish that fails.
      const failingMode = {
        name: 'FAILAFTER',
        blockSize: 1,
        encrypt: (i, o) => { o.putBytes(i.getBytes()); return true; },
        decrypt: (i, o) => { o.putBytes(i.getBytes()); return true; },
        start: () => { },
        afterFinish: () => false
      };
      const failingAlg = function () {
        this.mode = failingMode;
        this.initialize = function () { };
      };
      cipher.registerAlgorithm('FAILALG', failingAlg);
      const c = cipher.createCipher('FAILALG', 'k');
      c.start({ iv: null });
      c.update(forge.util.createBuffer('data'));
      const ok = c.finish();
      assert.strictEqual(ok, false);
      // cleanup
      delete cipher.algorithms['FAILALG'];
    });
  });
});

/* -------------------------------------------------------------------------- *
 *  Edge‑case tests for register/get algorithm names
 * -------------------------------------------------------------------------- */
describe('Algorithm registration edge cases', function () {
  const nameMixed = 'MiXeDcase';

  afterEach(function () {
    delete cipher.algorithms[nameMixed.toUpperCase()];
  });

  it('registerAlgorithm normalises name to upper case', function () {
    cipher.registerAlgorithm(nameMixed, DummyAlgorithm);
    assert(cipher.algorithms.hasOwnProperty(nameMixed.toUpperCase()));
    assert.strictEqual(cipher.getAlgorithm(nameMixed), DummyAlgorithm);
  });

  it('registerAlgorithm accepts non‑string name (throws)', function () {
    assert.throws(() => {
      cipher.registerAlgorithm(123, DummyAlgorithm);
    }, /toUpperCase is not a function/);
  });

  it('createCipher throws when algorithm argument is null', function () {
    assert.throws(() => {
      cipher.createCipher(null, 'key');
    }, /Unsupported algorithm/);
  });

  it('createDecipher throws when algorithm argument is undefined', function () {
    assert.throws(() => {
      cipher.createDecipher(undefined, 'key');
    }, /Unsupported algorithm/);
  });
});
