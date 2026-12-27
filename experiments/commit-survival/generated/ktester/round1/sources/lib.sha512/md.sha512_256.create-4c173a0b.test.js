const assert = require('assert');
const node_forge = require('node-forge');

describe('md.sha512/256.create', function () {
  let mdFactory;

  before(function () {
    // Obtain the factory function for SHA‑512/256 from node-forge
    mdFactory = node_forge.md['sha512/256'].create;
    assert.strictEqual(
      typeof mdFactory,
      'function',
      'Factory should be a function'
    );
  });

  it('should return a digest object with the correct properties', function () {
    const md = mdFactory();

    // basic properties
    assert.strictEqual(
      md.algorithm,
      'sha512/256',
      'algorithm property should be "sha512/256"'
    );
    assert.strictEqual(
      md.blockLength,
      128,
      'blockLength should be 128 bytes'
    );
    assert.strictEqual(
      md.digestLength,
      32,
      'digestLength should be 32 bytes for SHA‑512/256'
    );

    // required methods
    assert.strictEqual(
      typeof md.start,
      'function',
      'start method missing'
    );
    assert.strictEqual(
      typeof md.update,
      'function',
      'update method missing'
    );
    assert.strictEqual(
      typeof md.digest,
      'function',
      'digest method missing'
    );
  });

  it('should produce identical digests for the same input across instances', function () {
    const msg = 'forge-test-message';

    const md1 = mdFactory();
    md1.update(msg);
    const digest1 = md1.digest().toHex();

    const md2 = mdFactory();
    md2.update(msg);
    const digest2 = md2.digest().toHex();

    assert.strictEqual(
      digest1,
      digest2,
      'Digests from two independent instances must match'
    );
  });

  it('should produce different digests for different inputs', function () {
    const mdA = mdFactory();
    mdA.update('message A');
    const digestA = mdA.digest().toHex();

    const mdB = mdFactory();
    mdB.update('message B');
    const digestB = mdB.digest().toHex();

    assert.notStrictEqual(
      digestA,
      digestB,
      'Different messages should yield different digests'
    );
  });

  it('should reset correctly when start() is called', function () {
    const md = mdFactory();
    md.update('first');
    const firstDigest = md.digest().toHex();

    // reset and hash a different message
    md.start();
    md.update('second');
    const secondDigest = md.digest().toHex();

    // ensure the two digests are not the same (reset worked)
    assert.notStrictEqual(
      firstDigest,
      secondDigest,
      'Digest after start() should differ from previous digest'
    );
  });

  it('should correctly digest an empty string (length verification)', function () {
    const md = mdFactory();
    const digestHex = md.digest().toHex();

    // Verify length (32 bytes => 64 hex chars)
    assert.strictEqual(
      digestHex.length,
      64,
      'Digest of empty string must be 64 hex characters (32 bytes)'
    );
  });
});
