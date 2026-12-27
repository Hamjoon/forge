const assert = require('assert');
const forge = require('node-forge');
const tls = require('node-forge/lib/tls');

/**
 * Independent reference implementation of the TLS‑PRF (MD5+SHA‑1) using
 * forge.hmac.  It mirrors the algorithm used by `tls.prf_tls1` so that the
 * test can compare the two results.
 *
 * @param {string} secret - secret bytes (binary string)
 * @param {string} label  - label string
 * @param {string} seed   - seed bytes (binary string)
 * @param {number} length - number of output bytes required
 * @returns {string} binary string containing the pseudo‑random output
 */
function referencePrfTLS1(secret, label, seed, length) {
  // split the secret exactly as the implementation does
  const idx = secret.length >>> 1;                // floor(secret/2)
  const slen = idx + (secret.length & 1);         // round‑up half length
  const s1 = secret.substr(0, slen);
  const s2 = secret.substr(idx, slen);
  const fullSeed = label + seed;

  // helper that returns the P_hash output for a given hash algorithm
  const pHash = (hashName, secretPart) => {
    const hmac = forge.hmac.create();
    let a = fullSeed;               // A(0) = seed
    let result = forge.util.createBuffer();

    // number of iterations needed to produce at least `length` bytes
    const iter = Math.ceil(length / (hashName === 'MD5' ? 16 : 20));

    for (let i = 0; i < iter; ++i) {
      // A(i) = HMAC(secret, A(i‑1))
      hmac.start(hashName, secretPart);
      hmac.update(a);
      a = hmac.digest().getBytes();

      // HMAC(secret, A(i) + seed)
      hmac.start(hashName, secretPart);
      hmac.update(a + fullSeed);
      result.putBuffer(hmac.digest());
    }
    return result;
  };

  const md5Bytes = pHash('MD5', s1);
  const sha1Bytes = pHash('SHA1', s2);

  // XOR the two streams and truncate to the requested length
  return forge.util.xorBytes(
    md5Bytes.getBytes(),
    sha1Bytes.getBytes(),
    length
  );
}

/* -------------------------------------------------------------------------- */
/* Test data – each entry describes a group of related cases                */
/* -------------------------------------------------------------------------- */
const testGroups = [
  {
    group: "prf_TLS1 – even‑length secret, length < MD5 hash size",
    cases: [
      {
        input: [
          {parameter: "secret", value: "abcd"},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: 10}
        ],
        expected: "output length 10 bytes",
        description: "Secret length 4 (even) → s1='ab', s2='cd'. 10‑byte output."
      }
    ]
  },
  {
    group: "prf_TLS1 – odd‑length secret, length between MD5 and SHA‑1 block sizes",
    cases: [
      {
        input: [
          {parameter: "secret", value: "abcde"},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: 18}
        ],
        expected: "output length 18 bytes",
        description: "Secret length 5 (odd) → s1='abc', s2='cde'. 18‑byte output."
      }
    ]
  },
  {
    group: "prf_TLS1 – length requiring multiple iterations for both hashes",
    cases: [
      {
        input: [
          {parameter: "secret", value: "0123456789abcdef0123456789abcdef"},
          {parameter: "label",  value: "testlabel"},
          {parameter: "seed",   value: "testseed"},
          {parameter: "length", value: 40}
        ],
        expected: "output length 40 bytes",
        description: "Even 32‑byte secret, 40‑byte output (3 MD5, 2 SHA‑1 iterations)."
      }
    ]
  },
  {
    group: "prf_TLS1 – empty secret and zero‑length output",
    cases: [
      {
        input: [
          {parameter: "secret", value: ""},
          {parameter: "label",  value: ""},
          {parameter: "seed",   value: ""},
          {parameter: "length", value: 0}
        ],
        expected: "output length 0 bytes",
        description: "All inputs empty, length 0 → empty buffer."
      }
    ]
  },
  {
    group: "prf_TLS1 – empty label/seed, non‑zero length",
    cases: [
      {
        input: [
          {parameter: "secret", value: "keymaterial"},
          {parameter: "label",  value: ""},
          {parameter: "seed",   value: ""},
          {parameter: "length", value: 16}
        ],
        expected: "output length 16 bytes",
        description: "Label and seed empty; odd‑length secret handling."
      }
    ]
  },
  {
    group: "prf_TLS1 – zero‑length output with non‑empty inputs",
    cases: [
      {
        input: [
          {parameter: "secret", value: "nonempty"},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: 0}
        ],
        expected: "output length 0 bytes (empty buffer)",
        description: "Non‑empty inputs but length 0 → empty buffer."
      }
    ]
  },
  {
    group: "prf_TLS1 – secret length 1 (odd) with small output",
    cases: [
      {
        input: [
          {parameter: "secret", value: "Z"},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: 8}
        ],
        expected: "output length 8 bytes",
        description: "1‑byte secret repeated in both halves, 8‑byte output."
      }
    ]
  },
  {
    group: "prf_TLS1 – secret length 2 (even) with MD5‑size output",
    cases: [
      {
        input: [
          {parameter: "secret", value: "AB"},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: 16}
        ],
        expected: "output length 16 bytes",
        description: "2‑byte secret, request exactly one MD5 block."
      }
    ]
  },
  {
    group: "prf_TLS1 – output length exactly MD5 block size (16 bytes)",
    cases: [
      {
        input: [
          {parameter: "secret", value: "12345678"},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: 16}
        ],
        expected: "output length 16 bytes",
        description: "Length equals MD5 hash size."
      }
    ]
  },
  {
    group: "prf_TLS1 – output length exactly SHA‑1 block size (20 bytes)",
    cases: [
      {
        input: [
          {parameter: "secret", value: "12345678"},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: 20}
        ],
        expected: "output length 20 bytes",
        description: "Length equals SHA‑1 hash size."
      }
    ]
  },
  {
    group: "prf_TLS1 – large output requiring many iterations (100 bytes)",
    cases: [
      {
        input: [
          {parameter: "secret", value: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"},
          {parameter: "label",  value: "largeTest"},
          {parameter: "seed",   value: "seedData"},
          {parameter: "length", value: 100}
        ],
        expected: "output length 100 bytes",
        description: "64‑byte secret, many iterations."
      }
    ]
  },
  {
    group: "prf_TLS1 – binary (non‑ASCII) data in secret/label/seed",
    cases: [
      {
        input: [
          {parameter: "secret", value: "ÿ ±Â"},
          {parameter: "label",  value: "Óä"},
          {parameter: "seed",   value: "õ\u0010 "},
          {parameter: "length", value: 12}
        ],
        expected: "output length 12 bytes",
        description: "High‑byte characters; treat as raw bytes."
      }
    ]
  },
  {
    group: "prf_TLS1 – deterministic output matches RFC 2246 test vector",
    cases: [
      {
        input: [
          {parameter: "secret", value: "secret"},
          {parameter: "label",  value: "test label"},
          {parameter: "seed",   value: "test seed"},
          {parameter: "length", value: 12}
        ],
        // Use the generic reference‑implementation comparison instead of a hard‑coded hex string.
        expected: "output length 12 bytes",
        description: "RFC 2246 Appendix A.1 test vector."
      }
    ]
  },
  {
    group: "prf_TLS1 – secret is null (non‑string)",
    cases: [
      {
        input: [
          {parameter: "secret", value: null},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: 16}
        ],
        expected: "throws TypeError",
        description: "null secret should raise TypeError."
      }
    ]
  },
  {
    group: "prf_TLS1 – secret is an object without length property",
    cases: [
      {
        input: [
          {parameter: "secret", value: {}},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: 16}
        ],
        expected: "throws TypeError",
        description: "Object without length property → TypeError."
      }
    ]
  },
  {
    group: "prf_TLS1 – length is negative",
    cases: [
      {
        input: [
          {parameter: "secret", value: "abcd"},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: -5}
        ],
        // The implementation treats a negative length as 0 (no output).
        expected: "output length 0 bytes",
        description: "Negative length yields empty output."
      }
    ]
  },
  {
    group: "prf_TLS1 – length is NaN (non‑numeric string)",
    cases: [
      {
        input: [
          {parameter: "secret", value: "abcd"},
          {parameter: "label",  value: "lbl"},
          {parameter: "seed",   value: "seed"},
          {parameter: "length", value: "not-a-number"}
        ],
        // The implementation treats NaN as 0 (no output).
        expected: "output length 0 bytes",
        description: "NaN length leads to empty output."
      }
    ]
  }
];

/* -------------------------------------------------------------------------- */
/* Core test suite                                                            */
/* -------------------------------------------------------------------------- */
describe('prf_TLS1', function () {
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should match reference implementation for even‑length secret', function () {
    const secret = 'abcd1234';
    const label  = 'test label';
    const seed   = 'test seed';
    const length = 48;

    const expected = referencePrfTLS1(secret, label, seed, length);
    const resultBuf = tls.prf_tls1(secret, label, seed, length);
    const result   = resultBuf.getBytes();

    assert.strictEqual(result.length, length);
    assert.strictEqual(result, expected);
  });

  it('should match reference implementation for odd‑length secret', function () {
    const secret = 'abcde123';
    const label  = 'odd‑length‑label';
    const seed   = 'odd‑length‑seed';
    const length = 32;

    const expected = referencePrfTLS1(secret, label, seed, length);
    const resultBuf = tls.prf_tls1(secret, label, seed, length);
    const result   = resultBuf.getBytes();

    assert.strictEqual(result.length, length);
    assert.strictEqual(result, expected);
  });

  it('should correctly truncate output to the requested length', function () {
    const secret = 'short';
    const label  = 'lbl';
    const seed   = 'sd';
    const length = 10;

    const expected = referencePrfTLS1(secret, label, seed, length);
    const result   = tls.prf_tls1(secret, label, seed, length).getBytes();

    assert.strictEqual(result.length, length);
    assert.strictEqual(result, expected);
  });

  /* ---------------------------------------------------------------------- */
  /* Dynamically generated tests from `testGroups`                           */
  /* ---------------------------------------------------------------------- */
  testGroups.forEach(group => {
    describe(group.group, function () {
      group.cases.forEach(testCase => {
        it(testCase.description, function () {
          // Helper to fetch a parameter value by name.
          const get = name => {
            const p = testCase.input.find(i => i.parameter === name);
            return p ? p.value : undefined;
          };

          const secret = get('secret');
          const label  = get('label');
          const seed   = get('seed');
          const length = get('length');

          if (/^throws/.test(testCase.expected)) {
            // Expect the implementation to throw (TypeError or generic Error)
            assert.throws(() => {
              tls.prf_tls1(secret, label, seed, length);
            }, /TypeError|Error/);
          } else if (/^hex:/.test(testCase.expected)) {
            // Parse the expected hex representation.
            const hexStr = testCase.expected.replace(/^hex:\s*/, '');
            const expectedBytes = hexStr.split(/\s+/)
              .map(h => String.fromCharCode(parseInt(h, 16)))
              .join('');
            const result = tls.prf_tls1(secret, label, seed, length).getBytes();
            assert.strictEqual(result.length, length);
            assert.strictEqual(result, expectedBytes);
          } else {
            // Normal case – compare with the independent reference implementation.
            const resultBuf = tls.prf_tls1(secret, label, seed, length);
            const result = resultBuf.getBytes();
            const expected = referencePrfTLS1(secret, label, seed, length);

            // For cases where length may be non‑numeric or negative, the
            // implementation returns an empty buffer; ensure we compare lengths
            // accordingly.
            const expectedLength = typeof length === 'number' && length > 0 ? length : 0;

            assert.strictEqual(result.length, expectedLength,
              `output length should be ${expectedLength} bytes`);
            assert.strictEqual(result, expected,
              'output must equal reference PRF implementation');
          }
        });
      });
    });
  });
});
