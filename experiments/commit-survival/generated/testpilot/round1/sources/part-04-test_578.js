let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it(10) should still be zero');

        // Ensure the returned object is a BigInteger instance
        assert(typeof clearedZero === 'object' && typeof clearedZero.toString === 'function',
               'Result should be a BigInteger object');

        // As an extra sanity check, clear a bit on a non‑zero value and compare with expected value
        const five = new node_forge.jsbn.BigInteger('5'); // binary 101
        const clearedBit = five.clearB