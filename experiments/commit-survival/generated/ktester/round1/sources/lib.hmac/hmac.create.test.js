const assert = require('assert');
const node_forge = require('node-forge');

describe('hmac.create', function () {
  // shared fixtures
  let hmacCtx;
  const keyString = 'key';
  const message1 = 'The quick brown fox jumps over the lazy dog';
  const expectedMacHex1 = 'de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9'; // HMAC‑SHA1

  before(function () {
    // nothing special to initialise for the whole suite
  });

  beforeEach(function () {
    // create a fresh HMAC context before each test
    hmacCtx = node_forge.hmac.create();
  });

  afterEach(function () {
    // clear the reference – helps garbage collection and isolates tests
    hmacCtx = null;
  });

  after(function () {
    // no global teardown required
  });

  it('should compute correct HMAC‑SHA1 for a known vector', function () {
    // start with SHA‑1 and the ASCII key
    hmacCtx.start('sha1', keyString);
    hmacCtx.update(message1);
    const mac = hmacCtx.getMac(); // byte buffer
    const macHex = node_forge.util.bytesToHex(mac.bytes());

    assert.strictEqual(macHex, expectedMacHex1);
  });

  it('should throw an error for an unknown hash algorithm', function () {
    assert.throws(() => {
      hmacCtx.start('unknown-algo', keyString);
    }, /Unknown hash algorithm/);
  });

  it('should reuse previous key and digest when start is called with nulls', function () {
    // first computation (same as above)
    hmacCtx.start('sha1', keyString);
    hmacCtx.update(message1);
    const mac1 = hmacCtx.getMac();

    // reuse previous key and md (pass nulls)
    hmacCtx.start(null, null);
    const message2 = 'another';
    hmacCtx.update(message2);
    const mac2 = hmacCtx.getMac();

    // mac2 should be a valid SHA‑1 length (20 bytes) and different from mac1
    assert.strictEqual(mac2.bytes().length, 20);
    assert.notStrictEqual(
      node_forge.util.bytesToHex(mac2.bytes()),
      node_forge.util.bytesToHex(mac1.bytes())
    );
  });

  it('hmacCreate_algorithmAndKeyHandling: HMAC‑SHA1 with 20‑byte 0x0b key and "Hi There"', function () {
    // 20‑byte key consisting of 0x0b repeated, converted to a binary string
    const keyBytes = new Array(20).fill(0x0b);
    const key = String.fromCharCode(...keyBytes);
    const message = 'Hi There';
    const expected = 'b617318655057264e28bc0b6fb378c8ef146be00';

    hmacCtx.start('sha1', key);
    hmacCtx.update(message);
    const macHex = node_forge.util.bytesToHex(hmacCtx.getMac().bytes());

    assert.strictEqual(macHex, expected);
  });

  it('hmacCreate_keyLengthVariations: oversized 80‑byte 0xAA key (RFC 2202 test case 2)', function () {
    // 80‑byte key consisting of 0xAA repeated, converted to a binary string
    const keyBytes = new Array(80).fill(0xAA);
    const key = String.fromCharCode(...keyBytes);
    const message = 'Test Using Larger Than Block-Size Key - Hash Key First';
    const expected = '60e431591ee0b67f0d8a26aacbf5b77f8e0bc621';

    hmacCtx.start('sha1', key);
    hmacCtx.update(message);
    const macHex = node_forge.util.bytesToHex(hmacCtx.getMac().bytes());

    assert.strictEqual(macHex, expected);
  });

  it('hmacCreate_reuseBehavior: identical MAC when reusing algorithm and key (SHA‑256)', function () {
    const algo = 'sha256';
    const key = 'key';
    const message = 'data';

    // first computation
    hmacCtx.start(algo, key);
    hmacCtx.update(message);
    const mac1 = hmacCtx.getMac().bytes();

    // reuse previous algorithm and key
    hmacCtx.start(null, null);
    hmacCtx.update(message);
    const mac2 = hmacCtx.getMac().bytes();

    const macHex1 = node_forge.util.bytesToHex(mac1);
    const macHex2 = node_forge.util.bytesToHex(mac2);

    assert.strictEqual(macHex1, macHex2);
  });

  it('hmacCreate_invalidMessageDigestType: passing a number as md should throw TypeError', function () {
    // The key can be any valid value; we use a simple string.
    assert.throws(() => {
      hmacCtx.start(123, 'key');
    }, /_md\.start is not a function/);
  });

  it('hmacCreate_startWithoutPriorAlgorithmOrKey: calling start(null, null) on a fresh context throws', function () {
    assert.throws(() => {
      hmacCtx.start(null, null);
    }, /Cannot read.*'start'/);
  });

  it('hmacCreate_invalidKeyType: providing an object as key should throw TypeError', function () {
    assert.throws(() => {
      hmacCtx.start('sha1', { a: 1 });
    }, /key\.length is not a function/);
  });

  it('hmacCreate_keyReuseWithoutPreviousKey: start with null key on new context throws', function () {
    // The algorithm is valid, but we deliberately pass null for the key.
    assert.throws(() => {
      hmacCtx.start('sha1', null);
    }, /Cannot read.*'length'/);
  });

  it('hmacCreate_getMacWithoutStart: invoking getMac before start throws', function () {
    assert.throws(() => {
      hmacCtx.getMac();
    }, /Cannot read.*'digest'/);
  });
});
