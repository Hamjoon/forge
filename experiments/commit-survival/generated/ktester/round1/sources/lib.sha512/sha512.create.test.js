const assert = require('assert');
const node_forge = require('node-forge');

describe('sha512.create', function () {
  let md; // message digest instance

  // Runs before each test in this block
  beforeEach(function () {
    // Create a fresh SHA-512 message digest instance using the default algorithm
    md = node_forge.sha512.create();
  });

  // Runs after each test in this block
  afterEach(function () {
    // Clean up the instance reference
    md = null;
  });

  it('should return a digest object with expected properties', function () {
    assert.ok(md);
    assert.strictEqual(typeof md.start, 'function');
    assert.strictEqual(typeof md.update, 'function');
    assert.strictEqual(typeof md.digest, 'function');

    // Default algorithm should be SHA-512
    assert.strictEqual(md.algorithm, 'sha512');
    // Default block length for SHA-512 is 128 bytes
    assert.strictEqual(md.blockLength, 128);
    // Default digest length for SHA-512 is 64 bytes
    assert.strictEqual(md.digestLength, 64);
  });

  it('should correctly compute a known SHA-512 hash', function () {
    // Test vector from RFC 4634: SHA-512("abc")
    const input = 'abc';
    const expectedHex =
      'ddaf35a193617abacc417349ae204131' +
      '12e6fa4e89a97ea20a9eeee64b55d39a' +
      '2192992a274fc1a836ba3c23a3feebbd' +
      '454d4423643ce80e2a9ac94fa54ca49f';

    const digest = md.update(input, 'utf8').digest();
    const actualHex = digest.toHex();

    assert.strictEqual(actualHex, expectedHex);
  });

  it('should allow specifying alternative algorithms (SHA‑384)', function () {
    const md384 = node_forge.sha384.create();
    assert.strictEqual(md384.algorithm, 'sha384');
    assert.strictEqual(md384.digestLength, 48);
  });

  it('should throw an error for an invalid algorithm name', function () {
    assert.throws(() => {
      node_forge.sha512.create('SHA-999');
    }, /Invalid/);
  });

  it('multiple calls to sha512.create should not re‑initialize or throw', function () {
    assert.doesNotThrow(() => {
      node_forge.sha512.create('SHA-512');
      node_forge.sha512.create('SHA-384');
    });
  });

  it('incremental update – SHA‑512 produces identical digest', function () {
    const md1 = node_forge.sha512.create();
    const md2 = node_forge.sha512.create();

    md1.update('abc').update('def');
    md2.update('abcdef');

    const d1 = md1.digest().toHex();
    const d2 = md2.digest().toHex();

    assert.strictEqual(d1, d2);
  });

  it('incremental update – SHA‑384 produces identical digest', function () {
    const md1 = node_forge.sha384.create();
    const md2 = node_forge.sha384.create();

    md1.update('abc').update('def');
    md2.update('abcdef');

    const d1 = md1.digest().toHex();
    const d2 = md2.digest().toHex();

    assert.strictEqual(d1, d2);
  });

  it('start() should reset state – identical digests after reset', function () {
    const instance = node_forge.sha512.create();
    const msg = 'reset-test';

    const first = instance.update(msg).digest().toHex();
    instance.start(); // reset
    const second = instance.update(msg).digest().toHex();

    assert.strictEqual(first, second);
  });

  it('calling digest() repeatedly returns identical buffers', function () {
    const instance = node_forge.sha512.create();
    instance.update('repeat');
    const first = instance.digest();
    const second = instance.digest();

    assert.strictEqual(first.toHex(), second.toHex());
  });

  it('forge.sha512.sha256.create shortcut (SHA‑512/256)', function () {
    const md256 = node_forge.sha512.sha256.create();
    assert.strictEqual(md256.algorithm, 'sha512/256');
    assert.strictEqual(md256.digestLength, 32);
  });

  it('forge.sha512.sha224.create shortcut (SHA‑512/224)', function () {
    const md224 = node_forge.sha512.sha224.create();
    assert.strictEqual(md224.algorithm, 'sha512/224');
    assert.strictEqual(md224.digestLength, 28);
  });

  it('md.update should return the same digest object (chaining)', function () {
    const ret = md.update('data');
    assert.strictEqual(ret, md);
  });

  it('md.start should return the same digest object (chaining)', function () {
    const ret = md.start();
    assert.strictEqual(ret, md);
  });

  it('md.update should throw TypeError for non‑string/byte inputs', function () {
    const badInputs = [null, undefined, 123, {}, []];
    badInputs.forEach(badInput => {
      assert.throws(() => {
        md.update(badInput);
      }, TypeError);
    });
  });
});
