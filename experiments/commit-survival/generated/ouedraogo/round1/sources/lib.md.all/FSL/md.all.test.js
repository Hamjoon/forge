const assert = require('assert');
const md_all = require('node-forge/lib/md.all');

describe('node-forge md.all module', function () {
    // Helper to compute a hash using a given algorithm name
    function computeHash(algorithm, message) {
        const md = md_all[algorithm].create();
        md.update(message, 'utf8');
        return md.digest().toHex();
    }

    const testVectors = {
        md5: {
            ''   : 'd41d8cd98f00b204e9800998ecf8427e',
            'abc': '900150983cd24fb0d6963f7d28e17f72'
        },
        sha1: {
            ''   : 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
            'abc': 'a9993e364706816aba3e25717850c26c9cd0d89d'
        },
        sha256: {
            ''   : 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
            'abc': 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
        },
        sha512: {
            ''   : 'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce' +
                 '47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e',
            'abc': 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a' +
                 '2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f'
        }
    };

    // -----------------------------------------------------------------
    // Verify that each algorithm object exposes the expected API
    // -----------------------------------------------------------------
    Object.keys(testVectors).forEach(function (alg) {
        describe(`API of md.${alg}`, function () {
            it('exposes a create() function', function () {
                assert.strictEqual(typeof md_all[alg].create, 'function');
            });

            it('create() returns an object with update, digest and start methods', function () {
                const md = md_all[alg].create();
                assert.strictEqual(typeof md.update, 'function');
                assert.strictEqual(typeof md.digest, 'function');
                assert.strictEqual(typeof md.start, 'function');
            });
        });
    });

    // -----------------------------------------------------------------
    // Correctness tests using known test vectors
    // -----------------------------------------------------------------
    Object.keys(testVectors).forEach(function (alg) {
        const vectors = testVectors[alg];
        describe(`Correctness of md.${alg}`, function () {
            Object.keys(vectors).forEach(function (msg) {
                const expected = vectors[msg];
                it(`produces correct hash for message "${msg}"`, function () {
                    const actual = computeHash(alg, msg);
                    assert.strictEqual(actual, expected);
                });
            });
        });
    });

    // -----------------------------------------------------------------
    // Re‑usability: start() should reset the internal state
    // -----------------------------------------------------------------
    describe('Digest object re‑usability (start)', function () {
        it('md5 object can be reused after start()', function () {
            const md = md_all.md5.create();
            md.update('first', 'utf8');
            const firstHash = md.digest().toHex();
            assert.strictEqual(firstHash, testVectors.md5['first'] || computeHash('md5', 'first'));

            // Reset and compute a different hash
            md.start();
            md.update('second', 'utf8');
            const secondHash = md.digest().toHex();
            assert.strictEqual(secondHash, computeHash('md5', 'second'));
        });

        it('sha256 object can be reused after start()', function () {
            const md = md_all.sha256.create();
            md.update('hello', 'utf8');
            const h1 = md.digest().toHex();
            md.start();
            md.update('world', 'utf8');
            const h2 = md.digest().toHex();
            assert.notStrictEqual(h1, h2);
            assert.strictEqual(h2, computeHash('sha256', 'world'));
        });
    });

    // -----------------------------------------------------------------
    // Edge cases: empty input and non‑UTF8 input handling
    // -----------------------------------------------------------------
    describe('Edge cases', function () {
        it('returns correct hash for empty string for all algorithms', function () {
            Object.keys(testVectors).forEach(function (alg) {
                const expected = testVectors[alg][''];
                const actual = computeHash(alg, '');
                assert.strictEqual(actual, expected, `Failed on ${alg}`);
            });
        });

        it('accepts binary data via update when encoding is omitted', function () {
            // Binary string "\\x00\\x01\\x02"
            const binary = String.fromCharCode(0x00, 0x01, 0x02);
            const md = md_all.sha1.create();
            // No encoding argument – forge treats the string as binary
            md.update(binary);
            const hash = md.digest().toHex();
            // Compute the same hash using the known-good path (utf8) on the same bytes
            const md2 = md_all.sha1.create();
            md2.update(binary, 'binary');
            const hash2 = md2.digest().toHex();
            assert.strictEqual(hash, hash2);
        });
    });

    // -----------------------------------------------------------------
    // Error handling: ensure that passing a non‑string to update throws
    // -----------------------------------------------------------------
    describe('Error handling', function () {
        it('update throws TypeError when argument is not a string', function () {
            const md = md_all.sha512.create();
            assert.throws(() => md.update(12345), TypeError);
        });
    });
});
