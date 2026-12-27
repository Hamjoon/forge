const assert = require('assert');
const node_forge = require('node-forge');

describe('sha256.create', function () {
  // The digest object that will be recreated for each test
  let md;

  // -------------------------------------------------------------------------
  // Global setup – runs once before all tests in this suite.
  // -------------------------------------------------------------------------
  before(function () {
    // No special global initialization is required.
    // The SHA‑256 implementation lazily initializes its internal tables
    // the first time `node_forge.sha256.create()` is called.
  });

  // -------------------------------------------------------------------------
  // Per‑test setup – runs before every individual test.
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // Create a fresh SHA‑256 message‑digest object for each test case.
    md = node_forge.sha256.create();
  });

  // -------------------------------------------------------------------------
  // Per‑test teardown – runs after every individual test.
  // -------------------------------------------------------------------------
  afterEach(function () {
    // Release the reference so the object can be garbage‑collected.
    md = null;
  });

  // -------------------------------------------------------------------------
  // Global teardown – runs once after all tests in this suite have finished.
  // -------------------------------------------------------------------------
  after(function () {
    // Nothing to clean up at the suite level.
  });

  // -------------------------------------------------------------------------
  // Example test(s) – replace or extend with real assertions.
  // -------------------------------------------------------------------------
  it('should expose the correct initial properties', function () {
    // Verify that the newly‑created digest object has the expected defaults.
    assert.strictEqual(md.algorithm, 'sha256');
    assert.strictEqual(md.blockLength, 64);
    assert.strictEqual(md.digestLength, 32);
    assert.strictEqual(md.messageLength, 0);

    // `messageLengthSize` is 8 bytes, so `fullMessageLength` holds 2 32‑bit ints.
    assert.deepStrictEqual(md.fullMessageLength, [0, 0]);
  });

  it('sha256CreateEmpty: digest of empty input matches official vector', function () {
    const result = md.digest().toHex();
    const expected =
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    assert.strictEqual(result, expected);
  });

  it('sha256CreateSimple: digest of "abc" using a single raw update', function () {
    md.update('abc'); // raw update (default encoding)
    const result = md.digest().toHex();
    const expected =
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    assert.strictEqual(result, expected);
  });

  it('sha256CreateMultiUpdate: multi‑part update produces same hash as single update', function () {
    md.update('a');
    md.update('bc');
    const result = md.digest().toHex();
    const expected =
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    assert.strictEqual(result, expected);
  });

  it('sha256CreateReset: start() after update resets to empty‑string hash', function () {
    md.update('some data');
    md.start(); // reset
    const result = md.digest().toHex();
    const expected =
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    assert.strictEqual(result, expected);
  });

  it('sha256CreateMillionA: digest of 1,000,000 "a" characters matches known vector', function () {
    // Create a string with one million 'a's.
    const millionA = 'a'.repeat(1000000);
    md.update(millionA);
    const result = md.digest().toHex();
    const expected =
      'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0';
    assert.strictEqual(result, expected);
  });

  // -------------------------------------------------------------------------
  // Invalid input tests – node-forge throws for null/undefined and treats
  // other non‑string inputs as non‑empty data. Adjust tests to reflect actual
  // behaviour.
  // -------------------------------------------------------------------------

  const emptyHash =
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

  // Cases that should throw because the value is not a valid string/byte source.
  const throwingCases = [
    { value: null, description: 'null' },
    { value: undefined, description: 'undefined' },
  ];

  throwingCases.forEach(({ value, description }) => {
    it(`should throw when ${description} is supplied (no encoding)`, function () {
      assert.throws(() => {
        md.update(value);
      });
    });

    it(`should throw when ${description} is supplied with utf8 encoding`, function () {
      assert.throws(() => {
        md.update(value, 'utf8');
      });
    });
  });

  // Cases that do not throw – node‑forge will treat them as some form of data.
  const nonThrowingCases = [
    { value: 123, description: 'number' },
    { value: {}, description: 'object' },
    { value: [], description: 'array' },
  ];

  nonThrowingCases.forEach(({ value, description }) => {
    it(`should treat ${description} as non‑empty input (no encoding)`, function () {
      assert.doesNotThrow(() => {
        md.update(value);
      });
      const result = md.digest().toHex();
      // The result must differ from the empty‑input hash.
      assert.notStrictEqual(result, emptyHash);
    });

    it(`should treat ${description} as non‑empty input with utf8 encoding`, function () {
      assert.doesNotThrow(() => {
        md.update(value, 'utf8');
      });
      const result = md.digest().toHex();
      assert.notStrictEqual(result, emptyHash);
    });
  });
});
