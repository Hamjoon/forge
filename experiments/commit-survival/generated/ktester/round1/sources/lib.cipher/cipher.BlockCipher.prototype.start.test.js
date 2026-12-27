const assert = require('assert');
const node_forge = require('node-forge');

const forge = node_forge;

describe('cipher.BlockCipher.prototype.start', function () {
  let key;
  let iv;
  let cipher;
  let decipher;

  // Helper to generate a random 16‑byte key / IV
  function randomBytes(len) {
    return node_forge.random.getBytesSync(len);
  }

  before(function () {
    // generate deterministic‑looking values once for the whole suite
    key = randomBytes(16);
    iv = randomBytes(16);
  });

  beforeEach(function () {
    // fresh cipher / decipher objects for every test
    cipher = node_forge.cipher.createCipher('AES-CBC', key);
    decipher = node_forge.cipher.createDecipher('AES-CBC', key);
  });

  afterEach(function () {
    // clear references – not strictly required but mirrors typical cleanup
    cipher = null;
    decipher = null;
  });

  it('should initialise internal buffers and flags for encryption', function () {
    // start encryption with an IV
    cipher.start({ iv });

    // _finish must be reset
    assert.strictEqual(cipher._finish, false, '_finish should be false after start');

    // _input must be a forge buffer (has length() method)
    assert.ok(cipher._input && typeof cipher._input.length === 'function',
      '_input should be a forge buffer');

    // output must be a forge buffer and initially empty
    assert.ok(cipher.output && typeof cipher.output.length === 'function',
      'output should be a forge buffer');
    assert.strictEqual(cipher.output.length(), 0, 'output buffer should start empty');
  });

  it('should use a supplied output buffer when provided', function () {
    const customOut = node_forge.util.createBuffer();
    cipher.start({ iv, output: customOut });

    // the cipher should keep the exact buffer instance we gave it
    assert.strictEqual(cipher.output, customOut,
      'cipher.output should be the custom buffer supplied in options');
  });

  it('should not mutate the original options object', function () {
    const opts = { iv };
    const clone = Object.assign({}, opts); // shallow copy for later comparison

    cipher.start(opts);

    // the original object should still only have the properties we set
    assert.deepStrictEqual(opts, clone,
      'start should not add or modify properties on the user‑supplied options');
  });

  it('should correctly initialise for decryption (decrypt flag propagated)', function () {
    // start decryption – no IV needed for ECB but we use CBC for consistency
    decipher.start({ iv });

    // internal flag _decrypt is true (set in constructor)
    assert.strictEqual(decipher._decrypt, true,
      '_decrypt flag should be true for a decipher object');

    // after start, the mode receives the same decrypt flag; we verify behaviour
    // by encrypting a block, then decrypting it and checking the result.
    const plaintext = 'Hello, Forge!';
    const plainBuf = node_forge.util.createBuffer(plaintext);
    cipher.start({ iv });
    cipher.update(plainBuf);
    cipher.finish();

    const encrypted = cipher.output.getBytes();

    // now decrypt
    decipher.start({ iv });
    decipher.update(node_forge.util.createBuffer(encrypted));
    const ok = decipher.finish();
    assert.ok(ok, 'decipher.finish should succeed');

    const recovered = decipher.output.getBytes();
    assert.strictEqual(recovered, plaintext,
      'decrypted text should match the original plaintext');
  });
});
