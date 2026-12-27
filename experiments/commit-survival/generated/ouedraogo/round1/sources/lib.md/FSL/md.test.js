// Mocha test suite for the `node-forge/lib/md` module.
// This suite validates that the module correctly exposes the digest
// namespace, provides common algorithms, and that those algorithms
// produce the expected hash values.

const assert = require('assert');
const md = require('node-forge/lib/md');

describe('node-forge md module', function () {
    // Basic sanity checks for the exported object.
    it('should export an object', function () {
        assert.ok(md && typeof md === 'object', 'md should be an object');
    });

    it('should have an `algorithms` property that is an object', function () {
        assert.ok(md.algorithms && typeof md.algorithms === 'object',
            '`md.algorithms` should be an object');
    });

    // Verify that common hash algorithms are present.
    const expectedAlgorithms = ['sha1', 'sha256', 'sha384', 'sha512', 'md5'];
    expectedAlgorithms.forEach(function (alg) {
        it(`should expose the ${alg} algorithm`, function () {
            assert.ok(typeof md[alg] === 'function' || typeof md[alg] === 'object',
                `${alg} should be a function or object`);
            // All algorithms in forge expose a `create` method.
            const creator = md[alg].create;
            assert.ok(typeof creator === 'function',
                `${alg}.create should be a function`);
        });
    });

    // Helper to compute a hash using a given algorithm.
    function computeHash(algorithm, input) {
        const digest = md[algorithm].create();
        digest.update(input);
        return digest.digest().toHex();
    }

    // Known test vectors (input → expected hex digest).
    const testVectors = [
        {
            alg: 'sha1',
            input: '',
            expected: 'da39a3ee5e6b4b0d3255bfef95601890afd80709'
        },
        {
            alg: 'sha1',
            input: 'abc',
            expected: 'a9993e364706816aba3e25717850c26c9cd0d89d'
        },
        {
            alg: 'sha256',
            input: '',
            expected: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
        },
        {
            alg: 'sha256',
            input: 'abc',
            expected: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
        },
        {
            alg: 'md5',
            input: '',
            expected: 'd41d8cd98f00b204e9800998ecf8427e'
        },
        {
            alg: 'md5',
            input: 'abc',
            expected: '900150983cd24fb0d6963f7d28e17f72'
        }
    ];

    testVectors.forEach(function (vec) {
        it(`should correctly compute ${vec.alg} for "${vec.input}"`, function () {
            const actual = computeHash(vec.alg, vec.input);
            assert.strictEqual(actual, vec.expected,
                `${vec.alg} hash mismatch`);
        });
    });

    // Verify that the digest object can be reused after calling `digest()`.
    it('should allow reuse of a digest instance after calling digest()', function () {
        const sha256 = md.sha256.create();
        sha256.update('first');
        const firstHash = sha256.digest().toHex();

        // After digest, the internal state is reset; we can reuse it.
        sha256.start(); // explicit reset (forge provides start()).
        sha256.update('second');
        const secondHash = sha256.digest().toHex();

        assert.notStrictEqual(firstHash, secondHash,
            'Hashes from different inputs should differ');
        assert.strictEqual(firstHash,
            computeHash('sha256', 'first'),
            'First hash should match known value');
        assert.strictEqual(secondHash,
            computeHash('sha256', 'second'),
            'Second hash should match known value');
    });

    // Edge‑case: updating with non‑string data should throw (forge expects a string or binary).
    it('should throw when update is called with a non‑string argument', function () {
        const sha1 = md.sha1.create();
        assert.throws(() => sha1.update(12345), TypeError,
            'Updating with a number should throw TypeError');
    });

    // Ensure that `md.algorithms` contains the same keys as the exported algorithms.
    it('`md.algorithms` should list the same algorithms that are exported', function () {
        const exportedAlgs = expectedAlgorithms.filter(name => typeof md[name] !== 'undefined');
        const algKeys = Object.keys(md.algorithms);
        exportedAlgs.forEach(name => {
            assert.ok(algKeys.includes(name),
                `Algorithm ${name} should be listed in md.algorithms`);
        });
    });
});
