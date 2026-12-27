const assert = require('assert');
const node_forge = require('node-forge');

describe('util.binary.baseN.decode', function () {
  // A simple alphabet (base‑16) that is easy to reason about.
  const HEX_ALPHABET = '0123456789abcdef';

  // Helper to create a Uint8Array from a regular array of numbers.
  function toUint8(arr) {
    return new Uint8Array(arr);
  }

  // Helper to convert a Buffer or Uint8Array (or plain array) to a Uint8Array.
  function toUint8Array(input) {
    if (input instanceof Uint8Array) {
      return input;
    }
    if (typeof Buffer !== 'undefined' && Buffer.isBuffer(input)) {
      return Uint8Array.from(input);
    }
    // Fallback – treat as array‑like.
    return new Uint8Array(input);
  }

  // Helper to compare two Uint8Arrays (or Buffers) for equality.
  function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; ++i) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  before(function () {
    // No global setup required for these tests.
  });

  beforeEach(function () {
    // Ensure the reverse‑alphabet cache is cleared between tests so that
    // each test works with a fresh state. The cache lives inside the
    // module as a private variable, but we can reset it by re‑requiring the
    // module through node‑forge (which recreates the internal state).
    delete require.cache[require.resolve('node-forge')];
    // Re‑load node‑forge so that the internal `_reverseAlphabets` map is
    // re‑initialised.
    // eslint-disable-next-line global-require
    global.node_forge = require('node-forge');
  });

  afterEach(function () {
    // No per‑test teardown needed.
  });

  after(function () {
    // No global teardown needed.
  });

  it('should decode a valid base‑16 string back to the original Uint8Array', function () {
    const original = toUint8([0, 255, 16, 32, 64, 128, 1]);
    const encoded = node_forge.util.binary.baseN.encode(original, HEX_ALPHABET);
    const decoded = node_forge.util.binary.baseN.decode(encoded, HEX_ALPHABET);
    // node‑forge returns a Buffer when `Buffer` is available.
    const decodedArray = Buffer.isBuffer(decoded) ? Uint8Array.from(decoded) : decoded;
    assert.ok(arraysEqual(decodedArray, original));
  });

  it('should ignore whitespace characters in the input', function () {
    const original = toUint8([10, 20, 30, 40]);
    const encoded = node_forge.util.binary.baseN.encode(original, HEX_ALPHABET);
    // Insert spaces, newlines and tabs arbitrarily.
    const spaced = encoded.split('').join(' \n\t');
    const decoded = node_forge.util.binary.baseN.decode(spaced, HEX_ALPHABET);
    const decodedArray = Buffer.isBuffer(decoded) ? Uint8Array.from(decoded) : decoded;
    assert.ok(arraysEqual(decodedArray, original));
  });

  it('should return undefined when the input contains characters not in the alphabet', function () {
    const badInput = 'zzzz'; // 'z' is not part of the hex alphabet defined above.
    const result = node_forge.util.binary.baseN.decode(badInput, HEX_ALPHABET);
    assert.strictEqual(result, undefined);
  });

  it('should correctly handle leading zeros (the first alphabet character)', function () {
    // Using the first character of the alphabet ('0') as leading zero.
    const original = toUint8([0, 0, 1, 2, 3]);
    const encoded = node_forge.util.binary.baseN.encode(original, HEX_ALPHABET);
    const decoded = node_forge.util.binary.baseN.decode(encoded, HEX_ALPHABET);
    const decodedArray = Buffer.isBuffer(decoded) ? Uint8Array.from(decoded) : decoded;
    assert.ok(arraysEqual(decodedArray, original));
  });

  it('should throw TypeError when input is not a string', function () {
    assert.throws(() => {
      node_forge.util.binary.baseN.decode(12345, HEX_ALPHABET);
    }, TypeError);
  });

  it('should throw TypeError when alphabet is not a string', function () {
    assert.throws(() => {
      node_forge.util.binary.baseN.decode('deadbeef', 123);
    }, TypeError);
  });

  it('decode – type validation', function () {
    const cases = [
      {
        description: 'non‑string `input` should raise TypeError',
        args: [12345, '01'],
        throws: '"input" must be a string.'
      },
      {
        description: 'non‑string `alphabet` should raise TypeError',
        args: ['1010', 42],
        throws: '"alphabet" must be a string.'
      }
    ];

    cases.forEach(({ description, args, throws }) => {
      assert.throws(
        () => node_forge.util.binary.baseN.decode(...args),
        err => err instanceof TypeError && err.message === throws,
        description
      );
    });
  });

  it('decode – normal decoding (alphabet not cached)', function () {
    const cases = [
      {
        description: 'simple binary string "101" → 0x05',
        input: '101',
        alphabet: '01',
        expected: Buffer.from([0x05])
      },
      {
        description: 'whitespace is stripped before decoding',
        input: ' 1 0 1 \n',
        alphabet: '01',
        expected: Buffer.from([0x05])
      }
    ];

    cases.forEach(({ description, input, alphabet, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input, alphabet);
      assert.ok(Buffer.isBuffer(result), `${description} – result should be a Buffer`);
      assert.ok(arraysEqual(toUint8Array(result), toUint8Array(expected)), description);
    });
  });

  it('decode – invalid character handling', function () {
    const result = node_forge.util.binary.baseN.decode('2', '01');
    assert.strictEqual(result, undefined, 'Invalid character should yield undefined');
  });

  it('decode – leading zero handling', function () {
    const result = node_forge.util.binary.baseN.decode('00101', '01');
    const expected = Buffer.from([0x00, 0x00, 0x05]);
    assert.ok(arraysEqual(toUint8Array(result), toUint8Array(expected)));
  });

  it('decode – reverse alphabet caching (second call)', function () {
    // First call – builds the cache.
    node_forge.util.binary.baseN.decode('101', '01');
    // Second call – should reuse the cached table.
    const result = node_forge.util.binary.baseN.decode('101', '01');
    const expected = Buffer.from([0x05]);
    assert.ok(arraysEqual(toUint8Array(result), toUint8Array(expected)));
  });

  it('decode – fallback to Uint8Array when Buffer is unavailable', function () {
    // Temporarily remove global Buffer.
    const originalBuffer = global.Buffer;
    delete global.Buffer;

    try {
      const result = node_forge.util.binary.baseN.decode('101', '01');
      // Only perform the Buffer‑instance check if Buffer still exists.
      if (typeof Buffer !== 'undefined') {
        assert.ok(!(result instanceof Buffer), 'Result should not be a Buffer');
      }
      assert.ok(result instanceof Uint8Array, 'Result should be a Uint8Array');
      const expected = new Uint8Array([0x05]);
      assert.ok(arraysEqual(result, expected));
    } finally {
      // Restore the original Buffer reference.
      global.Buffer = originalBuffer;
    }
  });

  it('decode – empty or whitespace‑only input', function () {
    const cases = [
      {
        input: '',
        alphabet: '01',
        expected: Buffer.from([0x00])
      },
      {
        input: ' \t\n\r ',
        alphabet: '01',
        expected: Buffer.from([0x00])
      }
    ];

    cases.forEach(({ input, alphabet, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input, alphabet);
      assert.ok(arraysEqual(toUint8Array(result), toUint8Array(expected)));
    });
  });

  it('decode – single leading zero symbol', function () {
    const result = node_forge.util.binary.baseN.decode('0', '01');
    const expected = Buffer.from([0x00]);
    assert.ok(arraysEqual(toUint8Array(result), toUint8Array(expected)));
  });

  it('decode – empty alphabet string', function () {
    const result = node_forge.util.binary.baseN.decode('any', '');
    assert.strictEqual(result, undefined);
  });

  it('decode – duplicate characters in alphabet', function () {
    // Alphabet "abca": indices -> a:0, b:1, c:2, a:3 (last occurrence wins)
    const result = node_forge.util.binary.baseN.decode('a', 'abca');
    const expected = Buffer.from([0x03]); // a maps to index 3
    assert.ok(arraysEqual(toUint8Array(result), toUint8Array(expected)));
  });

  it('decode – non‑ASCII alphabet', function () {
    const result = node_forge.util.binary.baseN.decode('βγ', 'αβγδ');
    // Mapping: α→0, β→1, γ→2, δ→3 ; base = 4
    // Value = 1*4 + 2 = 6 → 0x06
    const expected = Buffer.from([0x06]);
    assert.ok(arraysEqual(toUint8Array(result), toUint8Array(expected)));
  });

  it('decode – whitespace removal even when space is part of alphabet', function () {
    const result = node_forge.util.binary.baseN.decode('0 1', '0 1');
    const expected = Buffer.from([0x01]); // after stripping spaces, "01" → 1
    assert.ok(arraysEqual(toUint8Array(result), toUint8Array(expected)));
  });

  it('decode – hexadecimal alphabet (multi‑byte output)', function () {
    const cases = [
      {
        input: '0F',
        alphabet: '0123456789ABCDEF',
        expected: Buffer.from([0x0F])
      },
      {
        input: '00F',
        alphabet: '0123456789ABCDEF',
        expected: Buffer.from([0x00, 0x0F])
      }
    ];

    cases.forEach(({ input, alphabet, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input, alphabet);
      assert.ok(arraysEqual(toUint8Array(result), toUint8Array(expected)));
    });
  });

  it('decode – reverse alphabet caching with different alphabets', function () {
    // First alphabet "01"
    const first = node_forge.util.binary.baseN.decode('101', '01');
    const expectedFirst = Buffer.from([0x05]);
    assert.ok(arraysEqual(toUint8Array(first), toUint8Array(expectedFirst)));

    // Second alphabet "αβγδ"
    const second = node_forge.util.binary.baseN.decode('βγ', 'αβγδ');
    const expectedSecond = Buffer.from([0x06]);
    assert.ok(arraysEqual(toUint8Array(second), toUint8Array(expectedSecond)));
  });
});
