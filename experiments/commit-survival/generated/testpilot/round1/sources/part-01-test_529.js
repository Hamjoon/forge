let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it(0) should equal 1');

        // Flip a higher bit (bit 5) of ZERO → should be 32 (2^5)
        let flipped5 = node_forge.jsbn.BigInteger.ZERO.flipB