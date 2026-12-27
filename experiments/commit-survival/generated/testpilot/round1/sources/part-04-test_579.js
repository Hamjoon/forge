let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it(0); // clear LSB -> binary 100 = 4
        const expected = new node_forge.jsbn.BigInteger('4');
        assert(clearedBit.equals(expected), '5.clearB