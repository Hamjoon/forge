let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.md.algorithms.sha512.create', function(done) {
        // default algorithm should be SHA-512
        const mdDefault = node_forge.md.algorithms.sha512.create();
        assert.strictEqual(mdDefault.algorithm, 'sha512');

        // invalid algorithm should throw
        assert.throws(() => {
            node_forge.md.algorithms.sha512.create('SHA-999');
        }, /Invalid SHA-512 algorithm/);

        // SHA-512 known vector for "abc"
        const md512 = node_forge.md.algorithms.sha512.create();
        md512.update('abc');
        const digest512 = md512.digest().toHex();
        const expected512 = 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a' +
                           '2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f';
        assert.strictEqual(digest512, expected512);

        // SHA-384 known vector for "abc"
        const md384 = node_forge.md.algorithms.sha512.create('SHA-384');
        md384.update('abc');
        const digest384 = md384.digest().toHex();
        const expected384 = 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed' +
                           '8086072ba1e7cc2358baeca134c825a7';
        assert.strictEqual(digest384, expected384);

        done();
    });
});