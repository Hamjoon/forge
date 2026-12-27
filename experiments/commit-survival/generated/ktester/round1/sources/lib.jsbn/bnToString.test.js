const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.toString', function () {
  // Exported constructor from the package
  let BigInteger;

  // Runs once before all tests
  before(function () {
    // Grab the BigInteger class from the node-forge jsbn namespace
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Runs before each individual test
  beforeEach(function () {
    // No per‑test state needed at the moment
  });

  // Runs after each individual test
  afterEach(function () {
    // No cleanup required
  });

  // Runs once after all tests
  after(function () {
    // No global teardown needed
  });

  // -------------------------------------------------------------------------
  // Basic decimal conversion
  // -------------------------------------------------------------------------
  it('should convert a positive decimal number to its string representation', function () {
    const bi = new BigInteger('123456789', 10);
    assert.strictEqual(bi.toString(10), '123456789');
  });

  it('should convert a negative decimal number to its string representation', function () {
    const bi = new BigInteger('-98765', 10);
    assert.strictEqual(bi.toString(10), '-98765');
  });

  // -------------------------------------------------------------------------
  // Hexadecimal conversion (radix 16)
  // -------------------------------------------------------------------------
  it('should convert a number to hexadecimal (radix 16)', function () {
    const bi = new BigInteger('deadbeef', 16);
    // toString should return lower‑case characters as defined by BI_RM
    assert.strictEqual(bi.toString(16), 'deadbeef');
  });

  // -------------------------------------------------------------------------
  // Octal conversion (radix 8)
  // -------------------------------------------------------------------------
  it('should convert a number to octal (radix 8)', function () {
    const bi = new BigInteger('755', 8);
    assert.strictEqual(bi.toString(8), '755');
  });

  // -------------------------------------------------------------------------
  // Binary conversion (radix 2)
  // -------------------------------------------------------------------------
  it('should convert a number to binary (radix 2)', function () {
    const bi = new BigInteger('101010', 2);
    assert.strictEqual(bi.toString(2), '101010');
  });

  // -------------------------------------------------------------------------
  // Base‑32 conversion (radix 32)
  // -------------------------------------------------------------------------
  it('should convert a number to base‑32 (radix 32)', function () {
    const bi = new BigInteger('1z', 36); // 1z (base‑36) = 71 decimal
    // 71 in base‑32 is "23"
    assert.strictEqual(bi.toString(32), '23');
  });

  // -------------------------------------------------------------------------
  // Base‑4 conversion (radix 4)
  // -------------------------------------------------------------------------
  it('should convert a number to base‑4 (radix 4)', function () {
    const bi = new BigInteger('123', 10);
    // 123 decimal = 1323 base‑4
    assert.strictEqual(bi.toString(4), '1323');
  });

  // -------------------------------------------------------------------------
  // Default radix (no argument) – should be decimal
  // -------------------------------------------------------------------------
  it('should default to decimal when no radix is supplied', function () {
    const bi = new BigInteger('424242', 10);
    assert.strictEqual(bi.toString(), '424242');
  });

  // -------------------------------------------------------------------------
  // Zero handling
  // -------------------------------------------------------------------------
  it('should return "0" for the zero value regardless of radix', function () {
    const bi = new BigInteger('0', 10);
    assert.strictEqual(bi.toString(2), '0');
    assert.strictEqual(bi.toString(8), '0');
    assert.strictEqual(bi.toString(10), '0');
    assert.strictEqual(bi.toString(16), '0');
  });

    it('bnToString – fast‑path and fallback radices (group: bnToString)', function () {
        // Each entry mirrors a case from the provided JSON, pairing the radix with
        // the numeric value that the description expects.
        const cases = [
          { b: 10, value: 0,        expected: '0',        description: 'Zero value should return "0" for any radix (fallback path).' },
          { b: 16, value: 255,      expected: 'ff',       description: '255 (0xFF) → hex fast‑path.' },
          { b: 8,  value: 64,       expected: '100',      description: '64 → octal fast‑path.' },
          { b: 2,  value: 5,        expected: '101',      description: '5 → binary fast‑path.' },
          { b: 32, value: 31,       expected: 'v',        description: '31 → base‑32 fast‑path.' },
          { b: 4,  value: 10,       expected: '22',       description: '10 → base‑4 fast‑path.' },
          { b: 12, value: 100,      expected: '84',       description: '100 → base‑12 fallback.' },
          { b: 36, value: 123456789,expected: '21i3v9',   description: '123456789 → base‑36 fallback.' }
        ];
    
        cases.forEach(c => {
          const bi = new BigInteger(c.value.toString(), 10);
          const result = bi.toString(c.b);
          assert.strictEqual(result, c.expected, `${c.description} (radix ${c.b})`);
        });
      });

    it('bnToString_exceptions – calling toString on null throws TypeError (group: bnToString_exceptions)', function () {
        assert.throws(
          () => {
            // Explicitly invoke the prototype method with `null` as `this`
            BigInteger.prototype.toString.call(null, 10);
          },
          TypeError,
          'Calling bnToString on null should throw a TypeError'
        );
      });
});
