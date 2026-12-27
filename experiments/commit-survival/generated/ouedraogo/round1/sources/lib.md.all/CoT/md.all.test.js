/**
 * Mocha test suite for the `node-forge/lib/md.all` module.
 *
 * This file validates that the module correctly exposes the
 * message‑digest factories (md5, sha1, sha256, sha512) and that each
 * factory produces a digest object with the expected API and behaviour.
 *
 * The tests cover:
 *   • Basic functionality (hash of known vectors)
 *   • Edge cases (empty string, Unicode, Buffer input)
 *   • Error handling (invalid encoding, illegal method order)
 *
 * Run the tests with:
 *   mocha md.all.test.js
 *
 * The suite uses only Node's built‑in `assert`, `crypto` modules and the
 * `node-forge` package itself.
 */

const assert = require('assert');
const crypto = require('crypto');
const md_all = require('node-forge/lib/md.all');

describe('md.all module export', () => {
  it('should export the core md object from ./md', () => {
    // The exported value must be an object containing the digest factories.
    assert.ok(md_all && typeof md_all === 'object');
    // Expected factories
    const factories = ['md5', 'sha1', 'sha256', 'sha512'];
    factories.forEach((name) => {
      assert.ok(
        typeof md_all[name] === 'object' && typeof md_all[name].create === 'function',
        `Factory ${name}.create must be a function`
      );
    });
  });
});

/**
 * Helper to create a digest object for a given algorithm name.
 *
 * @param {string} alg - One of 'md5', 'sha1', 'sha256', 'sha512'.
 * @returns {object} The forge digest object.
 */
function getDigest(alg) {
  return md_all[alg].create();
}

/**
 * Known hash vectors for the string "abc".
 */
const knownVectors = {
  md5:    '900150983cd24fb0d6963f7d28e17f72',
  sha1:   'a9993e364706816aba3e25717850c26c9cd0d89d',
  sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  sha512: 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a' +
          '2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f'
};

/**
 * Known hash vectors for the empty string.
 */
const emptyVectors = {
  md5:    'd41d8cd98f00b204e9800998ecf8427e',
  sha1:   'da39a3ee5e6b4b0d3255bfef95601890afd80709',
  sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  sha512: 'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce' +
          '47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e'
};

/**
 * Executes a standard digest flow: start → update → digest → toHex.
 *
 * @param {object} md   Forge digest object.
 * @param {string|Buffer} data Data to hash.
 * @param {string} [encoding] Optional encoding for string data.
 * @returns {string} Hex representation of the digest.
 */
function digestHex(md, data, encoding) {
  md.start();
  md.update(data, encoding);
  return md.digest().toHex();
}

/**
 * Runs the same hash using Node's built‑in crypto for comparison.
 *
 * @param {string} alg   One of 'md5','sha1','sha256','sha512'.
 * @param {string|Buffer} data Data to hash.
 * @returns {string} Hex digest.
 */
function nodeCryptoHex(alg, data) {
  return crypto.createHash(alg).update(data).digest('hex');
}

/* -----------------------------------------------------------------
 *  BASIC FUNCTIONALITY TESTS
 * ----------------------------------------------------------------- */
['md5', 'sha1', 'sha256', 'sha512'].forEach((alg) => {
  describe(`Algorithm ${alg.toUpperCase()}`, () => {
    it('should hash the string "abc" to the known vector', () => {
      const md = getDigest(alg);
      const result = digestHex(md, 'abc', 'utf8');
      assert.strictEqual(result, knownVectors[alg]);
    });

    it('should hash an empty string to the known vector', () => {
      const md = getDigest(alg);
      const result = digestHex(md, '', 'utf8');
      assert.strictEqual(result, emptyVectors[alg]);
    });

    it('should produce the same result as Node\'s crypto for a Unicode string', () => {
      const unicode = '😀🐍漢字';
      const md = getDigest(alg);
      const forgeHex = digestHex(md, unicode, 'utf8');
      const nodeHex = nodeCryptoHex(alg, Buffer.from(unicode, 'utf8'));
      assert.strictEqual(forgeHex, nodeHex);
    });

    it('should accept a Buffer as input to update()', () => {
      const buf = Buffer.from('buffered data', 'utf8');
      const md = getDigest(alg);
      const forgeHex = digestHex(md, buf);
      const nodeHex = nodeCryptoHex(alg, buf);
      assert.strictEqual(forgeHex, nodeHex);
    });
  });
});

/* -----------------------------------------------------------------
 *  EDGE‑CASE & EXCEPTION TESTS
 * ----------------------------------------------------------------- */
describe('Edge‑case & exception handling', () => {
  const alg = 'sha256'; // pick one algorithm for generic error tests
  let md;

  beforeEach(() => {
    md = getDigest(alg);
  });

  it('should throw when update() receives an unsupported encoding', () => {
    md.start();
    assert.throws(() => {
      md.update('test', 'unsupported-encoding');
    }, /encoding/);
  });

  it('should throw if digest() is called before any start()', () => {
    // According to forge's implementation, digest() without start()
    // throws an error because the internal state is undefined.
    assert.throws(() => {
      md.digest();
    }, /Digest not started/);
  });

  it('should throw if update() is called after digest()', () => {
    md.start();
    md.update('first', 'utf8');
    md.digest(); // finalize
    assert.throws(() => {
      md.update('second', 'utf8');
    }, /already digested/);
  });

  it('should allow multiple consecutive hash operations by re‑starting', () => {
    // First hash
    md.start();
    md.update('first', 'utf8');
    const firstHex = md.digest().toHex();

    // Re‑use the same object for a new message
    md.start();
    md.update('second', 'utf8');
    const secondHex = md.digest().toHex();

    // Verify against Node's crypto for both messages
    const expectedFirst = nodeCryptoHex(alg, 'first');
    const expectedSecond = nodeCryptoHex(alg, 'second');
    assert.strictEqual(firstHex, expectedFirst);
    assert.strictEqual(secondHex, expectedSecond);
  });
});

/* -----------------------------------------------------------------
 *  VERIFY THAT ALL DIGEST FACTORIES ARE INSTANTIATED CORRECTLY
 * ----------------------------------------------------------------- */
describe('Digest object API', () => {
  const factories = ['md5', 'sha1', 'sha256', 'sha512'];

  factories.forEach((name) => {
    it(`${name}.create() should return an object with start, update, digest`, () => {
      const obj = md_all[name].create();
      assert.ok(obj && typeof obj === 'object', 'Returned value must be an object');
      ['start', 'update', 'digest'].forEach((method) => {
        assert.strictEqual(typeof obj[method], 'function', `${method} must be a function`);
      });
    });
  });
});
