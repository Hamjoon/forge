let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.md.algorithms.sha256.create', function(done) {
        // Known SHA‑256 test vectors
        const vectors = [
            {
                msg: 'abc',
                encoding: 'utf8',
                expected: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
            },
            {
                msg: '',
                encoding: 'utf8',
                expected: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
            }
        ];

        vectors.forEach(v => {
            const md = node_forge.md.algorithms.sha256.create();
            md.update(v.msg, v.encoding);
            const digest = md.digest();
            const hex = node_forge.util.bytesToHex(digest.getBytes());
            assert.strictEqual(hex, v.expected);
        });

        // Ensure that calling start() resets the state
        const md = node_forge.md.algorithms.sha256.create();
        md.update('test', 'utf8');
        const first = node_forge.util.bytesToHex(md.digest().getBytes());

        md.start(); // reset
        md.update('test', 'utf8');
        const second = node_forge.util.bytesToHex(md.digest().getBytes());

        assert.strictEqual(first, second, 'Digest after reset should match original');

        done();
    });
});